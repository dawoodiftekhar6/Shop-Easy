import ProductCollectionSection from "./ProductCollectionSection";
import { useBestSellersSection } from "./logic";

const BestSellersSection = () => {
  const state = useBestSellersSection();

  return (
    <ProductCollectionSection
      title="Best Sellers"
      tagLabel="POPULAR"
      loadingCount={6}
      gridClassName="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6"
      errorMessage="Unable to load best sellers right now."
      badgeResolver={(index) =>
        index < 3 ? `#${index + 1} Best Seller` : undefined
      }
      state={state}
    />
  );
};

export default BestSellersSection;
