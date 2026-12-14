import { useEffect, useRef, useState } from "react";
import { askAssistant } from "../lib/gemini.js";
import { useStore } from "../context/Store.jsx";

const SUGGESTIONS = [
  "Who is the best teacher for Spanish?",
  "Find a cheap beginner programming class",
  "What should I learn next?",
];

function AuraOrb({ className = "h-9 w-9" }) {
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-zinc-200 via-zinc-400 to-zinc-600 ${className}`} aria-hidden="true">
      <span className="absolute left-1.5 top-1.5 h-2 w-2 rounded-full bg-white/80" />
      <span className="h-3 w-3 rounded-full bg-white/25 blur-[1px]" />
    </span>
  );
}

export default function Assistant({ open, onOpenChange, seed, prompt, onApply }) {
  const { state, now, activeMember } = useStore();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const history = useRef([]);
  const scroller = useRef(null);
  const memberId = activeMember.id;

  useEffect(() => {
    setMessages([]);
    history.current = [];
    setDraft("");
  }, [memberId]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [messages, open, busy]);

  const send = async (text) => {
    const question = text.trim();
    if (!question || busy) return;
    setDraft("");
    setMessages((current) => [...current, { role: "user", text: question }]);
    setBusy(true);
    try {
      const result = await askAssistant(state, now, history.current, question);
      history.current = [
        ...history.current,
        { role: "user", text: question },
        { role: "model", text: result.reply },
      ].slice(-8);
      setMessages((current) => [...current, { role: "model", text: result.reply }]);
      if (result.apply) onApply(result);
    } catch (error) {
      setMessages((current) => [
        ...current,
        { role: "model", text: error.message || "I couldn't answer that." },
      ]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!prompt) return;
    onOpenChange(true);
    void send(prompt);
    // seed changes when a screen asks a fresh question
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  return (
    <div className="fixed bottom-4 right-3 z-40 flex flex-col items-end sm:bottom-6 sm:right-4">
      {open && (
        <section
          className="mb-3 flex h-[min(32rem,70vh)] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl"
          aria-label="Aura"
        >
          <header className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <AuraOrb />
              <div>
                <p className="text-sm font-semibold">Aura</p>
                <p className="text-xs text-indigo-100">Find a teacher or ask about your learning</p>
              </div>
            </div>
            <button type="button" className="text-sm font-semibold text-indigo-100" onClick={() => onOpenChange(false)}>
              Close
            </button>
          </header>
          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="text-sm leading-relaxed text-stone-600">
                  Skip the search boxes. Tell me a topic and I’ll pick the teacher and set the marketplace for you.
                </p>
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    className="block w-full rounded-2xl bg-stone-100 px-3 py-2 text-left text-sm font-medium text-ink hover:bg-stone-200"
                    onClick={() => void send(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            {messages.map((message, index) => (
              <p
                key={`${message.role}-${index}`}
                className={
                  message.role === "user"
                    ? "ml-8 rounded-2xl bg-brand px-3 py-2 text-sm text-white"
                    : "mr-6 rounded-2xl bg-stone-100 px-3 py-2 text-sm leading-relaxed text-ink"
                }
              >
                {message.text}
              </p>
            ))}
            {busy && <p className="text-sm text-stone-500">Aura is looking through the classes…</p>}
          </div>
          <form
            className="flex gap-2 border-t border-stone-100 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              void send(draft);
            }}
          >
            <label className="sr-only" htmlFor="assistant-input">
              Message Aura
            </label>
            <input
              id="assistant-input"
              className="field"
              value={draft}
              maxLength={400}
              placeholder="Ask Aura for a teacher or a topic"
              onChange={(event) => setDraft(event.target.value)}
            />
            <button type="submit" className="btn-primary shrink-0" disabled={busy || !draft.trim()}>
              Send
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        className="flex items-center gap-2 rounded-full bg-ink p-1.5 text-white shadow-card ring-4 ring-white/70 sm:py-1.5 sm:pl-1.5 sm:pr-4"
        aria-expanded={open}
        aria-label={open ? "Hide Aura" : "Open Aura"}
        onClick={() => onOpenChange(!open)}
      >
        <AuraOrb className="h-11 w-11 sm:h-10 sm:w-10" />
        <span className="hidden text-sm font-semibold tracking-wide sm:inline">Aura</span>
      </button>
    </div>
  );
}
