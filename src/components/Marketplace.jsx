import { useEffect, useMemo, useRef, useState } from "react";
import { countOpenSlots } from "../lib/logic.js";
import { formatCredits, formatRating, nameOf } from "../lib/format.js";
import { useStore } from "../context/Store.jsx";
import BookingModal from "./BookingModal.jsx";
import { OfferDeleteControl } from "./MyOffers.jsx";
import { Avatar, StarIcon, cx } from "./ui.jsx";

const LEVEL_TONE = {
  Beginner: "bg-emerald-50 text-emerald-800",
  Intermediate: "bg-amber-50 text-amber-800",
  Advanced: "bg-rose-50 text-rose-800",
};

export default function Marketplace({ banner, onGoSessions, focus, query, category, level, sort }) {
  const { state, now, activeMember } = useStore();
  const [selectedId, setSelectedId] = useState(null);
  const scrolledFocus = useRef(null);

  useEffect(() => {
    setSelectedId(null);
  }, [activeMember.id]);

  useEffect(() => {
    if (!focus?.openOfferId) return;
    const offer = state.offers.find((item) => item.id === focus.openOfferId);
    if (offer && offer.mentorId !== activeMember.id) setSelectedId(offer.id);
  }, [focus]);

  const offers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = state.offers.filter((offer) => {
      const mentor = nameOf(state.members, offer.mentorId).toLowerCase();
      const matchesText = !needle || offer.title.toLowerCase().includes(needle) || mentor.includes(needle);
      const matchesCategory = category === "All" || offer.category === category;
      const matchesLevel = level === "All" || offer.level === level;
      return matchesText && matchesCategory && matchesLevel;
    });

    const pinned = focus?.offerIds || [];
    const sorted = filtered.slice().sort((a, b) => {
      const pin = (pinned.includes(a.id) ? 0 : 1) - (pinned.includes(b.id) ? 0 : 1);
      if (pin) return pin;
      if (sort === "cost-asc" && a.cost !== b.cost) return a.cost - b.cost;
      if (sort === "cost-desc" && a.cost !== b.cost) return b.cost - a.cost;
      if (sort === "rating-desc" && a.rating !== b.rating) return b.rating - a.rating;
      if (sort === "duration" && a.duration !== b.duration) return a.duration - b.duration;
      return a.title.localeCompare(b.title);
    });
    return sorted;
  }, [state.offers, state.members, query, category, level, sort, focus]);

  useEffect(() => {
    const firstId = focus?.offerIds?.[0];
    if (!focus?.nonce || !firstId || scrolledFocus.current === focus.nonce) return;
    const card = document.getElementById(`offer-${firstId}`);
    if (!card) return;
    scrolledFocus.current = focus.nonce;
    card.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus, offers]);

  const selected = state.offers.find((offer) => offer.id === selectedId) || null;

  return (
    <section id="marketplace">
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Module A</p>
        <h1 className="mt-1 font-display text-4xl text-ink">Skill Marketplace</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
          Trade an hour of what you know for an hour of what you want. Every member starts with 10 credits.
        </p>
      </div>

      {banner && (
        <p className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {banner}
        </p>
      )}

      <p className="mb-3 text-sm text-stone-500">
        {offers.length} {offers.length === 1 ? "skill" : "skills"}
      </p>

      {offers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white/70 px-6 py-14 text-center">
          <p className="font-display text-2xl">No matching skills</p>
          <p className="mt-2 text-sm text-stone-500">Try another name, category, or difficulty.</p>
        </div>
      ) : (
        <div key={`${query}|${category}|${level}|${sort}`} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {offers.map((offer) => {
            const mentor = state.members.find((member) => member.id === offer.mentorId);
            const mentorName = mentor?.name ?? "Mentor";
            const open = countOpenSlots(offer, now);
            const mine = offer.mentorId === activeMember.id;
            const full = open === 0;
            const ratingLabel = formatRating(offer.rating, offer.reviewCount);
            const picked = focus?.offerIds?.includes(offer.id);
            return (
              <article
                key={offer.id}
                id={`offer-${offer.id}`}
                className={cx(
                  "skill-card rise-in flex flex-col rounded-3xl border border-white/10 bg-white p-4 shadow-card",
                  picked && "ring-2 ring-brand",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-stone-600">
                    {offer.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold">
                    <StarIcon filled={Boolean(ratingLabel)} />
                    {ratingLabel ? (
                      <span>
                        {ratingLabel} <span className="font-medium text-stone-500">({offer.reviewCount})</span>
                      </span>
                    ) : (
                      <span className="font-medium text-stone-500">No reviews yet</span>
                    )}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-semibold leading-snug">{offer.title}</h2>

                <div className="mt-3 flex items-center gap-2">
                  <Avatar name={mentorName} color={mentor?.color} size="sm" />
                  <span className="text-sm font-medium">{mentorName}</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className={cx("rounded-full px-2.5 py-1", LEVEL_TONE[offer.level])}>{offer.level}</span>
                  <span className="rounded-full bg-stone-100 px-2.5 py-1 text-stone-700">{offer.duration} min</span>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-800">{formatCredits(offer.cost)}</span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  {full ? (
                    <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">FULLY BOOKED</span>
                  ) : (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                      {open} Open Slot{open === 1 ? "" : "s"}
                    </span>
                  )}
                  {mine && <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-800">Your Offer</span>}
                </div>

                {mine && (
                  <p className="mt-3 text-xs font-medium text-indigo-800">You cannot book your own offer</p>
                )}

                {mine ? (
                  <OfferDeleteControl offer={offer} className="btn-secondary mt-4 w-full">
                    Delete offer
                  </OfferDeleteControl>
                ) : (
                  <button
                    type="button"
                    className="btn-primary mt-4 w-full"
                    disabled={full}
                    onClick={() => setSelectedId(offer.id)}
                  >
                    {full ? "Fully Booked" : "Book Slot"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {selected && (
        <BookingModal
          offer={selected}
          onClose={() => setSelectedId(null)}
          onViewSessions={() => {
            setSelectedId(null);
            onGoSessions();
          }}
        />
      )}
    </section>
  );
}
