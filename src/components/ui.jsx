import { useEffect } from "react";

export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

export function Avatar({ name, color = "#4F46E5", size = "md" }) {
  const parts = name.split(" ").filter((part) => part && part.toLowerCase() !== "sir");
  const initials = (parts.length >= 2 ? parts.slice(0, 2).map((part) => part[0]).join("") : (parts[0] || name).slice(0, 2)).toUpperCase();
  const box = size === "sm" ? "h-8 w-8 text-[11px]" : "h-10 w-10 text-sm";
  return (
    <span
      className={cx("grid shrink-0 place-items-center rounded-full font-semibold text-white", box)}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function Modal({ title, children, onClose, wide = false }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-end p-0 sm:place-items-center sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-ink/55"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          "modal-panel relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6",
          wide ? "max-w-xl" : "max-w-md",
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-display text-2xl leading-tight text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full text-stone-500 hover:bg-stone-100"
            aria-label="Close"
          >
            <span aria-hidden="true" className="text-xl leading-none">
              ×
            </span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const STATUS_STYLES = {
  Booked: "bg-indigo-50 text-indigo-800",
  Completed: "bg-emerald-50 text-emerald-800",
  Cancelled: "bg-stone-200 text-stone-600",
  Pending: "bg-amber-50 text-amber-800",
};

export function StatusBadge({ status }) {
  return (
    <span className={cx("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold transition-colors duration-300", STATUS_STYLES[status])}>
      {status}
    </span>
  );
}

export function StarIcon({ filled }) {
  return (
    <svg viewBox="0 0 20 20" className={cx("h-5 w-5", filled ? "fill-amber-500" : "fill-stone-300")} aria-hidden="true">
      <path d="M10 1.6 12.4 7l5.8.5-4.4 3.8 1.4 5.6L10 14.2 4.8 16.9l1.4-5.6L1.8 7.5 7.6 7 10 1.6Z" />
    </svg>
  );
}
