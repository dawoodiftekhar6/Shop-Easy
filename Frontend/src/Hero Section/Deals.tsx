import SectionPageShell from "./HomepageSections/SectionPageShell";
import TodaysDealsSection from "./HomepageSections/TodaysDealsSection";

const Deals = () => {
  return (
    <SectionPageShell
      eyebrow="Today's Deals"
      title=""
      description=""
    >
      <TodaysDealsSection />
    </SectionPageShell>
  );
};

export default Deals;
