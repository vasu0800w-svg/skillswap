const LINKS = [
  ["market", "Marketplace"],
  ["learn", "Learning"],
  ["wallet", "Wallet"],
  ["sessions", "My Sessions"],
  ["mentor", "Mentor Desk"],
];

export default function Footer({ onTab }) {
  return (
    <footer id="contact" className="mt-8 border-t border-white/10 bg-black/75 text-white backdrop-blur-md">
      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:px-6">
        <div>
          <p className="font-display text-lg tracking-[0.14em]">SKILLSWAP</p>
          <p className="mt-3 text-sm leading-relaxed text-white/70">
            A student peer exchange. Trade an hour of what you know for an hour of what you want.
          </p>
          <p className="mt-3 text-sm font-semibold text-white/80">Roll No: 2601010055 · Vedant Thakur</p>
        </div>

        <div>
          <h2 className="text-sm font-semibold">Credits</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-white/70">
            <li>Every member starts with 10 credits.</li>
            <li>Booking a skill spends its cost right away.</li>
            <li>The mentor is paid when the session is marked complete.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold">Refunds</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-white/70">
            <li>Cancel 2 or more hours before the start for a full refund.</li>
            <li>Inside 2 hours, the refund is half the cost, rounded down.</li>
            <li>If a mentor deletes a skill, every learner still booked on it gets a full refund.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold">Sessions</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-white/70">
            <li>You can hold up to 3 active bookings.</li>
            <li>You cannot book your own offer.</li>
            <li>A slot must be open and still in the future.</li>
            <li>Rate a session once, after it is completed.</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between lg:px-6">
          <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Footer">
            {LINKS.map(([id, label]) => (
              <button key={id} type="button" className="text-sm font-semibold text-white/80 hover:text-white" onClick={() => onTab(id)}>
                {label}
              </button>
            ))}
          </nav>
          <p className="max-w-md text-xs leading-relaxed text-white/50">
            This demo keeps bookings and credits in this browser. Reset Demo, in the account menu, restores the original
            offers and sets every wallet back to 10 credits.
          </p>
        </div>
      </div>
    </footer>
  );
}
