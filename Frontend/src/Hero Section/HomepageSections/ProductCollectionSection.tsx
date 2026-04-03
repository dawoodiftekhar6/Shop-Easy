import { Link } from "react-router-dom";
import { useGetStorefrontSettingsQuery } from "../../Hooks/ShopPage";
import { normalizeStorefrontSettings } from "../../utils/storefront";
import SectionProductCard from "./SectionProductCard";
import type { ProductCollectionSectionProps } from "./types";

const ProductCollectionSection = ({
  title,
  tagLabel,
  loadingCount,
  gridClassName,
  errorMessage,
  badgeResolver,
  state,
}: ProductCollectionSectionProps) => {
  const { data: storefrontSettingsData } = useGetStorefrontSettingsQuery();
  const storefrontSettings = normalizeStorefrontSettings(storefrontSettingsData);

  return (
    <section>
      <div className="mb-4 flex items-center justify-between sm:mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold text-[#0F1111] sm:text-xl">{title}</h2>
          {tagLabel && (
            <span className="hidden rounded bg-[#232F3E] px-2 py-0.5 text-[10px] font-bold text-[#FF9900] sm:inline-block">
              {tagLabel}
            </span>
          )}
        </div>

        <Link
          to="/shop"
          className="text-xs font-medium text-[#007185] transition-colors hover:text-[#C7511F] sm:text-sm"
        >
          See all →
        </Link>
      </div>

      <div className={gridClassName}>
        {state.isLoading &&
          Array.from({ length: loadingCount }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-lg border border-gray-200 bg-white"
            >
              <div className="aspect-square bg-gray-100" />
              <div className="space-y-2 p-3">
                <div className="h-3 w-3/4 rounded bg-gray-200" />
                <div className="h-3 w-1/2 rounded bg-gray-200" />
                <div className="h-5 w-1/3 rounded bg-gray-200" />
              </div>
            </div>
          ))}

        {state.isError && (
          <div className="col-span-full rounded-lg border border-red-200 bg-red-50 p-6 text-center text-sm text-red-600">
            {errorMessage}
          </div>
        )}

        {!state.isLoading &&
          !state.isError &&
          state.products.map((product, index) => (
            <SectionProductCard
              key={product._id}
              product={product}
              storefrontSettings={storefrontSettings}
              isWished={state.wishlistIds.has(product._id)}
              onOpen={() => state.openProduct(product._id)}
              onCart={() => state.handleCart(product)}
              onWishlist={() => state.handleWishlist(product)}
              badge={badgeResolver?.(index)}
            />
          ))}
      </div>
    </section>
  );
};

export default ProductCollectionSection;
