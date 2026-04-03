import RatingStars from "../../Components/RatingStars";
import {
  formatDeliveryThreshold,
  getDeliveryCharge,
  qualifiesForFreeDelivery,
} from "../../utils/storefront";
import type { HeroSectionCardProps } from "./types";

const SectionProductCard = ({
  product,
  storefrontSettings,
  isWished,
  onOpen,
  onCart,
  onWishlist,
  badge,
}: HeroSectionCardProps) => {
  const mrp = Number(product.mrp || product.price || 0);
  const selling = Number(product.price || 0);
  const discount = Number(product.discount || 0);
  const showCut = mrp > selling;
  const reviewCount = Number(product.reviewCount || product.numReviews || 0);
  const salesCount = Number(product.salesCount || 0);
  const rating = Number(product.rating || 0);
  const isFreeDelivery = qualifiesForFreeDelivery(selling, storefrontSettings);
  const deliveryCharge = getDeliveryCharge(selling, storefrontSettings);
  const deliveryLabel = isFreeDelivery
    ? "FREE delivery"
    : `Delivery ₹${deliveryCharge.toLocaleString("en-IN")}`;

  return (
    <div
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          onOpen();
        }
      }}
      className="group relative flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.08)]"
    >
      <div className="relative aspect-square overflow-hidden bg-[#F7F7F7]">
        <img
          src={product.image}
          alt={product.name}
          className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-105 sm:p-4"
          loading="lazy"
          onError={(event) => {
            event.currentTarget.src =
              "https://via.placeholder.com/600x600?text=No+Image";
          }}
        />

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onWishlist(event);
          }}
          aria-label="Toggle wishlist"
          aria-pressed={isWished}
          className={`absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 sm:h-9 sm:w-9 ${
            isWished
              ? "text-red-500"
              : "text-gray-400 opacity-0 group-hover:opacity-100"
          }`}
        >
          <svg
            className="h-4 w-4 sm:h-[18px] sm:w-[18px]"
            fill={isWished ? "currentColor" : "none"}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
        </button>

        {badge ? (
          <span className="absolute left-0 top-2 z-10 rounded-r-sm bg-[#CC0C39] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-sm sm:text-[11px]">
            {badge}
          </span>
        ) : showCut && discount > 0 ? (
          <span className="absolute left-0 top-2 z-10 rounded-r-sm bg-[#CC0C39] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-sm sm:text-[11px]">
            {discount}% off
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
        <h3 className="mb-1 line-clamp-2 text-[12px] leading-[1.3] text-[#0F1111] transition-colors group-hover:text-[#C7511F] sm:text-[13px] sm:leading-[1.4]">
          {product.name}
        </h3>

        {rating > 0 && (
          <div className="mb-1 flex items-center gap-1">
            <RatingStars
              rating={rating}
              starSize={12}
              emptyClassName="text-slate-200"
              filledClassName="text-[#FFA41C]"
            />
            <span className="text-[10px] font-medium text-[#007185] sm:text-[11px]">
              {rating.toFixed(1)}
            </span>
            {reviewCount > 0 && (
              <span className="text-[10px] text-[#007185] sm:text-[11px]">
                ({reviewCount.toLocaleString()})
              </span>
            )}
          </div>
        )}

        {salesCount > 0 && (
          <p className="mb-1 text-[10px] font-medium text-[#565959] sm:text-[11px]">
            {salesCount.toLocaleString()} sold
          </p>
        )}

        <div className="mt-auto">
          {showCut && discount > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-medium text-[#CC0C39] sm:text-xs">
                {discount}% off
              </span>
              <span className="text-[10px] text-[#565959]">Limited time deal</span>
            </div>
          )}

          <div className="flex items-baseline gap-0.5">
            <span className="text-[11px] text-[#0F1111]">Rs</span>
            <span className="text-[18px] font-medium leading-none text-[#0F1111] sm:text-[22px]">
              {selling.toLocaleString("en-IN")}
            </span>
          </div>

          {showCut && (
            <p className="text-[10px] text-[#565959] sm:text-[11px]">
              M.R.P: <span className="line-through">Rs{mrp.toLocaleString("en-IN")}</span>
            </p>
          )}

          <p
            className={`mt-0.5 text-[10px] font-medium sm:text-[11px] ${
              isFreeDelivery ? "text-[#067D62]" : "text-[#565959]"
            }`}
          >
            {deliveryLabel}
          </p>
          {false && (
            <p className="mt-0.5 text-[10px] text-[#565959]">
              Free delivery from ₹{formatDeliveryThreshold(storefrontSettings)}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onCart(event);
          }}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-3 py-2 text-[11px] font-medium text-[#0F1111] shadow-sm transition-all duration-150 hover:from-[#F5D78E] hover:to-[#EEB933] active:scale-[0.97] active:shadow-inner sm:py-2.5 sm:text-xs"
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"
            />
          </svg>
          Add to Cart
        </button>
      </div>
    </div>
  );
};

export default SectionProductCard;
