import { useEffect, useState } from "react";
import { countOpenSlots } from "../lib/logic.js";
import { formatCredits, formatWhen, nameOf } from "../lib/format.js";
import { useStore } from "../context/Store.jsx";
import { cx, Modal } from "./ui.jsx";

export default function BookingModal({ offer, onClose, onViewSessions }) {
  const { state, book } = useStore();
  const [slotId, setSlotId] = useState(null);
  const [error, setError] = useState("");
  const [successId, setSuccessId] = useState("");

  useEffect(() => {
    setSlotId(null);
    setError("");
    setSuccessId("");
  }, [offer.id]);

  const mentor = nameOf(state.members, offer.mentorId);
  const openSlots = offer.slots
    .filter((slot) => !slot.isBooked && new Date(slot.dateTime).getTime() > Date.now())
    .slice()
    .sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));

  const confirm = () => {
    if (!slotId) {
      setError("Choose a time slot to continue.");
      return;
    }
    const result = book(offer.id, slotId);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setSuccessId(result.bookingId);
  };

  return (
    <Modal title={successId ? "Booking confirmed" : offer.title} onClose={onClose} wide>
      {successId ? (
        <div className="text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M5 13.2 9.2 17.5 19 7.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="mt-4 text-sm text-stone-600">Your seat is reserved. Share this booking ID with your mentor.</p>
          <p className="mt-3 font-display text-4xl text-ink" data-testid="booking-id">
            #{successId}
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Back to marketplace
            </button>
            <button type="button" className="btn-primary" onClick={onViewSessions}>
              View My Sessions
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-sm text-stone-600">
            {mentor} · {offer.duration} min · {formatCredits(offer.cost)}
          </p>
          <p className="mt-1 text-xs text-stone-500">{countOpenSlots(offer)} open in the next 7 days</p>

          <div className="mt-4 space-y-2" role="radiogroup" aria-label="Available time slots">
            {openSlots.length === 0 && (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">FULLY BOOKED</p>
            )}
            {openSlots.map((slot) => {
              const selected = slot.id === slotId;
              return (
                <button
                  key={slot.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setSlotId(slot.id);
                    setError("");
                  }}
                  className={cx(
                    "flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition",
                    selected ? "border-brand bg-indigo-50" : "border-stone-200 bg-white hover:border-stone-300",
                  )}
                >
                  <span>
                    <span className="block text-sm font-semibold">{formatWhen(slot.dateTime)}</span>
                    <span className="mt-0.5 block text-xs text-stone-500">{offer.duration} min</span>
                  </span>
                  <span className="text-sm font-semibold text-brand">{formatCredits(offer.cost)}</span>
                </button>
              );
            })}
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="booking-error">
              {error}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={confirm} disabled={!slotId} data-testid="confirm-booking">
              Confirm Booking
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
