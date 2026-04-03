import React, { useEffect, useMemo, useRef, useState } from "react";
import { useAdminAuth } from "../auth/AuthContext";
import { withAuthHeaders } from "../auth/api";
const API_URL = "http://localhost:5000";
type TrackingStatus =
  | "placed"
  | "confirmed"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

type Customer = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  contact: string;
};

type OrderItem = {
  productId: string;
  name: string;
  image?: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  category?: string;
};

type AdminOrder = {
  _id: string;
  userId: string;
  customer: Customer | null;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  trackingStatus: TrackingStatus;
  createdAt: string;
  updatedAt: string;
  canManage?: boolean;
};

type Product = {
  _id: string;
  name: string;
  category: string;
};

const statusLabels: Record<TrackingStatus, string> = {
  placed: "Pending",
  confirmed: "Approved",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "In Transit",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const nextStatusMap: Record<TrackingStatus, TrackingStatus | null> = {
  placed: "confirmed",
  confirmed: "packed",
  packed: "shipped",
  shipped: "out_for_delivery",
  out_for_delivery: "delivered",
  delivered: null,
  cancelled: null,
};

const nextActionLabel: Record<TrackingStatus, string | null> = {
  placed: "Approve",
  confirmed: "Pack",
  packed: "Ship",
  shipped: "Dispatch",
  out_for_delivery: "Deliver",
  delivered: null,
  cancelled: null,
};

const statusDot: Record<TrackingStatus, string> = {
  placed: "bg-amber-400",
  confirmed: "bg-blue-400",
  packed: "bg-violet-400",
  shipped: "bg-indigo-400",
  out_for_delivery: "bg-cyan-400",
  delivered: "bg-emerald-400",
  cancelled: "bg-red-400",
};

const statusBadgeCls: Record<TrackingStatus, string> = {
  placed: "bg-amber-50 text-amber-600",
  confirmed: "bg-blue-50 text-blue-600",
  packed: "bg-violet-50 text-violet-600",
  shipped: "bg-indigo-50 text-indigo-600",
  out_for_delivery: "bg-cyan-50 text-cyan-600",
  delivered: "bg-emerald-50 text-emerald-600",
  cancelled: "bg-red-50 text-red-600",
};

const catColors = [
  "bg-rose-50 text-rose-600",
  "bg-blue-50 text-blue-600",
  "bg-emerald-50 text-emerald-600",
  "bg-amber-50 text-amber-600",
  "bg-violet-50 text-violet-600",
  "bg-cyan-50 text-cyan-600",
  "bg-fuchsia-50 text-fuchsia-600",
  "bg-lime-50 text-lime-600",
];

const avatarGradients = [
  "from-rose-400 to-pink-500",
  "from-blue-400 to-indigo-500",
  "from-emerald-400 to-teal-500",
  "from-amber-400 to-orange-500",
  "from-violet-400 to-purple-500",
  "from-cyan-400 to-sky-500",
  "from-fuchsia-400 to-pink-500",
  "from-lime-400 to-green-500",
];

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = s.charCodeAt(i) + ((h << 5) - h);
  return Math.abs(h);
};

const catColor = (c: string) => catColors[hash(c) % catColors.length];
const avatarColor = (id: string) =>
  avatarGradients[hash(id) % avatarGradients.length];

