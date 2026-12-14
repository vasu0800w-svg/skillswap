import { createSeed } from "../src/data/seed.js";
import {
  STARTING_BALANCE,
  activeBookingsFor,
  applyBooking,
  applyCancel,
  applyComplete,
  applyCreateOffer,
  applyDeleteOffer,
  applyRate,
  applyUpdateOffer,
  countOpenSlots,
  ledgerBalance,
  rangesOverlap,
  refundAmount,
  validateBooking,
} from "../src/lib/logic.js";

let failed = 0;
let passed = 0;

function check(name, condition) {
  if (!condition) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    passed += 1;
    console.log(`ok   ${name}`);
  }
}

function slotById(state, id) {
  for (const offer of state.offers) {
    const slot = offer.slots.find((item) => item.id === id);
    if (slot) return { offer, slot };
  }
  return null;
}

function book(state, slotId, now = new Date()) {
  const found = slotById(state, slotId);
  return applyBooking(state, { offerId: found.offer.id, slotId, now });
}

function balancesHold(state) {
  return state.members.every((member) => {
    const ledger = state.wallets[member.id].ledger;
    const sum = ledger.reduce((total, entry) => total + entry.amount, 0);
    return ledgerBalance(ledger) === STARTING_BALANCE + sum;
  });
}

const seed = createSeed();
check("twelve offers", seed.offers.length >= 12);
check("alex is default", seed.activeMemberId === "alex");
check("empty bookings", seed.bookings.length === 0);
check(
  "everyone starts at 10",
  seed.members.every((member) => ledgerBalance(seed.wallets[member.id].ledger) === 10),
);

const expectedOpen = {
  "Python Basics & Scripting": 4,
  "UI/UX Design Fundamentals": 3,
  "Conversational Spanish": 5,
  "React & State Management": 2,
  "Introduction to Figma": 1,
  "Data Structures in Java": 0,
  "French Pronunciation & Basics": 3,
  "Blues Guitar Basics": 2,
  "Digital Illustration in Procreate": 4,
  "SAT Math Strategy & Prep": 2,
  "Intro to SQL & Databases": 3,
  "Public Speaking & Pitching": 2,
};

for (const [title, count] of Object.entries(expectedOpen)) {
  const offer = seed.offers.find((item) => item.title === title);
  check(`open slots: ${title}`, offer && countOpenSlots(offer) === count);
}

const java = seed.offers.find((item) => item.title === "Data Structures in Java");
check(
  "java slots are booked and future",
  java.slots.length > 0 && java.slots.every((slot) => slot.isBooked && new Date(slot.dateTime) > new Date()),
);

const dayOffsets = new Set();
const today = new Date();
today.setHours(0, 0, 0, 0);
for (const offer of seed.offers) {
  for (const slot of offer.slots) {
    const when = new Date(slot.dateTime);
    check(`student hours ${slot.id}`, [10, 14, 17].includes(when.getHours()));
    const day = new Date(when);
    day.setHours(0, 0, 0, 0);
    dayOffsets.add(Math.round((day - today) / 86400000));
  }
}
check("slots span the next 7 days", [1, 2, 3, 4, 5, 6, 7].every((day) => dayOffsets.has(day)));

const python = seed.offers.find((item) => item.id === "py-basics");
const poor = {
  ...seed,
  wallets: {
    ...seed.wallets,
    alex: {
      ledger: [
        {
          id: "adjust",
          dateTime: new Date().toISOString(),
          activity: "Adjustment",
          type: "Booking",
          amount: -9,
          status: "Completed",
          bookingId: "adjust",
        },
      ],
    },
  },
};
const insufficient = validateBooking({
  memberId: "alex",
  ledger: poor.wallets.alex.ledger,
  mentorId: python.mentorId,
  cost: python.cost,
  duration: python.duration,
  slot: { ...python.slots[0], isBooked: true, dateTime: new Date(Date.now() - 1000).toISOString() },
  bookings: Array.from({ length: 3 }, (_, index) => ({
    learnerId: "alex",
    status: "Booked",
    dateTime: python.slots[0].dateTime,
    duration: 60,
    id: `b${index}`,
  })),
  now: new Date(),
});
check(
  "check 1 wins when every later check would also fail",
  insufficient === "Error: Insufficient credits. This session costs 3 credits, but you only have 1.",
);

const past = validateBooking({
  memberId: "alex",
  ledger: [],
  mentorId: "sarah",
  cost: 3,
  duration: 60,
  slot: { isBooked: false, dateTime: new Date(Date.now() - 60_000).toISOString() },
  bookings: [],
  now: new Date(),
});
check("check 2 past slot", past === "Error: This slot is no longer available or is in the past.");

const taken = validateBooking({
  memberId: "alex",
  ledger: [],
  mentorId: "sarah",
  cost: 3,
  duration: 60,
  slot: { isBooked: true, dateTime: new Date(Date.now() + 86400000).toISOString() },
  bookings: [],
  now: new Date(),
});
check("check 2 booked slot", taken === "Error: This slot is no longer available or is in the past.");

