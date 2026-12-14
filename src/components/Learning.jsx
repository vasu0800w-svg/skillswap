import { useEffect, useState } from "react";
import { nameOf } from "../lib/format.js";
import { topicStage } from "../lib/learning.js";
import { useStore } from "../context/Store.jsx";
import LearningCharts from "./LearningCharts.jsx";
import { cx } from "./ui.jsx";

function Quiz({ lesson, questions, mode, savedAnswers, savedScore, onSubmit }) {
  const [choices, setChoices] = useState(() => questions.map(() => null));
  const [showResult, setShowResult] = useState(savedScore != null);
  const [error, setError] = useState("");

  const submit = () => {
    if (choices.some((choice) => choice == null)) {
      setError("Answer every question before you submit.");
      return;
    }
    const result = onSubmit(lesson.bookingId, choices, mode);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setShowResult(true);
  };

  const practice = () => {
    setChoices(questions.map(() => null));
    setShowResult(false);
    setError("");
  };

  return (
    <div className="mt-4 space-y-4">
      {questions.map((question, index) => {
        const picked = showResult ? savedAnswers?.[index] : choices[index];
        return (
          <fieldset key={question.id} className="rounded-2xl bg-stone-50 p-3">
            <legend className="px-1 text-sm font-semibold">
              {index + 1}. {question.prompt}
            </legend>
            <div className="mt-2 space-y-1.5">
              {question.choices.map((choice, choiceIndex) => {
                const selected = picked === choiceIndex;
                const correct = showResult && choiceIndex === question.answerIndex;
                const wrong = showResult && selected && choiceIndex !== question.answerIndex;
                return (
                  <label
                    key={choice}
                    className={cx(
                      "flex cursor-pointer items-start gap-2 rounded-xl px-2 py-1.5 text-sm",
                      correct && "bg-emerald-100",
                      wrong && "bg-red-100",
                      !showResult && selected && "bg-white",
                    )}
                  >
                    <input
                      type="radio"
                      className="mt-1"
                      name={`${lesson.bookingId}-${mode}-${question.id}`}
                      checked={selected}
                      disabled={showResult}
                      onChange={() =>
                        setChoices((current) => current.map((value, itemIndex) => (itemIndex === index ? choiceIndex : value)))
                      }
                    />
                    <span>{choice}</span>
                  </label>
                );
              })}
            </div>
            {showResult && question.explanation && (
              <p className="mt-2 text-xs leading-relaxed text-stone-600">{question.explanation}</p>
            )}
          </fieldset>
        );
      })}
      {error && <p className="text-sm font-medium text-red-700">{error}</p>}
      {showResult ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm font-semibold">
            Score {savedScore}/{questions.length}
            {mode === "quiz" && lesson.mastered ? " · Mastered" : ""}
          </p>
          <button type="button" className="btn-secondary" onClick={practice}>
            Try again
          </button>
        </div>
      ) : (
        <button type="button" className="btn-primary" onClick={submit}>
          {mode === "practice" ? "Submit practice" : "Submit quiz"}
        </button>
      )}
    </div>
  );
}

