import { Package } from "lucide-react";

type SectionFormState = {
  isTodayDeal: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
};

type HomepageSectionSelectorProps = {
  value: SectionFormState;
  onToggle: (name: keyof SectionFormState, checked: boolean) => void;
  description: string;
};

const sectionOptions: {
  name: keyof SectionFormState;
  label: string;
  description: string;
}[] = [
  {
    name: "isTodayDeal",
    label: "Today's Deals",
    description: "Shows in the deals section",
  },
  {
    name: "isNewArrival",
    label: "New Arrivals",
    description: "Highlights it as newly launched",
  },
  {
    name: "isBestSeller",
    label: "Best Sellers",
    description: "Pins it inside the best sellers rail",
  },
];

const HomepageSectionSelector = ({
  value,
  onToggle,
  description,
}: HomepageSectionSelectorProps) => {
  return (
    <section className="space-y-5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
          <Package className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-medium text-slate-800">
            Hero Section Components
          </h2>
          <p className="text-xs text-slate-400">{description}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {sectionOptions.map((option) => (
          <label
            key={option.name}
            className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3"
          >
            <input
              type="checkbox"
              checked={value[option.name]}
              onChange={(event) => onToggle(option.name, event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <p className="text-sm font-medium text-slate-700">{option.label}</p>
              <p className="text-[11px] text-slate-400">{option.description}</p>
            </div>
          </label>
        ))}
      </div>
    </section>
  );
};

export default HomepageSectionSelector;
