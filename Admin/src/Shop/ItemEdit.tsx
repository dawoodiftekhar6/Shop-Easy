import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  FileText,
  Image as ImageIcon,
  IndianRupee,
  Package,
  Palette,
  Ruler,
  Upload,
  X,
} from "lucide-react";
import { useAdminAuth } from "../auth/AuthContext";
import { withAuthHeaders } from "../auth/api";
import HomepageSectionSelector from "../Components/HomepageSectionSelector";

const API_URL = "http://localhost:5000";

type FormState = {
  name: string;
  price: string;
  actualPrice: string;
  category: string;
  stock: string;
  salesCount: string;
  description: string;
  rating: string;
  colors: string;
  sizes: string;
  isTodayDeal: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
};

type PopupState = {
  open: boolean;
  type: "success" | "error";
  title: string;
  message: string;
};

type ProductResponse = {
  _id: string;
  name: string;
  price: number | string;
  actualPrice?: number | string;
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

const moneyLike = (value: string) => /^\d*\.?\d{0,2}$/.test(value);
const intLike = (value: string) => /^\d*$/.test(value);
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const fileKey = (file: File) =>
  `${file.name}-${file.size}-${file.lastModified}`;

const toNum = (value: string | number | undefined) => {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const num = Number(text);
  return Number.isFinite(num) ? num : null;
};

const toImageUrl = (id: string) => `${API_URL}/api/products/image/${id}`;

const mergeImages = (product?: ProductResponse | null) => {
  const ids = [...(product?.images ?? []), ...(product?.typeImages ?? [])]
    .map((item) => String(item ?? "").trim())
    .filter(Boolean);

  return Array.from(new Set(ids));
};

const parseOptionTokens = (value: string) => {
  const seen = new Set<string>();

  return value
    .split(/[\n,]+/)
    .map((item) => item.trim().replace(/\s+/g, " "))
    .filter((item) => {
      if (!item) return false;
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

const parseColors = (value: string) => parseOptionTokens(value);
const parseSizes = (value: string) => parseOptionTokens(value);

const getColorKey = (value: string) =>
  value.trim().replace(/\s+/g, " ").toLowerCase();

const syncColorStringState = (
  colors: string[],
  current: Record<string, string[]>
): Record<string, string[]> => {
  const next: Record<string, string[]> = {};

  colors.forEach((color) => {
    const key = getColorKey(color);
    next[key] = current[key] ?? [];
  });

  return next;
};

const syncColorFileState = (
  colors: string[],
  current: Record<string, File[]>
): Record<string, File[]> => {
  const next: Record<string, File[]> = {};

  colors.forEach((color) => {
    const key = getColorKey(color);
    next[key] = current[key] ?? [];
  });

  return next;
};

const buildExistingColorImages = (
  entries: ProductResponse["colorImageMap"]
): Record<string, string[]> => {
  const next: Record<string, string[]> = {};

  (entries ?? []).forEach((entry) => {
    const color = String(entry?.color ?? "").trim();
    if (!color) return;

    next[getColorKey(color)] = Array.isArray(entry?.images)
      ? entry.images
          .map((imageId) => String(imageId ?? "").trim())
          .filter(Boolean)
      : [];
  });

  return next;
};

const ItemEdit: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAdminAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const afterCloseRef = useRef<null | (() => void)>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [existingColorImages, setExistingColorImages] = useState<
    Record<string, string[]>
  >({});
  const [newColorImages, setNewColorImages] = useState<
    Record<string, File[]>
  >({});

  const [form, setForm] = useState<FormState>({
    name: "",
    price: "",
    actualPrice: "",
    category: "",
    stock: "",
    salesCount: "",
    description: "",
    rating: "",
    colors: "",
    sizes: "",
    isTodayDeal: false,
    isNewArrival: false,
    isBestSeller: false,
  });

  const [popup, setPopup] = useState<PopupState>({
    open: false,
    type: "success",
    title: "",
    message: "",
  });

  const previewUrls = useMemo(
    () => newImages.map((file) => URL.createObjectURL(file)),
    [newImages]
  );

  const colorTokens = useMemo(() => parseColors(form.colors), [form.colors]);
  const sizeTokens = useMemo(() => parseSizes(form.sizes), [form.sizes]);

  const newColorPreviewUrls = useMemo(() => {
    const next: Record<string, string[]> = {};

    colorTokens.forEach((color) => {
      const key = getColorKey(color);
      next[key] = (newColorImages[key] ?? []).map((file) =>
        URL.createObjectURL(file)
      );
    });

    return next;
  }, [colorTokens, newColorImages]);

  const totalColorImages = useMemo(
    () =>
      colorTokens.reduce(
        (sum, color) =>
          sum +
          (existingColorImages[getColorKey(color)]?.length ?? 0) +
          (newColorImages[getColorKey(color)]?.length ?? 0),
        0
      ),
    [colorTokens, existingColorImages, newColorImages]
  );

  const discountPct = useMemo(() => {
    const mrp = toNum(form.price);
    const selling = toNum(form.actualPrice);

    if (mrp === null || selling === null || mrp <= 0 || selling > mrp) {
      return 0;
    }

    return Math.round(clamp(((mrp - selling) / mrp) * 100, 0, 100));
  }, [form.actualPrice, form.price]);

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      Object.values(newColorPreviewUrls)
        .flat()
        .forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newColorPreviewUrls, previewUrls]);

  useEffect(() => {
    setExistingColorImages((current) =>
      syncColorStringState(colorTokens, current)
    );
    setNewColorImages((current) =>
      syncColorFileState(colorTokens, current)
    );
  }, [colorTokens]);

  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    const loadProduct = async () => {
      try {
        setLoading(true);

        const response = await fetch(`${API_URL}/api/products/${id}`, {
          signal: controller.signal,
          headers: withAuthHeaders(token),
        });

        if (!response.ok) {
          const message = await response.text().catch(() => "");
          throw new Error(message || "Failed to load product");
        }

        const product = (await response.json()) as ProductResponse;

        setForm({
          name: product.name ?? "",
          price: String(product.price ?? ""),
          actualPrice: String(
            product.actualPrice ?? product.price ?? ""
          ),
          category: product.category ?? "",
          stock:
            product.stock === undefined || product.stock === null
              ? ""
              : String(product.stock),
          salesCount:
            product.salesCount === undefined || product.salesCount === null
              ? "0"
              : String(product.salesCount),
          description: product.description ?? "",
          rating:
            product.rating === undefined || product.rating === null
              ? ""
              : String(product.rating),
          colors: Array.isArray(product.colors)
            ? product.colors.join(", ")
            : "",
          sizes: Array.isArray(product.sizes)
            ? product.sizes.join(", ")
            : "",
          isTodayDeal: Boolean(product.isTodayDeal),
          isNewArrival: Boolean(product.isNewArrival),
          isBestSeller: Boolean(product.isBestSeller),
        });

        setExistingImages(mergeImages(product));
        setExistingColorImages(
          buildExistingColorImages(product.colorImageMap)
        );
      } catch (error) {
        if ((error as Error).name === "AbortError") return;

        const message =
          error instanceof Error
            ? error.message
            : "Failed to load product.";
        setPopup({
          open: true,
          type: "error",
          title: "Load failed",
          message,
        });
      } finally {
        setLoading(false);
      }
    };

    void loadProduct();
    return () => controller.abort();
  }, [id, token]);

  const closePopup = () => {
    setPopup((current) => ({ ...current, open: false }));
    const callback = afterCloseRef.current;
    afterCloseRef.current = null;
    callback?.();
  };

  const showError = (title: string, message: string) => {
    setPopup({ open: true, type: "error", title, message });
  };

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;

    if (event.target instanceof HTMLInputElement && event.target.type === "checkbox") {
      const target = event.target as HTMLInputElement;
      setForm((current) => ({
        ...current,
        [name]: target.checked,
      }));
      return;
    }

    if (name === "price" || name === "actualPrice") {
      if (!moneyLike(value)) return;
    }

    if ((name === "stock" || name === "salesCount") && !intLike(value)) return;

    if (name === "rating") {
      if (value === "") {
        setForm((current) => ({ ...current, rating: "" }));
        return;
      }

      if (!moneyLike(value)) return;
      const next = Number(value);
      if (!Number.isFinite(next)) return;
      setForm((current) => ({
        ...current,
        rating: String(clamp(next, 0, 5)),
      }));
      return;
    }

    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSectionToggle = (
    name: "isTodayDeal" | "isNewArrival" | "isBestSeller",
    checked: boolean
  ) => {
    setForm((current) => ({
      ...current,
      [name]: checked,
    }));
  };

  const processFiles = (fileList: FileList | File[]) => {
    const picked = Array.from(fileList);
    const invalid = picked.find(
      (file) => !file.type.startsWith("image/")
    );

    if (invalid) {
      showError("Invalid file", "Only image files are allowed.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setNewImages((current) => {
      const existing = new Set(current.map(fileKey));
      const nextFiles = picked.filter(
        (file) => !existing.has(fileKey(file))
      );
      return [...current, ...nextFiles];
    });

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeExistingImage = (index: number) => {
    setExistingImages((current) =>
      current.filter((_, i) => i !== index)
    );
  };

  const removeNewImage = (index: number) => {
    setNewImages((current) => current.filter((_, i) => i !== index));
  };

  const clearNewImages = () => {
    setNewImages([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const processColorFiles = (
    color: string,
    fileList: FileList | File[]
  ) => {
    const picked = Array.from(fileList);
    const invalid = picked.find(
      (file) => !file.type.startsWith("image/")
    );

    if (invalid) {
      showError("Invalid file", "Only image files are allowed.");
      return;
    }

    const key = getColorKey(color);
    setNewColorImages((current) => {
      const existingFiles = current[key] ?? [];
      const existing = new Set(existingFiles.map(fileKey));
      const nextFiles = picked.filter(
        (file) => !existing.has(fileKey(file))
      );

      return { ...current, [key]: [...existingFiles, ...nextFiles] };
    });
  };

  const removeExistingColorImage = (color: string, index: number) => {
    const key = getColorKey(color);
    setExistingColorImages((current) => ({
      ...current,
      [key]: (current[key] ?? []).filter((_, i) => i !== index),
    }));
  };

  const removeNewColorImage = (color: string, index: number) => {
    const key = getColorKey(color);
    setNewColorImages((current) => ({
      ...current,
      [key]: (current[key] ?? []).filter((_, i) => i !== index),
    }));
  };

  const clearNewColorImages = (color: string) => {
    const key = getColorKey(color);
    setNewColorImages((current) => ({ ...current, [key]: [] }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!id) return;

    const price = toNum(form.price);
    const actualPrice = toNum(form.actualPrice);
    const stock = form.stock.trim() === "" ? 0 : Number(form.stock);
    const salesCount =
      form.salesCount.trim() === "" ? 0 : Number(form.salesCount);
    const rating = form.rating.trim() === "" ? 0 : Number(form.rating);

    if (!form.name.trim()) {
      showError("Missing name", "Product name is required.");
      return;
    }

    if (!form.category.trim()) {
      showError("Missing category", "Category is required.");
      return;
    }

    if (price === null) {
      showError("Missing price", "MRP is required.");
      return;
    }

    if (actualPrice === null) {
      showError("Missing actual price", "Selling price is required.");
      return;
    }

    if (actualPrice > price) {
      showError(
        "Invalid price",
        "Selling price cannot be greater than MRP."
      );
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      showError(
        "Invalid stock",
        "Stock must be a non-negative whole number."
      );
      return;
    }

    if (!Number.isInteger(salesCount) || salesCount < 0) {
      showError(
        "Invalid sales count",
        "Sales count must be a non-negative whole number."
      );
      return;
    }

    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      showError("Invalid rating", "Rating must be between 0 and 5.");
      return;
    }

    if (
      existingImages.length +
        newImages.length +
        totalColorImages ===
      0
    ) {
      showError(
        "Missing images",
        "Keep or upload product images before saving."
      );
      return;
    }

    const missingColorImages = colorTokens.find(
      (color) =>
        (existingColorImages[getColorKey(color)]?.length ?? 0) +
          (newColorImages[getColorKey(color)]?.length ?? 0) ===
        0
    );

    if (missingColorImages) {
      showError(
        "Missing color images",
        `Keep or upload at least one image for ${missingColorImages}.`
      );
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append("name", form.name.trim());
      formData.append("price", String(price));
      formData.append("actualPrice", String(actualPrice));
      formData.append("discount", String(discountPct));
      formData.append("category", form.category.trim());
      formData.append("stock", String(stock));
      formData.append("salesCount", String(salesCount));
      formData.append("description", form.description.trim());
      formData.append("rating", String(rating));
      formData.append("colors", JSON.stringify(colorTokens));
      formData.append("sizes", JSON.stringify(sizeTokens));
      formData.append("isTodayDeal", String(form.isTodayDeal));
      formData.append("isNewArrival", String(form.isNewArrival));
      formData.append("isBestSeller", String(form.isBestSeller));
      formData.append(
        "existingImages",
        JSON.stringify(existingImages)
      );
      formData.append(
        "existingColorImages",
        JSON.stringify(
          Object.fromEntries(
            colorTokens
              .map((color) => [
                color,
                existingColorImages[getColorKey(color)] ?? [],
              ])
              .filter(
                ([, imageIds]) =>
                  Array.isArray(imageIds) && imageIds.length > 0
              )
          )
        )
      );

      newImages.forEach((image) => {
        formData.append("images", image);
      });

      colorTokens.forEach((color) => {
        const key = getColorKey(color);
        (newColorImages[key] ?? []).forEach((image) => {
          formData.append(
            `colorImages:${encodeURIComponent(color)}`,
            image
          );
        });
      });

      const response = await fetch(`${API_URL}/api/products/${id}`, {
        method: "PUT",
        headers: withAuthHeaders(token),
        body: formData,
      });

      if (!response.ok) {
        const message = await response.text().catch(() => "");
        throw new Error(message || "Failed to update product");
      }

      afterCloseRef.current = () => navigate(`/shop/${id}`);
      setPopup({
        open: true,
        type: "success",
        title: "Product updated",
        message: "Changes saved successfully.",
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Please try again.";
      showError("Update failed", message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f9fc]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-400" />
          <p className="text-xs text-slate-400">Loading product…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#f8f9fc] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Popup */}
      {popup.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={closePopup}
          />

          <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl">
            <div className="flex items-start gap-3 px-5 py-5">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  popup.type === "success"
                    ? "bg-emerald-100 text-emerald-600"
                    : "bg-red-100 text-red-600"
                }`}
              >
                {popup.type === "success" ? (
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                ) : (
                  <AlertCircle className="h-4 w-4" strokeWidth={2} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-800">
                  {popup.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {popup.message}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 px-5 py-3.5">
              <button
                type="button"
                onClick={closePopup}
                className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-4xl">
        {/* Back */}
        <button
          type="button"
          onClick={() => navigate(id ? `/shop/${id}` : "/shop")}
          className="group mb-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          Back
        </button>

        <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          {/* Header */}
          <div className="border-b border-slate-100 px-6 py-5 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-md shadow-indigo-200/50">
                <Package className="h-4 w-4 text-white" />
              </div>

              <div>
                <h1 className="text-lg font-medium tracking-tight text-slate-800">
                  Edit Product
                </h1>
                <p className="text-xs text-slate-400">
                  Update details, sizes, images & colors
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-8 px-6 py-6 sm:px-8 sm:py-8"
          >
            {/* Basic fields */}
            <section className="space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                  <Package className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-medium text-slate-800">
                    Basic Information
                  </h2>
                  <p className="text-xs text-slate-400">
                    Name, category & stock
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-slate-500">
                    Product name
                  </span>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-500">
                    Category
                  </span>
                  <input
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-500">
                    Stock quantity
                  </span>
                  <input
                    name="stock"
                    value={form.stock}
                    onChange={handleChange}
                    inputMode="numeric"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
                  />
                </label>
              </div>
            </section>

            {/* Pricing */}
            <section className="space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                  <IndianRupee className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-medium text-slate-800">
                    Pricing
                  </h2>
                  <p className="text-xs text-slate-400">
                    MRP, selling price & rating
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-500">
                    MRP
                  </span>
                  <input
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    inputMode="decimal"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-500">
                    Selling price
                  </span>
                  <input
                    name="actualPrice"
                    value={form.actualPrice}
                    onChange={handleChange}
                    inputMode="decimal"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-500">
                    Discount
                  </span>
                  <div className="flex h-[42px] items-center rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-medium text-emerald-600">
                    {discountPct}% off
                  </div>
                </div>

                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-500">
                    Sales count
                  </span>
                  <input
                    name="salesCount"
                    value={form.salesCount}
                    onChange={handleChange}
                    inputMode="numeric"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
                  />
                </label>
              </div>
            </section>

            <HomepageSectionSelector
              value={{
                isTodayDeal: form.isTodayDeal,
                isNewArrival: form.isNewArrival,
                isBestSeller: form.isBestSeller,
              }}
              onToggle={handleSectionToggle}
              description="Update where this product appears on the storefront"
            />

            {/* Colors */}
            <section className="space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-fuchsia-100 text-fuchsia-600">
                  <Palette className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-medium text-slate-800">
                    Color Options
                  </h2>
                  <p className="text-xs text-slate-400">
                    Separate by comma
                  </p>
                </div>
              </div>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-slate-500">
                  Visible colors
                </span>
                <textarea
                  name="colors"
                  value={form.colors}
                  onChange={handleChange}
                  rows={2}
                  placeholder="Black, White, Green"
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
                />
              </label>

              {colorTokens.length > 0 && (
                <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {colorTokens.map((color) => (
                    <div
                      key={color}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm"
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
            </section>

            {/* Sizes */}
            <section className="space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                  <Ruler className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-medium text-slate-800">
                    Size Options
                  </h2>
                  <p className="text-xs text-slate-400">
                    Separate by comma — S, M, L, XL or 6, 7, 8
                  </p>
                </div>
              </div>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-slate-500">
                  Available sizes
                </span>
                <textarea
                  name="sizes"
                  value={form.sizes}
                  onChange={handleChange}
                  rows={2}
                  placeholder="S, M, L, XL"
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
                />
              </label>

              {sizeTokens.length > 0 && (
                <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {sizeTokens.map((size) => (
                    <div
                      key={size}
                      className="inline-flex min-w-[54px] items-center justify-center rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
                    >
                      {size}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Description */}
            <section className="space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-medium text-slate-800">
                    Description
                  </h2>
                  <p className="text-xs text-slate-400">
                    Product details for listing
                  </p>
                </div>
              </div>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
              />
            </section>

            {/* Existing gallery */}
            <section className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                    <ImageIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-medium text-slate-800">
                      Saved Gallery
                    </h2>
                    <p className="text-xs text-slate-400">
                      {existingImages.length} image
                      {existingImages.length === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
              </div>

              {existingImages.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
                  No saved images remain.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {existingImages.map((imageId, index) => (
                    <div
                      key={`${imageId}-${index}`}
                      className="group overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <div className="relative aspect-square overflow-hidden bg-slate-100">
                        <img
                          src={toImageUrl(imageId)}
                          alt={`Existing ${index + 1}`}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />

                        <button
                          type="button"
                          onClick={() => removeExistingImage(index)}
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-red-500 shadow-sm transition hover:bg-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Color image sets */}
            {colorTokens.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                    <Palette className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-medium text-slate-800">
                      Color Image Sets
                    </h2>
                    <p className="text-xs text-slate-400">
                      Images per color variant
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {colorTokens.map((color) => {
                    const key = getColorKey(color);
                    const keptImages = existingColorImages[key] ?? [];
                    const newFiles = newColorImages[key] ?? [];
                    const previews = newColorPreviewUrls[key] ?? [];

                    return (
                      <div
                        key={color}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="h-6 w-6 rounded-full border border-slate-200 shadow-sm"
                              style={{ backgroundColor: color }}
                            />
                            <div>
                              <p className="text-sm font-medium text-slate-700">
                                {color}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {keptImages.length + newFiles.length}{" "}
                                image
                                {keptImages.length + newFiles.length ===
                                1
                                  ? ""
                                  : "s"}
                              </p>
                            </div>
                          </div>

                          {newFiles.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                clearNewColorImages(color)
                              }
                              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-500 transition hover:bg-red-50"
                            >
                              Clear new
                            </button>
                          )}
                        </div>

                        {/* Saved color images */}
                        {keptImages.length > 0 && (
                          <div className="mt-3">
                            <p className="mb-2 text-[11px] font-medium text-slate-400">
                              Saved
                            </p>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                              {keptImages.map((imageId, index) => (
                                <div
                                  key={`${color}-${imageId}-${index}`}
                                  className="group overflow-hidden rounded-xl border border-slate-200 bg-white"
                                >
                                  <div className="relative aspect-square overflow-hidden bg-slate-100">
                                    <img
                                      src={toImageUrl(imageId)}
                                      alt={`${color} saved ${index + 1}`}
                                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                    />

                                    <button
                                      type="button"
                                      onClick={() =>
                                        removeExistingColorImage(
                                          color,
                                          index
                                        )
                                      }
                                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-red-500 shadow-sm transition hover:bg-white"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Upload new */}
                        <label className="mt-3 flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border-2 border-dashed border-slate-200 bg-white px-4 py-6 text-center transition hover:border-indigo-300 hover:bg-indigo-50/30">
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(event) => {
                              if (event.target.files) {
                                processColorFiles(
                                  color,
                                  event.target.files
                                );
                                event.currentTarget.value = "";
                              }
                            }}
                            className="hidden"
                          />

                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-500">
                            <Upload className="h-4 w-4" />
                          </div>

                          <div>
                            <p className="text-xs font-medium text-slate-600">
                              Upload {color} images
                            </p>
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              Added to this color only
                            </p>
                          </div>
                        </label>

                        {/* New color previews */}
                        {previews.length > 0 && (
                          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                            {previews.map((url, index) => (
                              <div
                                key={`${color}-new-${url}-${index}`}
                                className="group overflow-hidden rounded-xl border border-slate-200 bg-white"
                              >
                                <div className="relative aspect-square overflow-hidden bg-slate-100">
                                  <img
                                    src={url}
                                    alt={`${color} new ${index + 1}`}
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                  />

                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeNewColorImage(
                                        color,
                                        index
                                      )
                                    }
                                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-red-500 shadow-sm transition hover:bg-white"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>

                                <div className="px-2.5 py-1.5">
                                  <p className="truncate text-[10px] text-slate-400">
                                    {newFiles[index]?.name}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Upload new gallery images */}
            <section className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                    <Upload className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-medium text-slate-800">
                      Add More Images
                    </h2>
                    <p className="text-xs text-slate-400">
                      Upload new gallery images
                    </p>
                  </div>
                </div>

                {newImages.length > 0 && (
                  <button
                    type="button"
                    onClick={clearNewImages}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-500 transition hover:bg-red-50"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <label
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  if (event.dataTransfer.files.length > 0) {
                    processFiles(event.dataTransfer.files);
                  }
                }}
                className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-5 py-10 text-center transition ${
                  dragging
                    ? "border-indigo-400 bg-indigo-50"
                    : "border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-indigo-50/40"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(event) => {
                    if (event.target.files) processFiles(event.target.files);
                  }}
                  className="hidden"
                />

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-indigo-500 shadow-sm">
                  <Upload className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-700">
                    Click or drag images here
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    PNG, JPG, WEBP
                  </p>
                </div>
              </label>

              {previewUrls.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {previewUrls.map((url, index) => (
                    <div
                      key={`new-${url}-${index}`}
                      className="group overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <div className="relative aspect-square overflow-hidden bg-slate-100">
                        <img
                          src={url}
                          alt={`New ${index + 1}`}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />

                        <button
                          type="button"
                          onClick={() => removeNewImage(index)}
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-red-500 shadow-sm transition hover:bg-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="px-2.5 py-1.5">
                        <p className="truncate text-[10px] text-slate-400">
                          {newImages[index]?.name}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() =>
                  navigate(id ? `/shop/${id}` : "/shop")
                }
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-white/30 border-t-white" />
                    Updating…
                  </>
                ) : (
                  "Update Product"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ItemEdit;