export default function Learning({ onAsk }) {
  const { state, now, activeMember, ensureLesson, submitQuiz, togglePoint } = useStore();
  const [openId, setOpenId] = useState(null);

  const topics = state.bookings
    .filter((booking) => booking.learnerId === activeMember.id && booking.status !== "Cancelled")
    .slice()
    .sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));

  const waitingIds = topics
    .filter((booking) => booking.status === "Completed")
    .filter((booking) => !(state.lessons || []).some((lesson) => lesson.bookingId === booking.id))
    .map((booking) => booking.id)
    .join("|");

  useEffect(() => {
    if (!waitingIds) return;
    for (const id of waitingIds.split("|")) ensureLesson(id);
  }, [waitingIds, ensureLesson]);

  const stages = topics.map((booking) => {
    const lesson = (state.lessons || []).find((item) => item.bookingId === booking.id) || null;
    return { booking, lesson, stage: topicStage(booking, lesson, now) };
  });
  const mastered = stages.filter((item) => item.lesson?.mastered).length;
  const average = stages.filter((item) => item.lesson?.score != null);
  const averageScore = average.length
    ? Math.round(
        (average.reduce((sum, item) => sum + item.lesson.score / item.lesson.quiz.length, 0) / average.length) * 100,
      )
    : null;
  const marks = (state.lessons || [])
    .filter((lesson) => lesson.learnerId === activeMember.id)
    .flatMap((lesson) => lesson.marks || []);

  return (
    <section>
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Your path</p>
        <h1 className="mt-1 font-display text-4xl text-ink">Track your learning</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
          Each class becomes a lesson. After your mentor marks it complete, Aura turns their topic notes into a recap, a quiz,
          and practice questions. Your marks stay on this page.
        </p>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          ["Topics", topics.length],
          ["Mastered", mastered],
          ["Quiz average", averageScore == null ? "—" : `${averageScore}%`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-3xl border border-stone-200/80 bg-white px-4 py-3 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
            <p className="mt-1 font-display text-3xl text-ink">{value}</p>
          </div>
        ))}
      </div>

      <LearningCharts stages={stages} marks={marks} />

      {topics.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white/70 px-6 py-14 text-center">
          <p className="font-display text-2xl">No classes on your path yet</p>
          <p className="mt-2 text-sm text-stone-500">Book a skill, take the class, then come back for the quiz.</p>
          <button type="button" className="btn-primary mt-4" onClick={() => onAsk("What should I learn next?")}>
            Ask what to learn next
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {stages.map(({ booking, lesson, stage }) => {
            const open = openId === booking.id;
            const mentor = nameOf(state.members, booking.mentorId);
            return (
              <li key={booking.id} className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-card sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{booking.skillTitle}</h2>
                    <p className="mt-1 text-sm text-stone-600">Mentor: {mentor}</p>
                  </div>
                  <p className="text-sm font-semibold text-brand">{stage.label}</p>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${stage.percent}%` }} />
                </div>
                <p className="mt-1 text-xs text-stone-500">{stage.percent}% of this topic</p>

                <button
                  type="button"
                  className="btn-secondary mt-4"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : booking.id)}
                >
                  {open ? "Hide lesson" : lesson?.status === "ready" ? "Study and take the quiz" : "View lesson"}
                </button>

                {open && (
                  <div className="mt-4">
                    {booking.status === "Booked" && (
                      <p className="text-sm leading-relaxed text-stone-600">
                        Your recap and quiz appear after the mentor marks this class complete. Add notes in My Sessions so
                        the quiz follows what you actually covered.
                      </p>
                    )}
                    {lesson?.status === "analyzing" && (
                      <p className="text-sm text-stone-600">Reading the class and writing your quiz…</p>
                    )}
                    {lesson?.status === "failed" && (
                      <div>
                        <p className="text-sm text-red-700">{lesson.error || "The quiz could not be prepared."}</p>
                        <button type="button" className="btn-secondary mt-3" onClick={() => ensureLesson(booking.id)}>
                          Try again
                        </button>
                      </div>
                    )}
                    {lesson?.status === "ready" && (
                      <div>
                        <p className="text-sm leading-relaxed text-stone-700">{lesson.recap}</p>
                        <ul className="mt-3 space-y-2">
                          {lesson.keyPoints.map((point, index) => {
                            const checked = (lesson.checked || []).includes(index);
                            return (
                              <li key={point}>
                                <label className="flex items-start gap-2 text-sm">
                                  <input
                                    type="checkbox"
                                    className="mt-1"
                                    checked={checked}
                                    onChange={() => togglePoint(booking.id, index)}
                                  />
                                  <span className={checked ? "text-stone-400 line-through" : ""}>{point}</span>
                                </label>
                              </li>
                            );
                          })}
                        </ul>
                        <h3 className="mt-4 text-sm font-semibold">Quiz</h3>
                        <Quiz
                          key={`${lesson.bookingId}-quiz-${lesson.attempts || 0}`}
                          lesson={lesson}
                          questions={lesson.quiz}
                          mode="quiz"
                          savedAnswers={lesson.answers}
                          savedScore={lesson.score}
                          onSubmit={submitQuiz}
                        />
                        {lesson.practice?.length > 0 && (
                          <>
                            <h3 className="mt-6 text-sm font-semibold">Practice</h3>
                            <Quiz
                              key={`${lesson.bookingId}-practice-${lesson.marks?.length || 0}`}
                              lesson={lesson}
                              questions={lesson.practice}
                              mode="practice"
                              savedAnswers={lesson.practiceAnswers}
                              savedScore={lesson.practiceScore}
                              onSubmit={submitQuiz}
                            />
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
