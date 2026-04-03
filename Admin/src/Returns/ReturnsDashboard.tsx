import React, { useEffect, useMemo, useRef, useState } from "react";
import { useAdminAuth } from "../auth/AuthContext";
import { withAuthHeaders } from "../auth/api";

const API_URL = "http://localhost:5000";

/* ─────────────────────── types ─────────────────────── */
type ReturnStatus =
  | "not_requested"
  | "requested"
  | "approved"
  | "rejected"
  | "completed";

type TrackingStatus =
  | "placed"
  | "confirmed"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered";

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
  qty: number;
};

type AdminReturnOrder = {
  _id: string;
  orderCode?: string;
  customer: Customer | null;
  items: OrderItem[];
  total: number;
  trackingStatus: TrackingStatus;
  returnStatus: ReturnStatus;
  returnReason?: string;
  returnRequestedAt?: string | null;
  createdAt: string;
  canManage?: boolean;
};

type DropdownOption = {
  value: string;
  label: string;
  count?: number;
  dotClass?: string;
};

/* ─────────────────────── maps ─────────────────────── */
const returnStatusLabel: Record<ReturnStatus, string> = {
  not_requested: "Not Requested",
  requested: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
  completed: "Completed",
};

const trackingStatusLabel: Record<TrackingStatus, string> = {
  placed: "Pending",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "In Transit",
  delivered: "Delivered",
};

const returnBadgeClass: Record<ReturnStatus, string> = {
  not_requested: "bg-gray-50 text-gray-500 ring-gray-200",
  requested: "bg-amber-50 text-amber-700 ring-amber-200",
  approved: "bg-sky-50 text-sky-700 ring-sky-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

const returnDotClass: Record<ReturnStatus, string> = {
  not_requested: "bg-gray-400",
  requested: "bg-amber-500",
  approved: "bg-sky-500",
  rejected: "bg-rose-500",
  completed: "bg-emerald-500",
};

const trackingBadgeClass: Record<TrackingStatus, string> = {
  placed: "bg-gray-50 text-gray-600 ring-gray-200",
  confirmed: "bg-blue-50 text-blue-600 ring-blue-200",
  packed: "bg-violet-50 text-violet-600 ring-violet-200",
  shipped: "bg-indigo-50 text-indigo-600 ring-indigo-200",
  out_for_delivery: "bg-orange-50 text-orange-600 ring-orange-200",
  delivered: "bg-emerald-50 text-emerald-600 ring-emerald-200",
};

const PAGE_SIZES = [10, 20, 30] as const;

/* ─────────────────────── utils ─────────────────────── */
const formatINR = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const timeAgo = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return "";
};

const getCustomerName = (order: AdminReturnOrder) => {
  const full =
    `${order.customer?.firstName || ""} ${order.customer?.lastName || ""}`.trim();
  return full || order.customer?.email || "Unknown Customer";
};

const getInitials = (order: AdminReturnOrder) => {
  const parts = getCustomerName(order).split(" ").filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return getCustomerName(order).slice(0, 2).toUpperCase();
};

const avatarGradients = [
  "from-rose-500 to-pink-600",
  "from-blue-500 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
  "from-violet-500 to-purple-600",
  "from-cyan-500 to-sky-600",
  "from-fuchsia-500 to-pink-600",
  "from-lime-500 to-green-600",
];

const hash = (value: string) => {
  let result = 0;
  for (let i = 0; i < value.length; i++) {
    result = value.charCodeAt(i) + ((result << 5) - result);
  }
  return Math.abs(result);
};

const getAvatarClass = (value: string) =>
  avatarGradients[hash(value) % avatarGradients.length];

/* ─────────────────────── icons ─────────────────────── */
const IconRefresh = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" />
  </svg>
);

const IconSearch = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
  </svg>
);

const IconX = ({ className = "h-3.5 w-3.5" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
  </svg>
);

const IconChevron = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
  </svg>
);

