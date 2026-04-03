type HomepageSectionsOverviewProps = {
  todayDealsCount: number;
  newArrivalsCount: number;
  bestSellersCount: number;
};

const sectionCards = [
  {
    key: "todayDealsCount",
    label: "Today's Deals",
    tone: "bg-rose-50 text-rose-600 border-rose-100",
  },
  {
    key: "newArrivalsCount",
    label: "New Arrivals",
    tone: "bg-sky-50 text-sky-600 border-sky-100",
  },
  {
    key: "bestSellersCount",
    label: "Best Sellers",
    tone: "bg-amber-50 text-amber-700 border-amber-100",
  },
] as const;

const HomepageSectionsOverview = ({
  todayDealsCount,
  newArrivalsCount,
  bestSellersCount,
}: HomepageSectionsOverviewProps) => {
  const values = {
    todayDealsCount,
    newArrivalsCount,
    bestSellersCount,
  };

  return (
    <section className="mb-6 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-slate-800">
          Section Status
        </h2>
        <p className="text-xs text-slate-400">
          Products currently assigned to Today&apos;s Deals, New Arrivals, and
          Best Sellers.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {sectionCards.map((card) => (
          <div
            key={card.key}
            className={`rounded-xl border px-4 py-3 ${card.tone}`}
          >
            <p className="text-[11px] font-medium uppercase tracking-wide opacity-80">
              {card.label}
            </p>
            <p className="mt-2 text-2xl font-semibold">
              {values[card.key].toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default HomepageSectionsOverview;
