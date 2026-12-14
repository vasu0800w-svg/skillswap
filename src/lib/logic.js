export const STARTING_BALANCE = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const STORAGE_KEY = "SKILLSWAP_STATE";
export const STATE_VERSION = 1;

export const CATEGORIES = ["Programming", "Design", "Languages", "Music", "Academics"];
export const LEVELS = ["Beginner", "Intermediate", "Advanced"];

export function sumAmounts(ledger = []) {
  return ledger.reduce((sum, entry) => sum + entry.amount, 0);
}

/** Current balance is always 10 + the signed sum of every ledger row. */
export function ledgerBalance(ledger = []) {
  return STARTING_BALANCE + sumAmounts(ledger);
}

export function ledgerTotals(ledger = []) {
  let earned = 0;
  let refunded = 0;
  let booked = 0;
  for (const entry of ledger) {
    if (entry.type === "Earning") earned += entry.amount;
    else if (entry.type === "Refund") refunded += entry.amount;
    else if (entry.type === "Booking") booked += Math.abs(entry.amount);
  }
  return { earned, spent: Math.max(0, booked - refunded) };
}

export function countOpenSlots(offer, now = new Date()) {
  const time = now.getTime();
  return offer.slots.filter(
    (slot) => !slot.isBooked && new Date(slot.dateTime).getTime() > time,
  ).length;
}

export function rangesOverlap(startA, durationA, startB, durationB) {
  const a1 = new Date(startA).getTime();
  const a2 = a1 + durationA * 60 * 1000;
  const b1 = new Date(startB).getTime();
  const b2 = b1 + durationB * 60 * 1000;
  return a1 < b2 && b1 < a2;
}

export function activeBookingsFor(bookings, memberId) {
  return bookings.filter((booking) => booking.learnerId === memberId && booking.status === "Booked");
}

export function refundAmount(cost, startIso, now = new Date()) {
  const leadMs = new Date(startIso).getTime() - now.getTime();
  if (leadMs >= 2 * 60 * 60 * 1000) return cost;
  return Math.floor(cost * 0.5);
}

