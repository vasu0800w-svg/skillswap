function barHeight(percent) {
  return Math.max(4, Math.round((percent / 100) * 120));
}

export default function LearningCharts({ stages, marks }) {
  const bars = stages.map(({ booking, lesson }) => ({
    id: booking.id,
    label: booking.skillTitle,
    percent: lesson?.score == null ? 0 : Math.round((lesson.score / lesson.quiz.length) * 100),
    pending: lesson?.score == null,
  }));
  const mastered = stages.filter((item) => item.lesson?.mastered).length;
  const quizzed = stages.filter((item) => item.lesson?.score != null && !item.lesson.mastered).length;
  const remaining = Math.max(0, stages.length - mastered - quizzed);
  const total = Math.max(stages.length, 1);
  const slices = [
    { label: "Mastered", count: mastered, color: "#f5f5f5" },
    { label: "Quiz taken", count: quizzed, color: "#a3a3a3" },
    { label: "In progress", count: remaining, color: "#525252" },
  ];
  let cursor = 0;
  const rings = slices.map((slice) => {
    const length = (slice.count / total) * 100;
    const dash = `${length} ${100 - length}`;
    const offset = 25 - cursor;
    cursor += length;
    return { ...slice, dash, offset };
  });
  const recent = [...marks].reverse().slice(0, 6);

  return (
    <div className="mb-5 grid gap-3 lg:grid-cols-[1.4fr_0.8fr]">
      <section className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-card">
        <h2 className="font-display text-2xl">Quiz marks</h2>
        <p className="mt-1 text-xs text-stone-500">Latest quiz score for each topic, out of 100.</p>
        {bars.length === 0 ? (
          <p className="mt-8 text-sm text-stone-500">Book a class and your marks will show up here.</p>
        ) : (
          <div className="mt-4 flex h-44 items-end gap-3 overflow-x-auto">
            {bars.map((bar) => (
              <div key={bar.id} className="flex w-24 shrink-0 flex-col items-center justify-end">
                <span className="mb-1 text-xs font-semibold text-ink">{bar.pending ? "—" : `${bar.percent}%`}</span>
                <div
                  className={`w-10 rounded-t-xl ${bar.pending ? "bg-stone-200" : "bg-brand"}`}
                  style={{ height: `${barHeight(bar.pending ? 8 : bar.percent)}px` }}
                  title={bar.label}
                />
                <p className="mt-2 line-clamp-2 h-8 text-center text-[11px] font-medium leading-tight text-stone-600">
                  {bar.label}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-card">
        <h2 className="font-display text-2xl">Progress</h2>
        <div className="mt-4 flex items-center gap-4">
          <svg viewBox="0 0 36 36" className="h-28 w-28 -rotate-90" role="img" aria-label="Learning progress">
            {rings.map((slice) => (
              <circle
                key={slice.label}
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke={slice.color}
                strokeWidth="4"
                strokeDasharray={slice.dash}
                strokeDashoffset={slice.offset}
                pathLength="100"
              />
            ))}
          </svg>
          <ul className="space-y-2 text-sm">
            {slices.map((slice) => (
              <li key={slice.label} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: slice.color }} />
                <span>
                  {slice.label}: {slice.count}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <h3 className="mt-5 text-sm font-semibold">Saved marks</h3>
        {recent.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">Quiz and practice scores are stored here after you submit.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {recent.map((mark) => (
              <li key={`${mark.at}-${mark.mode}`} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                  {mark.topic}
                  <span className="text-stone-500"> · {mark.mode === "practice" ? "Practice" : "Quiz"}</span>
                </span>
                <span className="shrink-0 font-semibold">
                  {mark.score}/{mark.total}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
