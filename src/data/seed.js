import { STATE_VERSION } from "../lib/logic.js";

export const MEMBERS = [
  { id: "alex", name: "Zabi sir", subtitle: "Learner & Mentor", color: "#4F46E5" },
  { id: "sarah", name: "Krishnapal sir", subtitle: "", color: "#BE123C" },
  { id: "marcus", name: "Piyush sir", subtitle: "", color: "#B45309" },
  { id: "elena", name: "Satya sir", subtitle: "", color: "#0F766E" },
  { id: "jordan", name: "Nitin sir", subtitle: "", color: "#6D28D9" },
];

function futureDate(dayOffset, hours, minutes = 0) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

function makeSlots(offerId, times, booked) {
  return times.map(([day, hour], index) => ({
    id: `${offerId}-d${day}-${String(hour).padStart(2, "0")}00`,
    dateTime: futureDate(day, hour, 0),
    isBooked: Boolean(booked),
    bookedBy: booked ? `hold-${offerId}-${index + 1}` : null,
  }));
}

const CATALOG = [
  {
    id: "py-basics",
    title: "Python Basics & Scripting",
    mentorId: "sarah",
    category: "Programming",
    level: "Beginner",
    duration: 60,
    cost: 3,
    rating: 4.8,
    reviewCount: 12,
    times: [[1, 10], [2, 14], [3, 17], [5, 10]],
  },
  {
    id: "uiux",
    title: "UI/UX Design Fundamentals",
    mentorId: "marcus",
    category: "Design",
    level: "Intermediate",
    duration: 60,
    cost: 3,
    rating: 4.9,
    reviewCount: 18,
    times: [[1, 14], [3, 10], [4, 17]],
  },
  {
    id: "spanish",
    title: "Conversational Spanish",
    mentorId: "elena",
    category: "Languages",
    level: "Beginner",
    duration: 60,
    cost: 2,
    rating: 4.7,
    reviewCount: 9,
    times: [[1, 17], [2, 17], [4, 10], [6, 10], [7, 14]],
  },
  {
    id: "react-state",
    title: "React & State Management",
    mentorId: "jordan",
    category: "Programming",
    level: "Advanced",
    duration: 60,
    cost: 4,
    rating: 5,
    reviewCount: 6,
    times: [[3, 14], [5, 17]],
  },
  {
    id: "figma",
    title: "Introduction to Figma",
    mentorId: "marcus",
    category: "Design",
    level: "Beginner",
    duration: 30,
    cost: 1,
    rating: 4.5,
    reviewCount: 4,
    times: [[2, 14]],
  },
  {
    id: "java-ds",
    title: "Data Structures in Java",
    mentorId: "sarah",
    category: "Programming",
    level: "Intermediate",
    duration: 60,
    cost: 3,
    rating: 0,
    reviewCount: 0,
    times: [[2, 10], [4, 14], [6, 17]],
    booked: true,
  },
  {
    id: "french",
    title: "French Pronunciation & Basics",
    mentorId: "elena",
    category: "Languages",
    level: "Beginner",
    duration: 60,
    cost: 2,
    rating: 4.6,
    reviewCount: 5,
    times: [[3, 17], [5, 14], [7, 10]],
  },
  {
    id: "blues",
    title: "Blues Guitar Basics",
    mentorId: "alex",
    category: "Music",
    level: "Beginner",
    duration: 60,
    cost: 3,
    rating: 4.9,
    reviewCount: 11,
    times: [[1, 10], [4, 14]],
  },
  {
    id: "procreate",
    title: "Digital Illustration in Procreate",
    mentorId: "marcus",
    category: "Design",
    level: "Intermediate",
    duration: 60,
    cost: 3,
    rating: 4.8,
    reviewCount: 8,
    times: [[2, 10], [4, 10], [6, 14], [7, 17]],
  },
  {
    id: "sat-math",
    title: "SAT Math Strategy & Prep",
    mentorId: "jordan",
    category: "Academics",
    level: "Advanced",
    duration: 60,
    cost: 4,
    rating: 4.7,
    reviewCount: 15,
    times: [[5, 10], [6, 17]],
  },
  {
    id: "sql",
    title: "Intro to SQL & Databases",
    mentorId: "sarah",
    category: "Programming",
    level: "Beginner",
    duration: 30,
    cost: 2,
    rating: 4.4,
    reviewCount: 7,
    times: [[1, 14], [3, 10], [7, 17]],
  },
  {
    id: "speaking",
    title: "Public Speaking & Pitching",
    mentorId: "alex",
    category: "Academics",
    level: "Intermediate",
    duration: 60,
    cost: 3,
    rating: 4.8,
    reviewCount: 10,
    times: [[2, 17], [6, 10]],
  },
];

export function createSeed() {
  const wallets = {};
  for (const member of MEMBERS) wallets[member.id] = { ledger: [] };

  return {
    version: STATE_VERSION,
    activeMemberId: "alex",
    members: MEMBERS.map((member) => ({ ...member })),
    offers: CATALOG.map((offer) => ({
      id: offer.id,
      title: offer.title,
      mentorId: offer.mentorId,
      category: offer.category,
      level: offer.level,
      duration: offer.duration,
      cost: offer.cost,
      rating: offer.rating,
      reviewCount: offer.reviewCount,
      slots: makeSlots(offer.id, offer.times, offer.booked),
    })),
    wallets,
    bookings: [],
    lessons: [],
  };
}
