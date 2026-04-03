import { Link, useNavigate } from "react-router-dom";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type WheelEvent as ReactWheelEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  useGetProductsQuery,
  useGetStorefrontSettingsQuery,
} from "../Hooks/ShopPage";
import { useAppDispatch, useAppSelector } from "../Hooks/Hook";
import { addToCart } from "../Hooks/CartPage";
import { toggleWishlist } from "../Hooks/WishList";
import RatingStars from "../Components/RatingStars";
import {
  formatDeliveryThreshold,
  normalizeStorefrontSettings,
} from "../utils/storefront";

/* ───────────────── types ───────────────── */
type ProductUI = {
  _id: string;
  name: string;
  price: number | string;
  actualPrice?: number | string;
  mrp?: number | string;
  discount?: number | string;
  image?: string;
  images?: string[];
  variants?: { color?: string; image?: string }[];
  salesCount?: number;
  sold?: number;
  rating?: number;
  reviews?: number;
  category?: string;
  description?: string;
  stock?: number;
  createdAt?: string;
};

/* ───────────────── helpers ───────────────── */
const Stars = ({ rating, size = 14 }: { rating: number; size?: number }) => (
  <RatingStars
    rating={rating}
    starSize={size}
    emptyClassName="text-slate-200"
    filledClassName="text-[#FFA41C]"
  />
);