const IconCheck = ({ className = "h-3 w-3" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
  </svg>
);

const IconArrowLeft = ({ className = "h-3.5 w-3.5" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
  </svg>
);

const IconArrowRight = ({ className = "h-3.5 w-3.5" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
  </svg>
);

const IconPackage = ({ className = "h-5 w-5" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z" />
  </svg>
);

/* ─────────────────────── Dropdown ─────────────────────── */
const Dropdown: React.FC<{
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  width?: string;
  placeholder?: string;
}> = ({ value, options, onChange, width = "w-full sm:w-44", placeholder = "Select" }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const active = options.find((o) => o.value === value);

  return (
    <div ref={ref} className={`relative ${width}`}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`flex h-10 w-full items-center gap-2 rounded-xl border bg-white px-3.5 text-left text-[13px] shadow-sm transition-all duration-200 ${
          open ? "border-indigo-300 ring-2 ring-indigo-100" : "border-gray-200 hover:border-gray-300"
        }`}
      >
        {active?.dotClass && <span className={`h-2 w-2 shrink-0 rounded-full ${active.dotClass}`} />}
        <span className="flex-1 truncate text-gray-700">{active?.label || placeholder}</span>
        <IconChevron className={`h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      <div
        className={`absolute left-0 right-0 top-full z-50 mt-1.5 origin-top rounded-xl border border-gray-200 bg-white p-1 shadow-xl shadow-gray-200/50 transition-all duration-200 ${
          open ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0"
        }`}
      >
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => { onChange(o.value); setOpen(false); }}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
              o.value === value ? "bg-indigo-50 text-indigo-700" : "text-gray-600 hover:bg-gray-50 hover:text-gray-800"
            }`}
          >
            {o.dotClass ? <span className={`h-2 w-2 shrink-0 rounded-full ${o.dotClass}`} /> : <span className="w-2 shrink-0" />}
            <span className="flex-1 truncate">{o.label}</span>
            {typeof o.count === "number" && (
              <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${o.value === value ? "bg-indigo-100 text-indigo-600" : "bg-gray-100 text-gray-400"}`}>
                {o.count}
              </span>
            )}
            {o.value === value && <IconCheck className="h-3.5 w-3.5 shrink-0 text-indigo-600" />}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ─────────────────────── Tooltip ─────────────────────── */
const Tooltip: React.FC<{ text: string; children: React.ReactNode }> = ({ text, children }) => (
  <div className="group relative inline-flex">
    {children}
    <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 px-2.5 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100">
      {text}
      <div className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-gray-900" />
    </div>
  </div>
);

/* ─────────────────────── Skeletons ─────────────────────── */
const SkeletonRow = () => (
  <tr className="animate-pulse">
    {Array.from({ length: 8 }).map((_, i) => (
      <td key={i} className="px-4 py-4 2xl:px-5">
        <div className="space-y-2">
          <div className="h-3 w-3/4 rounded-md bg-gray-100" />
          <div className="h-2.5 w-1/2 rounded-md bg-gray-50" />
        </div>
      </td>
    ))}
  </tr>
);

const SkeletonCard = () => (
  <div className="animate-pulse rounded-2xl border border-gray-100 bg-white p-4">
    <div className="flex items-center gap-3">
      <div className="h-10 w-10 rounded-xl bg-gray-100" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-32 rounded-md bg-gray-100" />
        <div className="h-2.5 w-44 rounded-md bg-gray-50" />
      </div>
      <div className="h-6 w-20 rounded-lg bg-gray-100" />
    </div>
    <div className="mt-4 grid grid-cols-2 gap-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="space-y-1.5">
          <div className="h-2 w-12 rounded bg-gray-50" />
          <div className="h-3 w-20 rounded bg-gray-100" />
        </div>
      ))}
    </div>
  </div>
);

/* ─────────────────── Action Buttons ─────────────────── */
const ActionButtons: React.FC<{
  order: AdminReturnOrder;
  isUpdating: boolean;
  onUpdate: (id: string, status: Exclude<ReturnStatus, "not_requested">) => void;
}> = ({ order, isUpdating, onUpdate }) => (
  <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
    {order.canManage === false && (
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-700 2xl:px-3 2xl:py-2">
        Super Admin Only
      </span>
    )}

    {order.canManage !== false && order.returnStatus === "requested" && (
      <>
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => onUpdate(order._id, "approved")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-sky-500 to-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm shadow-blue-500/20 transition-all hover:shadow-md hover:shadow-blue-500/30 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 2xl:px-3.5 2xl:py-2"
        >
          <IconCheck className="h-3 w-3" />
          Approve
        </button>
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => onUpdate(order._id, "rejected")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-rose-600 shadow-sm transition-all hover:bg-rose-50 hover:shadow-md active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 2xl:px-3.5 2xl:py-2"
        >
          <IconX className="h-3 w-3" />
          Reject
        </button>
      </>
    )}

    {order.canManage !== false && order.returnStatus === "approved" && (
      <button
        type="button"
        disabled={isUpdating}
        onClick={() => onUpdate(order._id, "completed")}
        className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-emerald-500 to-teal-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm shadow-emerald-500/20 transition-all hover:shadow-md hover:shadow-emerald-500/30 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 2xl:px-3.5 2xl:py-2"
      >
        <IconCheck className="h-3 w-3" />
        Complete
      </button>
    )}

    {order.canManage !== false &&
      (order.returnStatus === "rejected" || order.returnStatus === "completed") && (
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-1.5 text-[11px] font-medium text-gray-400 2xl:px-3 2xl:py-2">
        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
        </svg>
        Closed
      </span>
    )}

    {isUpdating && (
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-[11px] font-medium text-indigo-500">
        <span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-indigo-200 border-t-indigo-500" />
        Updating
      </span>
    )}
  </div>
);

/* ─────────────────── Expanded Detail ─────────────────── */
const ExpandedDetail: React.FC<{ order: AdminReturnOrder }> = ({ order }) => {
  const items = Array.isArray(order.items) ? order.items : [];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {/* Contact */}
      <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">Contact Details</p>
        <div className="space-y-2.5 text-[12px]">
          {[
            { icon: "📧", label: "Email", value: order.customer?.email },
            { icon: "📱", label: "Phone", value: order.customer?.contact },
            { icon: "🆔", label: "Customer ID", value: order.customer?.id, mono: true },
          ].map((row) => (
            <div key={row.label} className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[13px] shadow-sm ring-1 ring-gray-100">
                {row.icon}
              </span>
              <div>
                <p className="text-[10px] text-gray-400">{row.label}</p>
                <p className={`font-medium text-gray-700 ${row.mono ? "font-mono text-[11px]" : ""}`}>
                  {row.value || "—"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Items */}
      <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">Items Returned</p>
        <div className="space-y-2">
          {items.length > 0 ? items.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between rounded-lg bg-white px-3 py-2 shadow-sm ring-1 ring-gray-100">
              <span className="max-w-[180px] truncate text-[12px] font-medium text-gray-700">{item.name}</span>
              <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-bold tabular-nums text-gray-500">×{item.qty}</span>
            </div>
          )) : (
            <p className="py-3 text-center text-[12px] italic text-gray-300">No items data</p>
          )}
        </div>
      </div>

      {/* Reason + Meta */}
      <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4 sm:col-span-2 xl:col-span-1">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-gray-400">Return Reason</p>
        <div className="rounded-lg bg-white p-3 shadow-sm ring-1 ring-gray-100">
          <p className="text-[12px] leading-relaxed text-gray-600">
            {order.returnReason?.trim() || <span className="italic text-gray-300">No reason specified</span>}
          </p>
        </div>
        <div className="mt-4 space-y-2">
          {[
            { label: "Order ID", value: order._id, mono: true },
            { label: "Order Code", value: `#${order.orderCode || order._id.slice(-8).toUpperCase()}` },
            { label: "Total Amount", value: formatINR(order.total), bold: true },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between text-[11px]">
              <span className="text-gray-400">{row.label}</span>
              <span className={`${row.mono ? "rounded-md bg-white px-2 py-0.5 font-mono text-[10px] ring-1 ring-gray-100" : ""} ${row.bold ? "font-bold text-gray-700" : "font-medium text-gray-600"}`}>
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════
   RETURNS DASHBOARD
   ═══════════════════════════════════════════════════════════ */
const ReturnsDashboard: React.FC = () => {
  const { token } = useAdminAuth();
  const [orders, setOrders] = useState<AdminReturnOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReturnStatus | "all">("all");
  const [pageSize, setPageSize] = useState<number>(10);
  const [page, setPage] = useState(1);
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  /* ── fetch ── */
  const fetchReturns = async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/orders/admin/all`, {
        signal,
        headers: withAuthHeaders(token),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to fetch returns");
      const all = Array.isArray(data?.orders) ? data.orders : [];
      setOrders(all.filter((o: AdminReturnOrder) => o.returnStatus !== "not_requested"));
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Failed to fetch returns");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const c = new AbortController();
    void fetchReturns(c.signal);
    return () => c.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── update ── */
  const handleReturnStatusUpdate = async (
    orderId: string,
    status: Exclude<ReturnStatus, "not_requested">
  ) => {
    try {
      setUpdating(orderId);
      const res = await fetch(`${API_URL}/api/orders/${orderId}/return-status`, {
        method: "PATCH",
        headers: withAuthHeaders(token, { "Content-Type": "application/json" }),
        body: JSON.stringify({ returnStatus: status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to update");
      if (data?.order?._id) {
        setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      }
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setUpdating(null);
    }
  };

  /* ── computed ── */
  const summary = useMemo(
    () => ({
      total: orders.length,
      requested: orders.filter((o) => o.returnStatus === "requested").length,
      approved: orders.filter((o) => o.returnStatus === "approved").length,
      rejected: orders.filter((o) => o.returnStatus === "rejected").length,
      completed: orders.filter((o) => o.returnStatus === "completed").length,
    }),
    [orders]
  );

  const statusOptions: DropdownOption[] = useMemo(
    () => [
      { value: "all", label: "All Returns", count: summary.total },
      { value: "requested", label: "Pending Review", count: summary.requested, dotClass: returnDotClass.requested },
      { value: "approved", label: "Approved", count: summary.approved, dotClass: returnDotClass.approved },
      { value: "rejected", label: "Rejected", count: summary.rejected, dotClass: returnDotClass.rejected },
      { value: "completed", label: "Completed", count: summary.completed, dotClass: returnDotClass.completed },
    ],
    [summary]
  );

  const pageSizeOptions: DropdownOption[] = PAGE_SIZES.map((v) => ({
    value: String(v),
    label: `${v} rows`,
  }));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.returnStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        o._id.toLowerCase().includes(q) ||
        String(o.orderCode || "").toLowerCase().includes(q) ||
        getCustomerName(o).toLowerCase().includes(q) ||
        String(o.customer?.email || "").toLowerCase().includes(q) ||
        String(o.returnReason || "").toLowerCase().includes(q) ||
        (o.items || []).some((i) => String(i.name || "").toLowerCase().includes(q))
      );
    });
  }, [orders, search, statusFilter]);

  useEffect(() => setPage(1), [search, statusFilter, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  useEffect(() => {
    setPage((c) => Math.min(c, totalPages));
  }, [totalPages]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const range = useMemo(() => {
    if (filtered.length === 0) return { from: 0, to: 0 };
    return {
      from: (page - 1) * pageSize + 1,
      to: Math.min(page * pageSize, filtered.length),
    };
  }, [filtered.length, page, pageSize]);

  const statCards = [
    {
      label: "Total Returns", value: summary.total,
      gradient: "from-gray-600 to-gray-700", iconBg: "bg-white/20", ring: "ring-gray-500/20",
      icon: <IconRefresh className="h-5 w-5" />,
    },
    {
      label: "Pending Review", value: summary.requested,
      gradient: "from-amber-500 to-orange-500", iconBg: "bg-white/20", ring: "ring-amber-500/20",
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
      ),
    },
    {
      label: "Approved", value: summary.approved,
      gradient: "from-sky-500 to-blue-500", iconBg: "bg-white/20", ring: "ring-sky-500/20",
      icon: <IconCheck className="h-5 w-5" />,
    },
    {
      label: "Rejected", value: summary.rejected,
      gradient: "from-rose-500 to-red-500", iconBg: "bg-white/20", ring: "ring-rose-500/20",
      icon: <IconX className="h-5 w-5" />,
    },
    {
      label: "Completed", value: summary.completed,
      gradient: "from-emerald-500 to-teal-500", iconBg: "bg-white/20", ring: "ring-emerald-500/20",
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
      ),
    },
  ];

  const pageNumbers = useMemo(() => {
    const pages: (number | "...")[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push("...");
      for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
      if (page < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  }, [page, totalPages]);

  const toggleExpand = (id: string) => setExpandedRow((prev) => (prev === id ? null : id));

  /* ─────────────── Empty State ─────────────── */
  const EmptyState = () => (
    <div className="flex flex-col items-center gap-4 py-20">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-gray-100 to-gray-50 shadow-inner">
        <IconPackage className="h-7 w-7 text-gray-300" />
      </div>
      <div className="text-center">
        <p className="text-sm font-semibold text-gray-500">No return requests found</p>
        <p className="mt-1 text-xs text-gray-400">
          {search || statusFilter !== "all" ? "Try adjusting your search or filters" : "New return requests will appear here"}
        </p>
      </div>
      {(search || statusFilter !== "all") && (
        <button
          type="button"
          onClick={() => { setSearch(""); setStatusFilter("all"); }}
          className="rounded-lg bg-gray-100 px-4 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-200"
        >
          Clear filters
        </button>
      )}
    </div>
  );

  /* ═══════════════ RENDER ═══════════════ */
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-gray-50 via-white to-gray-50">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

        {/* ──────── Header ──────── */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25">
              <IconRefresh className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl">Returns Management</h1>
              <p className="mt-0.5 text-[13px] text-gray-400">Track and manage all customer return requests</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Tooltip text="Refresh data">
              <button
                type="button"
                onClick={() => void fetchReturns()}
                className="group flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-400 shadow-sm transition-all hover:border-gray-300 hover:text-gray-600 hover:shadow-md active:scale-95"
              >
                <IconRefresh className="h-4 w-4 transition-transform duration-500 group-hover:rotate-180" />
              </button>
            </Tooltip>
            <Tooltip text="Export CSV">
              <button
                type="button"
                className="flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-[13px] font-medium text-gray-600 shadow-sm transition-all hover:border-gray-300 hover:shadow-md active:scale-[0.97]"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                <span className="hidden sm:inline">Export</span>
              </button>
            </Tooltip>
          </div>
        </div>

        {/* ──────── Error ──────── */}
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-50 to-white px-5 py-4 shadow-sm">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-500">
              <IconX className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-rose-700">{error}</p>
              <p className="mt-0.5 text-xs text-rose-400">Please try refreshing the page</p>
            </div>
            <button type="button" onClick={() => setError("")} className="text-rose-300 transition hover:text-rose-500">
              <IconX />
            </button>
          </div>
        )}

        {/* ──────── Stat Cards ──────── */}
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 xl:gap-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${card.gradient} p-4 shadow-lg ring-1 ${card.ring} transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl sm:p-5`}
            >
              <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/5 blur-2xl transition-all duration-500 group-hover:bg-white/10" />
              <div className="relative">
                <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${card.iconBg} text-white backdrop-blur-sm`}>
                  {card.icon}
                </div>
                <p className="text-2xl font-bold tabular-nums text-white sm:text-3xl">{card.value}</p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-white/60">{card.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ──────── Filters ──────── */}
        <div className="mb-4 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <Dropdown value={String(pageSize)} options={pageSizeOptions} onChange={(v) => setPageSize(Number(v))} width="w-28" />
              <div className="hidden h-6 w-px bg-gray-200 lg:block" />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:min-w-[520px]">
              <div className="relative flex-1">
                <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-300" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by customer, order, reason..."
                  className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50/50 pl-10 pr-9 text-[13px] text-gray-700 outline-none transition-all placeholder:text-gray-300 focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-gray-300 transition hover:bg-gray-100 hover:text-gray-500"
                  >
                    <IconX className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <Dropdown
                value={statusFilter}
                options={statusOptions}
                onChange={(v) => setStatusFilter(v as ReturnStatus | "all")}
                width="w-full sm:w-48"
                placeholder="Filter by status"
              />
            </div>
          </div>
        </div>

        {/* ──────── DESKTOP TABLE (xl+) ──────── */}
        <div className="hidden overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm xl:block">
          <table className="w-full table-fixed">
            <colgroup>
              <col className="w-[18%]" />
              <col className="w-[10%]" />
              <col className="w-[13%]" />
              <col className="w-[15%]" />
              <col className="w-[10%]" />
              <col className="w-[12%]" />
              <col className="w-[9%]" />
              <col className="w-[13%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-gray-100">
                {["Customer", "Order", "Items", "Reason", "Requested", "Return Status", "Tracking", "Actions"].map((h) => (
                  <th key={h} className="bg-gray-50/60 px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-400 2xl:px-5">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={8}><EmptyState /></td>
                </tr>
              ) : (
                paginated.map((order) => {
                  const isUpdating = updating === order._id;
                  const items = Array.isArray(order.items) ? order.items : [];
                  const itemCount = items.reduce((s, i) => s + Number(i.qty || 0), 0);
                  const isExpanded = expandedRow === order._id;
                  const ago = timeAgo(order.returnRequestedAt || order.createdAt);

                  return (
                    <React.Fragment key={order._id}>
                      <tr
                        className={`group cursor-pointer transition-colors duration-150 ${isExpanded ? "bg-indigo-50/30" : "hover:bg-gray-50/50"}`}
                        onClick={() => toggleExpand(order._id)}
                      >
                        {/* Customer */}
                        <td className="px-4 py-3.5 2xl:px-5">
                          <div className="flex items-center gap-2.5">
                            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-[10px] font-bold text-white shadow-sm ${getAvatarClass(order._id)}`}>
                              {getInitials(order)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-gray-800">{getCustomerName(order)}</p>
                              <p className="truncate text-[11px] text-gray-400">{order.customer?.email || "—"}</p>
                            </div>
                          </div>
                        </td>

                        {/* Order */}
                        <td className="px-4 py-3.5 2xl:px-5">
                          <p className="truncate font-mono text-[12px] font-medium text-gray-700">
                            #{order.orderCode || order._id.slice(-8).toUpperCase()}
                          </p>
                          <p className="mt-0.5 text-[12px] font-semibold text-gray-500">{formatINR(order.total)}</p>
                        </td>

                        {/* Items */}
                        <td className="px-4 py-3.5 2xl:px-5">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gray-100 text-[10px] font-bold tabular-nums text-gray-500">
                              {itemCount}
                            </span>
                            <p className="truncate text-[11px] text-gray-500">{items.map((i) => i.name).join(", ")}</p>
                          </div>
                        </td>

                        {/* Reason */}
                        <td className="px-4 py-3.5 2xl:px-5">
                          <p className="truncate text-[12px] text-gray-600">
                            {order.returnReason?.trim() || <span className="italic text-gray-300">No reason provided</span>}
                          </p>
                        </td>

                        {/* Requested */}
                        <td className="px-4 py-3.5 2xl:px-5">
                          <p className="text-[11px] font-medium text-gray-600">{formatDate(order.returnRequestedAt || order.createdAt)}</p>
                          {ago && <p className="mt-0.5 text-[10px] text-gray-400">{ago}</p>}
                        </td>

                        {/* Return Status */}
                        <td className="px-4 py-3.5 2xl:px-5">
                          <span className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-semibold ring-1 ${returnBadgeClass[order.returnStatus]}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${returnDotClass[order.returnStatus]} ${order.returnStatus === "requested" ? "animate-pulse" : ""}`} />
                            {returnStatusLabel[order.returnStatus]}
                          </span>
                        </td>

                        {/* Tracking */}
                        <td className="px-4 py-3.5 2xl:px-5">
                          <span className={`inline-flex items-center rounded-lg px-2 py-1 text-[10px] font-medium ring-1 ${trackingBadgeClass[order.trackingStatus]}`}>
                            {trackingStatusLabel[order.trackingStatus]}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3.5 2xl:px-5">
                          <ActionButtons order={order} isUpdating={isUpdating} onUpdate={handleReturnStatusUpdate} />
                        </td>
                      </tr>

                      {/* Expanded */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={8} className="border-b border-indigo-100 bg-indigo-50/20 px-5 py-5">
                            <ExpandedDetail order={order} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ──────── MOBILE / TABLET CARDS (below xl) ──────── */}
        <div className="space-y-3 xl:hidden">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
          ) : paginated.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
              <EmptyState />
            </div>
          ) : (
            paginated.map((order) => {
              const isUpdating = updating === order._id;
              const items = Array.isArray(order.items) ? order.items : [];
              const itemCount = items.reduce((s, i) => s + Number(i.qty || 0), 0);
              const isExpanded = expandedRow === order._id;
              const ago = timeAgo(order.returnRequestedAt || order.createdAt);

              return (
                <div
                  key={order._id}
                  className={`rounded-2xl border bg-white shadow-sm transition-all duration-200 ${
                    isExpanded ? "border-indigo-200 shadow-md shadow-indigo-500/5" : "border-gray-100 hover:border-gray-200 hover:shadow-md"
                  }`}
                >
                  <div className="cursor-pointer p-4 sm:p-5" onClick={() => toggleExpand(order._id)}>
                    {/* Top row */}
                    <div className="flex items-start gap-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-[11px] font-bold text-white shadow-sm ${getAvatarClass(order._id)}`}>
                        {getInitials(order)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-[14px] font-semibold text-gray-800">{getCustomerName(order)}</p>
                          <span className="rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-gray-400">
                            #{order.orderCode || order._id.slice(-8).toUpperCase()}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[12px] text-gray-400">{order.customer?.email || "—"}</p>
                      </div>
                      <IconChevron className={`h-4 w-4 shrink-0 text-gray-300 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
                    </div>

                    {/* Badges */}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ring-1 ${returnBadgeClass[order.returnStatus]}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${returnDotClass[order.returnStatus]} ${order.returnStatus === "requested" ? "animate-pulse" : ""}`} />
                        {returnStatusLabel[order.returnStatus]}
                      </span>
                      <span className={`inline-flex items-center rounded-lg px-2.5 py-1.5 text-[11px] font-medium ring-1 ${trackingBadgeClass[order.trackingStatus]}`}>
                        {trackingStatusLabel[order.trackingStatus]}
                      </span>
                      <span className="ml-auto text-[13px] font-bold tabular-nums text-gray-700">{formatINR(order.total)}</span>
                    </div>

                    {/* Info grid */}
                    <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-gray-100 pt-3 sm:grid-cols-3">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-300">Items</p>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gray-100 text-[10px] font-bold tabular-nums text-gray-500">{itemCount}</span>
                          <p className="truncate text-[11px] text-gray-500">{items.map((i) => i.name).join(", ")}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-300">Requested</p>
                        <p className="mt-0.5 text-[11px] font-medium text-gray-600">{formatDate(order.returnRequestedAt || order.createdAt)}</p>
                        {ago && <p className="text-[10px] text-gray-400">{ago}</p>}
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-300">Reason</p>
                        <p className="mt-0.5 truncate text-[11px] text-gray-500">
                          {order.returnReason?.trim() || <span className="italic text-gray-300">No reason</span>}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-3 border-t border-gray-100 pt-3">
                      <ActionButtons order={order} isUpdating={isUpdating} onUpdate={handleReturnStatusUpdate} />
                    </div>
                  </div>

                  {/* Expanded */}
                  <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isExpanded ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0"}`}>
                    <div className="border-t border-gray-100 px-4 py-5 sm:px-5">
                      <ExpandedDetail order={order} />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ──────── Pagination ──────── */}
        {!loading && filtered.length > 0 && (
          <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white px-5 py-3.5 shadow-sm sm:flex-row">
            <p className="text-[13px] text-gray-400">
              Showing <span className="font-semibold text-gray-600">{range.from}</span>–
              <span className="font-semibold text-gray-600">{range.to}</span> of{" "}
              <span className="font-semibold text-gray-600">{filtered.length}</span> results
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((c) => Math.max(1, c - 1))}
                disabled={page <= 1}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-400 shadow-sm transition-all hover:border-gray-300 hover:text-gray-600 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
              >
                <IconArrowLeft />
              </button>
              {pageNumbers.map((p, i) =>
                p === "..." ? (
                  <span key={`e-${i}`} className="flex h-8 w-8 items-center justify-center text-xs text-gray-300">···</span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p as number)}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-all ${
                      page === p
                        ? "bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-md shadow-indigo-500/20"
                        : "border border-gray-200 bg-white text-gray-500 hover:border-gray-300 hover:text-gray-700 hover:shadow-sm"
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
              <button
                type="button"
                onClick={() => setPage((c) => Math.min(totalPages, c + 1))}
                disabled={page >= totalPages}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-400 shadow-sm transition-all hover:border-gray-300 hover:text-gray-600 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
              >
                <IconArrowRight />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReturnsDashboard;