const inr = (v: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(v);

const fmtDate = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const customerName = (o: AdminOrder) => {
  const n =
    `${o.customer?.firstName || ""} ${o.customer?.lastName || ""}`.trim();
  return n || o.customer?.email || "Unknown";
};

const getInitials = (o: AdminOrder) => {
  const p = customerName(o).split(" ");
  return p.length >= 2
    ? (p[0][0] + p[1][0]).toUpperCase()
    : customerName(o).slice(0, 2).toUpperCase();
};

const PAGE_SIZES = [20, 30, 50] as const;
const canCancelOrder = (status: TrackingStatus) =>
  ["placed", "confirmed", "packed"].includes(status);

type DropdownOption = {
  value: string;
  label: string;
  count?: number;
  dot?: string;
};

const Dropdown: React.FC<{
  value: string;
  options: DropdownOption[];
  onChange: (v: string) => void;
  icon?: React.ReactNode;
  placeholder?: string;
  width?: string;
}> = ({ value, options, onChange, icon, placeholder, width = "w-52" }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={ref} className={`relative ${width}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex h-9 w-full items-center gap-2 rounded-xl border bg-white px-3.5 text-left text-sm transition-all ${
          open
            ? "border-indigo-300 ring-2 ring-indigo-100"
            : "border-slate-200 hover:border-slate-300"
        }`}
      >
        {icon}
        <span className="flex-1 truncate">
          {selected ? (
            <span className="flex items-center gap-2">
              {selected.dot && (
                <span
                  className={`h-2 w-2 rounded-full ${selected.dot}`}
                />
              )}
              <span className="text-sm font-medium text-slate-600">
                {selected.label}
              </span>
              {selected.count !== undefined && (
                <span className="text-[10px] text-slate-400">
                  ({selected.count})
                </span>
              )}
            </span>
          ) : (
            <span className="text-sm text-slate-400">{placeholder}</span>
          )}
        </span>

        <svg
          className={`h-3.5 w-3.5 flex-none text-slate-400 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m19.5 8.25-7.5 7.5-7.5-7.5"
          />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-64 overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
          {options.length === 0 ? (
            <div className="px-3 py-3 text-center text-xs text-slate-400">
              No options
            </div>
          ) : (
            options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-all ${
                  value === opt.value
                    ? "bg-slate-100 text-slate-800"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                }`}
              >
                {opt.dot ? (
                  <span
                    className={`h-2 w-2 flex-none rounded-full ${opt.dot}`}
                  />
                ) : value === opt.value ? (
                  <svg
                    className="h-3 w-3 flex-none text-indigo-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2.5}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m4.5 12.75 6 6 9-13.5"
                    />
                  </svg>
                ) : (
                  <span className="w-3 flex-none" />
                )}
                <span className="flex-1 truncate font-medium">
                  {opt.label}
                </span>
                {opt.count !== undefined && (
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] tabular-nums text-slate-400">
                    {opt.count}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

const OrdersDashboard: React.FC = () => {
  const { token } = useAdminAuth();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<TrackingStatus | "all">("all");
  const [pageSize, setPageSize] = useState<number>(20);
  const [page, setPage] = useState(1);

  const fetchData = async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const [ordersRes, productsRes] = await Promise.all([
        fetch(`${API_URL}/api/orders/admin/all`, {
          signal,
          headers: withAuthHeaders(token),
        }),
        fetch(`${API_URL}/api/products`, {
          signal,
          headers: withAuthHeaders(token),
        }),
      ]);

      const ordersData = await ordersRes.json().catch(() => ({}));
      const productsData = await productsRes.json().catch(() => ({}));

      if (!ordersRes.ok) {
        throw new Error(ordersData?.message || "Failed to fetch orders");
      }

      setOrders(
        Array.isArray(ordersData?.orders) ? ordersData.orders : []
      );

      const productsList = Array.isArray(productsData)
        ? productsData
        : Array.isArray(productsData?.products)
        ? productsData.products
        : [];

      setProducts(productsList);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const c = new AbortController();
    void fetchData(c.signal);
    return () => c.abort();
  }, [token]);

  const productCategoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      const cat = (p.category || "").trim();
      if (p._id && cat) map.set(p._id, cat);
    }
    return map;
  }, [products]);

  const enrichedOrders = useMemo(() => {
    return orders.map((order) => ({
      ...order,
      items: (order.items || []).map((item) => ({
        ...item,
        category:
          (item.category || "").trim() ||
          productCategoryMap.get(item.productId) ||
          "",
      })),
    }));
  }, [orders, productCategoryMap]);

  const updateOrderStatus = async (order: AdminOrder, status: TrackingStatus) => {
    try {
      setUpdatingId(order._id);

      const res = await fetch(
        `${API_URL}/api/orders/${order._id}/status`,
        {
          method: "PATCH",
          headers: withAuthHeaders(token, {
            "Content-Type": "application/json",
          }),
          body: JSON.stringify({ status }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Update failed");

      if (data?.order?._id) {
        setOrders((prev) =>
          prev.map((x) => (x._id === order._id ? data.order : x))
        );
      }
    } catch (err: any) {
      window.alert(err?.message || "Update failed");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAdvance = async (order: AdminOrder) => {
    const next = nextStatusMap[order.trackingStatus];
    if (!next) return;

    await updateOrderStatus(order, next);
  };

  const handleCancel = async (order: AdminOrder) => {
    const shouldCancel = window.confirm(
      "Do you want to cancel this order? Product stock will be restored automatically."
    );

    if (!shouldCancel) {
      return;
    }

    await updateOrderStatus(order, "cancelled");
  };

  const statusOptions: DropdownOption[] = useMemo(() => {
    return [
      { value: "all", label: "All Status" },
      { value: "placed", label: "Pending", dot: statusDot.placed },
      { value: "confirmed", label: "Approved", dot: statusDot.confirmed },
      { value: "packed", label: "Packed", dot: statusDot.packed },
      { value: "shipped", label: "Shipped", dot: statusDot.shipped },
      {
        value: "out_for_delivery",
        label: "In Transit",
        dot: statusDot.out_for_delivery,
      },
      {
        value: "delivered",
        label: "Delivered",
        dot: statusDot.delivered,
      },
      {
        value: "cancelled",
        label: "Cancelled",
        dot: statusDot.cancelled,
      },
    ];
  }, []);

  const pageSizeOptions: DropdownOption[] = PAGE_SIZES.map((n) => ({
    value: String(n),
    label: `${n} per page`,
  }));

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();

    return enrichedOrders.filter((o) => {
      if (statusFilter !== "all" && o.trackingStatus !== statusFilter)
        return false;

      if (!q) return true;

      return (
        o._id.toLowerCase().includes(q) ||
        customerName(o).toLowerCase().includes(q) ||
        (o.customer?.email || "").toLowerCase().includes(q) ||
        (o.items || []).some((it) => it.name.toLowerCase().includes(q))
      );
    });
  }, [enrichedOrders, search, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, pageSize]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredOrders.length / pageSize)),
    [filteredOrders.length, pageSize]
  );

  useEffect(() => {
    setPage((p) => Math.min(Math.max(1, p), totalPages));
  }, [totalPages]);

  const paginatedOrders = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, page, pageSize]);

  const showing = useMemo(() => {
    if (filteredOrders.length === 0) return { from: 0, to: 0 };
    return {
      from: (page - 1) * pageSize + 1,
      to: Math.min(page * pageSize, filteredOrders.length),
    };
  }, [filteredOrders.length, page, pageSize]);

  const summary = useMemo(
    () => ({
      total: enrichedOrders.length,
      pending: enrichedOrders.filter((o) => o.trackingStatus === "placed")
        .length,
      active: enrichedOrders.filter(
        (o) =>
          o.trackingStatus !== "placed" &&
          o.trackingStatus !== "delivered" &&
          o.trackingStatus !== "cancelled"
      ).length,
      delivered: enrichedOrders.filter(
        (o) => o.trackingStatus === "delivered"
      ).length,
      revenue: enrichedOrders.reduce((s, o) => s + o.total, 0),
    }),
    [enrichedOrders]
  );

  const statCards = [
    {
      label: "Total Orders",
      value: String(summary.total),
      icon: "📦",
      iconBg: "bg-blue-100",
      activeText: "text-slate-700",
    },
    {
      label: "Revenue",
      value: inr(summary.revenue),
      icon: "💰",
      iconBg: "bg-emerald-100",
      activeText: "text-emerald-600",
    },
    {
      label: "Pending",
      value: String(summary.pending),
      icon: "⏳",
      iconBg: "bg-amber-100",
      activeText: "text-amber-600",
    },
    {
      label: "In Progress",
      value: String(summary.active),
      icon: "🚚",
      iconBg: "bg-violet-100",
      activeText: "text-violet-600",
    },
    {
      label: "Delivered",
      value: String(summary.delivered),
      icon: "✅",
      iconBg: "bg-emerald-100",
      activeText: "text-emerald-600",
    },
  ];

  return (
    <div className="min-h-screen w-full bg-[#f8f9fc]">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-md shadow-indigo-200/50">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-4 w-4 text-white"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
                />
              </svg>
            </div>

            <div>
              <h1 className="text-lg font-medium tracking-tight text-slate-800 sm:text-xl">
                Order Dashboard
              </h1>
              <p className="text-xs text-slate-400">
                Manage & track all orders
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void fetchData()}
            className="group flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white transition hover:bg-slate-50"
            title="Refresh"
          >
            <svg
              className="h-4 w-4 text-slate-400 transition-transform group-hover:rotate-180 group-hover:text-slate-600"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182"
              />
            </svg>
          </button>
        </div>

        {/* Stats */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.iconBg} text-base`}
                >
                  {card.icon}
                </div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  {card.label}
                </p>
              </div>

              <p
                className={`mt-3 text-xl font-semibold tabular-nums ${card.activeText}`}
              >
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="w-full sm:w-auto">
            <Dropdown
              value={String(pageSize)}
              options={pageSizeOptions}
              onChange={(v) => setPageSize(Number(v))}
              placeholder="Per page"
              width="w-full sm:w-36"
              icon={
                <svg
                  className="h-3.5 w-3.5 flex-none text-slate-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 0 1 0 3.75H5.625a1.875 1.875 0 0 1 0-3.75Z"
                  />
                </svg>
              }
            />
          </div>

          <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto lg:min-w-[480px]">
            <div className="relative w-full flex-1">
              <svg
                className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-300"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                />
              </svg>

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search orders…"
                className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-600 outline-none transition placeholder:text-slate-300 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500"
                >
                  <svg
                    className="h-3 w-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2.5}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18 18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              )}
            </div>

            <div className="w-full sm:w-auto">
              <Dropdown
                value={statusFilter}
                options={statusOptions}
                onChange={(v) =>
                  setStatusFilter(v as TrackingStatus | "all")
                }
                placeholder="Filter status"
                width="w-full sm:w-48"
                icon={
                  <svg
                    className="h-3.5 w-3.5 flex-none text-slate-300"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 0 1-.659 1.591l-5.432 5.432a2.25 2.25 0 0 0-.659 1.591v2.927a2.25 2.25 0 0 1-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 0 0-.659-1.591L3.659 7.409A2.25 2.25 0 0 1 3 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0 1 12 3Z"
                    />
                  </svg>
                }
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70">
                  {[
                    "Customer",
                    "Items",
                    "Category",
                    "Total",
                    "Status",
                    "Date",
                    "",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-slate-400"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-24 text-center"
                    >
                      <div className="flex flex-col items-center gap-3">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-400" />
                        <span className="text-xs text-slate-400">
                          Loading…
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-24 text-center"
                    >
                      <div className="flex flex-col items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
                          <svg
                            className="h-5 w-5 text-slate-300"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.5}
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                            />
                          </svg>
                        </div>

                        <p className="text-sm font-medium text-slate-500">
                          No orders found
                        </p>
                        <p className="text-xs text-slate-400">
                          Try adjusting filters
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedOrders.map((order) => {
                    const items = order.items || [];
                    const nextStatus =
                      nextStatusMap[order.trackingStatus];
                    const actionLabel =
                      nextActionLabel[order.trackingStatus];
                    const canCancelCurrentOrder = canCancelOrder(
                      order.trackingStatus
                    ) && order.canManage !== false;
                    const isUpdating = updatingId === order._id;
                    const isReadOnlyOrder = order.canManage === false;
                    const totalQty = items.reduce(
                      (s, i) => s + Number(i.qty || 0),
                      0
                    );

                    const cats = [
                      ...new Set(
                        items
                          .map((i) => (i.category || "").trim())
                          .filter(Boolean)
                      ),
                    ];

                    return (
                      <tr
                        key={order._id}
                        className="group transition-colors hover:bg-indigo-50/20"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-gradient-to-br text-[10px] font-medium text-white ${avatarColor(
                                order._id
                              )}`}
                            >
                              {getInitials(order)}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-700">
                                {customerName(order)}
                              </p>
                              <p className="truncate text-[11px] text-slate-400">
                                {order.customer?.email ||
                                  order._id
                                    .slice(-8)
                                    .toUpperCase()}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <p className="text-sm font-medium text-slate-700">
                            {totalQty} item
                            {totalQty !== 1 && "s"}
                          </p>
                          <p className="max-w-[160px] truncate text-[11px] text-slate-400">
                            {items
                              .slice(0, 2)
                              .map((i) => i.name)
                              .join(", ")}
                            {items.length > 2 &&
                              ` +${items.length - 2}`}
                          </p>
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            {cats.length > 0 ? (
                              cats.slice(0, 2).map((c) => (
                                <span
                                  key={c}
                                  className={`inline-flex rounded-lg px-2 py-0.5 text-[10px] font-medium ${catColor(
                                    c
                                  )}`}
                                >
                                  {c}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] text-slate-300">
                                —
                              </span>
                            )}

                            {cats.length > 2 && (
                              <span className="rounded-lg bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-400">
                                +{cats.length - 2}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <p className="text-sm font-medium tabular-nums text-slate-700">
                            {inr(order.total)}
                          </p>
                        </td>

                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                              statusBadgeCls[order.trackingStatus]
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                statusDot[order.trackingStatus]
                              }`}
                            />
                            {statusLabels[order.trackingStatus]}
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className="text-xs tabular-nums text-slate-400">
                            {fmtDate(order.createdAt)}
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {canCancelCurrentOrder && (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => void handleCancel(order)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-1.5 text-[11px] font-medium text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isUpdating ? "Wait" : "Cancel"}
                              </button>
                            )}

                            {nextStatus && actionLabel && !isReadOnlyOrder ? (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() =>
                                  void handleAdvance(order)
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-[11px] font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isUpdating ? (
                                  <>
                                    <div className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-white/30 border-t-white" />
                                    Wait
                                  </>
                                ) : (
                                  <>
                                    {actionLabel}
                                    <svg
                                      className="h-3 w-3"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                      strokeWidth={2}
                                      stroke="currentColor"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="m8.25 4.5 7.5 7.5-7.5 7.5"
                                      />
                                    </svg>
                                  </>
                                )}
                              </button>
                            ) : isReadOnlyOrder ? (
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3.5 py-1.5 text-[11px] font-medium text-amber-700">
                                Super Admin Only
                              </span>
                            ) : order.trackingStatus === "cancelled" ? (
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3.5 py-1.5 text-[11px] font-medium text-red-600">
                                Cancelled
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3.5 py-1.5 text-[11px] font-medium text-emerald-600">
                                <svg
                                  className="h-3 w-3"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  strokeWidth={2}
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="m4.5 12.75 6 6 9-13.5"
                                  />
                                </svg>
                                Done
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {!loading && filteredOrders.length > 0 && (
          <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-5 py-3.5 shadow-sm sm:flex-row">
            <p className="text-xs text-slate-400">
              {showing.from}–{showing.to} of {filteredOrders.length}
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <svg
                  className="h-3 w-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 19.5 8.25 12l7.5-7.5"
                  />
                </svg>
                Prev
              </button>

              <span className="px-2 text-xs tabular-nums text-slate-400">
                {page} / {totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  setPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={page >= totalPages}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <svg
                  className="h-3 w-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m8.25 4.5 7.5 7.5-7.5 7.5"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrdersDashboard;
