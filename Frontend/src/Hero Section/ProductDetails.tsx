import React from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Loader2,
  Package,
  Palette,
  Ruler,
  RotateCcw,
  Share2,
  Shield,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { useProductDetails } from "../Hooks/ProductsDetails";
import { useAppDispatch } from "../Hooks/Hook";
import { addToCart } from "../Hooks/CartPage";
import { useGetStorefrontSettingsQuery } from "../Hooks/ShopPage";
import RatingStars from "../Components/RatingStars";
import {
  getDeliveryCharge,
  normalizeStorefrontSettings,
  qualifiesForFreeDelivery,
} from "../utils/storefront";

const API_URL = "http://localhost:5000";

const fmtMoney = (value: number) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

type NormalizedReview = {
  id: string | number;
  name: string;
  rating: number;
  comment: string;
  title?: string;
  createdAt?: string;
  verified: boolean;
};

const formatReviewDate = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

const toVariantKeyPart = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, "-");

const ProductDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: storefrontSettingsData } = useGetStorefrontSettingsQuery();
  const storefrontSettings = React.useMemo(
    () => normalizeStorefrontSettings(storefrontSettingsData),
    [storefrontSettingsData]
  );

  const [isWishlisted, setIsWishlisted] = React.useState(false);
  const [imageLoaded, setImageLoaded] = React.useState(false);
  const [selectedColor, setSelectedColor] = React.useState("");
  const [selectedSize, setSelectedSize] = React.useState("");
  const [addedVariantKey, setAddedVariantKey] = React.useState<string | null>(null);

  const addTimerRef = React.useRef<number | null>(null);

  const {
    product,
    isLoading,
    isError,
    imageUrls,
    activeIndex,
    setActiveIndex,
    mainImage,
    colors,
    sizes,
    mrp,
    selling,
    showCut,
    discountPct,
    rating,
    outOfStock,
    isLoggedIn,
    isBuying,
    onBuyNow,
  } = useProductDetails(id, selectedColor);

  const requestedColor = React.useMemo(
    () => (searchParams.get("color") ?? "").trim(),
    [searchParams]
  );
  const requestedSize = React.useMemo(
    () => (searchParams.get("size") ?? "").trim(),
    [searchParams]
  );

  const getCartItemId = React.useCallback(
    (color: string, size: string) => {
      if (!id) return "";

      const parts = [id];

      if (size && size.trim() !== "") {
        parts.push(`size-${toVariantKeyPart(size)}`);
      }

      if (color && color.trim() !== "") {
        parts.push(`color-${toVariantKeyPart(color)}`);
      }

      return parts.join("_");
    },
    [id]
  );

  const getDisplayName = React.useCallback(
    (productName: string, color: string, size: string) => {
      const parts: string[] = [];

      if (size && size.trim() !== "") {
        parts.push(`Size: ${size}`);
      }

      if (color && color.trim() !== "") {
        parts.push(`Color: ${color}`);
      }

      return parts.length > 0
        ? `${productName} (${parts.join(", ")})`
        : productName;
    },
    []
  );

  const getFallbackImage = React.useCallback(() => {
    if (product?.images && product.images.length > 0) {
      const imgId = product.images[0];
      return `${API_URL}/api/products/image/${imgId}`;
    }
    return "https://via.placeholder.com/800x800?text=No+Image";
  }, [product]);

  const galleryUrls = React.useMemo(() => {
    return imageUrls.length > 0 ? imageUrls : [getFallbackImage()];
  }, [imageUrls, getFallbackImage]);

  const currentMainImage = mainImage || galleryUrls[0] || getFallbackImage();
  const total = galleryUrls.length;
  const canPrev = activeIndex > 0;
  const canNext = activeIndex < total - 1;

  const imageGridColumns = React.useMemo(() => {
    if (galleryUrls.length <= 0) return 1;
    if (galleryUrls.length >= 4) return 4;
    return galleryUrls.length;
  }, [galleryUrls.length]);

  const rawReviews = (((product as any)?.reviews ??
    (product as any)?.userReviews ??
    []) as any[]) || [];

  const reviews = React.useMemo<NormalizedReview[]>(() => {
    if (!Array.isArray(rawReviews)) return [];

    return rawReviews.map((item, index) => ({
      id: item?._id ?? item?.id ?? index,
      name:
        item?.user?.name ??
        item?.userName ??
        item?.name ??
        "Verified Buyer",
      rating: Number(item?.rating ?? 0),
      comment: item?.comment ?? item?.review ?? item?.text ?? "",
      title: item?.title ?? "",
      createdAt: item?.createdAt ?? item?.date ?? item?.updatedAt ?? "",
      verified: item?.verified ?? true,
    }));
  }, [rawReviews]);

  const backendReviewCount = Number(
    (product as any)?.reviewCount ?? (product as any)?.numReviews ?? 0
  );

  const reviewCount = reviews.length || backendReviewCount;
  const deliveryCharge = React.useMemo(
    () => getDeliveryCharge(selling, storefrontSettings),
    [selling, storefrontSettings]
  );
  const isFreeDelivery = React.useMemo(
    () => qualifiesForFreeDelivery(selling, storefrontSettings),
    [selling, storefrontSettings]
  );

  const reviewAverage = React.useMemo(() => {
    if (reviews.length > 0) {
      const totalRating = reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0);
      return totalRating / reviews.length;
    }
    return Number(rating || 0);
  }, [reviews, rating]);

  const ratingBreakdown = React.useMemo(() => {
    return [5, 4, 3, 2, 1].map((star) => {
      const count = reviews.filter((review) => Math.round(review.rating) === star).length;
      return {
        star,
        count,
        percent: reviews.length > 0 ? (count / reviews.length) * 100 : 0,
      };
    });
  }, [reviews]);

  const justAddedToCart = React.useMemo(() => {
    const currentKey = getCartItemId(selectedColor, selectedSize);
    return addedVariantKey === currentKey;
  }, [addedVariantKey, selectedColor, selectedSize, getCartItemId]);

  const goPrev = React.useCallback(() => {
    setActiveIndex((index) => Math.max(0, index - 1));
  }, [setActiveIndex]);

  const goNext = React.useCallback(() => {
    setActiveIndex((index) => Math.min(total - 1, index + 1));
  }, [setActiveIndex, total]);

  React.useEffect(() => {
    return () => {
      if (addTimerRef.current) {
        window.clearTimeout(addTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") goPrev();
      if (event.key === "ArrowRight") goNext();
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev]);

  React.useEffect(() => {
    setImageLoaded(false);
  }, [currentMainImage]);

  React.useEffect(() => {
    if (activeIndex >= total) {
      setActiveIndex(0);
    }
  }, [activeIndex, total, setActiveIndex]);

  React.useEffect(() => {
    if (colors.length === 0) {
      setSelectedColor("");
      return;
    }

    const matchedColor = colors.find(
      (color) => color.toLowerCase() === requestedColor.toLowerCase()
    );

    setSelectedColor((current) => {
      if (matchedColor) return matchedColor;
      return colors.includes(current) ? current : colors[0];
    });
  }, [colors, requestedColor]);

  React.useEffect(() => {
    if (sizes.length === 0) {
      setSelectedSize("");
      return;
    }

    const matchedSize = sizes.find(
      (size) => size.toLowerCase() === requestedSize.toLowerCase()
    );

    setSelectedSize((current) => {
      if (matchedSize) return matchedSize;
      return sizes.includes(current) ? current : sizes[0];
    });
  }, [sizes, requestedSize]);

  const handleSelectColor = React.useCallback(
    (color: string) => {
      setSelectedColor(color);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("color", color);
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const handleSelectSize = React.useCallback(
    (size: string) => {
      setSelectedSize(size);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("size", size);
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const handleAddToCart = React.useCallback(() => {
    if (!product || !id) return;

    const cartItemId = getCartItemId(selectedColor, selectedSize);
    const displayName = getDisplayName(product.name, selectedColor, selectedSize);

    dispatch(
      addToCart({
        _id: cartItemId,
        productId: product._id,
        name: displayName,
        price: selling,
        image: currentMainImage,
      })
    );

    setAddedVariantKey(cartItemId);

    if (addTimerRef.current) {
      window.clearTimeout(addTimerRef.current);
    }

    addTimerRef.current = window.setTimeout(() => {
      setAddedVariantKey(null);
    }, 1800);
  }, [
    product,
    id,
    selectedColor,
    selectedSize,
    selling,
    currentMainImage,
    getCartItemId,
    getDisplayName,
    dispatch,
  ]);

  const handleBuyNow = React.useCallback(() => {
    const variantLabel = product
      ? getDisplayName(product.name, selectedColor, selectedSize)
      : "";

    onBuyNow({
      selectedColor,
      selectedSize,
      variantLabel,
    });
  }, [getDisplayName, onBuyNow, product, selectedColor, selectedSize]);

  const handleShare = React.useCallback(async () => {
    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: product?.name || "Product",
          text: product?.name || "Check this product",
          url,
        });
        return;
      }

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        window.alert("Product link copied");
      }
    } catch {
      // ignore
    }
  }, [product?.name]);

  if (isLoading) {
    return (
      <div className="flex min-h-full items-center justify-center bg-[#f7f8fa]">
        <div className="flex flex-col items-center gap-4 text-slate-700">
          <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
          <p className="text-sm font-medium text-slate-500">Loading product...</p>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="flex min-h-full items-center justify-center bg-[#f7f8fa] px-4">
        <div className="w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-8 shadow-xl">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-rose-50 p-3 text-rose-500">
              <AlertCircle className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xl font-semibold text-slate-900">Product not found</p>
              <p className="text-sm text-slate-500">The product could not be loaded.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mt-6 w-full rounded-full border border-[#FCD200] bg-[#FFD814] px-5 py-3 text-sm font-medium text-slate-900 transition hover:bg-[#F7CA00]"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  const featureCards = [
    {
      title: "Free Delivery",
      desc: "On eligible orders",
      icon: Truck,
      iconClass: "text-emerald-600",
      boxClass: "bg-emerald-50 ring-emerald-100",
    },
    {
      title: "Secure Payment",
      desc: "Protected checkout",
      icon: Shield,
      iconClass: "text-sky-600",
      boxClass: "bg-sky-50 ring-sky-100",
    },
    {
      title: "Easy Returns",
      desc: "Simple return flow",
      icon: RotateCcw,
      iconClass: "text-fuchsia-600",
      boxClass: "bg-fuchsia-50 ring-fuchsia-100",
    },
    {
      title: "Original Product",
      desc: "Verified quality",
      icon: Package,
      iconClass: "text-amber-600",
      boxClass: "bg-amber-50 ring-amber-100",
    },
  ] as const;

  return (
    <div className="min-h-full bg-[#f7f8fa] text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            Back
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsWishlisted((current) => !current)}
              className={`rounded-xl border p-3 shadow-sm transition ${
                isWishlisted
                  ? "border-rose-200 bg-rose-50 text-rose-500"
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              }`}
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? "fill-current" : ""}`} />
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="rounded-xl border border-slate-200 bg-white p-3 text-slate-500 shadow-sm transition hover:bg-slate-50"
            >
              <Share2 className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Left side */}
          <div className="space-y-5">
            {/* Main product image */}
            <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
              <div className="relative aspect-square w-full overflow-hidden bg-white">
                {!imageLoaded && (
                  <div className="absolute inset-0 animate-pulse bg-slate-100" />
                )}

                <img
                  src={currentMainImage}
                  alt={product.name}
                  className={`h-full w-full object-cover transition duration-500 ${
                    imageLoaded ? "opacity-100" : "opacity-0"
                  }`}
                  onLoad={() => setImageLoaded(true)}
                  onError={(event) => {
                    (event.currentTarget as HTMLImageElement).src =
                      "https://via.placeholder.com/800x800?text=No+Image";
                    setImageLoaded(true);
                  }}
                />

                <button
                  type="button"
                  onClick={goPrev}
                  disabled={!canPrev}
                  className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-0"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  disabled={!canNext}
                  className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-0"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>

                {showCut && discountPct > 0 && (
                  <div className="absolute left-4 top-4 rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm">
                    {discountPct}% OFF
                  </div>
                )}
              </div>
            </div>

            {/* Product image grid */}
            <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-800">Product Images</p>
                </div>
              </div>

              <div
                className="grid overflow-hidden rounded-2xl border border-slate-200"
                style={{
                  gridTemplateColumns: `repeat(${imageGridColumns}, minmax(0, 1fr))`,
                }}
              >
                {galleryUrls.map((url, index) => (
                  <button
                    key={`thumb-${index}`}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    className="relative aspect-square w-full overflow-hidden bg-white"
                  >
                    <img
                      src={url}
                      alt={`Thumbnail ${index + 1}`}
                      className="h-full w-full object-cover"
                    />

                    <span
                      className={`pointer-events-none absolute inset-0 ring-inset transition ${
                        index === activeIndex
                          ? "ring-2 ring-amber-400"
                          : "ring-1 ring-slate-200"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right side */}
          <div className="space-y-6">
            <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 ring-1 ring-amber-100">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span className="text-xs font-medium uppercase tracking-[0.16em] text-amber-700">
                  {product.category ?? "Collection"}
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                {product.name}
              </h1>

              {(selectedSize || selectedColor) && (
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {selectedSize && (
                    <div className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1.5 ring-1 ring-slate-200">
                      <Ruler className="h-4 w-4 text-slate-500" />
                      <span className="text-sm font-medium text-slate-700">
                        Size: {selectedSize}
                      </span>
                    </div>
                  )}

                  {selectedColor && (
                    <div className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1.5 ring-1 ring-slate-200">
                      <span
                        className="h-4 w-4 rounded-full border border-slate-300"
                        style={{ backgroundColor: selectedColor }}
                      />
                      <span className="text-sm font-medium text-slate-700">
                        Color: {selectedColor}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <div className="rounded-xl bg-amber-50 px-3 py-2 ring-1 ring-amber-100">
                  <RatingStars
                    rating={rating}
                    starSize={16}
                    emptyClassName="text-slate-200"
                    filledClassName="text-amber-400"
                  />
                </div>
                <span className="text-sm font-medium text-slate-600">
                  {Number(rating || 0).toFixed(1)} rating
                </span>
              </div>

              <div className="mt-6 rounded-[24px] border border-slate-200 bg-[#fffaf2] p-5">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                  Deal Price
                </p>

                <div className="mt-2 flex flex-wrap items-end gap-3">
                  <p className="text-4xl font-semibold text-slate-900">
                    ₹{fmtMoney(selling)}
                  </p>

                  {showCut && (
                    <div className="pb-1">
                      <span className="text-sm text-slate-500">M.R.P.: </span>
                      <span className="text-sm text-slate-400 line-through">
                        ₹{fmtMoney(mrp)}
                      </span>
                    </div>
                  )}
                </div>

                {showCut && mrp > selling && (
                  <p className="mt-2 text-sm font-medium text-emerald-600">
                    You save ₹{fmtMoney(mrp - selling)} ({discountPct}% off)
                  </p>
                )}

                <p className="mt-2 text-xs text-slate-500">Inclusive of all taxes</p>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                  <span className={outOfStock ? "text-rose-600" : "text-emerald-600"}>
                    {outOfStock ? "Currently unavailable" : "Available to order"}
                  </span>
                  <span
                    className={
                      isFreeDelivery ? "font-medium text-emerald-600" : "text-slate-600"
                    }
                  >
                    {isFreeDelivery
                      ? "FREE delivery"
                      : `Delivery ₹${fmtMoney(deliveryCharge)}`}
                  </span>
                </div>
              </div>

              {sizes.length > 0 && (
                <div className="mt-6 rounded-[24px] border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Ruler className="h-4 w-4 text-indigo-500" />
                      <h3 className="text-sm font-medium uppercase tracking-[0.14em] text-slate-700">
                        Size
                      </h3>
                    </div>

                    {selectedSize && (
                      <p className="text-sm font-medium text-slate-600">
                        Selected size:{" "}
                        <span className="text-slate-900">{selectedSize}</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3">
                    {sizes.map((size) => {
                      const isSelected = selectedSize === size;

                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => handleSelectSize(size)}
                          className={`inline-flex min-w-[68px] items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all ${
                            isSelected
                              ? "border-amber-400 bg-amber-50 text-slate-900 shadow-sm"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span>{size}</span>
                          {isSelected && (
                            <Check className="h-4 w-4 text-emerald-600" strokeWidth={3} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {colors.length > 0 && (
                <div className="mt-6 rounded-[24px] border border-slate-200 bg-white p-5">
                  <div className="flex items-center gap-2">
                    <Palette className="h-4 w-4 text-indigo-500" />
                    <h3 className="text-sm font-medium uppercase tracking-[0.14em] text-slate-700">
                      Available Colors
                    </h3>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3">
                    {colors.map((color) => {
                      const isSelected = selectedColor === color;

                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => handleSelectColor(color)}
                          className={`group relative inline-flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm transition-all ${
                            isSelected
                              ? "border border-amber-400 bg-amber-50 text-slate-900 shadow-sm"
                              : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className={`h-5 w-5 rounded-full border transition-transform ${
                              isSelected
                                ? "border-slate-400 scale-105"
                                : "border-slate-300 group-hover:scale-105"
                            }`}
                            style={{ backgroundColor: color }}
                          />
                          <span className="font-medium capitalize">{color}</span>
                          {isSelected && (
                            <Check className="h-4 w-4 text-emerald-600" strokeWidth={3} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {product.description && (
                <div className="mt-6">
                  <h3 className="text-sm font-medium uppercase tracking-[0.14em] text-slate-700">
                    About this item
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {product.description}
                  </p>
                </div>
              )}

              <div className={`mt-8 grid gap-4 ${isLoggedIn ? "grid-cols-2" : "grid-cols-1"}`}>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={outOfStock}
                  className={`group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full border px-6 py-4 text-sm font-medium transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${
                    justAddedToCart
                      ? "border-emerald-500 bg-emerald-500 text-white shadow-lg shadow-emerald-100"
                      : "border-[#FCD200] bg-[#FFD814] text-slate-900 hover:bg-[#F7CA00] hover:shadow-md active:scale-[0.98]"
                  }`}
                >
                  {justAddedToCart ? (
                    <>
                      <Check className="h-5 w-5" strokeWidth={2.5} />
                      <span>Added to Cart</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
                      <span>Add to Cart</span>
                    </>
                  )}
                </button>

                {isLoggedIn && (
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={outOfStock || isBuying}
                    className="rounded-full border border-[#F3A847] bg-[#FFA41C] px-6 py-4 text-sm font-medium text-slate-900 transition-all duration-300 hover:bg-[#FA8900] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isBuying ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Processing...
                      </span>
                    ) : (
                      "Buy Now"
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {featureCards.map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-[22px] border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className={`inline-flex rounded-2xl p-3 ring-1 ${feature.boxClass}`}>
                    <feature.icon className={`h-5 w-5 ${feature.iconClass}`} />
                  </div>
                  <p className="mt-3 text-sm font-medium text-slate-900">
                    {feature.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Review section */}
        <div className="mt-8 rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Ratings & Reviews
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                What customers are saying about this product
              </p>
            </div>

            <span className="inline-flex w-fit rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-600">
              {reviewCount} review{reviewCount === 1 ? "" : "s"}
            </span>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
            {/* Summary */}
            <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-end gap-3">
                <div className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-3xl font-bold text-white">
                  {Number(reviewAverage || 0).toFixed(1)}
                  <span className="text-lg">★</span>
                </div>

                <div className="pb-1">
                  <p className="text-sm font-medium text-slate-900">
                    {reviewCount} rating{reviewCount === 1 ? "" : "s"}
                  </p>
                  <p className="text-xs text-slate-500">Average customer rating</p>
                </div>
              </div>

              <div className="mt-4">
                <RatingStars
                  rating={reviewAverage}
                  starSize={18}
                  emptyClassName="text-slate-200"
                  filledClassName="text-amber-400"
                />
              </div>

              <div className="mt-5 space-y-3">
                {reviews.length > 0 ? (
                  ratingBreakdown.map((item) => (
                    <div key={item.star} className="flex items-center gap-3">
                      <span className="w-6 text-sm font-medium text-slate-700">
                        {item.star}★
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-xs text-slate-500">
                        {item.count}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">
                    Detailed review breakup will appear once users submit reviews.
                  </p>
                )}
              </div>
            </div>

            {/* Review list */}
            <div className="space-y-4">
              {reviews.length > 0 ? (
                reviews.map((review) => (
                  <div
                    key={review.id}
                    className="rounded-[24px] border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-700">
                        {getInitials(review.name)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-xs font-semibold text-white">
                            {Number(review.rating || 0).toFixed(1)} ★
                          </span>

                          {review.title && (
                            <p className="text-sm font-semibold text-slate-900">
                              {review.title}
                            </p>
                          )}
                        </div>

                        <div className="mt-2">
                          <RatingStars
                            rating={review.rating}
                            starSize={14}
                            emptyClassName="text-slate-200"
                            filledClassName="text-amber-400"
                          />
                        </div>

                        {review.comment && (
                          <p className="mt-3 text-sm leading-6 text-slate-600">
                            {review.comment}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span className="font-semibold text-slate-700">
                            {review.name}
                          </span>

                          {review.verified && (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                              <Check className="h-3.5 w-3.5" />
                              Verified Purchase
                            </span>
                          )}

                          {review.createdAt && <span>{formatReviewDate(review.createdAt)}</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[24px] border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <p className="text-base font-semibold text-slate-900">No reviews yet</p>
                  <p className="mt-2 text-sm text-slate-500">
                    Be the first customer to review this product.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;



