import { useState } from "react";
import { nameOf } from "../lib/format.js";
import { useStore } from "../context/Store.jsx";

function NoteList({ notes, members }) {
  if (notes.length === 0) return null;
  return (
    <ul className="mt-3 space-y-2">
      {notes.map((note) => (
        <li key={note.id} className="rounded-2xl bg-stone-50 px-3 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
            {nameOf(members, note.authorId)}
            {note.source === "aura" ? " · Aura" : note.source === "file" ? " · File" : ""}
          </p>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">{note.text}</p>
        </li>
      ))}
    </ul>
  );
}

export default function ClassThread({ booking }) {
  const { state, activeMember, addClassNote, generateTopicNotes } = useStore();
  const [text, setText] = useState("");
  const [material, setMaterial] = useState("");
  const [error, setError] = useState("");
  const [noteError, setNoteError] = useState("");
  const [generating, setGenerating] = useState(false);
  const notes = booking.notes || [];
  const materials = notes.filter((note) => note.kind === "material");
  const chat = notes.filter((note) => note.kind !== "material");
  const mentor = activeMember.id === booking.mentorId;
  const closed = booking.status === "Cancelled";

  const send = (event) => {
    event.preventDefault();
    const result = addClassNote(booking.id, text);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setText("");
    setError("");
  };

  const upload = (event) => {
    event.preventDefault();
    const result = addClassNote(booking.id, material, { kind: "material", source: "typed" });
    if (!result.ok) {
      setNoteError(result.error);
      return;
    }
    setMaterial("");
    setNoteError("");
  };

  const uploadFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 200000) {
      setNoteError("That file is too large. Use a text note under 200 KB.");
      return;
    }
    const body = await file.text();
    if (!body.trim()) {
      setNoteError("That file has no text. Use a .txt or .md note.");
      return;
    }
    const result = addClassNote(booking.id, body, { kind: "material", source: "file" });
    setNoteError(result.ok ? "" : result.error);
  };

  const generate = async () => {
    setGenerating(true);
    setNoteError("");
    const result = await generateTopicNotes(booking.id);
    if (!result.ok) setNoteError(result.error);
    setGenerating(false);
  };

  return (
    <div className="mt-4 space-y-4 border-t border-stone-100 pt-4">
      <div>
        <h3 className="text-sm font-semibold">Topic notes</h3>
        <p className="mt-1 text-xs leading-relaxed text-stone-500">
          {mentor
            ? "Upload notes for this topic, or let Aura write them and upload them for you. Quizzes are written from these notes."
            : "Notes your mentor uploaded for this topic. Your quiz is based on them."}
        </p>
        <NoteList notes={materials} members={state.members} />
        {materials.length === 0 && <p className="mt-3 text-sm text-stone-500">No topic notes yet.</p>}
        {mentor && !closed && (
          <form className="mt-3 space-y-2" onSubmit={upload}>
            <label className="sr-only" htmlFor={`material-${booking.id}`}>
              Topic notes
            </label>
            <textarea
              id={`material-${booking.id}`}
              className="field min-h-28"
              value={material}
              maxLength={6000}
              placeholder="Paste the notes for this topic"
              onChange={(event) => setMaterial(event.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn-primary">
                Upload notes
              </button>
              <label className="btn-secondary cursor-pointer">
                Upload file
                <input type="file" accept=".txt,.md,.markdown,text/plain" className="sr-only" onChange={uploadFile} />
              </label>
              <button type="button" className="btn-secondary" disabled={generating} onClick={() => void generate()}>
                {generating ? "Aura is writing…" : "Generate notes with Aura"}
              </button>
            </div>
          </form>
        )}
        {noteError && <p className="mt-2 text-sm font-medium text-red-700">{noteError}</p>}
      </div>

      <div>
        <h3 className="text-sm font-semibold">Class conversation</h3>
        <p className="mt-1 text-xs leading-relaxed text-stone-500">
          Add what you practiced. Aura uses this with the topic notes when the class is marked complete.
        </p>
        {chat.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">Nothing written yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {chat.map((note) => {
              const mine = note.authorId === activeMember.id;
              return (
                <li key={note.id} className={mine ? "ml-6" : "mr-6"}>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                    {nameOf(state.members, note.authorId)}
                  </p>
                  <p className={`mt-1 rounded-2xl px-3 py-2 text-sm ${mine ? "bg-indigo-50 text-ink" : "bg-stone-100 text-ink"}`}>
                    {note.text}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        {!closed && (
          <form className="mt-3 flex gap-2" onSubmit={send}>
            <label className="sr-only" htmlFor={`note-${booking.id}`}>
              Add to the class conversation
            </label>
            <input
              id={`note-${booking.id}`}
              className="field"
              value={text}
              maxLength={400}
              placeholder="What did you practice?"
              onChange={(event) => setText(event.target.value)}
            />
            <button type="submit" className="btn-secondary shrink-0">
              Add
            </button>
          </form>
        )}
        {error && <p className="mt-2 text-sm font-medium text-red-700">{error}</p>}
      </div>
    </div>
  );
}
