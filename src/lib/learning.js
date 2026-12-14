import { CATEGORIES, LEVELS } from "./logic.js";

const SORTS = ["cost-asc", "cost-desc", "rating-desc", "duration"];

export function upsertLesson(state, lesson) {
  const lessons = state.lessons || [];
  const exists = lessons.some((item) => item.bookingId === lesson.bookingId);
  return {
    ...state,
    lessons: exists
      ? lessons.map((item) => (item.bookingId === lesson.bookingId ? { ...item, ...lesson } : item))
      : [...lessons, lesson],
  };
}

export function topicStage(booking, lesson, now = new Date()) {
  if (booking.status === "Booked") {
    const started = now.getTime() >= new Date(booking.dateTime).getTime();
    return started
      ? { percent: 35, label: "Waiting for your mentor to finish the class" }
      : { percent: 20, label: "Class booked" };
  }
  if (!lesson || lesson.status === "analyzing") {
    return { percent: 50, label: "Reading the class" };
  }
  if (lesson.status === "failed") {
    return { percent: 50, label: "Quiz needs a retry" };
  }
  if (lesson.score == null) {
    return { percent: 70, label: "Quiz ready" };
  }
  if (lesson.mastered) {
    return { percent: 100, label: "Mastered" };
  }
  return { percent: 80, label: "Review, then retake the quiz" };
}

function parseQuestions(rawQuestions, prefix, minimum) {
  const questions = Array.isArray(rawQuestions)
    ? rawQuestions.slice(0, 4).flatMap((question, index) => {
        const prompt = String(question?.prompt || "").trim();
        const choices = Array.isArray(question?.choices)
          ? question.choices.map((choice) => String(choice).trim()).filter(Boolean).slice(0, 4)
          : [];
        const answerIndex = Number(question?.answerIndex);
        if (!prompt || choices.length !== 4) return [];
        if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 3) return [];
        return [
          {
            id: `${prefix}${index + 1}`,
            prompt,
            choices,
            answerIndex,
            explanation: String(question?.explanation || "").trim(),
          },
        ];
      })
    : [];
  if (questions.length < minimum) return [];
  return questions;
}

export function parseLesson(raw) {
  const recap = String(raw?.recap || "").trim();
  const keyPoints = Array.isArray(raw?.keyPoints)
    ? raw.keyPoints.map((point) => String(point).trim()).filter(Boolean).slice(0, 5)
    : [];
  const quiz = parseQuestions(raw?.quiz, "q", 4);
  const practice = parseQuestions(raw?.practice, "p", 3);

  if (!recap || keyPoints.length < 3 || quiz.length < 4 || practice.length < 3) {
    throw new Error("The lesson came back incomplete. Try again.");
  }
  return { recap, keyPoints, quiz, practice };
}

export function parseAssistant(raw, offers) {
  const reply = String(raw?.reply || "").trim();
  const known = new Set(offers.map((offer) => offer.id));
  const offerIds = Array.isArray(raw?.offerIds)
    ? raw.offerIds.map((id) => String(id)).filter((id) => known.has(id)).slice(0, 3)
    : [];
  const category = ["All", ...CATEGORIES].includes(raw?.category) ? raw.category : "All";
  const level = ["All", ...LEVELS].includes(raw?.level) ? raw.level : "All";
  const sort = SORTS.includes(raw?.sort) ? raw.sort : "rating-desc";
  const query = String(raw?.query || "").trim().slice(0, 80);
  const apply = Boolean(raw?.applyFilters) || offerIds.length > 0;
  const openOfferId = raw?.openOffer && offerIds[0] ? offerIds[0] : null;
  return {
    reply: reply || "Tell me a topic, and I’ll find a teacher from the marketplace.",
    apply,
    query,
    category,
    level,
    sort,
    offerIds,
    openOfferId,
  };
}
