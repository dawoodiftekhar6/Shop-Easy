import { Link } from "react-router-dom";
import { useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "../Hooks/Hook";
import { removeFromWishlist } from "../Hooks/WishList";
import { addToCart } from "../Hooks/CartPage";
import { useGetProductsQuery } from "../Hooks/ShopPage";
import {
  Heart,
  ShoppingCart,
  Eye,
  Trash2,
  Grid3X3,
  List,
  Share2,
  ChevronRight,
  Package,
  ArrowRight,
  CheckCircle2,
  X,
  Star,
} from "lucide-react";

/* ───────────────── types ───────────────── */
type ProductUI = {
  _id: string;
  name: string;
  price: number | string;
  actualPrice?: number | string;
  mrp?: number | string;
  discount?: number | string;
  image?: string;
  colors?: string[];
};

type WishlistItem = {
  _id: string;
  name: string;
  price: number;
  image?: string;
};

type ViewItem = {
  _id: string;
  name: string;
  image: string;
  mrp: number;
  selling: number;
  discountPct: number;
  showCut: boolean;
  colors: string[];
};

const PLACEHOLDER =
  "https://via.placeholder.com/600x600/F3F4F6/9CA3AF?text=No+Image";

/* ───────────────── helpers ───────────────── */
const formatINR = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

const toNumber = (v: number | string | undefined) => {
  if (v === undefined || v === null) return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const getMrpAndSelling = (p: ProductUI) => {
  const hasMrp =
    p.mrp !== undefined && p.mrp !== null && String(p.mrp).trim() !== "";
  const mrp = hasMrp ? toNumber(p.mrp) : toNumber(p.price);
  const selling = hasMrp
    ? toNumber(p.price)
    : toNumber(p.actualPrice ?? p.price);
  return { mrp, selling };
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

/* ───────────────── toast ───────────────── */
const Toast = ({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) => (
  <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-[slideUp_0.3s_ease-out]">
    <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-5 py-3 shadow-2xl">
      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
      <span className="text-sm font-medium text-gray-800">{message}</span>
      <button
        onClick={onClose}
        className="ml-2 rounded-full p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  </div>
);

/* ───────────────── component ───────────────── */
const Wishlist = () => {
  const dispatch = useAppDispatch();
  const items = useAppSelector((s) => s.wishlist.items) as WishlistItem[];
  const { data: allProducts = [] } = useGetProductsQuery() as {
    data?: ProductUI[];
  };

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const viewItems: ViewItem[] = useMemo(() => {
    return items.map((w) => {
      const dbProduct = allProducts.find((p) => p._id === w._id);
      const product: ProductUI =
        dbProduct ??
        ({
          _id: w._id,
          name: w.name,
          price: w.price,
          mrp: w.price,
          image: w.image,
        } as ProductUI);

      const { mrp, selling } = getMrpAndSelling(product);
      const discountPct = getDiscountPct(product, mrp, selling);
      const showCut = mrp > selling;
      const image = product.image ?? w.image ?? PLACEHOLDER;

      return {
        _id: product._id,
        name: product.name,
        image,
        mrp,
        selling,
        discountPct,
        showCut,
        colors: Array.isArray(product.colors) ? product.colors : [],
      };
    });
  }, [items, allProducts]);

  const handleAddToCart = (item: ViewItem) => {
    dispatch(
      addToCart({
        _id: item._id,
        name: item.name,
        price: item.selling,
        image: item.image,
      })
    );
    dispatch(removeFromWishlist(item._id));
    showToast(`"${item.name}" moved to cart`);
  };

  const handleRemove = (item: ViewItem) => {
    dispatch(removeFromWishlist(item._id));
    showToast(`"${item.name}" removed from wishlist`);
  };

  const handleAddAllToCart = () => {
    viewItems.forEach((item) => {
      dispatch(
        addToCart({
          _id: item._id,
          name: item.name,
          price: item.selling,
          image: item.image,
        })
      );
      dispatch(removeFromWishlist(item._id));
    });
    showToast("All items moved to cart");
  };

  /* ─── empty state ─── */
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[#EAEDED]">
        {/* Breadcrumb */}
        <div className="mx-auto max-w-[1300px] px-4 pt-4">
          <nav className="flex items-center gap-1.5 text-sm text-gray-600">
            <Link to="/" className="hover:text-[#C7511F] hover:underline">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
            <span className="font-medium text-gray-900">Wishlist</span>
          </nav>
        </div>

        <div className="mx-auto max-w-[1300px] px-4 py-8">
          <div className="rounded-lg border border-gray-200 bg-white p-12 shadow-sm">
            <div className="mx-auto max-w-lg text-center">
              <div className="relative mx-auto mb-8 h-48 w-48">
                <div className="absolute inset-0 flex items-center justify-center">
                  <Package
                    className="h-24 w-24 text-gray-200"
                    strokeWidth={1}
                  />
                </div>
                <Heart
                  className="absolute bottom-6 right-6 h-12 w-12 text-gray-300"
                  strokeWidth={1.5}
                />
              </div>

              <h1 className="mb-2 text-[28px] font-normal text-gray-900">
                Your Wishlist is empty
              </h1>
              <p className="mb-1 text-[15px] leading-relaxed text-gray-600">
                You have no items in your wishlist.
              </p>
              <p className="mb-8 text-[15px] leading-relaxed text-gray-600">
                Start adding items you love and want to buy later.
              </p>

              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full 
                  bg-gradient-to-b from-[#f7dfa5] to-[#f0c14b] 
                  px-8 py-3 text-sm font-medium text-gray-900 
                  shadow-sm
                  transition-all duration-200
                  hover:from-[#f5d78e] hover:to-[#ddb347]
                  active:from-[#f0c14b] active:to-[#c7a23c]"
              >
                <ShoppingCart className="h-4 w-4" />
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ─── filled state ─── */
  return (
    <div className="min-h-screen bg-[#EAEDED]">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* Breadcrumb */}
      <div className="mx-auto max-w-[1300px] px-4 pt-4">
        <nav className="flex items-center gap-1.5 text-sm text-gray-600">
          <Link to="/" className="hover:text-[#C7511F] hover:underline">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
          <span className="font-medium text-gray-900">Wishlist</span>
        </nav>
      </div>

      <div className="mx-auto max-w-[1300px] px-4 py-6">
        {/* Header Card */}
        <div className="mb-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-[28px] font-normal text-gray-900">
                  My Wishlist
                </h1>
                <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">
                  {items.length} {items.length === 1 ? "item" : "items"}
                </span>
              </div>
              <p className="mt-1 text-sm text-gray-500">
                Private &nbsp;·&nbsp; Created just for you
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* View Toggle */}
              <div className="flex overflow-hidden rounded-lg border border-gray-300">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`flex h-9 w-9 items-center justify-center transition-colors ${
                    viewMode === "grid"
                      ? "bg-gray-100 text-gray-900"
                      : "bg-white text-gray-500 hover:bg-gray-50"
                  }`}
                  title="Grid view"
                >
                  <Grid3X3 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`flex h-9 w-9 items-center justify-center border-l border-gray-300 transition-colors ${
                    viewMode === "list"
                      ? "bg-gray-100 text-gray-900"
                      : "bg-white text-gray-500 hover:bg-gray-50"
                  }`}
                  title="List view"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>

              {/* Share */}
              <button
                className="flex h-9 items-center gap-2 rounded-lg border border-gray-300 
                  bg-white px-3.5 text-sm text-gray-700 
                  transition-colors hover:bg-gray-50"
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  showToast("Link copied to clipboard");
                }}
              >
                <Share2 className="h-4 w-4" />
                <span className="hidden sm:inline">Share</span>
              </button>

              {/* Add All to Cart */}
              <button
                onClick={handleAddAllToCart}
                className="flex h-9 items-center gap-2 rounded-lg 
                  bg-gradient-to-b from-[#f7dfa5] to-[#f0c14b] 
                  px-4 text-sm font-medium text-gray-900 
                  shadow-sm
                  transition-all duration-200
                  hover:from-[#f5d78e] hover:to-[#ddb347]
                  active:from-[#f0c14b] active:to-[#c7a23c]"
              >
                <ShoppingCart className="h-4 w-4" />
                <span className="hidden sm:inline">Add All to Cart</span>
              </button>
            </div>
          </div>
        </div>

        {/* ────── GRID VIEW ────── */}
        {viewMode === "grid" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {viewItems.map((item) => (
              <div
                key={item._id}
                className="group relative flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md"
              >
                {/* Discount badge */}
                {item.showCut && item.discountPct > 0 && (
                  <div className="absolute left-0 top-3 z-[2] rounded-r-sm bg-[#CC0C39] px-2.5 py-1">
                    <span className="text-xs font-bold text-white">
                      {item.discountPct}% off
                    </span>
                  </div>
                )}

                {/* Remove button */}
                <button
                  onClick={() => handleRemove(item)}
                  className="absolute right-2.5 top-2.5 z-[2] flex h-8 w-8 items-center 
                    justify-center rounded-full bg-white/90 text-gray-400 
                    shadow-sm backdrop-blur-sm
                    transition-all duration-200
                    hover:bg-white hover:text-red-500 hover:shadow-md"
                  title="Remove"
                >
                  <X className="h-4 w-4" />
                </button>

                {/* Image */}
                <Link
                  to={`/product/${item._id}`}
                  className="relative flex h-[240px] items-center justify-center overflow-hidden bg-white p-6"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="max-h-full max-w-full object-contain transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = PLACEHOLDER;
                    }}
                  />
                </Link>

                {/* Content */}
                <div className="flex flex-1 flex-col border-t border-gray-100 p-4">
                  {/* Title */}
                  <Link
                    to={`/product/${item._id}`}
                    className="mb-2 line-clamp-2 text-[15px] leading-snug text-[#0F1111] transition-colors hover:text-[#C7511F]"
                  >
                    {item.name}
                  </Link>

                  {/* Rating placeholder */}
                  <div className="mb-2 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          s <= 4
                            ? "fill-[#FFA41C] text-[#FFA41C]"
                            : "fill-gray-200 text-gray-200"
                        }`}
                      />
                    ))}
                    <span className="ml-1 text-xs text-[#007185]">
                      ({Math.floor(Math.random() * 500 + 50)})
                    </span>
                  </div>

                  {/* Price */}
                  <div className="mb-1">
                    <div className="flex items-baseline gap-1">
                      <span className="text-[13px] text-[#0F1111]">₹</span>
                      <span className="text-[22px] font-medium leading-none text-[#0F1111]">
                        {new Intl.NumberFormat("en-IN", {
                          maximumFractionDigits: 0,
                        }).format(item.selling)}
                      </span>
                    </div>

                    {item.showCut && (
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-gray-500">
                          M.R.P.:{" "}
                          <span className="line-through">
                            {formatINR(item.mrp)}
                          </span>
                        </span>
                        {item.discountPct > 0 && (
                          <span className="text-xs font-medium text-[#CC0C39]">
                            ({item.discountPct}% off)
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Savings */}
                  {item.showCut && (
                    <p className="mb-2 text-xs text-[#067D62]">
                      Save {formatINR(Math.max(0, item.mrp - item.selling))}
                    </p>
                  )}

                  {/* Colors */}
                  {item.colors.length > 0 && (
                    <div className="mb-3 flex items-center gap-1.5">
                      {item.colors.slice(0, 5).map((color) => (
                        <Link
                          key={`${item._id}-${color}`}
                          to={`/product/${item._id}?color=${encodeURIComponent(color)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="h-5 w-5 rounded-full border-2 border-gray-200 transition-all hover:scale-110 hover:border-[#C7511F]"
                          style={{ backgroundColor: color }}
                          title={color}
                          aria-label={`${item.name} in ${color}`}
                        />
                      ))}
                      {item.colors.length > 5 && (
                        <span className="text-xs text-gray-500">
                          +{item.colors.length - 5}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Stock label */}
                  <p className="mb-3 text-xs font-medium text-[#007600]">
                    In stock
                  </p>

                  {/* Spacer */}
                  <div className="mt-auto" />

                  {/* Add to Cart */}
                  <button
                    onClick={() => handleAddToCart(item)}
                    className="mb-2 w-full rounded-full 
                      bg-gradient-to-b from-[#f7dfa5] to-[#f0c14b] 
                      px-4 py-2 text-[13px] font-medium text-[#0F1111] 
                      shadow-sm
                      transition-all duration-200
                      hover:from-[#f5d78e] hover:to-[#ddb347]
                      active:from-[#f0c14b] active:to-[#c7a23c]"
                  >
                    Add to Cart
                  </button>

                  {/* View */}
                  <Link
                    to={`/product/${item._id}`}
                    className="w-full rounded-full border border-gray-300 
                      bg-white px-4 py-2 text-center text-[13px] font-medium text-[#0F1111] 
                      shadow-sm
                      transition-all duration-200
                      hover:bg-gray-50"
                  >
                    View Product
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ────── LIST VIEW ────── */}
        {viewMode === "list" && (
          <div className="flex flex-col gap-3">
            {viewItems.map((item) => (
              <div
                key={item._id}
                className="group overflow-hidden rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition-shadow duration-300 hover:shadow-md sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
                  {/* Image */}
                  <Link
                    to={`/product/${item._id}`}
                    className="relative mx-auto flex h-[200px] w-[200px] shrink-0 items-center justify-center overflow-hidden rounded-md bg-white sm:mx-0"
                  >
                    {item.showCut && item.discountPct > 0 && (
                      <div className="absolute left-0 top-2 z-[2] rounded-r-sm bg-[#CC0C39] px-2 py-0.5">
                        <span className="text-[11px] font-bold text-white">
                          {item.discountPct}% off
                        </span>
                      </div>
                    )}
                    <img
                      src={item.image}
                      alt={item.name}
                      className="max-h-full max-w-full object-contain transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = PLACEHOLDER;
                      }}
                    />
                  </Link>

                  {/* Info */}
                  <div className="flex flex-1 flex-col">
                    <Link
                      to={`/product/${item._id}`}
                      className="mb-1 line-clamp-2 text-lg leading-snug text-[#0F1111] transition-colors hover:text-[#C7511F]"
                    >
                      {item.name}
                    </Link>

                    {/* Rating */}
                    <div className="mb-2 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${
                            s <= 4
                              ? "fill-[#FFA41C] text-[#FFA41C]"
                              : "fill-gray-200 text-gray-200"
                          }`}
                        />
                      ))}
                      <span className="ml-1 text-sm text-[#007185]">
                        ({Math.floor(Math.random() * 500 + 50)})
                      </span>
                    </div>

                    {/* Price row */}
                    <div className="mb-1 flex flex-wrap items-baseline gap-2">
                      <div className="flex items-baseline gap-0.5">
                        <span className="text-sm text-[#0F1111]">₹</span>
                        <span className="text-[26px] font-medium leading-none text-[#0F1111]">
                          {new Intl.NumberFormat("en-IN", {
                            maximumFractionDigits: 0,
                          }).format(item.selling)}
                        </span>
                      </div>

                      {item.showCut && (
                        <>
                          <span className="text-sm text-gray-500">
                            M.R.P.:{" "}
                            <span className="line-through">
                              {formatINR(item.mrp)}
                            </span>
                          </span>
                          {item.discountPct > 0 && (
                            <span className="text-sm font-medium text-[#CC0C39]">
                              ({item.discountPct}% off)
                            </span>
                          )}
                        </>
                      )}
                    </div>

                    {item.showCut && (
                      <p className="mb-2 text-sm text-[#067D62]">
                        You save{" "}
                        {formatINR(Math.max(0, item.mrp - item.selling))}
                      </p>
                    )}

                    {/* Colors */}
                    {item.colors.length > 0 && (
                      <div className="mb-2 flex items-center gap-1.5">
                        <span className="text-xs text-gray-500">
                          Colors:
                        </span>
                        {item.colors.slice(0, 6).map((color) => (
                          <Link
                            key={`${item._id}-${color}`}
                            to={`/product/${item._id}?color=${encodeURIComponent(color)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="h-5 w-5 rounded-full border-2 border-gray-200 transition-all hover:scale-110 hover:border-[#C7511F]"
                            style={{ backgroundColor: color }}
                            title={color}
                            aria-label={`${item.name} in ${color}`}
                          />
                        ))}
                        {item.colors.length > 6 && (
                          <span className="text-xs text-gray-500">
                            +{item.colors.length - 6}
                          </span>
                        )}
                      </div>
                    )}

                    <p className="mb-3 text-sm font-medium text-[#007600]">
                      In stock
                    </p>

                    {/* Actions */}
                    <div className="mt-auto flex flex-wrap items-center gap-3">
                      <button
                        onClick={() => handleAddToCart(item)}
                        className="rounded-full 
                          bg-gradient-to-b from-[#f7dfa5] to-[#f0c14b] 
                          px-6 py-2 text-sm font-medium text-[#0F1111] 
                          shadow-sm
                          transition-all duration-200
                          hover:from-[#f5d78e] hover:to-[#ddb347]
                          active:from-[#f0c14b] active:to-[#c7a23c]"
                      >
                        <span className="flex items-center gap-2">
                          <ShoppingCart className="h-4 w-4" />
                          Add to Cart
                        </span>
                      </button>

                      <Link
                        to={`/product/${item._id}`}
                        className="flex items-center gap-2 rounded-full 
                          border border-gray-300 bg-white 
                          px-5 py-2 text-sm font-medium text-[#0F1111] 
                          shadow-sm
                          transition-colors hover:bg-gray-50"
                      >
                        <Eye className="h-4 w-4" />
                        View
                      </Link>

                      <button
                        onClick={() => handleRemove(item)}
                        className="flex items-center gap-1.5 text-sm text-[#007185] transition-colors hover:text-[#C7511F] hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer action */}
        <div className="mt-8 flex flex-col items-center gap-4 text-center">
          <div className="h-px w-full max-w-md bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
          <Link
            to="/shop"
            className="group inline-flex items-center gap-2 text-sm font-medium text-[#007185] transition-colors hover:text-[#C7511F] hover:underline"
          >
            Continue Shopping
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      {/* Global keyframes */}
      <style>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translate(-50%, 20px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }
      `}</style>
    </div>
  );
};

export default Wishlist;