function makeBookingId(bookings) {
  const used = new Set(bookings.map((booking) => booking.id));
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const id = `SW-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!used.has(id)) return id;
  }
  return `SW-${String(Date.now()).slice(-4)}`;
}

/**
 * The five booking blocks, in order. The first failure is the only message returned.
 */
export function validateBooking({ memberId, ledger, mentorId, cost, duration, slot, bookings, now }) {
  const balance = ledgerBalance(ledger);
  if (balance < cost) {
    return `Error: Insufficient credits. This session costs ${cost} credits, but you only have ${balance}.`;
  }

  const start = new Date(slot.dateTime).getTime();
  if (slot.isBooked || Number.isNaN(start) || start <= now.getTime()) {
    return "Error: This slot is no longer available or is in the past.";
  }

  const active = activeBookingsFor(bookings, memberId);
  if (active.length >= MAX_ACTIVE_BOOKINGS) {
    return "Error: Maximum booking limit reached. You can only have up to 3 active bookings at a time.";
  }

  const overlaps = active.some((booking) =>
    rangesOverlap(booking.dateTime, booking.duration, slot.dateTime, duration),
  );
  if (overlaps) {
    return "Error: You already have another session booked at this overlapping time.";
  }

  if (memberId === mentorId) {
    return "Error: You cannot book your own session.";
  }

  return null;
}

export function applyBooking(state, { offerId, slotId, now = new Date() }) {
  const memberId = state.activeMemberId;
  const wallet = state.wallets[memberId];
  const member = state.members.find((item) => item.id === memberId);
  const offer = state.offers.find((item) => item.id === offerId);
  const slot = offer?.slots.find((item) => item.id === slotId);

  if (!offer || !slot || !wallet || !member) {
    return {
      ok: false,
      error: "Error: This slot is no longer available or is in the past.",
      state,
    };
  }

  const error = validateBooking({
    memberId,
    ledger: wallet.ledger,
    mentorId: offer.mentorId,
    cost: offer.cost,
    duration: offer.duration,
    slot,
    bookings: state.bookings,
    now,
  });
  if (error) return { ok: false, error, state };

  const bookingId = makeBookingId(state.bookings);
  const booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId: memberId,
    learnerName: member.name,
    mentorId: offer.mentorId,
    skillTitle: offer.title,
    dateTime: slot.dateTime,
    duration: offer.duration,
    cost: offer.cost,
    status: "Booked",
    rated: false,
    rating: null,
  };

  const entry = {
    id: `led-${bookingId}`,
    dateTime: now.toISOString(),
    activity: `Booking for ${offer.title}`,
    type: "Booking",
    amount: -offer.cost,
    status: "Pending",
    bookingId,
  };

  return {
    ok: true,
    bookingId,
    state: {
      ...state,
      offers: state.offers.map((item) =>
        item.id !== offer.id
          ? item
          : {
              ...item,
              slots: item.slots.map((itemSlot) =>
                itemSlot.id !== slot.id
                  ? itemSlot
                  : { ...itemSlot, isBooked: true, bookedBy: memberId },
              ),
            },
      ),
      wallets: {
        ...state.wallets,
        [memberId]: { ledger: [...wallet.ledger, entry] },
      },
      bookings: [...state.bookings, booking],
    },
  };
}

export function applyCancel(state, bookingId, now = new Date()) {
  const booking = state.bookings.find((item) => item.id === bookingId);
  if (!booking || booking.learnerId !== state.activeMemberId) {
    return { ok: false, error: "Error: You can only cancel your own sessions.", state };
  }
  if (booking.status !== "Booked") {
    return { ok: false, error: "Error: Only booked sessions can be cancelled.", state };
  }

  const refund = refundAmount(booking.cost, booking.dateTime, now);
  const wallet = state.wallets[booking.learnerId];
  const refundEntry = {
    id: `led-refund-${booking.id}-${now.getTime()}`,
    dateTime: now.toISOString(),
    activity: `Refund for ${booking.skillTitle}`,
    type: "Refund",
    amount: refund,
    status: "Completed",
    bookingId: booking.id,
  };

  return {
    ok: true,
    refund,
    state: {
      ...state,
      offers: state.offers.map((offer) =>
        offer.id !== booking.offerId
          ? offer
          : {
              ...offer,
              slots: offer.slots.map((slot) =>
                slot.id !== booking.slotId ? slot : { ...slot, isBooked: false, bookedBy: null },
              ),
            },
      ),
      wallets: {
        ...state.wallets,
        [booking.learnerId]: {
          ledger: wallet.ledger
            .map((entry) =>
              entry.bookingId === booking.id && entry.type === "Booking"
                ? { ...entry, status: "Cancelled" }
                : entry,
            )
            .concat(refundEntry),
        },
      },
      bookings: state.bookings.map((item) =>
        item.id !== booking.id ? item : { ...item, status: "Cancelled" },
      ),
    },
  };
}

export function applyComplete(state, bookingId, now = new Date()) {
  const booking = state.bookings.find((item) => item.id === bookingId);
  if (!booking || booking.mentorId !== state.activeMemberId) {
    return { ok: false, error: "Error: Only the mentor can complete this session.", state };
  }
  if (booking.status === "Cancelled") {
    return { ok: false, error: "Error: Cancelled sessions cannot be completed.", state };
  }
  if (booking.status !== "Booked") {
    return { ok: false, error: "Error: This session is already completed.", state };
  }
  if (now.getTime() < new Date(booking.dateTime).getTime()) {
    return { ok: false, error: "Available after session start", state };
  }

  const alreadyPaid = state.wallets[booking.mentorId].ledger.some(
    (entry) => entry.bookingId === booking.id && entry.type === "Earning",
  );
  if (alreadyPaid) {
    return { ok: false, error: "Error: This session is already completed.", state };
  }

  const earning = {
    id: `led-earn-${booking.id}`,
    dateTime: now.toISOString(),
    activity: `Earning for ${booking.skillTitle}`,
    type: "Earning",
    amount: booking.cost,
    status: "Completed",
    bookingId: booking.id,
  };

  const wallets = { ...state.wallets };
  wallets[booking.mentorId] = {
    ledger: [...wallets[booking.mentorId].ledger, earning],
  };
  if (wallets[booking.learnerId]) {
    wallets[booking.learnerId] = {
      ledger: wallets[booking.learnerId].ledger.map((entry) =>
        entry.bookingId === booking.id && entry.type === "Booking"
          ? { ...entry, status: "Completed" }
          : entry,
      ),
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      wallets,
      bookings: state.bookings.map((item) =>
        item.id !== booking.id ? item : { ...item, status: "Completed" },
      ),
    },
  };
}

export function applyRate(state, bookingId, stars) {
  const score = Number(stars);
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return { ok: false, error: "Error: Rating must be an integer from 1 to 5.", state };
  }

  const booking = state.bookings.find((item) => item.id === bookingId);
  if (!booking || booking.learnerId !== state.activeMemberId) {
    return { ok: false, error: "Error: You can only rate your own sessions.", state };
  }
  if (booking.status !== "Completed") {
    return { ok: false, error: "Error: You can rate a session after it is completed.", state };
  }
  if (booking.rated) {
    return { ok: false, error: "Error: You have already rated this session.", state };
  }

  const offer = state.offers.find((item) => item.id === booking.offerId);
  if (!offer) return { ok: false, error: "Error: This offer is no longer listed.", state };

  const reviewCount = offer.reviewCount + 1;
  const rating = (offer.rating * offer.reviewCount + score) / reviewCount;

  return {
    ok: true,
    state: {
      ...state,
      offers: state.offers.map((item) =>
        item.id !== offer.id ? item : { ...item, rating, reviewCount },
      ),
      bookings: state.bookings.map((item) =>
        item.id !== booking.id ? item : { ...item, rated: true, rating: score },
      ),
    },
  };
}

export function validateNewOffer(form, now = new Date()) {
  const fieldError = offerFieldError(form);
  if (fieldError) return fieldError;

  if (!Array.isArray(form.slots) || form.slots.length === 0) {
    return "Error: Add at least one time slot.";
  }

  const seen = new Set();
  for (const slot of form.slots) {
    const time = new Date(slot.dateTime).getTime();
    if (!slot.dateTime || Number.isNaN(time) || time <= now.getTime()) {
      return "Error: Time slots must be in the future.";
    }
    if (seen.has(time)) return "Error: Time slots must be unique.";
    seen.add(time);
  }

  return null;
}

export function applyCreateOffer(state, form, now = new Date()) {
  const error = validateNewOffer(form, now);
  if (error) return { ok: false, error, state };

  const id = `offer-${now.getTime().toString(36)}-${Math.floor(Math.random() * 1000)}`;
  const offer = {
    id,
    title: form.title.trim(),
    mentorId: state.activeMemberId,
    category: form.category,
    level: form.level,
    duration: Number(form.duration),
    cost: Number(form.cost),
    rating: 0,
    reviewCount: 0,
    slots: form.slots.map((slot, index) => ({
      id: `${id}-s${index}`,
      dateTime: new Date(slot.dateTime).toISOString(),
      isBooked: false,
      bookedBy: null,
    })),
  };

  return { ok: true, offerId: id, state: { ...state, offers: [...state.offers, offer] } };
}

function offerFieldError(form) {
  const title = (form.title || "").trim();
  if (!title || !form.category || !form.level || form.duration == null || form.cost === "" || form.cost == null) {
    return "Error: All fields are required.";
  }
  if (!CATEGORIES.includes(form.category)) return "Error: Choose a valid category.";
  if (!LEVELS.includes(form.level)) return "Error: Choose a valid level.";
  const duration = Number(form.duration);
  if (duration !== 30 && duration !== 60) return "Error: Duration must be 30 or 60 minutes.";
  const cost = Number(form.cost);
  if (!Number.isInteger(cost) || cost < 1 || cost > 5) return "Error: Credit cost must be an integer from 1 to 5.";
  return null;
}

export function applyUpdateOffer(state, offerId, form, now = new Date()) {
  const offer = state.offers.find((item) => item.id === offerId);
  if (!offer || offer.mentorId !== state.activeMemberId) {
    return { ok: false, error: "Error: You can only edit your own offer.", state };
  }

  const fieldError = offerFieldError(form);
  if (fieldError) return { ok: false, error: fieldError, state };
  if (!Array.isArray(form.slots) || form.slots.length === 0) {
    return { ok: false, error: "Error: Add at least one time slot.", state };
  }

  const seen = new Set();
  const nextSlots = [];
  for (const slot of form.slots) {
    const time = new Date(slot.dateTime).getTime();
    if (!slot.dateTime || Number.isNaN(time)) {
      return { ok: false, error: "Error: Time slots must be in the future.", state };
    }
    if (seen.has(time)) return { ok: false, error: "Error: Time slots must be unique.", state };
    seen.add(time);

    if (slot.id) {
      const existing = offer.slots.find((item) => item.id === slot.id);
      if (!existing) return { ok: false, error: "Error: You can only edit your own offer.", state };
      if (existing.isBooked) {
        if (new Date(existing.dateTime).getTime() !== time) {
          return { ok: false, error: "Error: A booked time slot cannot be changed.", state };
        }
        nextSlots.push(existing);
      } else if (time <= now.getTime()) {
        return { ok: false, error: "Error: Time slots must be in the future.", state };
      } else {
        nextSlots.push({ ...existing, dateTime: new Date(slot.dateTime).toISOString() });
      }
    } else if (time <= now.getTime()) {
      return { ok: false, error: "Error: Time slots must be in the future.", state };
    } else {
      nextSlots.push({
        id: `${offer.id}-s${time}`,
        dateTime: new Date(slot.dateTime).toISOString(),
        isBooked: false,
        bookedBy: null,
      });
    }
  }

  const missingBooked = offer.slots.some((slot) => slot.isBooked && !nextSlots.some((item) => item.id === slot.id));
  if (missingBooked) return { ok: false, error: "Error: A booked time slot cannot be removed.", state };

  const updated = {
    ...offer,
    title: form.title.trim(),
    category: form.category,
    level: form.level,
    duration: Number(form.duration),
    cost: Number(form.cost),
    slots: nextSlots,
  };

  return {
    ok: true,
    state: {
      ...state,
      offers: state.offers.map((item) => (item.id === offer.id ? updated : item)),
    },
  };
}

export function applyDeleteOffer(state, offerId, now = new Date()) {
  const offer = state.offers.find((item) => item.id === offerId);
  if (!offer || offer.mentorId !== state.activeMemberId) {
    return { ok: false, error: "Error: You can only delete your own offer.", state };
  }

  const affected = state.bookings.filter((booking) => booking.offerId === offer.id && booking.status === "Booked");
  const affectedIds = new Set(affected.map((booking) => booking.id));
  const wallets = { ...state.wallets };

  for (const booking of affected) {
    const wallet = wallets[booking.learnerId];
    if (!wallet) continue;
    wallets[booking.learnerId] = {
      ledger: wallet.ledger
        .map((entry) =>
          entry.bookingId === booking.id && entry.type === "Booking" ? { ...entry, status: "Cancelled" } : entry,
        )
        .concat({
          id: `led-refund-${booking.id}-delete`,
          dateTime: now.toISOString(),
          activity: `Refund for ${booking.skillTitle}`,
          type: "Refund",
          amount: booking.cost,
          status: "Completed",
          bookingId: booking.id,
        }),
    };
  }

  return {
    ok: true,
    refunded: affected.length,
    state: {
      ...state,
      offers: state.offers.filter((item) => item.id !== offer.id),
      wallets,
      bookings: state.bookings.map((booking) =>
        affectedIds.has(booking.id) ? { ...booking, status: "Cancelled" } : booking,
      ),
    },
  };
}
