import { useEffect, useState } from "react";
import { StoreProvider } from "./context/Store.jsx";
import Header from "./components/Header.jsx";
import Marketplace from "./components/Marketplace.jsx";
import Wallet from "./components/Wallet.jsx";
import Sessions from "./components/Sessions.jsx";
import MentorDesk from "./components/MentorDesk.jsx";
import Learning from "./components/Learning.jsx";
import Assistant from "./components/Assistant.jsx";
import Footer from "./components/Footer.jsx";
import Hero from "./components/Hero.jsx";
import Constellation from "./components/Constellation.jsx";

function Shell() {
  const [tab, setTab] = useState("market");
  const [banner, setBanner] = useState("");
  const [marketFocus, setMarketFocus] = useState(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantAsk, setAssistantAsk] = useState({ seed: 0, prompt: "" });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [level, setLevel] = useState("All");
  const [sort, setSort] = useState("cost-asc");
  const [panel, setPanel] = useState(null);

  useEffect(() => {
    if (!marketFocus) return;
    setQuery(marketFocus.query || "");
    setCategory(marketFocus.category || "All");
    setLevel(marketFocus.level || "All");
    setSort(marketFocus.sort || "rating-desc");
    setPanel(marketFocus.level && marketFocus.level !== "All" ? "filter" : null);
  }, [marketFocus]);

  const clearSearch = () => {
    setQuery("");
    setCategory("All");
    setLevel("All");
    setSort("cost-asc");
    setPanel(null);
    setMarketFocus(null);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [tab]);

  const go = (next) => setTab(next);

  return (
    <div className="relative flex min-h-screen flex-col">
      <Constellation />
      <div className="relative z-10 flex min-h-screen flex-col">
      <Header
        tab={tab}
        onTab={go}
        search={
          tab === "market"
            ? {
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
                assistantSet: Boolean(marketFocus?.offerIds?.length),
                onClear: clearSearch,
              }
            : null
        }
      />
      <div className="mx-auto w-full max-w-[1400px] flex-1 overflow-x-clip px-4 pb-24 pt-6 sm:pb-6 lg:px-6">
        <main className="min-w-0">
          {tab === "market" && (
            <>
            <Hero onWallet={() => go("wallet")} />
            <Marketplace
              banner={banner}
              focus={marketFocus}
              query={query}
              category={category}
              level={level}
              sort={sort}
              onGoSessions={() => {
                setBanner("");
                go("sessions");
              }}
            />
            </>
          )}
          {tab === "learn" && (
            <Learning
              onAsk={(prompt) => {
                setAssistantAsk({ seed: Date.now(), prompt });
                setAssistantOpen(true);
              }}
            />
          )}
          {tab === "wallet" && <Wallet />}
          {tab === "sessions" && <Sessions onOpenLearning={() => go("learn")} />}
          {tab === "mentor" && (
            <MentorDesk
              onViewMarket={() => {
                setBanner("Your new skill offer is listed in the marketplace.");
                go("market");
              }}
            />
          )}
        </main>
      </div>
      <Footer onTab={go} />
      <Assistant
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        seed={assistantAsk.seed}
        prompt={assistantAsk.prompt}
        onApply={(result) => {
          setMarketFocus({
            nonce: Date.now(),
            query: result.query,
            category: result.category,
            level: result.level,
            sort: result.sort,
            offerIds: result.offerIds,
            openOfferId: result.openOfferId,
          });
          setTab("market");
        }}
      />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
