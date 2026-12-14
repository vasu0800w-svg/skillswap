import { useEffect, useRef, useState } from "react";
import { downloadText, formatSignedCredits, formatWhen, ledgerToCsv } from "../lib/format.js";
import { ledgerBalance } from "../lib/logic.js";
import { useStore } from "../context/Store.jsx";
import { StatusBadge } from "./ui.jsx";

function useTween(value) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    const start = from.current;
    const end = value;
    if (start === end) return undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      from.current = end;
      setShown(end);
      return undefined;
    }
    const started = performance.now();
    let frame = 0;
    const step = (now) => {
      const progress = Math.min(1, (now - started) / 450);
      const eased = 1 - (1 - progress) ** 3;
      setShown(Math.round(start + (end - start) * eased));
      if (progress < 1) frame = requestAnimationFrame(step);
      else from.current = end;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return shown;
}

function BalanceRing({ balance }) {
  const shown = useTween(balance);
  const above = balance > 10;
  const pct = Math.max(0, Math.min(balance / 10, 1));
  const color = above ? "#d4d4d4" : "#a3a3a3";
  return (
    <div
      className="grid h-44 w-44 place-items-center rounded-full"
      style={{ background: `conic-gradient(${color} ${pct * 360}deg, #2a2a2a 0deg)` }}
      data-testid="balance-ring"
    >
      <div className="grid h-36 w-36 place-items-center rounded-full bg-white text-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">Current Balance</p>
          <p className="font-display text-5xl leading-none text-ink" data-testid="wallet-balance">
            {shown}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-500">Credits</p>
        </div>
      </div>
    </div>
  );
}

export default function Wallet() {
  const { activeMember, ledger, balance, totals } = useStore();
  const rows = ledger.slice().reverse();
  const identity = ledgerBalance(ledger);
  const newestId = rows[0]?.id;
  const [flashId, setFlashId] = useState(null);
  const previousId = useRef(newestId);

  useEffect(() => {
    if (previousId.current && newestId && newestId !== previousId.current) setFlashId(newestId);
    previousId.current = newestId;
  }, [newestId]);

  const exportCsv = () => {
    const slug = activeMember.name.toLowerCase().replace(/\s+/g, "-");
    downloadText(`skillswap-ledger-${slug}.csv`, ledgerToCsv(ledger));
  };

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Module B</p>
          <h1 className="mt-1 font-display text-4xl text-ink">Credit Wallet</h1>
          <p className="mt-2 text-sm text-stone-600">{activeMember.name}&apos;s time-credit ledger.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={exportCsv}>
          Export Ledger as CSV
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center justify-center rounded-3xl border border-stone-200/80 bg-white p-6 shadow-card">
          <BalanceRing balance={balance} />
          <p className="mt-4 text-center text-sm font-semibold">Current Balance: {balance} Credits</p>
        </div>

        <div className="grid content-start gap-3 sm:grid-cols-3">
          <article className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-card sm:col-span-3">
            <p className="text-sm font-semibold">Starting Balance: 10 Credits</p>
            <p className="mt-2 text-lg font-semibold">
              Total Earned: {totals.earned} | Total Spent: {totals.spent}
            </p>
            <p className="mt-2 text-sm text-stone-500">
              Starting 10 credits, plus every ledger amount, equals {identity} credits.
            </p>
          </article>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-card">
        <div className="border-b border-stone-100 px-4 py-3">
          <h2 className="text-sm font-semibold">Transaction Ledger</h2>
        </div>
        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-stone-500">
            No transactions yet. Bookings, refunds, and earnings will show up here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date & Time</th>
                  <th className="px-4 py-3 font-semibold">Session / Activity</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((entry) => (
                  <tr key={entry.id} className={`border-t border-stone-100 ${entry.id === flashId ? "ledger-flash" : ""}`}>
                    <td className="whitespace-nowrap px-4 py-3">{formatWhen(entry.dateTime)}</td>
                    <td className="px-4 py-3">{entry.activity}</td>
                    <td className="px-4 py-3">{entry.type}</td>
                    <td className={`px-4 py-3 font-semibold ${entry.amount < 0 ? "text-red-600" : "text-emerald-700"}`}>
                      {formatSignedCredits(entry.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={entry.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
