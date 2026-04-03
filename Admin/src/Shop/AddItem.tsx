import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  Tag,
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

const moneyLike = (value: string) => /^\d*\.?\d{0,2}$/.test(value);
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const fileKey = (file: File) =>
  `${file.name}-${file.size}-${file.lastModified}`;

const toNum = (value: string) => {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const num = Number(text);
  return Number.isFinite(num) ? num : null;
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

const syncColorFiles = (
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

const AddItem: React.FC = () => {
  const navigate = useNavigate();
  const { token } = useAdminAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const afterCloseRef = useRef<null | (() => void)>(null);

  const [form, setForm] = useState<FormState>({
    name: "",
    price: "",
    actualPrice: "",
    category: "",
    stock: "",
    description: "",
    rating: "",
    colors: "",
    sizes: "",
    isTodayDeal: false,
    isNewArrival: false,
    isBestSeller: false,
  });

  const [images, setImages] = useState<File[]>([]);
  const [colorImages, setColorImages] = useState<Record<string, File[]>>({});
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [popup, setPopup] = useState<PopupState>({
    open: false,
    type: "success",
    title: "",
    message: "",
  });

  const previewUrls = useMemo(
    () => images.map((file) => URL.createObjectURL(file)),
    [images]
  );

  const colorTokens = useMemo(() => parseColors(form.colors), [form.colors]);
  const sizeTokens = useMemo(() => parseSizes(form.sizes), [form.sizes]);

  const colorPreviewUrls = useMemo(() => {
    const next: Record<string, string[]> = {};

    colorTokens.forEach((color) => {
      const key = getColorKey(color);
      next[key] = (colorImages[key] ?? []).map((file) =>
        URL.createObjectURL(file)
      );
    });

    return next;
  }, [colorImages, colorTokens]);

  const totalColorImages = useMemo(
    () =>
      colorTokens.reduce(
        (sum, color) => sum + (colorImages[getColorKey(color)]?.length ?? 0),
        0
      ),
    [colorImages, colorTokens]
  );

  const discountPct = useMemo(() => {
    const mrp = toNum(form.price);
    const selling = toNum(form.actualPrice);

    if (mrp === null || selling === null || mrp <= 0 || selling > mrp) {
      return 0;
    }

    return Math.round(clamp(((mrp - selling) / mrp) * 100, 0, 100));
  }, [form.actualPrice, form.price]);

  const completion = useMemo(() => {
    let filled = 0;
    const total = 9;

    if (form.name.trim()) filled += 1;
    if (form.category.trim()) filled += 1;
    if (form.price.trim()) filled += 1;
    if (form.actualPrice.trim()) filled += 1;
    if (form.stock.trim()) filled += 1;
    if (form.description.trim()) filled += 1;
    if (form.rating.trim()) filled += 1;
    if (images.length > 0) filled += 1;

    return Math.round((filled / total) * 100);
  }, [form, images.length]);

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      Object.values(colorPreviewUrls)
        .flat()
        .forEach((url) => URL.revokeObjectURL(url));
    };
  }, [colorPreviewUrls, previewUrls]);

  useEffect(() => {
    setColorImages((current) => syncColorFiles(colorTokens, current));
  }, [colorTokens]);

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
    const invalid = picked.find((file) => !file.type.startsWith("image/"));

    if (invalid) {
      showError("Invalid file", "Only image files are allowed.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setImages((current) => {
      const existing = new Set(current.map(fileKey));
      const nextFiles = picked.filter(
        (file) => !existing.has(fileKey(file))
      );
      return [...current, ...nextFiles];
    });

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const processColorFiles = (color: string, fileList: FileList | File[]) => {
    const picked = Array.from(fileList);
    const invalid = picked.find((file) => !file.type.startsWith("image/"));

    if (invalid) {
      showError("Invalid file", "Only image files are allowed.");
      return;
    }

    const key = getColorKey(color);
    setColorImages((current) => {
      const existingFiles = current[key] ?? [];
      const existing = new Set(existingFiles.map(fileKey));
      const nextFiles = picked.filter(
        (file) => !existing.has(fileKey(file))
      );

      return { ...current, [key]: [...existingFiles, ...nextFiles] };
    });
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) processFiles(event.target.files);
  };

  const removeImage = (index: number) => {
    setImages((current) =>
      current.filter((_, currentIndex) => currentIndex !== index)
    );
  };

  const clearImages = () => {
    setImages([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeColorImage = (color: string, index: number) => {
    const key = getColorKey(color);
    setColorImages((current) => ({
      ...current,
      [key]: (current[key] ?? []).filter(
        (_, currentIndex) => currentIndex !== index
      ),
    }));
  };

  const clearColorImages = (color: string) => {
    const key = getColorKey(color);
    setColorImages((current) => ({ ...current, [key]: [] }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const price = toNum(form.price);
    const actualPrice = toNum(form.actualPrice);
    const stock = form.stock.trim() === "" ? 0 : Number(form.stock);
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

    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      showError("Invalid rating", "Rating must be between 0 and 5.");
      return;
    }

    if (images.length === 0 && totalColorImages === 0) {
      showError("Missing images", "Upload product images before saving.");
      return;
    }

    const missingColorImages = colorTokens.find(
      (color) => (colorImages[getColorKey(color)]?.length ?? 0) === 0
    );

    if (missingColorImages) {
      showError(
        "Missing color images",
        `Upload at least one image for ${missingColorImages}.`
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
      formData.append("description", form.description.trim());
      formData.append("rating", String(rating));
      formData.append("colors", JSON.stringify(colorTokens));
      formData.append("sizes", JSON.stringify(sizeTokens));
      formData.append("isTodayDeal", String(form.isTodayDeal));
      formData.append("isNewArrival", String(form.isNewArrival));
      formData.append("isBestSeller", String(form.isBestSeller));

      images.forEach((image) => {
        formData.append("images", image);
      });

      colorTokens.forEach((color) => {
        const key = getColorKey(color);
        (colorImages[key] ?? []).forEach((image) => {
          formData.append(
            `colorImages:${encodeURIComponent(color)}`,
            image
          );
        });
      });

      const response = await fetch(`${API_URL}/api/products`, {
        method: "POST",
        headers: withAuthHeaders(token),
        body: formData,
      });

      if (!response.ok) {
        const message = await response.text().catch(() => "");
        throw new Error(message || "Failed to save product");
      }

      afterCloseRef.current = () => navigate("/shop");
      setPopup({
        open: true,
        type: "success",
        title: "Product saved",
        message: "The product uploaded successfully.",
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Please try again.";
      showError("Save failed", message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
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
        {/* Back button */}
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
          <div className="border-b border-slate-100 px-6 py-5 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-md shadow-indigo-200/50">
                <Package className="h-4 w-4 text-white" />
              </div>

              <div>
                <h1 className="text-lg font-medium tracking-tight text-slate-800">
                  Create Product
                </h1>
                <p className="text-xs text-slate-400">
                  Add product details, sizes, images & colors
                </p>
              </div>
            </div>
          </div>

          {/* Progress */}
          <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4 sm:px-8">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                Completion
              </p>
              <p className="text-sm font-semibold tabular-nums text-slate-700">
                {completion}%
              </p>
            </div>

            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8 px-6 py-6 sm:px-8 sm:py-8">
            {/* Basic Info */}
            <section className="space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                  <Tag className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-medium text-slate-800">
                    Basic Information
                  </h2>
                  <p className="text-xs text-slate-400">
                    Product name, category & stock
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
                    placeholder="Enter product name"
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
                    placeholder="Shoes, Electronics…"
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
                    placeholder="0"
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

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-500">
                    MRP
                  </span>
                  <input
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    inputMode="decimal"
                    placeholder="0.00"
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
                    placeholder="0.00"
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
              </div>
            </section>

            <HomepageSectionSelector
              value={{
                isTodayDeal: form.isTodayDeal,
                isNewArrival: form.isNewArrival,
                isBestSeller: form.isBestSeller,
              }}
              onToggle={handleSectionToggle}
              description="Choose where this product should appear"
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
                    Separate by comma — Black, White, Red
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
                  placeholder="Black, White, Navy Blue"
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
                    Product details for the listing page
                  </p>
                </div>
              </div>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                placeholder="Describe the product — material, fit, highlights…"
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
              />
            </section>

            {/* Gallery */}
            <section className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                    <ImageIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-medium text-slate-800">
                      Product Gallery
                    </h2>
                    <p className="text-xs text-slate-400">
                      Upload all product images here
                    </p>
                  </div>
                </div>

                {images.length > 0 && (
                  <button
                    type="button"
                    onClick={clearImages}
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
                  onChange={handleImageChange}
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
                      key={`${url}-${index}`}
                      className="group overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <div className="relative aspect-square overflow-hidden bg-slate-100">
                        <img
                          src={url}
                          alt={`Preview ${index + 1}`}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />

                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-red-500 shadow-sm transition hover:bg-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="px-2.5 py-1.5">
                        <p className="truncate text-[10px] text-slate-400">
                          {images[index]?.name}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Color Image Sets */}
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
                      Upload images per color variant
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {colorTokens.map((color) => {
                    const key = getColorKey(color);
                    const previews = colorPreviewUrls[key] ?? [];
                    const files = colorImages[key] ?? [];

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
                                {files.length} image
                                {files.length === 1 ? "" : "s"}
                              </p>
                            </div>
                          </div>

                          {files.length > 0 && (
                            <button
                              type="button"
                              onClick={() => clearColorImages(color)}
                              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-500 transition hover:bg-red-50"
                            >
                              Clear
                            </button>
                          )}
                        </div>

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
                              Shown when user selects this color
                            </p>
                          </div>
                        </label>

                        {previews.length > 0 && (
                          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                            {previews.map((url, index) => (
                              <div
                                key={`${color}-${url}-${index}`}
                                className="group overflow-hidden rounded-xl border border-slate-200 bg-white"
                              >
                                <div className="relative aspect-square overflow-hidden bg-slate-100">
                                  <img
                                    src={url}
                                    alt={`${color} ${index + 1}`}
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                  />

                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeColorImage(color, index)
                                    }
                                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-red-500 shadow-sm transition hover:bg-white"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>

                                <div className="px-2.5 py-1.5">
                                  <p className="truncate text-[10px] text-slate-400">
                                    {files[index]?.name}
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

            {/* Actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => navigate("/shop")}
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
                    Saving…
                  </>
                ) : (
                  "Save Product"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddItem;