const toNumber = (v: number | string | undefined | null): number => {
  if (v === undefined || v === null) return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const getProductImage = (p: ProductUI): string => {
  if (p.image && typeof p.image === "string" && p.image.trim() !== "") {
    return p.image;
  }

  if (Array.isArray(p.images) && p.images.length > 0) {
    const first = p.images[0];
    if (typeof first === "string" && first.trim() !== "") return first;
  }

  if (Array.isArray(p.variants) && p.variants.length > 0) {
    const v = p.variants.find((v) => v.image && typeof v.image === "string");
    if (v?.image) return v.image;
  }

  return "https://via.placeholder.com/600x600?text=No+Image";
};

const getMrpAndSelling = (p: ProductUI) => {
  const hasMrp =
    p.mrp !== undefined && p.mrp !== null && String(p.mrp).trim() !== "";

  const mrp = hasMrp ? toNumber(p.mrp) : toNumber(p.price);
  const selling = hasMrp
    ? toNumber(p.price)
    : toNumber(p.actualPrice ?? p.price);

  return {
    mrp: Number.isFinite(mrp) ? mrp : 0,
    selling: Number.isFinite(selling) ? selling : 0,
  };
};

const getDiscountPct = (p: ProductUI, mrp: number, selling: number) => {
  if (
    p.discount !== undefined &&
    p.discount !== null &&
    String(p.discount).trim() !== ""
  ) {
    const d = toNumber(p.discount);
    if (Number.isFinite(d)) return clamp(Math.round(d), 0, 100);
  }

  if (mrp > 0 && selling <= mrp) {
    return clamp(Math.round(((mrp - selling) / mrp) * 100), 0, 100);
  }

  return 0;
};

const getSalesCount = (p: ProductUI): number =>
  toNumber(p.salesCount) || toNumber(p.sold) || 0;

const getProductRating = (p: ProductUI): number => {
  const r = toNumber(p.rating);
  return r > 0 ? Math.min(r, 5) : 0;
};

/* ── category style palette ── */
const CATEGORY_COLORS = [
  { bg: "bg-blue-50", border: "border-blue-200" },
  { bg: "bg-pink-50", border: "border-pink-200" },
  { bg: "bg-emerald-50", border: "border-emerald-200" },
  { bg: "bg-amber-50", border: "border-amber-200" },
  { bg: "bg-purple-50", border: "border-purple-200" },
  { bg: "bg-indigo-50", border: "border-indigo-200" },
  { bg: "bg-rose-50", border: "border-rose-200" },
  { bg: "bg-teal-50", border: "border-teal-200" },
  { bg: "bg-cyan-50", border: "border-cyan-200" },
  { bg: "bg-orange-50", border: "border-orange-200" },
];

/* ── sub-components ── */
const ScrollArrow = ({
  direction,
  onClick,
}: {
  direction: "left" | "right";
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className={`absolute top-1/2 z-10 hidden -translate-y-1/2 items-center justify-center opacity-0 transition-opacity group-hover/scroll:opacity-100 sm:flex ${
      direction === "left" ? "left-0" : "right-0"
    }`}
  >
    <div className="rounded-full border border-gray-300 bg-white p-2 shadow-lg transition-transform hover:scale-110 active:scale-95">
      <svg
        className="h-4 w-4 text-[#0F1111]"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d={direction === "left" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
        />
      </svg>
    </div>
  </button>
);

/* ═══════════════════════════════════════
   HOME
   ═══════════════════════════════════════ */
const Home = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();


  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const dealsScrollRef = useRef<HTMLDivElement>(null);
  const trendingScrollRef = useRef<HTMLDivElement>(null);
  const newArrivalsScrollRef = useRef<HTMLDivElement>(null);

  /* category marquee refs */
  const categoryTrackRef = useRef<HTMLDivElement>(null);
  const categorySegmentARef = useRef<HTMLDivElement>(null);
  const categorySegmentBRef = useRef<HTMLDivElement>(null);
  const categoryPausedRef = useRef(false);
  const categoryDraggingRef = useRef(false);
  const categoryTouchingRef = useRef(false);
  const categoryMovedRef = useRef(false);
  const categoryStartXRef = useRef(0);
  const categoryStartTranslateRef = useRef(0);
  const categoryTouchStartXRef = useRef(0);
  const categoryTouchStartTranslateRef = useRef(0);
  const categoryTranslateRef = useRef(0);
  const categoryLoopDistanceRef = useRef(0);
  const categoryRafRef = useRef<number>(0);
  const categoryLastTimeRef = useRef<number>(0);
  const categoryResumeTimeoutRef = useRef<number | null>(null);

  const wishlistItems = useAppSelector((s) => s.wishlist.items);
  const wishlistIds = useMemo(
    () => new Set(wishlistItems.map((x) => x._id)),
    [wishlistItems]
  );

  const { data: allProducts = [], isLoading } = useGetProductsQuery() as {
    data?: ProductUI[];
    isLoading: boolean;
    isError: boolean;
  };

  const { data: storefrontSettingsData } = useGetStorefrontSettingsQuery();
  const storefrontSettings = normalizeStorefrontSettings(storefrontSettingsData);
  const freeDeliveryThresholdLabel =
    formatDeliveryThreshold(storefrontSettings);



  /* ── derived data ── */
  const productCategories = useMemo(() => {
    const catMap = new Map<
      string,
      { count: number; image: string; topProduct: ProductUI }
    >();

    allProducts.forEach((p) => {
      if (p.category) {
        if (!catMap.has(p.category)) {
          catMap.set(p.category, {
            count: 0,
            image: getProductImage(p),
            topProduct: p,
          });
        }

        const entry = catMap.get(p.category)!;
        entry.count++;

        if (toNumber(p.rating) > toNumber(entry.topProduct.rating)) {
          entry.image = getProductImage(p);
          entry.topProduct = p;
        }
      }
    });

    return Array.from(catMap.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .map(([name, data], index) => ({
        name,
        count: data.count,
        image: data.image,
        style: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
      }));
  }, [allProducts]);

  const dealProducts = useMemo(
    () =>
      [...allProducts]
        .map((p) => {
          const { mrp, selling } = getMrpAndSelling(p);
          return { p, discount: getDiscountPct(p, mrp, selling) };
        })
        .filter((x) => x.discount > 0)
        .sort((a, b) => b.discount - a.discount)
        .slice(0, 12)
        .map((x) => x.p),
    [allProducts]
  );

  const trendingProducts = useMemo(
    () =>
      [...allProducts]
        .sort((a, b) => {
          const s = getSalesCount(b) - getSalesCount(a);
          return s !== 0 ? s : toNumber(b.rating) - toNumber(a.rating);
        })
        .slice(0, 12),
    [allProducts]
  );

  const newArrivals = useMemo(
    () =>
      [...allProducts]
        .sort(
          (a, b) =>
            new Date(b.createdAt ?? 0).getTime() -
            new Date(a.createdAt ?? 0).getTime()
        )
        .slice(0, 12),
    [allProducts]
  );

  const maxDiscount = useMemo(() => {
    if (dealProducts.length === 0) return 0;
    const { mrp, selling } = getMrpAndSelling(dealProducts[0]);
    return getDiscountPct(dealProducts[0], mrp, selling);
  }, [dealProducts]);

  /* ── navigation ── */
  const openProduct = (id: string) => navigate(`/product/${id}`);
  const navigateToCategory = (category: string) =>
    navigate(`/shop?category=${encodeURIComponent(category)}`);

  /* ── normal horizontal scroll helper ── */
  const scrollContainer = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: "left" | "right"
  ) => {
    if (ref.current) {
      ref.current.scrollBy({
        left:
          direction === "left"
            ? -ref.current.clientWidth * 0.75
            : ref.current.clientWidth * 0.75,
        behavior: "smooth",
      });
    }
  };

  /* ── category marquee helpers ── */
  const applyCategoryTransform = () => {
    const track = categoryTrackRef.current;
    if (!track) return;
    track.style.transform = `translate3d(${-categoryTranslateRef.current}px, 0, 0)`;
  };

  const measureCategoryLoopDistance = () => {
    const first = categorySegmentARef.current;
    const second = categorySegmentBRef.current;
    if (!first || !second) return 0;

    const distance = second.offsetLeft - first.offsetLeft;
    categoryLoopDistanceRef.current = distance;
    return distance;
  };

  const normalizeCategoryTranslate = () => {
    const distance = categoryLoopDistanceRef.current || measureCategoryLoopDistance();
    if (distance <= 0) return;

    while (categoryTranslateRef.current >= distance) {
      categoryTranslateRef.current -= distance;
    }

    while (categoryTranslateRef.current < 0) {
      categoryTranslateRef.current += distance;
    }

    applyCategoryTransform();
  };

  const clearCategoryResumeTimeout = () => {
    if (categoryResumeTimeoutRef.current) {
      window.clearTimeout(categoryResumeTimeoutRef.current);
      categoryResumeTimeoutRef.current = null;
    }
  };

  const pauseCategoryAutoScroll = () => {
    categoryPausedRef.current = true;
    clearCategoryResumeTimeout();
  };

  const resumeCategoryAutoScroll = () => {
    clearCategoryResumeTimeout();
    categoryResumeTimeoutRef.current = window.setTimeout(() => {
      categoryPausedRef.current = false;
      categoryLastTimeRef.current = 0;
    }, 120);
  };

  useEffect(() => {
    const track = categoryTrackRef.current;
    if (!track || productCategories.length === 0) return;

    const setup = () => {
      categoryTranslateRef.current = 0;
      measureCategoryLoopDistance();
      applyCategoryTransform();
      categoryLastTimeRef.current = 0;
    };

    const setupAfterPaint = () => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setup();
        });
      });
    };

    setupAfterPaint();

    const speedPxPerMs = 0.08;

    const animate = (time: number) => {
      if (!categoryLastTimeRef.current) {
        categoryLastTimeRef.current = time;
      }

      const delta = time - categoryLastTimeRef.current;
      categoryLastTimeRef.current = time;

      if (
        !categoryPausedRef.current &&
        !categoryDraggingRef.current &&
        !categoryTouchingRef.current
      ) {
        const distance =
          categoryLoopDistanceRef.current || measureCategoryLoopDistance();

        if (distance > 0) {
          categoryTranslateRef.current += delta * speedPxPerMs;

          if (categoryTranslateRef.current >= distance) {
            categoryTranslateRef.current -= distance;
          }

          applyCategoryTransform();
        }
      }

      categoryRafRef.current = window.requestAnimationFrame(animate);
    };

    categoryRafRef.current = window.requestAnimationFrame(animate);

    const handleResize = () => {
      setupAfterPaint();
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.cancelAnimationFrame(categoryRafRef.current);
      window.removeEventListener("resize", handleResize);
      clearCategoryResumeTimeout();
    };
  }, [productCategories.length]);

  const handleCategoryMouseEnter = () => {
    pauseCategoryAutoScroll();
  };

  const handleCategoryMouseLeave = () => {
    categoryDraggingRef.current = false;
    normalizeCategoryTranslate();
    resumeCategoryAutoScroll();
  };

  const handleCategoryMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    pauseCategoryAutoScroll();
    categoryDraggingRef.current = true;
    categoryMovedRef.current = false;
    categoryStartXRef.current = e.clientX;
    categoryStartTranslateRef.current = categoryTranslateRef.current;
  };

  const handleCategoryMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!categoryDraggingRef.current) return;

    e.preventDefault();

    const walk = (e.clientX - categoryStartXRef.current) * 1.2;

    if (Math.abs(walk) > 4) {
      categoryMovedRef.current = true;
    }

    categoryTranslateRef.current = categoryStartTranslateRef.current - walk;
    normalizeCategoryTranslate();
  };

  const handleCategoryMouseUp = () => {
    categoryDraggingRef.current = false;
    setTimeout(() => {
      categoryMovedRef.current = false;
    }, 80);
    normalizeCategoryTranslate();
    resumeCategoryAutoScroll();
  };

  const handleCategoryWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    pauseCategoryAutoScroll();

    const delta =
      Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;

    categoryTranslateRef.current += delta;
    normalizeCategoryTranslate();

    resumeCategoryAutoScroll();
  };

  const handleCategoryTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;

    pauseCategoryAutoScroll();
    categoryTouchingRef.current = true;
    categoryMovedRef.current = false;
    categoryTouchStartXRef.current = touch.clientX;
    categoryTouchStartTranslateRef.current = categoryTranslateRef.current;
  };

  const handleCategoryTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;

    const walk = (touch.clientX - categoryTouchStartXRef.current) * 1.2;

    if (Math.abs(walk) > 4) {
      categoryMovedRef.current = true;
    }

    categoryTranslateRef.current = categoryTouchStartTranslateRef.current - walk;
    normalizeCategoryTranslate();
  };

  const handleCategoryTouchEnd = () => {
    categoryTouchingRef.current = false;
    setTimeout(() => {
      categoryMovedRef.current = false;
    }, 80);
    normalizeCategoryTranslate();
    resumeCategoryAutoScroll();
  };

  const handleCategoryItemClick = (cb: () => void) => {
    if (categoryMovedRef.current) return;
    cb();
  };

  /* ── dispatch helpers ── */
  const handleCart = (product: ProductUI) => {
    const { selling } = getMrpAndSelling(product);
    dispatch(
      addToCart({
        _id: product._id,
        name: product.name,
        price: selling,
        image: getProductImage(product),
      })
    );

    setAddedIds((prev) => new Set(prev).add(product._id));

    setTimeout(
      () =>
        setAddedIds((prev) => {
          const next = new Set(prev);
          next.delete(product._id);
          return next;
        }),
      1800
    );
  };

  const handleWishlist = (product: ProductUI) => {
    const { selling } = getMrpAndSelling(product);
    dispatch(
      toggleWishlist({
        _id: product._id,
        name: product.name,
        price: selling,
        image: getProductImage(product),
      })
    );
  };

  /* ── reusable product card ── */
  const renderProductCard = (p: ProductUI) => {
    const { mrp, selling } = getMrpAndSelling(p);
    const discount = getDiscountPct(p, mrp, selling);
    const rating = getProductRating(p);
    const image = getProductImage(p);
    const isWished = wishlistIds.has(p._id);
    const justAdded = addedIds.has(p._id);
    const showCut = mrp > selling;

    return (
      <div
        key={p._id}
        onClick={() => openProduct(p._id)}
        className="group/card relative w-[160px] min-w-[160px] cursor-pointer overflow-hidden rounded-xl border border-gray-200 bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_6px_24px_rgba(0,0,0,0.08)] sm:w-[195px] sm:min-w-[195px]"
      >
        {discount > 0 && showCut && (
          <div className="absolute left-0 top-2 z-10 rounded-r-md bg-[#CC0C39] px-2 py-0.5">
            <span className="text-[10px] font-bold text-white">
              {discount}% off
            </span>
          </div>
        )}

        <button
          onClick={(e) => {
            e.stopPropagation();
            handleWishlist(p);
          }}
          className={`absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur-sm transition-all duration-200 hover:scale-110 ${
            isWished
              ? "text-red-500"
              : "text-gray-400 opacity-0 group-hover/card:opacity-100"
          }`}
        >
          <svg
            className="h-3.5 w-3.5"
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

        <div className="flex h-[140px] items-center justify-center bg-[#F7F8FA] p-3 sm:h-[170px]">
          <img
            src={image}
            alt={p.name}
            className="max-h-full max-w-full object-contain transition-transform duration-500 group-hover/card:scale-105"
            loading="lazy"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src =
                "https://via.placeholder.com/200?text=No+Image";
            }}
          />
        </div>

        <div className="p-2.5 sm:p-3">
          <h3 className="line-clamp-2 min-h-[2.4em] text-[11px] leading-tight text-[#0F1111] transition-colors group-hover/card:text-[#C45500] sm:text-[13px]">
            {p.name}
          </h3>

          {rating > 0 && (
            <div className="mt-1 flex items-center gap-1">
              <Stars rating={rating} size={11} />
              <span className="text-[10px] text-[#007185]">
                {rating.toFixed(1)}
              </span>
            </div>
          )}

          <div className="mt-1.5">
            <div className="flex items-baseline gap-0.5">
              <span className="text-[10px] text-[#0F1111]">₹</span>
              <span className="text-[16px] font-medium leading-none text-[#0F1111] sm:text-[18px]">
                {selling.toLocaleString()}
              </span>
            </div>
            {showCut && (
              <p className="mt-0.5 text-[10px] text-[#565959]">
                M.R.P:{" "}
                <span className="line-through">₹{mrp.toLocaleString()}</span>
              </p>
            )}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              handleCart(p);
            }}
            className={`mt-2 flex w-full items-center justify-center gap-1 rounded-full py-[6px] text-[10px] font-semibold shadow-sm transition-all duration-150 active:scale-[0.96] sm:py-[7px] sm:text-[11px] ${
              justAdded
                ? "border border-[#067D62] bg-[#067D62] text-white"
                : "border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] text-[#0F1111] hover:from-[#F5D78E] hover:to-[#EEB933]"
            }`}
          >
            {justAdded ? (
              <>
                <svg
                  className="h-3 w-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="3"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                Added
              </>
            ) : (
              <>
                <svg
                  className="h-3 w-3"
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
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  /* ═══════════════════════════════════════
     LOADING
     ═══════════════════════════════════════ */
  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#EAEDED]">
        <div className="h-1 w-full bg-gradient-to-r from-[#FF9900] via-[#FFA41C] to-[#FFD814]" />
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-[3px] border-[#FFD814] border-t-[#131921]" />
          <p className="text-sm font-medium text-[#565959]">
            Loading amazing deals…
          </p>
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════
     JSX
     ═══════════════════════════════════════ */
  return (
    <div className="min-h-screen bg-[#EAEDED]">
      <div className="h-1 w-full bg-gradient-to-r from-[#FF9900] via-[#FFA41C] to-[#FFD814]" />

      <div className="mx-auto w-full px-[2px] pt-4 sm:pt-6">
        <div className="space-y-5 pb-10 sm:space-y-8 sm:pb-16">
          {/* ═══════ CATEGORY CIRCLES AUTO SCROLL ═══════ */}
          {productCategories.length > 0 && (
            <section className="rounded-2xl border border-gray-200 bg-white py-5 shadow-sm sm:py-7">
              <div
                onMouseEnter={handleCategoryMouseEnter}
                onMouseLeave={handleCategoryMouseLeave}
                onMouseDown={handleCategoryMouseDown}
                onMouseMove={handleCategoryMouseMove}
                onMouseUp={handleCategoryMouseUp}
                onWheel={handleCategoryWheel}
                onTouchStart={handleCategoryTouchStart}
                onTouchMove={handleCategoryTouchMove}
                onTouchEnd={handleCategoryTouchEnd}
                className="overflow-hidden px-[2px] sm:px-[2px]"
                style={{ touchAction: "pan-y" }}
              >
                <div
                  ref={categoryTrackRef}
                  className="flex w-max gap-5 sm:gap-8"
                  style={{ willChange: "transform" }}
                >
                  <div
                    ref={categorySegmentARef}
                    className="flex w-max gap-5 sm:gap-8"
                  >
                    {productCategories.map((cat) => (
                      <button
                        key={`seg-a-${cat.name}`}
                        onClick={() =>
                          handleCategoryItemClick(() =>
                            navigateToCategory(cat.name)
                          )
                        }
                        className="group/item flex flex-shrink-0 flex-col items-center gap-2.5 sm:gap-3"
                      >
                        <div
                          className={`h-[120px] w-[120px] overflow-hidden rounded-full border-[3px] ${cat.style.border} ${cat.style.bg} p-[6px] shadow-lg transition-all duration-300 group-hover/item:scale-105 group-hover/item:border-[#FF9900] group-hover/item:shadow-xl sm:h-[152px] sm:w-[152px] sm:border-4 sm:p-2`}
                        >
                          <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white">
                            <img
                              src={cat.image}
                              alt={cat.name}
                              draggable={false}
                              className="h-[80%] w-[80%] object-contain transition-transform duration-500 group-hover/item:scale-110"
                              onError={(e) => {
                                const el = e.currentTarget as HTMLImageElement;
                                el.style.display = "none";
                                const parent = el.parentElement;
                                if (parent) {
                                  const fallback =
                                    document.createElement("span");
                                  fallback.className =
                                    "text-3xl sm:text-4xl font-bold text-gray-300";
                                  fallback.textContent = cat.name
                                    .charAt(0)
                                    .toUpperCase();
                                  parent.appendChild(fallback);
                                }
                              }}
                            />
                          </div>
                        </div>

                        <span className="max-w-[120px] truncate text-xs font-bold text-[#0F1111] transition-colors group-hover/item:text-[#C45500] sm:max-w-[152px] sm:text-sm">
                          {cat.name}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div
                    ref={categorySegmentBRef}
                    className="flex w-max gap-5 sm:gap-8"
                  >
                    {productCategories.map((cat) => (
                      <button
                        key={`seg-b-${cat.name}`}
                        onClick={() =>
                          handleCategoryItemClick(() =>
                            navigateToCategory(cat.name)
                          )
                        }
                        className="group/item flex flex-shrink-0 flex-col items-center gap-2.5 sm:gap-3"
                      >
                        <div
                          className={`h-[120px] w-[120px] overflow-hidden rounded-full border-[3px] ${cat.style.border} ${cat.style.bg} p-[6px] shadow-lg transition-all duration-300 group-hover/item:scale-105 group-hover/item:border-[#FF9900] group-hover/item:shadow-xl sm:h-[152px] sm:w-[152px] sm:border-4 sm:p-2`}
                        >
                          <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white">
                            <img
                              src={cat.image}
                              alt={cat.name}
                              draggable={false}
                              className="h-[80%] w-[80%] object-contain transition-transform duration-500 group-hover/item:scale-110"
                              onError={(e) => {
                                const el = e.currentTarget as HTMLImageElement;
                                el.style.display = "none";
                                const parent = el.parentElement;
                                if (parent) {
                                  const fallback =
                                    document.createElement("span");
                                  fallback.className =
                                    "text-3xl sm:text-4xl font-bold text-gray-300";
                                  fallback.textContent = cat.name
                                    .charAt(0)
                                    .toUpperCase();
                                  parent.appendChild(fallback);
                                }
                              }}
                            />
                          </div>
                        </div>

                        <span className="max-w-[120px] truncate text-xs font-bold text-[#0F1111] transition-colors group-hover/item:text-[#C45500] sm:max-w-[152px] sm:text-sm">
                          {cat.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ═══════ TOP DEALS CAROUSEL ═══════ */}
          {dealProducts.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[#0F1111] sm:text-lg">
                    Top Deals
                  </h2>
                  <span className="rounded bg-[#CC0C39] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                    {maxDiscount > 0 ? `Up to ${maxDiscount}% off` : "Sale"}
                  </span>
                </div>
                <Link
                  to="/shop"
                  className="text-[11px] font-medium text-[#007185] transition-colors hover:text-[#C45500] sm:text-sm"
                >
                  View all →
                </Link>
              </div>

              <div className="group/scroll relative">
                <ScrollArrow
                  direction="left"
                  onClick={() => scrollContainer(dealsScrollRef, "left")}
                />
                <div
                  ref={dealsScrollRef}
                  className="flex gap-3 overflow-x-auto px-4 py-4 scrollbar-hide"
                >
                  {dealProducts.map((p) => renderProductCard(p))}
                </div>
                <ScrollArrow
                  direction="right"
                  onClick={() => scrollContainer(dealsScrollRef, "right")}
                />
              </div>
            </section>
          )}

          {/* ═══════ TRENDING ═══════ */}
          {trendingProducts.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[#0F1111] sm:text-lg">
                    Trending Now
                  </h2>
                  <span className="rounded bg-[#232F3E] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                    Popular
                  </span>
                </div>
                <Link
                  to="/shop"
                  className="text-[11px] font-medium text-[#007185] transition-colors hover:text-[#C45500] sm:text-sm"
                >
                  View all →
                </Link>
              </div>

              <div className="group/scroll relative">
                <ScrollArrow
                  direction="left"
                  onClick={() => scrollContainer(trendingScrollRef, "left")}
                />
                <div
                  ref={trendingScrollRef}
                  className="flex gap-3 overflow-x-auto px-4 py-4 scrollbar-hide"
                >
                  {trendingProducts.map((p) => renderProductCard(p))}
                </div>
                <ScrollArrow
                  direction="right"
                  onClick={() => scrollContainer(trendingScrollRef, "right")}
                />
              </div>
            </section>
          )}

          {/* ═══════ PROMO BANNER ═══════ */}
          {dealProducts.length > 0 && productCategories.length > 0 && (
            <section className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#232F3E] to-[#37475A]">
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#FF9900]/10 blur-[80px]" />
                <div className="absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-blue-500/10 blur-[60px]" />
              </div>

              <div className="relative grid items-center gap-6 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[1fr_auto] lg:gap-12">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#CC0C39] px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-white">
                      Sale
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white sm:text-2xl lg:text-3xl">
                    Up to{" "}
                    <span className="text-[#FF9900]">{maxDiscount}% OFF</span>
                    <br />
                    across {productCategories.length} categories
                  </h2>
                  <p className="max-w-md text-sm text-gray-300">
                    Free delivery on orders above ₹{freeDeliveryThresholdLabel}.
                  </p>
                  <Link
                    to="/shop"
                    className="group inline-flex items-center gap-2 rounded-full border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-7 py-3 text-sm font-semibold text-[#0F1111] shadow-lg shadow-[#F0C14B]/15 transition-all hover:from-[#F5D78E] hover:to-[#EEB933] active:scale-[0.97]"
                  >
                    Shop Now
                    <svg
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13 7l5 5m0 0l-5 5m5-5H6"
                      />
                    </svg>
                  </Link>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1 sm:gap-3">
                  {dealProducts.slice(0, 4).map((p) => (
                    <div
                      key={`promo-${p._id}`}
                      onClick={() => openProduct(p._id)}
                      className="group/thumb flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm transition-all hover:scale-105 hover:bg-white/10 sm:h-24 sm:w-24"
                    >
                      <img
                        src={getProductImage(p)}
                        alt={p.name}
                        className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover/thumb:scale-110"
                        loading="lazy"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            "https://via.placeholder.com/200?text=No+Image";
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* ═══════ NEW ARRIVALS ═══════ */}
          {newArrivals.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[#0F1111] sm:text-lg">
                    New Arrivals
                  </h2>
                  <span className="rounded bg-[#067D62] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                    New
                  </span>
                </div>
                <Link
                  to="/shop"
                  className="text-[11px] font-medium text-[#007185] transition-colors hover:text-[#C45500] sm:text-sm"
                >
                  View all →
                </Link>
              </div>

              <div className="group/scroll relative">
                <ScrollArrow
                  direction="left"
                  onClick={() => scrollContainer(newArrivalsScrollRef, "left")}
                />
                <div
                  ref={newArrivalsScrollRef}
                  className="flex gap-3 overflow-x-auto px-4 py-4 scrollbar-hide"
                >
                  {newArrivals.map((p) => renderProductCard(p))}
                </div>
                <ScrollArrow
                  direction="right"
                  onClick={() =>
                    scrollContainer(newArrivalsScrollRef, "right")
                  }
                />
              </div>
            </section>
          )}

          {/* ═══════ CATEGORY SHOWCASE GRID ═══════ */}
          {productCategories.length >= 2 && (
            <section className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {productCategories.slice(0, 6).map((cat) => {
                const catProducts = allProducts.filter(
                  (p) => p.category === cat.name
                );
                const topFour = catProducts.slice(0, 4);

                return (
                  <div
                    key={`cat-grid-${cat.name}`}
                    className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="flex items-center justify-between px-4 py-3">
                      <h3 className="text-sm font-bold text-[#0F1111] sm:text-base">
                        {cat.name}
                      </h3>
                      <button
                        onClick={() => navigateToCategory(cat.name)}
                        className="text-[11px] font-medium text-[#007185] transition-colors hover:text-[#C45500]"
                      >
                        See all →
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-px bg-gray-100 px-px pb-px">
                      {topFour.map((p) => (
                        <div
                          key={p._id}
                          onClick={() => openProduct(p._id)}
                          className="group cursor-pointer bg-white p-2.5 transition-colors hover:bg-[#F7F8FA]"
                        >
                          <div className="mb-1.5 flex h-20 items-center justify-center sm:h-24">
                            <img
                              src={getProductImage(p)}
                              alt={p.name}
                              className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                              loading="lazy"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src =
                                  "https://via.placeholder.com/150?text=No+Image";
                              }}
                            />
                          </div>
                          <p className="truncate text-[10px] text-[#0F1111] group-hover:text-[#C45500] sm:text-[11px]">
                            {p.name}
                          </p>
                          <p className="text-[11px] font-medium text-[#0F1111] sm:text-xs">
                            ₹{getMrpAndSelling(p).selling.toLocaleString()}
                          </p>
                        </div>
                      ))}
                      {Array.from({
                        length: Math.max(0, 4 - topFour.length),
                      }).map((_, i) => (
                        <div key={`empty-${i}`} className="bg-white p-3" />
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      </div>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar,
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }

        .scrollbar-hide,
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};

export default Home;