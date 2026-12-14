import { MAX_ACTIVE_BOOKINGS, STARTING_BALANCE } from "../lib/logic.js";
import { useStore } from "../context/Store.jsx";

export default function Hero({ onWallet }) {
  const { state } = useStore();
  const offers = state.offers.length;
  const stats = [
    [`${offers >= 12 ? `${offers}+` : offers}`, "Skill Offers"],
    [String(STARTING_BALANCE), "Starting Credits"],
    [String(MAX_ACTIVE_BOOKINGS), "Max Active Bookings"],
    ["100%", "Fair Time-Credits"],
  ];

  return (
    <section className="mb-10">
      <div>
        <h1 className="max-w-xl font-sans text-[2rem] font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
          Learn what you need.
          <span className="mt-1 block">Teach what you know.</span>
        </h1>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
          Peer Skill Exchange & Time-Credit Platform — 1 hour taught = 1 hour earned.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#marketplace" className="btn-solid">
            Explore Marketplace
          </a>
          <button type="button" className="btn-secondary" onClick={onWallet}>
            View Credit Wallet
          </button>
        </div>
        <dl className="mt-8 grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
          {stats.map(([value, label]) => (
            <div key={label}>
              <dt className="font-sans text-2xl font-extrabold text-white">{value}</dt>
              <dd className="mt-1 text-[11px] uppercase tracking-wide text-slate-400">{label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
