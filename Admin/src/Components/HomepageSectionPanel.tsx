import HomepageSectionsOverview from "./HomepageSectionsOverview";
import { Link } from "react-router-dom";

type HomepageSectionPanelProps = {
  todayDealsCount: number;
  newArrivalsCount: number;
  bestSellersCount: number;
};

const HomepageSectionPanel = ({
  todayDealsCount,
  newArrivalsCount,
  bestSellersCount,
}: HomepageSectionPanelProps) => {
  return (
    <section className="mb-6 overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-5 text-white sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-amber-300">
          Storefront Collections
        </p>
        <h2 className="mt-1 text-xl font-semibold">
          Manage Today&apos;s Deals, New Arrivals, and Best Sellers
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          This panel tracks the three storefront collection pages linked from
          the frontend header.
        </p>
      </div>

      <div className="p-5 sm:p-6">
        <HomepageSectionsOverview
          todayDealsCount={todayDealsCount}
          newArrivalsCount={newArrivalsCount}
          bestSellersCount={bestSellersCount}
        />

        <div className="flex justify-end">
          <Link
            to="/settings"
            className="inline-flex items-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Open Storefront Settings
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HomepageSectionPanel;
