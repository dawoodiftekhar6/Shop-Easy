import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Image as ImageIcon,
  Palette,
  Package,
  Pencil,
  Ruler,
} from "lucide-react";
import { useAdminAuth } from "../auth/AuthContext";
import { withAuthHeaders } from "../auth/api";

const API_URL = "http://localhost:5000";

type Product = {
  _id: string;
  name: string;
  price: number | string;
  actualPrice?: number | string;
  discount?: number | string;
  category?: string;
  stock?: number | string;
  salesCount?: number | string;
  description?: string;
  rating?: number | string;
  isTodayDeal?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  images?: string[];
  typeImages?: string[];
  colors?: string[];
  sizes?: string[];
  colorImageMap?: { color?: string; images?: string[] }[];
};

const toNum = (value: unknown, fallback = 0) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const toImageUrl = (id: string) => `${API_URL}/api/products/image/${id}`;

const mergeImages = (product?: Product | null) => {
  const ids = [...(product?.images ?? []), ...(product?.typeImages ?? [])]
    .map((item) => String(item ?? "").trim())
    .filter(Boolean);

  return Array.from(new Set(ids));
};

const getColorImageEntries = (product?: Product | null) =>
  (product?.colorImageMap ?? [])
    .map((entry) => ({
      color: String(entry?.color ?? "").trim(),
      images: Array.isArray(entry?.images)
        ? entry.images
            .map((imageId) => String(imageId ?? "").trim())
            .filter(Boolean)
        : [],
    }))
    .filter((entry) => entry.color && entry.images.length > 0);

