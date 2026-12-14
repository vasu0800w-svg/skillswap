import { useState } from "react";
import { createPortal } from "react-dom";
import { useStore } from "../context/Store.jsx";
import { Modal } from "./ui.jsx";

export function bookedSessionsFor(bookings, offerId) {
  return bookings.filter((booking) => booking.offerId === offerId && booking.status === "Booked").length;
}

export function DeleteOfferDialog({ offer, bookedCount, onClose, onConfirm }) {
  const [error, setError] = useState("");

  return createPortal(
    <Modal title="Delete this offer?" onClose={onClose}>
      <p className="text-sm leading-relaxed text-stone-600">
        {offer.title} will leave the marketplace.
        {bookedCount > 0
          ? ` ${bookedCount} booked session${bookedCount === 1 ? "" : "s"} will be cancelled, and those learners get a full refund.`
          : " Completed sessions stay in history."}
      </p>
      {error && (
        <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onClose}>
          Keep offer
        </button>
        <button
          type="button"
          className="btn-danger"
          onClick={() => {
            const result = onConfirm();
            if (!result.ok) setError(result.error);
          }}
        >
          Delete offer
        </button>
      </div>
    </Modal>,
    document.body,
  );
}

export function OfferDeleteControl({ offer, className, children }) {
  const { state, deleteOffer } = useStore();
  const [open, setOpen] = useState(false);
  const bookedCount = bookedSessionsFor(state.bookings, offer.id);

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && (
        <DeleteOfferDialog
          offer={offer}
          bookedCount={bookedCount}
          onClose={() => setOpen(false)}
          onConfirm={() => {
            const result = deleteOffer(offer.id);
            if (result.ok) setOpen(false);
            return result;
          }}
        />
      )}
    </>
  );
}

export function MyOffers() {
  const { state, activeMember } = useStore();
  const offers = state.offers.filter((offer) => offer.mentorId === activeMember.id);

  return (
    <div className="mt-4 flex min-h-0 flex-1 flex-col rounded-2xl bg-stone-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Your offers</p>
      {offers.length === 0 ? (
        <p className="mt-2 text-xs leading-relaxed text-stone-500">You have no live offers. List one from Mentor Desk.</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {offers.map((offer) => {
            const booked = bookedSessionsFor(state.bookings, offer.id);
            return (
              <li key={offer.id} className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold leading-snug text-ink">{offer.title}</p>
                  <p className="mt-0.5 text-[11px] text-stone-500">
                    {`${offer.cost} ${offer.cost === 1 ? "credit" : "credits"}${booked > 0 ? ` · ${booked} booked` : ""}`}
                  </p>
                </div>
                <OfferDeleteControl offer={offer} className="shrink-0 text-xs font-semibold text-red-700">
                  Delete
                </OfferDeleteControl>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-auto pt-3 text-[11px] leading-relaxed text-stone-400">Only you can remove these listings.</p>
    </div>
  );
}
