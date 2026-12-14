import { useEffect, useRef } from "react";
import { CATEGORIES, LEVELS } from "../lib/logic.js";
import { cx } from "./ui.jsx";

const SORTS = [
  { id: "cost-asc", label: "Cost: Low to High" },
  { id: "cost-desc", label: "Cost: High to Low" },
  { id: "rating-desc", label: "Rating: High to Low" },
  { id: "duration", label: "Duration" },
];

export default function MarketSearch({
  query,
  setQuery,
  category,
  setCategory,
  level,
  setLevel,
  sort,
  setSort,
  panel,
  setPanel,
  assistantSet,
  onClear,
}) {
  const rootRef = useRef(null);

  useEffect(() => {
    if (!panel) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setPanel(null);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setPanel(null);
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [panel, setPanel]);

  return (
    <div ref={rootRef} className="border-t border-white/10">
      <div className="mx-auto max-w-[1400px] px-3 py-2.5 sm:px-4 lg:px-6">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 flex-col items-stretch overflow-hidden rounded-xl bg-white text-ink focus-within:ring-2 focus-within:ring-white/30 sm:flex-row">
            <input
              className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-stone-400"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search skill title or mentor name"
              aria-label="Search skill title or mentor name"
            />
            <label className="sr-only" htmlFor="category-select">
              Category
            </label>
            <select
              id="category-select"
              aria-label="Category"
              className="border-t border-stone-200 bg-stone-50 px-3 py-2 text-sm font-medium text-ink outline-none sm:max-w-none sm:shrink-0 sm:border-l sm:border-t-0 sm:px-3 sm:py-0"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="All">All categories</option>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="flex shrink-0 gap-2">
            <div className="relative">
              <button
                type="button"
                className={cx(
                  "rounded-xl bg-white px-4 py-2 text-sm font-semibold text-ink shadow-sm",
                  (panel === "filter" || level !== "All") && "ring-2 ring-white/30",
                )}
                aria-expanded={panel === "filter"}
                onClick={() => setPanel((current) => (current === "filter" ? null : "filter"))}
              >
                Filter{level !== "All" ? `: ${level}` : ""}
              </button>
              {panel === "filter" && (
                <div
                  className="absolute left-0 top-full z-50 mt-2 flex w-max max-w-[calc(100vw-1.5rem)] flex-wrap gap-2 rounded-2xl bg-white p-2 text-ink shadow-2xl"
                  role="group"
                  aria-label="Difficulty"
                >
                  {["All", ...LEVELS].map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={level === item}
                      onClick={() => setLevel(item)}
                      className={cx("chip", level === item ? "bg-brand text-white" : "bg-stone-100 text-ink hover:bg-stone-200")}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="relative">
              <button
                type="button"
                className={cx(
                  "rounded-xl bg-white px-4 py-2 text-sm font-semibold text-ink shadow-sm",
                  panel === "sort" && "ring-2 ring-white/30",
                )}
                aria-expanded={panel === "sort"}
                onClick={() => setPanel((current) => (current === "sort" ? null : "sort"))}
              >
                Sort
              </button>
              {panel === "sort" && (
                <div
                  className="absolute left-0 top-full z-50 mt-2 flex w-max max-w-[calc(100vw-1.5rem)] flex-wrap gap-2 rounded-2xl bg-white p-2 text-ink shadow-2xl lg:left-auto lg:right-0"
                  role="group"
                  aria-label="Sort offers"
                >
                  {SORTS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={sort === option.id}
                      onClick={() => setSort(option.id)}
                      className={cx("chip", sort === option.id ? "bg-ink text-white" : "bg-stone-100 text-ink hover:bg-stone-200")}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        {assistantSet && (
          <p className="mt-2 text-xs text-white/70">
            The assistant set this search.
            <button type="button" className="ml-2 font-semibold text-white" onClick={onClear}>
              Clear
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
