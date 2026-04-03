import SectionPageShell from "./HomepageSections/SectionPageShell";
import NewArrivalsSection from "./HomepageSections/NewArrivalsSection";

const NewArrivals = () => {
  return (
    <SectionPageShell
      eyebrow="New Arrivals"
      title=""
      description=""
    >
      <NewArrivalsSection />
    </SectionPageShell>
  );
};

export default NewArrivals;
