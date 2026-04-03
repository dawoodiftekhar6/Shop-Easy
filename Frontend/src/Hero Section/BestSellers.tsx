import SectionPageShell from "./HomepageSections/SectionPageShell";
import BestSellersSection from "./HomepageSections/BestSellersSection";

const BestSellers = () => {
  return (
    <SectionPageShell
      eyebrow="Best Sellers"
      title=""
      description=""
    >
      <BestSellersSection />
    </SectionPageShell>
  );
};

export default BestSellers;