let state = createSeed();
state = book(state, "py-basics-d1-1000").state;
state = book(state, "spanish-d1-1700").state;
state = book(state, "french-d7-1000").state;
check("three active bookings", activeBookingsFor(state.bookings, "alex").length === 3);
const capped = book(state, "sql-d7-1700");
check(
  "check 3 cap before a cheaper affordable slot",
  capped.ok === false &&
    capped.error === "Error: Maximum booking limit reached. You can only have up to 3 active bookings at a time.",
);
check("cap did not spend credits", ledgerBalance(state.wallets.alex.ledger) === 10 - 3 - 2 - 2);

state = createSeed();
state = book(state, "py-basics-d2-1400").state;
const overlap = book(state, "figma-d2-1400");
check(
  "check 4 overlap of 60 and 30 minute windows",
  overlap.ok === false && overlap.error === "Error: You already have another session booked at this overlapping time.",
);
const edgeStart = new Date("2026-06-01T10:00:00");
const edgeNext = new Date("2026-06-01T11:00:00");
check("back-to-back sessions do not overlap", rangesOverlap(edgeStart, 60, edgeNext, 60) === false);
check("contained session overlaps", rangesOverlap(edgeStart, 60, edgeStart, 30) === true);

state = { ...createSeed(), activeMemberId: "sarah" };
const own = book(state, "py-basics-d1-1000");
check("check 5 self booking is last and exact", own.ok === false && own.error === "Error: You cannot book your own session.");

state = createSeed();
const booked = book(state, "react-state-d3-1400");
check("successful booking id", booked.ok && /^SW-\d{4}$/.test(booked.bookingId));
state = booked.state;
check("learner charged 4", ledgerBalance(state.wallets.alex.ledger) === 6);
check("mentor not paid yet", ledgerBalance(state.wallets.jordan.ledger) === 10);
check("slot taken", state.offers.find((offer) => offer.id === "react-state").slots[0].isBooked);
check("ledger activity", state.wallets.alex.ledger[0].activity === "Booking for React & State Management");
check("ledger amount", state.wallets.alex.ledger[0].amount === -4);
check("balance identity after book", balancesHold(state));

const start = new Date(state.bookings[0].dateTime);
const full = applyCancel(state, state.bookings[0].id, new Date(start.getTime() - 2 * 60 * 60 * 1000));
check("exactly 2 hours is a full refund", full.ok && full.refund === 4 && ledgerBalance(full.state.wallets.alex.ledger) === 10);
check("slot reopened", full.state.offers.find((offer) => offer.id === "react-state").slots[0].isBooked === false);
check("booking cancelled", full.state.bookings[0].status === "Cancelled");
check("refund row kept beside the debit", full.state.wallets.alex.ledger.some((entry) => entry.amount === 4 && entry.type === "Refund"));
check("balance identity after full refund", balancesHold(full.state));

state = book(createSeed(), "figma-d2-1400").state;
const partialWhen = new Date(new Date(state.bookings[0].dateTime).getTime() - (2 * 60 * 60 * 1000 - 1));
const partial = applyCancel(state, state.bookings[0].id, partialWhen);
check("under 2 hours floors half of 1 credit to 0", partial.refund === 0 && ledgerBalance(partial.state.wallets.alex.ledger) === 9);

state = book(createSeed(), "py-basics-d1-1000").state;
const half = applyCancel(state, state.bookings[0].id, new Date(new Date(state.bookings[0].dateTime).getTime() - 30 * 60 * 1000));
check("under 2 hours floors half of 3 credits to 1", half.refund === 1 && ledgerBalance(half.state.wallets.alex.ledger) === 8);
check("balance identity after partial refund", balancesHold(half.state));
check("refund helper matches floor", refundAmount(5, new Date(Date.now() + 30 * 60 * 1000).toISOString()) === 2);

state = book(createSeed(), "spanish-d4-1000").state;
const tooSoon = applyComplete({ ...state, activeMemberId: "elena" }, state.bookings[0].id, new Date());
check("complete blocked before start", tooSoon.ok === false);
const done = applyComplete(
  { ...state, activeMemberId: "elena" },
  state.bookings[0].id,
  new Date(new Date(state.bookings[0].dateTime).getTime() + 60 * 1000),
);
check("mentor earns the cost", done.ok && ledgerBalance(done.state.wallets.elena.ledger) === 12);
check("learner stays deducted", ledgerBalance(done.state.wallets.alex.ledger) === 8);
check("session completed", done.state.bookings[0].status === "Completed");
check("balance identity after earning", balancesHold(done.state));
const rated = applyRate({ ...done.state, activeMemberId: "alex" }, done.state.bookings[0].id, 5);
const spanish = rated.state.offers.find((offer) => offer.id === "spanish");
check("rating once updates average", rated.ok && spanish.reviewCount === 10 && Math.abs(spanish.rating - (4.7 * 9 + 5) / 10) < 1e-9);
const twice = applyRate(rated.state, rated.state.bookings[0].id, 1);
check("second rating blocked", twice.ok === false && twice.state.offers.find((offer) => offer.id === "spanish").reviewCount === 10);
const early = applyRate(state, state.bookings[0].id, 5);
check("cannot rate a booked session", early.ok === false);