const ItemView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAdminAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [product, setProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    const loadProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/products/${id}`, {
          signal: controller.signal,
          headers: withAuthHeaders(token),
        });

        if (!response.ok) {
          const message = await response.text().catch(() => "");
          throw new Error(message || "Failed to fetch product");
        }

        const data = (await response.json()) as Product;
        setProduct(data);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    };

    void loadProduct();
    return () => controller.abort();
  }, [id, token]);

  const imageIds = useMemo(() => mergeImages(product), [product]);
  const colorImageEntries = useMemo(
    () => getColorImageEntries(product),
    [product]
  );

  const primaryImageId =
    imageIds[0] || colorImageEntries[0]?.images[0] || "";
  const mrp = toNum(product?.price);
  const selling = toNum(product?.actualPrice ?? product?.price);
  const discount =
    mrp > 0 && selling <= mrp
      ? Math.round(((mrp - selling) / mrp) * 100)
      : toNum(product?.discount);

  const stock = toNum(product?.stock);
  const salesCount = toNum(product?.salesCount);
  const colors = Array.isArray(product?.colors) ? product.colors : [];
  const sizes = Array.isArray(product?.sizes) ? product.sizes : [];
  const sectionBadges = [
    product?.isTodayDeal ? "Today's Deals" : "",
    product?.isNewArrival ? "New Arrivals" : "",
    product?.isBestSeller ? "Best Sellers" : "",
  ].filter(Boolean);

  return (
    <div className="min-h-screen w-full bg-[#f8f9fc] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Back */}
        <button
          type="button"
          onClick={() => navigate("/shop")}
          className="group mb-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          Back
        </button>

        <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-md shadow-indigo-200/50">
                <Package className="h-4 w-4 text-white" />
              </div>

              <div>
                <h1 className="text-lg font-medium tracking-tight text-slate-800">
                  View Product
                </h1>
                <p className="text-xs text-slate-400">
                  Inspect details, sizes, images & colors
                </p>
              </div>
            </div>

            {id && (
              <button
                type="button"
                onClick={() => navigate(`/shop/${id}/edit`)}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
            )}
          </div>

          <div className="px-6 py-6 sm:px-8 sm:py-8">
            {loading && (
              <div className="flex flex-col items-center gap-3 py-16">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-400" />
                <p className="text-xs text-slate-400">Loading…</p>
              </div>
            )}

            {!loading && error && (
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {!loading && !error && product && (
              <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
                {/* Left */}
                <div className="space-y-6">
                  {/* Primary image */}
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    {primaryImageId ? (
                      <img
                        src={toImageUrl(primaryImageId)}
                        alt={product.name}
                        className="aspect-square w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-square items-center justify-center text-sm text-slate-400">
                        No images uploaded
                      </div>
                    )}
                  </div>

                  {/* Gallery */}
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                          <ImageIcon className="h-3.5 w-3.5" />
                        </div>
                        <p className="text-sm font-medium text-slate-700">
                          Gallery
                        </p>
                      </div>

                      <span className="text-[11px] text-slate-400">
                        {imageIds.length} image
                        {imageIds.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    {imageIds.length === 0 ? (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
                        No gallery images saved.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {imageIds.map((imageId, index) => (
                          <div
                            key={`${imageId}-${index}`}
                            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                          >
                            <img
                              src={toImageUrl(imageId)}
                              alt={`Product ${index + 1}`}
                              className="aspect-square w-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Color images */}
                  {colorImageEntries.length > 0 && (
                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                            <Palette className="h-3.5 w-3.5" />
                          </div>
                          <p className="text-sm font-medium text-slate-700">
                            Color Images
                          </p>
                        </div>

                        <span className="text-[11px] text-slate-400">
                          {colorImageEntries.length} color
                          {colorImageEntries.length === 1 ? "" : "s"}
                        </span>
                      </div>

                      <div className="space-y-4">
                        {colorImageEntries.map((entry) => (
                          <div
                            key={entry.color}
                            className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                          >
                            <div className="mb-3 flex items-center gap-2.5">
                              <span
                                className="h-5 w-5 rounded-full border border-slate-200 shadow-sm"
                                style={{
                                  backgroundColor: entry.color,
                                }}
                              />
                              <p className="text-sm font-medium text-slate-700">
                                {entry.color}
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                              {entry.images.map((imageId, index) => (
                                <div
                                  key={`${entry.color}-${imageId}-${index}`}
                                  className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                                >
                                  <img
                                    src={toImageUrl(imageId)}
                                    alt={`${entry.color} ${index + 1}`}
                                    className="aspect-square w-full object-cover"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right */}
                <div className="space-y-4">
                  {/* Name + Category + Rating */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5">
                    {product.category && (
                      <span className="inline-flex rounded-lg bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-600">
                        {product.category}
                      </span>
                    )}

                    <h2 className="mt-3 text-xl font-semibold text-slate-800">
                      {product.name}
                    </h2>

                    {sectionBadges.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {sectionBadges.map((badge) => (
                          <span
                            key={badge}
                            className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700"
                          >
                            {badge}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Pricing */}
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                      Selling Price
                    </p>
                    <p className="mt-1.5 text-2xl font-semibold tabular-nums text-slate-800">
                      ₹{selling.toLocaleString("en-IN")}
                    </p>

                    <div className="mt-3 flex items-center gap-3">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                          MRP
                        </p>
                        <p className="mt-1 text-sm tabular-nums text-slate-400 line-through">
                          ₹{mrp.toLocaleString("en-IN")}
                        </p>
                      </div>

                      {discount > 0 && (
                        <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-600">
                          {discount}% off
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Stock + variant counts */}
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        Stock
                      </p>

                      <div className="mt-2 flex items-center gap-2">
                        <p className="text-xl font-semibold tabular-nums text-slate-800">
                          {stock}
                        </p>

                        {stock > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            In Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-500">
                            <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                            Out
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        Colors
                      </p>
                      <p className="mt-2 text-xl font-semibold tabular-nums text-slate-800">
                        {colors.length}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        Sizes
                      </p>
                      <p className="mt-2 text-xl font-semibold tabular-nums text-slate-800">
                        {sizes.length}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        Sales Count
                      </p>
                      <p className="mt-2 text-xl font-semibold tabular-nums text-slate-800">
                        {salesCount}
                      </p>
                    </div>
                  </div>

                  {/* Colors */}
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fuchsia-100 text-fuchsia-600">
                        <Palette className="h-3.5 w-3.5" />
                      </div>
                      <p className="text-sm font-medium text-slate-700">
                        Visible Colors
                      </p>
                    </div>

                    {colors.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        No colors saved.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {colors.map((color) => (
                          <div
                            key={color}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm"
                          >
                            <span
                              className="h-4 w-4 rounded-full border border-slate-200"
                              style={{ backgroundColor: color }}
                            />
                            {color}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Sizes */}
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                        <Ruler className="h-3.5 w-3.5" />
                      </div>
                      <p className="text-sm font-medium text-slate-700">
                        Available Sizes
                      </p>
                    </div>

                    {sizes.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        No sizes saved.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {sizes.map((size) => (
                          <div
                            key={size}
                            className="inline-flex min-w-[54px] items-center justify-center rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
                          >
                            {size}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        <FileText className="h-3.5 w-3.5" />
                      </div>
                      <p className="text-sm font-medium text-slate-700">
                        Description
                      </p>
                    </div>

                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-500">
                      {product.description?.trim()
                        ? product.description
                        : "No description added."}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemView;
