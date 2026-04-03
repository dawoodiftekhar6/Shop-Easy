import ProductCollectionSection from "./ProductCollectionSection";
import { useTodayDealsSection } from "./logic";

const TodaysDealsSection = () => {
  const state = useTodayDealsSection();

  return (
    <ProductCollectionSection
      title="Today's Deals"
      tagLabel="LIMITED"
      loadingCount={6}
      gridClassName="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6"
      errorMessage="Unable to load today's deals right now."
      badgeResolver={(index) => (index === 0 ? "Top deal" : undefined)}
      state={state}
    />
  );
};

export default TodaysDealsSection;
