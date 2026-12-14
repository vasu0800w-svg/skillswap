import { useEffect, useState } from "react";
import { refundAmount } from "../lib/logic.js";
import { formatCredits, formatWhen, nameOf } from "../lib/format.js";
import { useStore } from "../context/Store.jsx";
import { Modal, StarIcon, StatusBadge, cx } from "./ui.jsx";
import ClassThread from "./ClassThread.jsx";

function RatingPicker({ onRate }) {
  const [hover, setHover] = useState(0);
  return (
    <div>
      <p className="text-sm font-semibold">Leave a Rating (1-5 stars)</p>
      <div
        className="mt-2 flex gap-1"
        role="group"
        aria-label="Leave a Rating (1-5 stars)"
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            type="button"
            className="rounded-lg p-1 hover:bg-amber-50"
            aria-label={`${score} star${score === 1 ? "" : "s"}`}
            onMouseEnter={() => setHover(score)}
            onFocus={() => setHover(score)}
            onClick={() => onRate(score)}
          >
            <StarIcon filled={score <= hover} />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Sessions({ onOpenLearning }) {
  const { state, now, activeMember, cancel, rate } = useStore();
  const [pendingCancel, setPendingCancel] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setNotice("");
    setPendingCancel(null);
  }, [activeMember.id]);

  const mine = state.bookings
    .filter((booking) => booking.learnerId === activeMember.id)
    .slice()
    .sort((a, b) => {
      const rank = { Booked: 0, Completed: 1, Cancelled: 2 };
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return new Date(a.dateTime) - new Date(b.dateTime);
    });

  const confirmCancel = () => {
    if (!pendingCancel) return;
    const result = cancel(pendingCancel.id);
    if (result.ok) {
      setNotice(
        result.refund === pendingCancel.cost
          ? `Session cancelled. Full refund of ${formatCredits(result.refund)} returned.`
          : `Session cancelled. 50% refund of ${formatCredits(result.refund)} returned.`,
      );
    }
    setPendingCancel(null);
  };

  const refundPreview = pendingCancel ? refundAmount(pendingCancel.cost, pendingCancel.dateTime, now) : 0;
  const fullRefund = pendingCancel
    ? new Date(pendingCancel.dateTime).getTime() - now.getTime() >= 2 * 60 * 60 * 1000
    : false;

  return (
    <section>
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Module D</p>
        <h1 className="mt-1 font-display text-4xl text-ink">My Sessions</h1>
        <p className="mt-2 max-w-2xl text-sm text-stone-600">
          Cancel a booked session for a full refund at least 2 hours before it starts. Inside that window the refund is
          half the cost, rounded down. Rate a session once, after your mentor marks it completed.
        </p>
      </div>

      {notice && (
        <p className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </p>
      )}

      {mine.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white/70 px-6 py-14 text-center">
          <p className="font-display text-2xl">No sessions yet</p>
          <p className="mt-2 text-sm text-stone-500">Book a skill from the marketplace and it will land here.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {mine.map((booking) => {
            const mentor = nameOf(state.members, booking.mentorId);
            return (
              <li key={booking.id} className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-card sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-semibold text-brand">#{booking.id}</p>
                    <h2 className="mt-1 text-lg font-semibold">{booking.skillTitle}</h2>
                    <p className="mt-1 text-sm text-stone-600">Mentor: {mentor}</p>
                  </div>
                  <StatusBadge status={booking.status} />
                </div>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Date & Time</dt>
                    <dd className="mt-1 font-medium">{formatWhen(booking.dateTime)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Cost</dt>
                    <dd className="mt-1 font-medium">{formatCredits(booking.cost)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Duration</dt>
                    <dd className="mt-1 font-medium">{booking.duration} min</dd>
                  </div>
                </dl>

                <ClassThread booking={booking} />

                {booking.status === "Booked" && (
                  <button type="button" className="btn-secondary mt-4" onClick={() => setPendingCancel(booking)}>
                    Cancel session
                  </button>
                )}

                {booking.status === "Completed" && (
                  <button type="button" className="btn-secondary mt-4" onClick={onOpenLearning}>
                    Open lesson and quiz
                  </button>
                )}

                {booking.status === "Completed" && (
                  <div className="mt-4 border-t border-stone-100 pt-4">
                    {booking.rated ? (
                      <div>
                        <p className="text-sm font-semibold text-ink">Rated: {booking.rating}★</p>
                        <div className="mt-2 flex gap-1" aria-hidden="true">
                          {Array.from({ length: 5 }, (_, index) => (
                            <button key={index} type="button" disabled className="cursor-not-allowed rounded-lg p-1">
                              <StarIcon filled={index < booking.rating} />
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <RatingPicker
                        onRate={(score) => {
                          const result = rate(booking.id, score);
                          if (result.ok) setNotice(`Rated ${booking.skillTitle} ${score}★.`);
                        }}
                      />
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {pendingCancel && (
        <Modal title="Cancel this session?" onClose={() => setPendingCancel(null)}>
          <p className="text-sm leading-relaxed text-stone-600">
            {pendingCancel.skillTitle} · {formatWhen(pendingCancel.dateTime)}
          </p>
          <p className={cx("mt-3 rounded-2xl px-4 py-3 text-sm font-medium", fullRefund ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900")}>
            {fullRefund
              ? `This session starts in 2 or more hours, so you receive a full refund of ${formatCredits(refundPreview)}.`
              : `This session starts in under 2 hours, so you receive a 50% refund of ${formatCredits(refundPreview)}, rounded down.`}
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setPendingCancel(null)}>
              Keep booking
            </button>
            <button type="button" className="btn-danger" onClick={confirmCancel}>
              Confirm cancellation
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
