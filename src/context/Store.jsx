import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { MEMBERS, createSeed } from "../data/seed.js";
import {
  STORAGE_KEY,
  STATE_VERSION,
  activeBookingsFor,
  applyBooking,
  applyCancel,
  applyComplete,
  applyCreateOffer,
  applyDeleteOffer,
  applyUpdateOffer,
  applyRate,
  ledgerBalance,
  ledgerTotals,
} from "../lib/logic.js";
import { upsertLesson } from "../lib/learning.js";
import { analyzeClass, generateMentorNotes } from "../lib/gemini.js";

const StoreContext = createContext(null);

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeed();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== STATE_VERSION || !Array.isArray(parsed.offers) || !parsed.wallets) {
      return createSeed();
    }
    const nameOfId = (id) => MEMBERS.find((member) => member.id === id)?.name;
    return {
      ...parsed,
      members: (Array.isArray(parsed.members) ? parsed.members : MEMBERS).map((member) => ({
        ...member,
        name: nameOfId(member.id) || member.name,
      })),
      lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
      bookings: (Array.isArray(parsed.bookings) ? parsed.bookings : []).map((booking) => ({
        ...booking,
        learnerName: nameOfId(booking.learnerId) || booking.learnerName,
        notes: Array.isArray(booking.notes) ? booking.notes : [],
      })),
    };
  } catch {
    return createSeed();
  }
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(loadState);
  const [now, setNow] = useState(() => new Date());
  const stateRef = useRef(state);
  const lessonRequests = useRef(new Set());
  stateRef.current = state;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const commit = (next) => {
    stateRef.current = next;
    setState(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  async function requestLesson(bookingId) {
    if (lessonRequests.current.has(bookingId)) return;
    const current = stateRef.current;
    const booking = current.bookings.find((item) => item.id === bookingId);
    if (!booking || booking.status !== "Completed") return;
    const existing = (current.lessons || []).find((item) => item.bookingId === bookingId);
    if (existing && (existing.status === "analyzing" || existing.status === "ready")) return;

    lessonRequests.current.add(bookingId);
    const placeholder = {
      bookingId,
      learnerId: booking.learnerId,
      mentorId: booking.mentorId,
      offerId: booking.offerId,
      skillTitle: booking.skillTitle,
      status: "analyzing",
      error: "",
      recap: "",
      keyPoints: [],
      quiz: [],
      practice: [],
      answers: null,
      score: null,
      practiceAnswers: null,
      practiceScore: null,
      marks: existing?.marks || [],
      mastered: false,
      checked: [],
      attempts: existing?.attempts || 0,
    };
    commit(upsertLesson(stateRef.current, placeholder));

    try {
      const fresh = stateRef.current;
      const live = fresh.bookings.find((item) => item.id === bookingId);
      if (!live || live.status !== "Completed") return;
      const lesson = await analyzeClass(fresh, live);
      const latest = stateRef.current;
      if (!latest.bookings.some((item) => item.id === bookingId && item.status === "Completed")) return;
      commit(
        upsertLesson(latest, {
          ...placeholder,
          status: "ready",
          error: "",
          recap: lesson.recap,
          keyPoints: lesson.keyPoints,
          quiz: lesson.quiz,
          practice: lesson.practice,
        }),
      );
    } catch (error) {
      commit(
        upsertLesson(stateRef.current, {
          ...placeholder,
          status: "failed",
          error: error.message || "Could not analyze this class.",
        }),
      );
    } finally {
      lessonRequests.current.delete(bookingId);
    }
  }

  const api = useMemo(() => {
    const activeMember = state.members.find((member) => member.id === state.activeMemberId);
    const ledger = state.wallets[state.activeMemberId]?.ledger ?? [];
    return {
      state,
      now,
      activeMember,
      ledger,
      balance: ledgerBalance(ledger),
      totals: ledgerTotals(ledger),
      activeBookingCount: activeBookingsFor(state.bookings, state.activeMemberId).length,
      balanceOf(memberId) {
        return ledgerBalance(state.wallets[memberId]?.ledger ?? []);
      },
      switchMember(memberId) {
        if (!state.members.some((member) => member.id === memberId)) return;
        commit({ ...stateRef.current, activeMemberId: memberId });
      },
      resetDemo() {
        commit(createSeed());
      },
      book(offerId, slotId) {
        const result = applyBooking(stateRef.current, { offerId, slotId, now: new Date() });
        if (result.ok) commit(result.state);
        return result;
      },
      cancel(bookingId) {
        const result = applyCancel(stateRef.current, bookingId, new Date());
        if (result.ok) commit(result.state);
        return result;
      },
      complete(bookingId) {
        const result = applyComplete(stateRef.current, bookingId, new Date());
        if (result.ok) {
          commit(result.state);
          void requestLesson(bookingId);
        }
        return result;
      },
      addClassNote(bookingId, text, meta = {}) {
        const kind = meta.kind === "material" ? "material" : "chat";
        const noteText = String(text || "").trim();
        if (!noteText) return { ok: false, error: kind === "material" ? "Add notes before uploading." : "Write something about the class first." };
        const current = stateRef.current;
        const booking = current.bookings.find((item) => item.id === bookingId);
        if (!booking || booking.status === "Cancelled") {
          return { ok: false, error: "This class is not open for notes." };
        }
        const memberId = current.activeMemberId;
        if (kind === "material" && booking.mentorId !== memberId) {
          return { ok: false, error: "Only the mentor can upload topic notes." };
        }
        if (booking.learnerId !== memberId && booking.mentorId !== memberId) {
          return { ok: false, error: "Only the learner and mentor can write in this class." };
        }
        const note = {
          id: `${bookingId}-${Date.now()}`,
          authorId: memberId,
          text: noteText.slice(0, kind === "material" ? 6000 : 400),
          at: new Date().toISOString(),
          kind,
          source: meta.source === "aura" || meta.source === "file" ? meta.source : "typed",
        };
        commit({
          ...current,
          bookings: current.bookings.map((item) =>
            item.id !== bookingId ? item : { ...item, notes: [...(item.notes || []), note] },
          ),
        });
        return { ok: true };
      },
      async generateTopicNotes(bookingId) {
        const current = stateRef.current;
        const booking = current.bookings.find((item) => item.id === bookingId);
        if (!booking || booking.status === "Cancelled") {
          return { ok: false, error: "This class is not open for notes." };
        }
        if (booking.mentorId !== current.activeMemberId) {
          return { ok: false, error: "Only the mentor can generate topic notes." };
        }
        try {
          const text = await generateMentorNotes(current, booking);
          const latest = stateRef.current;
          const live = latest.bookings.find((item) => item.id === bookingId);
          if (!live || live.mentorId !== latest.activeMemberId) {
            return { ok: false, error: "Only the mentor can generate topic notes." };
          }
          const note = {
            id: `${bookingId}-aura-${Date.now()}`,
            authorId: live.mentorId,
            text,
            at: new Date().toISOString(),
            kind: "material",
            source: "aura",
          };
          commit({
            ...latest,
            bookings: latest.bookings.map((item) =>
              item.id !== bookingId ? item : { ...item, notes: [...(item.notes || []), note] },
            ),
          });
          return { ok: true };
        } catch (error) {
          return { ok: false, error: error.message || "Aura could not write notes for this topic." };
        }
      },
      ensureLesson(bookingId) {
        return requestLesson(bookingId);
      },
      submitQuiz(bookingId, answers, mode = "quiz") {
        const current = stateRef.current;
        const lesson = (current.lessons || []).find((item) => item.bookingId === bookingId);
        const bank = mode === "practice" ? lesson?.practice : lesson?.quiz;
        if (!lesson || lesson.status !== "ready" || lesson.learnerId !== current.activeMemberId || !bank?.length) {
          return { ok: false, error: "This quiz is not ready." };
        }
        if (!Array.isArray(answers) || answers.length !== bank.length || answers.some((choice) => !Number.isInteger(choice))) {
          return { ok: false, error: "Answer every question." };
        }
        const score = answers.reduce((sum, choice, index) => sum + (choice === bank[index].answerIndex ? 1 : 0), 0);
        const mark = {
          mode: mode === "practice" ? "practice" : "quiz",
          score,
          total: bank.length,
          percent: Math.round((score / bank.length) * 100),
          at: new Date().toISOString(),
          topic: lesson.skillTitle,
        };
        const marks = [...(lesson.marks || []), mark];
        if (mode === "practice") {
          commit(upsertLesson(current, { ...lesson, practiceAnswers: answers, practiceScore: score, marks }));
          return { ok: true, score, total: bank.length, mastered: Boolean(lesson.mastered) };
        }
        const mastered = lesson.mastered || score / bank.length >= 0.75;
        commit(
          upsertLesson(current, {
            ...lesson,
            answers,
            score,
            mastered,
            marks,
            attempts: (lesson.attempts || 0) + 1,
          }),
        );
        return { ok: true, score, total: bank.length, mastered };
      },
      togglePoint(bookingId, index) {
        const current = stateRef.current;
        const lesson = (current.lessons || []).find((item) => item.bookingId === bookingId);
        if (!lesson || lesson.learnerId !== current.activeMemberId) return;
        const checked = new Set(lesson.checked || []);
        if (checked.has(index)) checked.delete(index);
        else checked.add(index);
        commit(upsertLesson(current, { ...lesson, checked: [...checked] }));
      },
      rate(bookingId, stars) {
        const result = applyRate(stateRef.current, bookingId, stars);
        if (result.ok) commit(result.state);
        return result;
      },
      createOffer(form) {
        const result = applyCreateOffer(stateRef.current, form, new Date());
        if (result.ok) commit(result.state);
        return result;
      },
      deleteOffer(offerId) {
        const result = applyDeleteOffer(stateRef.current, offerId, new Date());
        if (result.ok) commit(result.state);
        return result;
      },
      updateOffer(offerId, form) {
        const result = applyUpdateOffer(stateRef.current, offerId, form, new Date());
        if (result.ok) commit(result.state);
        return result;
      },
    };
  }, [state, now]);

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within StoreProvider");
  return context;
}