const blank = applyCreateOffer(createSeed(), { title: "  ", category: "", level: "", duration: "", cost: "", slots: [] });
check("empty offer rejected", blank.ok === false && blank.error === "Error: All fields are required.");
const pricey = applyCreateOffer(createSeed(), {
  title: "Pottery",
  category: "Design",
  level: "Beginner",
  duration: 60,
  cost: 6,
  slots: [{ dateTime: new Date(Date.now() + 86400000).toISOString() }],
});
check("cost outside 1-5 rejected", pricey.error === "Error: Credit cost must be an integer from 1 to 5.");
const noSlots = applyCreateOffer(createSeed(), {
  title: "Pottery",
  category: "Design",
  level: "Beginner",
  duration: 60,
  cost: 2,
  slots: [],
});
check("zero slots rejected", noSlots.error === "Error: Add at least one time slot.");
const pastSlot = applyCreateOffer(createSeed(), {
  title: "Pottery",
  category: "Design",
  level: "Beginner",
  duration: 30,
  cost: 2,
  slots: [{ dateTime: new Date(Date.now() - 1000).toISOString() }],
});
check("past slot rejected", pastSlot.error === "Error: Time slots must be in the future.");
const published = applyCreateOffer(createSeed(), {
  title: "Pottery Wheel",
  category: "Design",
  level: "Beginner",
  duration: 60,
  cost: 2,
  slots: [{ dateTime: new Date(Date.now() + 3 * 86400000).toISOString() }],
});
check("valid offer publishes", published.ok && published.state.offers.at(-1).mentorId === "alex" && countOpenSlots(published.state.offers.at(-1)) === 1);

const blockedDelete = applyDeleteOffer(createSeed(), "spanish");
check("cannot delete another mentor's offer", blockedDelete.ok === false && blockedDelete.error === "Error: You can only delete your own offer.");
const removed = applyDeleteOffer(createSeed(), "blues");
check("own offer can be deleted", removed.ok && removed.state.offers.every((offer) => offer.id !== "blues"));
check("other offers stay", removed.state.offers.some((offer) => offer.id === "speaking"));

state = book(createSeed(), "spanish-d4-1000").state;
const pulled = applyDeleteOffer({ ...state, activeMemberId: "elena" }, "spanish", new Date());
check("deleting a booked offer refunds the learner in full", pulled.ok && ledgerBalance(pulled.state.wallets.alex.ledger) === 10);
check("booked session is cancelled when the offer is deleted", pulled.state.bookings[0].status === "Cancelled");
check("deleted offer leaves the marketplace", pulled.state.offers.every((offer) => offer.id !== "spanish"));
check("balance identity after deleting a booked offer", balancesHold(pulled.state));

const foreignEdit = applyUpdateOffer(createSeed(), "spanish", {
  title: "Spanish",
  category: "Languages",
  level: "Beginner",
  duration: 60,
  cost: 2,
  slots: [{ dateTime: new Date(Date.now() + 86400000).toISOString() }],
});
check("cannot edit another mentor's offer", foreignEdit.ok === false && foreignEdit.error === "Error: You can only edit your own offer.");

const blues = createSeed().offers.find((offer) => offer.id === "blues");
const renamed = applyUpdateOffer(createSeed(), "blues", {
  title: "Blues Guitar Lab",
  category: blues.category,
  level: blues.level,
  duration: blues.duration,
  cost: blues.cost,
  slots: blues.slots.map((slot) => ({ id: slot.id, dateTime: slot.dateTime })),
});
const renamedOffer = renamed.state.offers.find((offer) => offer.id === "blues");
check("own offer title can be edited", renamed.ok && renamedOffer.title === "Blues Guitar Lab" && renamedOffer.reviewCount === blues.reviewCount);

state = book(createSeed(), "spanish-d4-1000").state;
const spanishOffer = state.offers.find((offer) => offer.id === "spanish");
const dropped = applyUpdateOffer({ ...state, activeMemberId: "elena" }, "spanish", {
  title: spanishOffer.title,
  category: spanishOffer.category,
  level: spanishOffer.level,
  duration: spanishOffer.duration,
  cost: spanishOffer.cost,
  slots: spanishOffer.slots.filter((slot) => slot.id !== "spanish-d4-1000").map((slot) => ({ id: slot.id, dateTime: slot.dateTime })),
});
check("booked slot cannot be removed", dropped.ok === false && dropped.error === "Error: A booked time slot cannot be removed.");

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
