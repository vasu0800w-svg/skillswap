import { useEffect, useRef, useState } from "react";
import { CATEGORIES, LEVELS, countOpenSlots } from "../lib/logic.js";
import { formatCredits, formatWhen } from "../lib/format.js";
import { useStore } from "../context/Store.jsx";
import { StatusBadge } from "./ui.jsx";
import ClassThread from "./ClassThread.jsx";
import { DeleteOfferDialog, bookedSessionsFor } from "./MyOffers.jsx";

const EMPTY_FORM = {
  title: "",
  category: "Programming",
  level: "Beginner",
  duration: "60",
  cost: "3",
  slotDate: "",
  slotTime: "",
  slots: [],
};

function todayValue() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function formFromOffer(offer) {
  const now = Date.now();
  return {
    title: offer.title,
    category: offer.category,
    level: offer.level,
    duration: String(offer.duration),
    cost: String(offer.cost),
    slotDate: "",
    slotTime: "",
    slots: offer.slots
      .filter((slot) => slot.isBooked || new Date(slot.dateTime).getTime() > now)
      .map((slot) => ({ id: slot.id, dateTime: slot.dateTime, isBooked: Boolean(slot.isBooked) })),
  };
}

function OfferMenu({ offer, onEdit }) {
  const { state, deleteOffer } = useStore();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const rootRef = useRef(null);
  const bookedCount = bookedSessionsFor(state.bookings, offer.id);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative shrink-0" ref={rootRef}>
      <button
        type="button"
        className="grid h-9 w-9 place-items-center rounded-full text-stone-500 hover:bg-stone-100"
        aria-label={`Actions for ${offer.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="1.6" />
          <circle cx="12" cy="12" r="1.6" />
          <circle cx="12" cy="19" r="1.6" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-10 z-20 w-36 overflow-hidden rounded-xl bg-white py-1 text-sm shadow-2xl ring-1 ring-stone-200">
          <button
            type="button"
            role="menuitem"
            className="block w-full px-3 py-2 text-left font-semibold hover:bg-stone-50"
            onClick={() => {
              setOpen(false);
              onEdit(offer);
            }}
          >
            Edit
          </button>
          <button
            type="button"
            role="menuitem"
            className="block w-full px-3 py-2 text-left font-semibold text-red-700 hover:bg-red-50"
            onClick={() => {
              setOpen(false);
              setConfirm(true);
            }}
          >
            Delete
          </button>
        </div>
      )}
      {confirm && (
        <DeleteOfferDialog
          offer={offer}
          bookedCount={bookedCount}
          onClose={() => setConfirm(false)}
          onConfirm={() => {
            const result = deleteOffer(offer.id);
            if (result.ok) setConfirm(false);
            return result;
          }}
        />
      )}
    </div>
  );
}

export default function MentorDesk({ onViewMarket }) {
  const { state, now, activeMember, createOffer, updateOffer, complete } = useStore();
  const [screen, setScreen] = useState("list");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const offers = state.offers.filter((offer) => offer.mentorId === activeMember.id);
  const incoming = state.bookings
    .filter((booking) => booking.mentorId === activeMember.id)
    .slice()
    .sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));

  useEffect(() => {
    setScreen("list");
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setBanner("");
  }, [activeMember.id]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const backToList = () => {
    setScreen("list");
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
  };

  const startCreate = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setError("");
    setScreen("form");
  };

  const startEdit = (offer) => {
    setForm(formFromOffer(offer));
    setEditingId(offer.id);
    setError("");
    setScreen("form");
  };

  const addSlot = () => {
    if (!form.slotDate || !form.slotTime) {
      setError("Error: Choose a date and time before adding a slot.");
      return;
    }
    const dateTime = new Date(`${form.slotDate}T${form.slotTime}`);
    if (Number.isNaN(dateTime.getTime()) || dateTime.getTime() <= Date.now()) {
      setError("Error: Time slots must be in the future.");
      return;
    }
    if (form.slots.some((slot) => new Date(slot.dateTime).getTime() === dateTime.getTime())) {
      setError("Error: Time slots must be unique.");
      return;
    }
    setForm((current) => ({
      ...current,
      slots: [...current.slots, { dateTime: dateTime.toISOString(), isBooked: false }],
      slotDate: "",
      slotTime: "",
    }));
    setError("");
  };

  const submit = (event) => {
    event.preventDefault();
    const payload = {
      title: form.title,
      category: form.category,
      level: form.level,
      duration: Number(form.duration),
      cost: form.cost === "" ? "" : Number(form.cost),
      slots: form.slots,
    };
    const result = editingId ? updateOffer(editingId, payload) : createOffer(payload);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setBanner(editingId ? "Your skill was updated." : "Your skill offer is live in the marketplace.");
    backToList();
  };

  if (screen === "form") {
    return (
      <section>
        <button type="button" className="text-sm font-semibold text-brand" onClick={backToList}>
          Back to Mentor Desk
        </button>
        <h1 className="mt-3 font-display text-4xl text-ink">{editingId ? "Edit skill" : "Create new skill"}</h1>
        <p className="mt-2 max-w-2xl text-sm text-stone-600">
          {editingId
            ? "Update the listing. A time that already has a booking stays on the offer."
            : "Add a title, a credit cost, and at least one future time slot."}
        </p>

        <form onSubmit={submit} className="mt-5 max-w-3xl rounded-3xl border border-stone-200/80 bg-white p-5 shadow-card">
          <div className="grid gap-3">
            <label className="text-sm font-medium">
              Title
              <input
                className="field mt-1.5"
                value={form.title}
                maxLength={80}
                onChange={(event) => update("title", event.target.value)}
                placeholder="What will you teach?"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Category
                <select className="field mt-1.5" value={form.category} onChange={(event) => update("category", event.target.value)}>
                  {CATEGORIES.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Level
                <select className="field mt-1.5" value={form.level} onChange={(event) => update("level", event.target.value)}>
                  {LEVELS.map((level) => (
                    <option key={level}>{level}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Duration
                <select className="field mt-1.5" value={form.duration} onChange={(event) => update("duration", event.target.value)}>
                  <option value="30">30 min</option>
                  <option value="60">60 min</option>
                </select>
              </label>
              <label className="text-sm font-medium">
                Credit Cost (1 to 5)
                <input
                  className="field mt-1.5"
                  type="number"
                  min="1"
                  max="5"
                  step="1"
                  value={form.cost}
                  onChange={(event) => update("cost", event.target.value)}
                />
              </label>
            </div>

            <fieldset className="rounded-2xl border border-stone-200 p-3">
              <legend className="px-1 text-sm font-semibold">Time slots</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <input
                  className="field"
                  type="date"
                  value={form.slotDate}
                  min={todayValue()}
                  onChange={(event) => update("slotDate", event.target.value)}
                  aria-label="Slot date"
                />
                <input
                  className="field"
                  type="time"
                  value={form.slotTime}
                  onChange={(event) => update("slotTime", event.target.value)}
                  aria-label="Slot time"
                />
                <button type="button" className="btn-secondary" onClick={addSlot}>
                  Add slot
                </button>
              </div>
              {form.slots.length === 0 ? (
                <p className="mt-3 text-xs text-stone-500">An offer needs at least one future slot.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {form.slots.map((slot, index) => (
                    <li key={slot.id || slot.dateTime} className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2 text-sm">
                      <span>{formatWhen(slot.dateTime)}</span>
                      {slot.isBooked ? (
                        <span className="text-xs font-semibold text-stone-500">Booked</span>
                      ) : (
                        <button
                          type="button"
                          className="text-xs font-semibold text-red-700"
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              slots: current.slots.filter((_, slotIndex) => slotIndex !== index),
                            }))
                          }
                        >
                          Remove
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" className="btn-primary">
              {editingId ? "Save changes" : "Publish skill"}
            </button>
            <button type="button" className="btn-secondary" onClick={backToList}>
              Cancel
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Module E</p>
          <h1 className="mt-1 font-display text-4xl text-ink">Mentor Desk</h1>
          <p className="mt-2 max-w-2xl text-sm text-stone-600">
            Your listed skills, incoming sessions, and the place to publish something new.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={startCreate}>
          Create new skill
        </button>
      </div>

      {banner && (
        <p className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {banner}
          {!banner.startsWith("Marked") && (
            <button type="button" className="ml-2 font-semibold underline" onClick={onViewMarket}>
              View in Marketplace
            </button>
          )}
        </p>
      )}

      <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-card">
        <h2 className="font-display text-2xl">Your skills</h2>
        <p className="mt-1 text-sm text-stone-500">Open the menu on a skill to edit or delete it.</p>
        {offers.length === 0 ? (
          <p className="mt-6 text-sm text-stone-500">You have no live offers yet. Create one to list it in the marketplace.</p>
        ) : (
          <ul className="mt-4 divide-y divide-stone-100">
            {offers.map((offer) => {
              const booked = bookedSessionsFor(state.bookings, offer.id);
              const open = countOpenSlots(offer, now);
              return (
                <li key={offer.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-semibold">{offer.title}</p>
                    <p className="mt-1 text-xs text-stone-500">
                      {offer.category} · {offer.level} · {formatCredits(offer.cost)} · {offer.duration} min · {open} open
                      {booked > 0 ? ` · ${booked} booked` : ""}
                    </p>
                  </div>
                  <OfferMenu offer={offer} onEdit={startEdit} />
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-5 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-card">
        <h2 className="font-display text-2xl">My Incoming Bookings</h2>
        <p className="mt-1 text-sm text-stone-500">Sorted by session start time.</p>

        {incoming.length === 0 ? (
          <p className="mt-8 text-center text-sm text-stone-500">No incoming bookings yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {incoming.map((booking) => {
              const started = now.getTime() >= new Date(booking.dateTime).getTime();
              const canComplete = booking.status === "Booked" && started;
              return (
                <li key={booking.id} className="rounded-2xl border border-stone-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">{booking.learnerName}</p>
                      <p className="text-sm text-stone-600">{booking.skillTitle}</p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Date & Time</dt>
                      <dd className="mt-1">{formatWhen(booking.dateTime)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Credits</dt>
                      <dd className="mt-1">{formatCredits(booking.cost)}</dd>
                    </div>
                  </dl>
                  <ClassThread booking={booking} />
                  {booking.status === "Booked" && (
                    <div className="mt-3">
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={!canComplete}
                        onClick={() => {
                          const result = complete(booking.id);
                          if (result.ok) {
                            setBanner(
                              `Marked complete. ${formatCredits(booking.cost)} added to your wallet. A quiz is being prepared for the learner.`,
                            );
                          }
                        }}
                      >
                        Mark Completed
                      </button>
                      {!started && <p className="mt-2 text-xs text-stone-500">Available after session start</p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
