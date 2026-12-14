import { countOpenSlots, ledgerBalance } from "./logic.js";
import { nameOf } from "./format.js";
import { parseAssistant, parseLesson } from "./learning.js";

const MODEL = "gemini-3.8-flash";

function parseJson(text) {
  const trimmed = String(text || "").trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : trimmed;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("Gemini returned an unreadable answer.");
  return JSON.parse(body.slice(start, end + 1));
}

async function generate(system, contents) {
  let response;
  try {
    response = await fetch(`/api/gemini/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: {
          thinkingConfig: { thinkingLevel: "LOW" },
          responseMimeType: "application/json",
        },
      }),
    });
  } catch {
    throw new Error("Could not reach Gemini. Leave the dev server running and try again.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = String(data?.error?.message || "Gemini could not answer just now.");
    throw new Error(message.replace(/AQ\.[A-Za-z0-9_-]+/g, "the API key").slice(0, 280));
  }

  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.filter((part) => part.text && !part.thought).map((part) => part.text).join("");
  if (!text) throw new Error("Gemini returned an empty answer.");
  return parseJson(text);
}

function catalogLines(state, now) {
  return state.offers.map((offer) => {
    const open = countOpenSlots(offer, now);
    return {
      id: offer.id,
      title: offer.title,
      mentor: nameOf(state.members, offer.mentorId),
      category: offer.category,
      level: offer.level,
      duration: offer.duration,
      cost: offer.cost,
      rating: offer.reviewCount ? offer.rating : null,
      reviews: offer.reviewCount,
      openSlots: open,
    };
  });
}

export async function analyzeClass(state, booking) {
  const offer = state.offers.find((item) => item.id === booking.offerId);
  const system = [
    "You prepare a study recap, a graded quiz, and extra practice after a peer tutoring class on SkillSwap.",
    "Base every question on the mentor's topic notes when they exist. Use the class conversation only as extra context.",
    "If there are no notes, teach from the skill title, level, and category.",
    "Return JSON with recap (3 to 5 sentences), keyPoints (3 to 5 short strings), quiz (exactly 4 questions), and practice (exactly 4 questions).",
    "Each question has prompt, choices (exactly 4 strings), answerIndex (0-3), and explanation.",
    "Practice questions must be different from the quiz. Every question must be answerable from the notes or recap.",
  ].join(" ");

  const materials = (booking.notes || []).filter((note) => note.kind === "material");
  const conversation = (booking.notes || []).filter((note) => note.kind !== "material");
  const materialText = materials.map((note) => note.text).join("\n\n");
  const chatText = conversation.map((note) => `${nameOf(state.members, note.authorId)}: ${note.text}`).join("\n");

  const raw = await generate(system, [
    {
      role: "user",
      parts: [
        {
          text: [
            `Skill: ${booking.skillTitle}`,
            `Category: ${offer?.category || "General"}`,
            `Level: ${offer?.level || "Beginner"}`,
            `Duration: ${booking.duration} minutes`,
            `Mentor: ${nameOf(state.members, booking.mentorId)}`,
            `Learner: ${booking.learnerName}`,
            "Mentor topic notes:",
            materialText || "No mentor notes were uploaded.",
            "Class conversation:",
            chatText || "No conversation was written.",
          ].join("\n"),
        },
      ],
    },
  ]);
  return parseLesson(raw);
}

export async function generateMentorNotes(state, booking) {
  const offer = state.offers.find((item) => item.id === booking.offerId);
  const system = [
    "You write study notes a mentor would hand a learner after class.",
    "Return JSON {\"notes\":\"\"}. notes is 3 to 5 short paragraphs of plain text, specific to the topic, with no markdown headings.",
  ].join(" ");
  const raw = await generate(system, [
    {
      role: "user",
      parts: [
        {
          text: [
            `Topic: ${booking.skillTitle}`,
            `Category: ${offer?.category || "General"}`,
            `Level: ${offer?.level || "Beginner"}`,
            `Duration: ${booking.duration} minutes`,
            `Learner: ${booking.learnerName}`,
          ].join("\n"),
        },
      ],
    },
  ]);
  const notes = String(raw?.notes || "").trim();
  if (notes.length < 80) throw new Error("Aura could not write notes for this topic.");
  return notes.slice(0, 6000);
}

export async function askAssistant(state, now, history, question) {
  const member = state.members.find((item) => item.id === state.activeMemberId);
  const mine = state.bookings.filter((booking) => booking.learnerId === state.activeMemberId);
  const sessionBrief = mine.length
    ? mine.map((booking) => `${booking.skillTitle} (${booking.status})`).join("; ")
    : "none";
  const balance = ledgerBalance(state.wallets[state.activeMemberId]?.ledger || []);

  const system = [
    `You are Aura, SkillSwap's tutor for ${member?.name || "the learner"}. Speak in the first person as Aura.`,
    `They have ${balance} credits and ${mine.filter((booking) => booking.status === "Booked").length} active bookings out of 3.`,
    `Their sessions: ${sessionBrief}.`,
    "Rules you can explain: everyone starts with 10 credits; a booking spends credits immediately; cancel 2 or more hours ahead for a full refund, otherwise the refund is half the cost rounded down; max 3 active bookings; you cannot book your own offer.",
    "Catalog of real classes. Never invent a teacher, skill, price, or id:",
    JSON.stringify(catalogLines(state, now)),
    "When the user wants a teacher, a topic, a search, a filter, or a sort, set applyFilters true.",
    "category is All, Programming, Design, Languages, Music, or Academics.",
    "level is All, Beginner, Intermediate, or Advanced.",
    "sort is cost-asc, cost-desc, rating-desc, or duration.",
    "query is a short skill or mentor name, or empty.",
    "offerIds lists up to 3 catalog ids, best first. Prefer a strong rating, an open slot, and a fair cost for what they asked.",
    "Set filters so those offers stay visible.",
    "Set openOffer true only when they clearly ask to open or book one class.",
    "For a general question, set applyFilters false and offerIds to [].",
    'Return JSON: {"reply":"","applyFilters":false,"query":"","category":"All","level":"All","sort":"rating-desc","offerIds":[],"openOffer":false}',
    "reply is short, names the real teacher and class when you recommend one, and tells them the marketplace has been updated when you apply filters.",
  ].join("\n");

  const contents = [
    ...history.slice(-8).map((turn) => ({
      role: turn.role === "model" ? "model" : "user",
      parts: [{ text: turn.text }],
    })),
    { role: "user", parts: [{ text: question }] },
  ];

  const raw = await generate(system, contents);
  return parseAssistant(raw, state.offers);
}
