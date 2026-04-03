import ProductCollectionSection from "./ProductCollectionSection";
import { useNewArrivalsSection } from "./logic";

const NewArrivalsSection = () => {
  const state = useNewArrivalsSection();

  return (
    <ProductCollectionSection
      title="New Arrivals"
      tagLabel="JUST IN"
      loadingCount={8}
      gridClassName="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4"
      errorMessage="Unable to load new arrivals right now."
      badgeResolver={(index) => (index < 2 ? "New" : undefined)}
      state={state}
    />
  );
};

export default NewArrivalsSection;
