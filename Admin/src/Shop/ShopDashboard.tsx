import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminAuth } from "../auth/AuthContext";
import { withAuthHeaders } from "../auth/api";

const API_URL = "http://localhost:5000";

type ApiProduct = {
  _id: string;
  name: string;
  price: number;
  actualPrice?: number;
  category?: string;
  stock?: number;
  salesCount?: number;
  isTodayDeal?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  discount?: number;
  rating?: number;
  images?: string[];
  typeImages?: string[];
  colors?: string[];
  colorImageMap?: { color?: string; images?: string[] }[];
};

type Product = {
  _id: string;
  name: string;
  mrp: number;
  sellingPrice: number;
  category?: string;
  stock: number;
  salesCount: number;
  isTodayDeal: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  image?: string;
  colors: string[];
};

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;
type FilterType = "all" | "categories" | "inStock" | "outOfStock";

const toNum = (v: unknown) => {
  const s = String(v ?? "").trim();
  if (s === "") return 0;
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};

const toImageUrl = (id?: string) =>
  id ? `${API_URL}/api/products/image/${id}` : "";

const normalizeColors = (colors: unknown) => {
  if (!Array.isArray(colors)) return [];
  const seen = new Set<string>();
  return colors
    .map((color) => String(color ?? "").trim())
    .filter((color) => {
      if (!color) return false;
      const key = color.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

const getPrimaryImageId = (product: ApiProduct) => {
  const galleryIds = Array.from(
    new Set(
      [...(product.images ?? []), ...(product.typeImages ?? [])].map(String)
    )
  ).filter(Boolean);
  if (galleryIds[0]) return galleryIds[0];
  const colorImageId = (product.colorImageMap ?? [])
    .flatMap((entry) => (Array.isArray(entry?.images) ? entry.images : []))
    .map((imageId) => String(imageId ?? "").trim())
    .find(Boolean);
  return colorImageId || "";
};

/* ────────────────────────── Delete Modal ────────────────────────── */
const DeleteModal: React.FC<{
  product: Product | null;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ product, isDeleting, onConfirm, onCancel }) => {
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onCancel}
      />
      <div className="relative mx-4 w-full max-w-md animate-[fadeScaleIn_0.2s_ease-out] rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="h-6 w-6 text-red-500"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
            />
          </svg>
        </div>

        <h3 className="text-lg font-semibold text-gray-900">Delete Product</h3>
        <p className="mt-2 text-sm text-gray-500">
          Are you sure you want to delete{" "}
          <span className="font-medium text-gray-700">"{product.name}"</span>?
          This action cannot be undone.
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            {isDeleting && (
              <svg
                className="h-4 w-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Z"
                />
              </svg>
            )}
            {isDeleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeScaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
};

/* ────────────────────────── Main Component ────────────────────────── */
const ShopDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { token } = useAdminAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");

  /* ── Fetch ── */
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_URL}/api/products`, {
          signal: controller.signal,
          headers: withAuthHeaders(token),
        });
        if (!res.ok) {
          const msg = await res.text().catch(() => "");
          throw new Error(msg || "Failed to fetch products");
        }
        const data = await res.json();
        const list: ApiProduct[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.products)
          ? data.products
          : [];

        const normalized: Product[] = list.map((p) => {
          const mrp = toNum(p.price);
          const selling =
            p.actualPrice !== undefined && p.actualPrice !== null
              ? toNum(p.actualPrice)
              : mrp;
          return {
            _id: p._id,
            name: p.name,
            mrp,
            sellingPrice: selling,
            category: p.category,
            stock: toNum(p.stock),
            salesCount: toNum(p.salesCount),
            isTodayDeal: Boolean(p.isTodayDeal),
            isNewArrival: Boolean(p.isNewArrival),
            isBestSeller: Boolean(p.isBestSeller),
            image: toImageUrl(getPrimaryImageId(p)),
            colors: normalizeColors(p.colors),
          };
        });
        setProducts(normalized);
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          console.error(err);
          setError(err?.message || "Something went wrong");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
    return () => controller.abort();
  }, [token]);

  /* ── Stats ── */
  const totalProducts = products.length;
  const categoriesCount = useMemo(
    () => new Set(products.map((p) => p.category || "Uncategorized")).size,
    [products]
  );
  const inStockCount = useMemo(
    () => products.filter((p) => p.stock > 0).length,
    [products]
  );
  const outOfStockCount = useMemo(
    () => products.filter((p) => p.stock === 0).length,
    [products]
  );

  /* ── Filter + Search + Pagination ── */
  const baseFiltered = useMemo(() => {
    switch (activeFilter) {
      case "inStock":
        return products.filter((p) => p.stock > 0);
      case "outOfStock":
        return products.filter((p) => p.stock === 0);
      default:
        return products;
    }
  }, [products, activeFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return baseFiltered;
    return baseFiltered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.category ?? "").toLowerCase().includes(q)
    );
  }, [baseFiltered, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  useEffect(() => {
    setCurrentPage(1);
  }, [search, pageSize, activeFilter]);

  useEffect(() => {
    setCurrentPage((p) => Math.min(p, totalPages));
  }, [totalPages]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  /* ── Actions ── */
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const pid = deleteTarget._id;
    try {
      setDeletingId(pid);
      const res = await fetch(`${API_URL}/api/products/${pid}`, {
        method: "DELETE",
        headers: withAuthHeaders(token),
      });
      if (!res.ok) {
        const msg = await res.text().catch(() => "");
        throw new Error(msg || "Failed to delete");
      }
      setProducts((prev) => prev.filter((p) => p._id !== pid));
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingId(null);
      setDeleteTarget(null);
    }
  };

  const viewProduct = (product: Product) => navigate(`/shop/${product._id}`);

  /* ── Page numbers ── */
  const pageNumbers = useMemo(() => {
    const pages: (number | "...")[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push("...");
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (currentPage < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  }, [currentPage, totalPages]);

  const fromItem =
    filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const toItem = Math.min(currentPage * pageSize, filtered.length);

  /* ── Stat cards config ── */
  const statsCards: {
    key: FilterType;
    label: string;
    value: number | string;
    icon: React.ReactNode;
    color: string;
    bgLight: string;
    borderActive: string;
  }[] = [
    {
      key: "all",
      label: "Total Products",
      value: totalProducts,
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"
          />
        </svg>
      ),
      color: "text-blue-600",
      bgLight: "bg-blue-50",
      borderActive: "border-blue-500",
    },
    {
      key: "categories",
      label: "Categories",
      value: categoriesCount,
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 6h.008v.008H6V6Z"
          />
        </svg>
      ),
      color: "text-violet-600",
      bgLight: "bg-violet-50",
      borderActive: "border-violet-500",
    },
    {
      key: "inStock",
      label: "In Stock",
      value: inStockCount,
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
          />
        </svg>
      ),
      color: "text-emerald-600",
      bgLight: "bg-emerald-50",
      borderActive: "border-emerald-500",
    },
    {
      key: "outOfStock",
      label: "Out of Stock",
      value: outOfStockCount,
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
          />
        </svg>
      ),
      color: "text-red-600",
      bgLight: "bg-red-50",
      borderActive: "border-red-500",
    },
  ];

  const filterTabs: { key: FilterType; label: string }[] = [
    { key: "all", label: "All Products" },
    { key: "inStock", label: "In Stock" },
    { key: "outOfStock", label: "Out of Stock" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Top Bar ── */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 shadow-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5 text-white"
              >
                <path d="M5.223 2.25a.75.75 0 0 1 .67.418l.257.514a.75.75 0 0 0 .67.418h10.36a.75.75 0 0 1 .715.97l-1.725 5.175a.75.75 0 0 1-.712.53H7.462l.27 1.083a.75.75 0 0 0 .728.567h8.29a.75.75 0 0 1 0 1.5h-8.29a2.25 2.25 0 0 1-2.183-1.702L4.693 4.248l-.257-.514a.75.75 0 0 1 .67-1.084h.117ZM7.5 18a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm9 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900 sm:text-xl">
                Product Inventory
              </h1>
              <p className="hidden text-xs text-gray-400 sm:block">
                Manage and monitor your product catalog
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate("/shop/add")}
            className="group inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-amber-400 to-amber-500 px-4 py-2 text-sm font-semibold text-gray-900 shadow-sm transition-all hover:from-amber-300 hover:to-amber-400 active:scale-[0.97]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2.5}
              stroke="currentColor"
              className="h-4 w-4 transition-transform group-hover:rotate-90"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            Add Product
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        {/* ── Error Banner ── */}
        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5 shrink-0 text-red-500"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                clipRule="evenodd"
              />
            </svg>
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* ── Stats Grid ── */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
          {statsCards.map((s) => {
            const isActive = activeFilter === s.key;
            return (
              <button
                key={s.key}
                onClick={() => setActiveFilter(isActive ? "all" : s.key)}
                className={`group relative overflow-hidden rounded-xl border bg-white p-4 text-left transition-all duration-150 hover:shadow-md active:scale-[0.98] ${
                  isActive
                    ? `${s.borderActive} border-2 shadow-md`
                    : "border-gray-200 shadow-sm hover:border-gray-300"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                      {s.label}
                    </p>
                    <p
                      className={`mt-1 text-2xl font-bold ${
                        isActive ? s.color : "text-gray-800"
                      }`}
                    >
                      {typeof s.value === "number"
                        ? s.value.toLocaleString("en-IN")
                        : s.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.bgLight} ${s.color} transition-transform group-hover:scale-110`}
                  >
                    {s.icon}
                  </div>
                </div>

                {isActive && (
                  <div
                    className={`absolute bottom-0 left-0 h-[3px] w-full ${s.borderActive.replace(
                      "border",
                      "bg"
                    )}`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* ── Table Card ── */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-gray-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto">
              {filterTabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveFilter(tab.key)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    activeFilter === tab.key
                      ? "bg-gray-900 text-white shadow-sm"
                      : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {/* Page Size */}
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-600 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} / page
                  </option>
                ))}
              </select>

              {/* Search */}
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-gray-300">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="h-4 w-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                    />
                  </svg>
                </span>

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products…"
                  className="w-48 rounded-lg border border-gray-200 bg-white py-1.5 pl-8 pr-7 text-xs text-gray-700 outline-none transition placeholder:text-gray-300 focus:border-amber-400 focus:ring-2 focus:ring-amber-100 sm:w-56"
                />

                {search && (
                  <button
                    onClick={() => setSearch("")}
                    className="absolute inset-y-0 right-2 flex items-center text-gray-300 hover:text-gray-500"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-3.5 w-3.5"
                    >
                      <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/80">
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    Product
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    Price
                  </th>
                  <th className="hidden px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500 md:table-cell">
                    Category
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    Stock
                  </th>
                  <th className="hidden px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500 lg:table-cell">
                    Sales
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-20 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-gray-200 border-t-amber-500" />
                        <span className="text-sm text-gray-400">
                          Loading inventory…
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : paginated.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-20 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={1}
                          stroke="currentColor"
                          className="h-12 w-12 text-gray-200"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0-3-3m3 3 3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"
                          />
                        </svg>
                        <p className="text-sm font-medium text-gray-400">
                          No products found
                        </p>
                        <p className="text-xs text-gray-300">
                          Try adjusting your search or filters
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginated.map((p) => {
                    const pid = p._id;
                    const isDeleting = deletingId === pid;

                    const discount =
                      p.mrp > p.sellingPrice
                        ? Math.round(
                            ((p.mrp - p.sellingPrice) / p.mrp) * 100
                          )
                        : 0;

                    return (
                      <tr
                        key={pid}
                        className="group transition-colors hover:bg-gray-50/80"
                      >
                        {/* Product */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
                              {p.image ? (
                                <img
                                  src={p.image}
                                  alt={p.name}
                                  className="h-full w-full object-contain p-0.5"
                                  onError={(e) => {
                                    (
                                      e.currentTarget as HTMLImageElement
                                    ).style.display = "none";
                                  }}
                                />
                              ) : (
                                <span className="text-sm font-semibold text-gray-300">
                                  {p.name?.charAt(0)?.toUpperCase() || "P"}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-gray-800 group-hover:text-amber-700">
                                {p.name}
                              </p>

                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                {p.isTodayDeal && (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-red-700">
                                    <svg
                                      xmlns="http://www.w3.org/2000/svg"
                                      viewBox="0 0 16 16"
                                      fill="currentColor"
                                      className="h-2.5 w-2.5"
                                    >
                                      <path
                                        fillRule="evenodd"
                                        d="M8.074.945A4.993 4.993 0 0 0 6 5v.032c.004.6.114 1.176.311 1.709.16.428-.204.91-.61.7a5.023 5.023 0 0 1-1.868-1.677c-.202-.304-.648-.363-.848-.058a6 6 0 1 0 9.811-1.96.594.594 0 0 0-.68-.166 5.002 5.002 0 0 1-3.847.954c-.3-.04-.53-.32-.436-.613A3.998 3.998 0 0 0 8.074.945Z"
                                        clipRule="evenodd"
                                      />
                                    </svg>
                                    Deal
                                  </span>
                                )}
                                {p.isNewArrival && (
                                  <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-sky-700">
                                    New
                                  </span>
                                )}
                                {p.isBestSeller && (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                                    #1 Best Seller
                                  </span>
                                )}
                              </div>

                              {p.colors.length > 0 && (
                                <div className="mt-1 flex items-center gap-1">
                                  {p.colors.slice(0, 5).map((color) => (
                                    <span
                                      key={`${pid}-${color}`}
                                      className="h-3 w-3 rounded-full border border-gray-200 shadow-sm"
                                      style={{
                                        backgroundColor: color,
                                      }}
                                      title={color}
                                    />
                                  ))}
                                  {p.colors.length > 5 && (
                                    <span className="text-[10px] text-gray-400">
                                      +{p.colors.length - 5}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Price */}
                        <td className="px-4 py-3">
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-gray-900">
                              ₹{p.sellingPrice.toLocaleString("en-IN")}
                            </span>
                            {p.mrp > p.sellingPrice && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] text-gray-400 line-through">
                                  ₹{p.mrp.toLocaleString("en-IN")}
                                </span>
                                <span className="text-[10px] font-semibold text-emerald-600">
                                  -{discount}%
                                </span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Category */}
                        <td className="hidden px-4 py-3 md:table-cell">
                          {p.category ? (
                            <span className="inline-flex rounded-md bg-gray-100 px-2 py-1 text-[11px] font-medium text-gray-600">
                              {p.category}
                            </span>
                          ) : (
                            <span className="text-[11px] text-gray-300">
                              —
                            </span>
                          )}
                        </td>

                        {/* Stock */}
                        <td className="px-4 py-3">
                          {p.stock > 10 ? (
                            <div className="flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-emerald-500" />
                              <span className="text-xs font-medium text-emerald-700">
                                {p.stock} units
                              </span>
                            </div>
                          ) : p.stock > 0 ? (
                            <div className="flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-amber-500" />
                              <span className="text-xs font-medium text-amber-700">
                                Only {p.stock} left
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-red-500" />
                              <span className="text-xs font-medium text-red-600">
                                Out of stock
                              </span>
                            </div>
                          )}
                        </td>

                        {/* Sales */}
                        <td className="hidden px-4 py-3 lg:table-cell">
                          <span className="text-sm font-medium text-gray-700">
                            {p.salesCount.toLocaleString("en-IN")}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            {/* View */}
                            <button
                              onClick={() => viewProduct(p)}
                              disabled={isDeleting}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-40"
                              title="View product"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="h-4 w-4"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                                />
                              </svg>
                            </button>

                            {/* Edit */}
                            <button
                              onClick={() => navigate(`/shop/${pid}/edit`)}
                              disabled={isDeleting}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                              title="Edit product"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="h-4 w-4"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                                />
                              </svg>
                            </button>

                            {/* Delete */}
                            <button
                              onClick={() => setDeleteTarget(p)}
                              disabled={isDeleting}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                              title="Delete product"
                            >
                              {isDeleting ? (
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-red-500" />
                              ) : (
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  strokeWidth={1.5}
                                  stroke="currentColor"
                                  className="h-4 w-4"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                  />
                                </svg>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && filtered.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/50 px-4 py-3 sm:flex-row sm:px-5">
              <p className="text-xs text-gray-500">
                Showing{" "}
                <span className="font-semibold text-gray-700">
                  {fromItem}–{toItem}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-gray-700">
                  {filtered.length}
                </span>{" "}
                results
              </p>

              <div className="flex items-center gap-1">
                {/* Prev */}
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-3.5 w-3.5"
                  >
                    <path
                      fillRule="evenodd"
                      d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.56 10l3.22 3.22a.75.75 0 1 1-1.06 1.06l-3.75-3.75a.75.75 0 0 1 0-1.06l3.75-3.75a.75.75 0 0 1 1.06 0Z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Previous
                </button>

                {/* Page Numbers */}
                <div className="hidden items-center gap-1 sm:flex">
                  {pageNumbers.map((pg, i) =>
                    pg === "..." ? (
                      <span
                        key={`dots-${i}`}
                        className="inline-flex h-8 w-8 items-center justify-center text-xs text-gray-400"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={pg}
                        onClick={() => setCurrentPage(pg as number)}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-xs font-medium transition ${
                          currentPage === pg
                            ? "border border-amber-500 bg-amber-50 text-amber-700"
                            : "border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                        }`}
                      >
                        {pg}
                      </button>
                    )
                  )}
                </div>

                {/* Mobile page indicator */}
                <span className="inline-flex h-8 items-center px-2 text-xs text-gray-500 sm:hidden">
                  Page {currentPage} of {totalPages}
                </span>

                {/* Next */}
                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-3.5 w-3.5"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.22 5.22a.75.75 0 0 1 1.06 0l3.75 3.75a.75.75 0 0 1 0 1.06l-3.75 3.75a.75.75 0 0 1-1.06-1.06L11.44 10 8.22 6.28a.75.75 0 0 1 0-1.06Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete confirmation modal */}
      <DeleteModal
        product={deleteTarget}
        isDeleting={deletingId === deleteTarget?._id}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default ShopDashboard;