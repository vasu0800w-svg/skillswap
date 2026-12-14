import { useEffect, useRef, useState } from "react";
import { useStore } from "../context/Store.jsx";
import MarketSearch from "./MarketSearch.jsx";
import { Avatar, Modal, cx } from "./ui.jsx";

const TABS = [
  { id: "market", label: "Marketplace", hint: "Find a skill" },
  { id: "learn", label: "Learning", hint: "Lessons & quizzes" },
  { id: "wallet", label: "Credit Wallet", hint: "Credits & ledger" },
  { id: "sessions", label: "My Sessions", hint: "Bookings & reviews" },
  { id: "mentor", label: "Mentor Desk", hint: "Offers & incoming" },
];

function SwapMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 7h11M15 4l3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 17H6M9 14l-3 3 3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function creditLabel(member, balance) {
  return `${member.name} · ${balance} Credit${balance === 1 ? "" : "s"}`;
}

function AccountSwitcher({ onReset }) {
  const { state, balanceOf, switchMember } = useStore();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const active = state.members.find((member) => member.id === state.activeMemberId);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
    <div className="relative shrink-0" ref={rootRef}>
      <button
        type="button"
        data-testid="member-switcher"
        className="flex h-9 items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1 pl-1 pr-2 ring-0 xl:pr-3"
        aria-label={`Demo member, ${active.name}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <Avatar name={active.name} color={active.color} size="sm" />
        <span className="hidden max-w-[11rem] truncate text-xs font-semibold text-white 2xl:block">
          {creditLabel(active, balanceOf(active.id))}
        </span>
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label="Demo member"
          className="absolute right-0 top-11 z-50 w-64 overflow-hidden rounded-2xl bg-white py-1 text-ink shadow-2xl"
        >
          {state.members.map((member) => {
            const selected = member.id === active.id;
            return (
              <li key={member.id} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-stone-100 ${selected ? "bg-indigo-50 font-semibold" : ""}`}
                  onClick={() => {
                    switchMember(member.id);
                    setOpen(false);
                  }}
                >
                  <Avatar name={member.name} color={member.color} size="sm" />
                  <span className="min-w-0 leading-tight">{creditLabel(member, balanceOf(member.id))}</span>
                </button>
              </li>
            );
          })}
          <li className="border-t border-stone-200 p-2">
            <button
              type="button"
              className="btn-secondary w-full"
              onClick={() => {
                setOpen(false);
                onReset();
              }}
            >
              Reset Demo
            </button>
          </li>
        </ul>
      )}
    </div>
    </>
  );
}

function SectionLinks({ tab, onTab, onPick, tone = "header" }) {
  return (
    <nav className={tone === "drawer" ? "flex flex-col gap-1" : "hidden min-w-0 items-center gap-1 xl:flex"} aria-label="Sections">
      {TABS.map((item) => {
        const active = tab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onTab(item.id);
              onPick?.();
            }}
            className={
              tone === "drawer"
                ? cx("rounded-2xl px-3 py-3 text-left", active ? "bg-[#e8eef8] text-[#0b0f1e]" : "text-white hover:bg-white/10")
                : cx(
                    "whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm font-semibold",
                    active ? "bg-[#e8eef8] text-[#0b0f1e]" : "text-white/85 hover:bg-white/10",
                  )
            }
            aria-current={active ? "page" : undefined}
          >
            <span className={tone === "drawer" ? "block text-sm font-semibold" : undefined}>{item.label}</span>
            {tone === "drawer" && (
              <span className={cx("mt-0.5 block text-xs", active ? "text-slate-600" : "text-stone-500")}>{item.hint}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

export default function Header({ tab, onTab, search }) {
  const { resetDemo } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/70 text-white backdrop-blur-md">
        <div className="mx-auto max-w-[1400px] px-3 py-2.5 sm:px-4 lg:px-6">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 xl:flex-nowrap">
          <div className="flex shrink-0 items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#f5f5f5] text-[#111111]">
              <SwapMark />
            </div>
            <div className="leading-tight">
              <div className="font-sans text-base font-bold tracking-tight">SkillSwap</div>
              <div className="hidden text-[10px] font-medium text-white/50 lg:block">Peer Skill Exchange</div>
            </div>
          </div>

          <p
            data-testid="roll-number"
            className="order-last w-full truncate rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white sm:text-sm xl:order-none xl:w-auto xl:max-w-none xl:shrink-0 xl:bg-white/5"
          >
            Roll No: 2601010055 | Vedant Thakur
          </p>

          <SectionLinks tab={tab} onTab={onTab} />

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              className="hidden rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10 xl:inline-flex"
              onClick={() => setConfirmReset(true)}
            >
              Reset Demo
            </button>
            <AccountSwitcher onReset={() => setConfirmReset(true)} />
            <button
              type="button"
              className="hidden rounded-full bg-[#f5f5f5] px-3 py-1.5 text-xs font-semibold text-[#111111] hover:bg-white xl:inline-flex"
              onClick={() => document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" })}
            >
              Contact Us
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-xl border border-white/15 xl:hidden"
              aria-label="Open menu"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
        </div>
        {search && <MarketSearch {...search} />}
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 xl:hidden">
          <button type="button" className="absolute inset-0 bg-black/75" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-72 flex-col border-r border-white/25 bg-[#1c1c1c] p-4 shadow-[0_0_40px_rgba(255,255,255,0.12)]">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-display text-lg tracking-[0.14em]">SKILLSWAP</p>
              <button type="button" onClick={() => setMenuOpen(false)} className="rounded-full px-3 py-1 text-sm text-stone-500" aria-label="Close">
                Close
              </button>
            </div>
            <SectionLinks tab={tab} onTab={onTab} onPick={() => setMenuOpen(false)} tone="drawer" />
            <button
              type="button"
              className="btn-secondary mt-4"
              onClick={() => {
                setMenuOpen(false);
                setConfirmReset(true);
              }}
            >
              Reset Demo
            </button>
          </aside>
        </div>
      )}
      {confirmReset && (
        <Modal title="Reset demo?" onClose={() => setConfirmReset(false)}>
          <p className="text-sm leading-relaxed text-stone-600">
            This restores the original skill offers, sets every wallet back to 10 credits, and clears every booking.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setConfirmReset(false)}>
              Keep data
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                resetDemo();
                setConfirmReset(false);
              }}
            >
              Reset Demo
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
