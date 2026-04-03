import React, { useEffect, useMemo, useState } from "react";
import { useAdminAuth } from "../auth/AuthContext";
import { API_URL, readErrorMessage, withAuthHeaders } from "../auth/api";

/* ───────────────────────────── Types ───────────────────────────── */

type AdminUser = {
  id: string;
  firstName: string;
  lastName: string;
  contact: string;
  address: string;
  email: string;
  role: "customer";
  savedAddressesCount: number;
  createdAt: string | null;
  updatedAt: string | null;
};

type AdminOrder = {
  _id: string;
  userId: string;
  total: number;
  trackingStatus:
    | "placed"
    | "confirmed"
    | "packed"
    | "shipped"
    | "out_for_delivery"
    | "delivered"
    | "cancelled";
  returnStatus?:
    | "not_requested"
    | "requested"
    | "approved"
    | "rejected"
    | "completed";
  createdAt: string;
  updatedAt: string;
};

type UserFilter = "all" | "buyers" | "repeat" | "new" | "no_orders";

type SortKey = "name" | "orders" | "spend" | "joined" | "activity";
type SortDir = "asc" | "desc";

type DashboardUser = AdminUser & {
  fullName: string;
  initials: string;
  totalOrders: number;
  totalSpend: number;
  pendingOrders: number;
  cancelledOrders: number;
  openReturns: number;
  lastOrderAt: string | null;
  isNewThisMonth: boolean;
  addressProfileCount: number;
  activityAt: string | null;
};

/* ───────────────────────────── Constants ───────────────────────── */

const PAGE_SIZES = [10, 25, 50, 100] as const;
const TOP_PANEL_COUNT = 5;

/* ───────────────────────────── Helpers ───────────────────────────── */

const formatINR = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatRelativeTime = (value?: string | null) => {
  if (!value) return "No activity";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No activity";
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  if (seconds < 2592000) return `${Math.floor(seconds / 604800)}w ago`;
  return formatDate(value);
};

const toTimestamp = (value?: string | null) => {
  if (!value) return 0;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
};

const isOpenReturnStatus = (s?: AdminOrder["returnStatus"]) =>
  s === "requested" || s === "approved";

const getDisplayName = (u: Pick<AdminUser, "firstName" | "lastName" | "email">) => {
  const n = `${u.firstName || ""} ${u.lastName || ""}`.trim();
  return n || u.email || "Customer";
};

const getInitials = (v: string) => {
  const p = v.split(" ").filter(Boolean);
  if (p.length >= 2) return `${p[0][0]}${p[1][0]}`.toUpperCase();
  return v.slice(0, 2).toUpperCase() || "CU";
};

const isCurrentMonth = (v?: string | null) => {
  if (!v) return false;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
};

type BadgeInfo = { label: string; bg: string; text: string; dot: string };

const getRelationshipBadge = (u: DashboardUser): BadgeInfo => {
  if (u.openReturns > 0)
    return { label: "Return Open", bg: "bg-red-50", text: "text-red-700", dot: "bg-red-500" };
  if (u.totalOrders === 0 && u.isNewThisMonth)
    return { label: "New", bg: "bg-blue-50", text: "text-blue-700", dot: "bg-blue-500" };
  if (u.totalOrders === 0)
    return { label: "No Orders", bg: "bg-gray-50", text: "text-gray-600", dot: "bg-gray-400" };
  if (u.totalOrders > 1)
    return { label: "Repeat", bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" };
  if (u.pendingOrders > 0)
    return { label: "Active", bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" };
  return { label: "1st Purchase", bg: "bg-violet-50", text: "text-violet-700", dot: "bg-violet-500" };
};

/* ───────────────────────────── SVG Icons ─────────────────────────── */

const Icons = {
  users: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
    </svg>
  ),
  cart: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
    </svg>
  ),
  repeat: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 0 0-3.7-3.7 48.678 48.678 0 0 0-7.324 0 4.006 4.006 0 0 0-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3-3-3m-12 3c0 1.232.046 2.453.138 3.662a4.006 4.006 0 0 0 3.7 3.7 48.656 48.656 0 0 0 7.324 0 4.006 4.006 0 0 0 3.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3-3 3" />
    </svg>
  ),
  sparkle: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
    </svg>
  ),
  inbox: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 13.5h3.86a2.25 2.25 0 0 1 2.012 1.244l.256.512a2.25 2.25 0 0 0 2.013 1.244h3.218a2.25 2.25 0 0 0 2.013-1.244l.256-.512a2.25 2.25 0 0 1 2.013-1.244h3.859m-19.5.338V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18v-4.162c0-.224-.034-.447-.1-.661L19.24 5.338a2.25 2.25 0 0 0-2.15-1.588H6.911a2.25 2.25 0 0 0-2.15 1.588L2.35 13.177a2.25 2.25 0 0 0-.1.661Z" />
    </svg>
  ),
  refresh: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
    </svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
    </svg>
  ),
  chevronDown: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
    </svg>
  ),
  chevronUp: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
    </svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
    </svg>
  ),
  phone: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" />
    </svg>
  ),
  eye: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  ),
  trophy: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 0 1 3 3h-15a3 3 0 0 1 3-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 0 1-.982-3.172M9.497 14.25a7.454 7.454 0 0 0 .981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 0 0 7.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M18.75 4.236c.982.143 1.954.317 2.916.52A6.003 6.003 0 0 1 16.27 9.728M18.75 4.236V4.5c0 2.108-.966 3.99-2.48 5.228m0 0a6.023 6.023 0 0 1-2.27.308m4.27-5.536V2.721" />
    </svg>
  ),
  calendar: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
    </svg>
  ),
  arrowLeft: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
    </svg>
  ),
  arrowRight: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
    </svg>
  ),
  warning: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
    </svg>
  ),
  download: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  ),
};

/* ──────────────────── Stat Card ──────────────────── */

const StatCard: React.FC<{
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  borderColor: string;
  active?: boolean;
  onClick?: () => void;
}> = ({ label, value, icon, color, borderColor, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`group relative flex flex-col overflow-hidden rounded-lg border bg-white p-4 text-left transition-all hover:shadow-md ${
      active
        ? `border-2 ${borderColor} shadow-md`
        : "border-gray-200 hover:border-gray-300"
    }`}
  >
    <div className="flex items-center justify-between">
      <div className={`rounded-lg p-2 ${color}`}>{icon}</div>
      {active && (
        <span className="h-2.5 w-2.5 rounded-full bg-[#FF9900] shadow-sm shadow-amber-300" />
      )}
    </div>
    <p className="mt-3 text-2xl font-bold text-[#0F1111]">{value}</p>
    <p className="mt-0.5 text-[13px] text-[#565959]">{label}</p>
    <div
      className={`absolute bottom-0 left-0 h-[3px] w-full transition-transform ${
        active
          ? "scale-x-100 bg-[#FF9900]"
          : "scale-x-0 bg-gray-300 group-hover:scale-x-100"
      }`}
    />
  </button>
);

/* ──────────────────── Skeleton Loading ──────────────────── */

const SkeletonPulse: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={`animate-pulse rounded bg-gray-100 ${className}`} />
);

const LoadingState = () => (
  <div className="space-y-5">
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="rounded-lg border border-gray-200 bg-white p-4">
          <SkeletonPulse className="mb-3 h-9 w-9" />
          <SkeletonPulse className="mb-2 h-7 w-16" />
          <SkeletonPulse className="h-4 w-24" />
        </div>
      ))}
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="rounded-lg border border-gray-200 bg-white p-5">
          <SkeletonPulse className="mb-5 h-5 w-36" />
          {Array.from({ length: 4 }).map((__, j) => (
            <div key={j} className="mb-3 flex items-center gap-3">
              <SkeletonPulse className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <SkeletonPulse className="h-3.5 w-28" />
                <SkeletonPulse className="h-3 w-20" />
              </div>
              <SkeletonPulse className="h-4 w-16" />
            </div>
          ))}
        </div>
      ))}
    </div>
    <div className="rounded-lg border border-gray-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <SkeletonPulse className="h-5 w-32" />
        <SkeletonPulse className="h-9 w-64" />
      </div>
      {Array.from({ length: 6 }).map((_, i) => (
        <SkeletonPulse key={i} className="mb-2 h-14 w-full" />
      ))}
    </div>
  </div>
);

/* ──────────────────── Detail Drawer ──────────────────── */

const UserDetailDrawer: React.FC<{
  user: DashboardUser | null;
  onClose: () => void;
}> = ({ user, onClose }) => {
  if (!user) return null;

  const badge = getRelationshipBadge(user);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h3 className="text-lg font-bold text-[#0F1111]">Customer Details</h3>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          >
            {Icons.close}
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* Profile */}
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#232F3E] text-lg font-bold text-white">
              {user.initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xl font-bold text-[#0F1111]">{user.fullName}</p>
              <p className="truncate text-sm text-[#565959]">{user.email}</p>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span className={`inline-flex h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                <span className={`text-xs font-medium ${badge.text}`}>{badge.label}</span>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            {[
              { label: "Total Orders", value: user.totalOrders },
              { label: "Lifetime Spend", value: formatINR(user.totalSpend) },
              { label: "Active Orders", value: user.pendingOrders },
              { label: "Cancelled", value: user.cancelledOrders },
              { label: "Open Returns", value: user.openReturns },
              { label: "Address Profiles", value: user.addressProfileCount },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-gray-100 bg-[#F7F8F8] px-3 py-2.5"
              >
                <p className="text-[11px] font-medium uppercase tracking-wide text-[#565959]">
                  {item.label}
                </p>
                <p className="mt-1 text-lg font-bold text-[#0F1111]">{item.value}</p>
              </div>
            ))}
          </div>

          {/* Details */}
          <div className="mt-6 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#565959]">
              Contact & Address
            </h4>

            <div className="space-y-3 rounded-lg border border-gray-100 bg-[#F7F8F8] p-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-[#565959]">{Icons.mail}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#565959]">Email</p>
                  <a
                    href={`mailto:${user.email}`}
                    className="text-sm text-[#007185] hover:text-[#C7511F] hover:underline"
                  >
                    {user.email}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-[#565959]">{Icons.phone}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#565959]">Phone</p>
                  <p className="text-sm text-[#0F1111]">
                    {user.contact || "Not provided"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="mt-0.5 h-4 w-4 text-[#565959]">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
                </svg>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#565959]">Address</p>
                  <p className="text-sm text-[#0F1111]">
                    {user.address || "Not provided"}
                  </p>
                </div>
              </div>
            </div>

            <h4 className="text-xs font-bold uppercase tracking-wider text-[#565959]">
              Timeline
            </h4>
            <div className="space-y-3 rounded-lg border border-gray-100 bg-[#F7F8F8] p-4">
              <div className="flex justify-between">
                <span className="text-sm text-[#565959]">Joined</span>
                <span className="text-sm font-medium text-[#0F1111]">
                  {formatDate(user.createdAt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-[#565959]">Last Order</span>
                <span className="text-sm font-medium text-[#0F1111]">
                  {user.lastOrderAt ? formatDate(user.lastOrderAt) : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-[#565959]">Last Active</span>
                <span className="text-sm font-medium text-[#0F1111]">
                  {formatRelativeTime(user.activityAt)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 border-t border-gray-200 px-6 py-4">
          <a
            href={`mailto:${user.email}`}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#FFD814] px-4 py-2.5 text-sm font-bold text-[#0F1111] shadow-sm transition hover:bg-[#F7CA00]"
          >
            {Icons.mail}
            <span>Send Email</span>
          </a>
          {user.contact && (
            <a
              href={`tel:${user.contact}`}
              className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-bold text-[#0F1111] shadow-sm transition hover:bg-gray-50"
            >
              {Icons.phone}
              <span>Call</span>
            </a>
          )}
        </div>
      </div>
    </>
  );
};

/* ──────────────────── Sort Header ──────────────────── */

const SortableHeader: React.FC<{
  label: string;
  sortKey: SortKey;
  currentSort: SortKey;
  currentDir: SortDir;
  onSort: (key: SortKey) => void;
  className?: string;
}> = ({ label, sortKey, currentSort, currentDir, onSort, className = "" }) => {
  const active = currentSort === sortKey;
  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className={`group inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider transition ${
        active ? "text-[#C7511F]" : "text-[#565959] hover:text-[#0F1111]"
      } ${className}`}
    >
      {label}
      <span className={`transition ${active ? "opacity-100" : "opacity-0 group-hover:opacity-50"}`}>
        {active && currentDir === "asc" ? Icons.chevronUp : Icons.chevronDown}
      </span>
    </button>
  );
};

/* ──────────────────── Main Component ──────────────────── */

const UsersDashboard: React.FC = () => {
  const { token } = useAdminAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<SortKey>("activity");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selectedUser, setSelectedUser] = useState<DashboardUser | null>(null);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const fetchData = React.useCallback(
    async (signal?: AbortSignal, refresh = false) => {
      if (refresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const [usersRes, ordersRes] = await Promise.all([
          fetch(`${API_URL}/api/users/admin/all`, {
            signal,
            headers: withAuthHeaders(token),
          }),
          fetch(`${API_URL}/api/orders/admin/all`, {
            signal,
            headers: withAuthHeaders(token),
          }),
        ]);

        if (!usersRes.ok) throw new Error(await readErrorMessage(usersRes, "Failed to fetch users"));
        if (!ordersRes.ok) throw new Error(await readErrorMessage(ordersRes, "Failed to fetch orders"));

        const usersData = await usersRes.json().catch(() => ({}));
        const ordersData = await ordersRes.json().catch(() => ({}));

        setUsers(Array.isArray(usersData?.users) ? usersData.users : []);
        setOrders(Array.isArray(ordersData?.orders) ? ordersData.orders : []);
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        console.error(err);
        setError(err?.message || "Unable to load customer dashboard");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    const c = new AbortController();
    void fetchData(c.signal);
    return () => c.abort();
  }, [fetchData]);

  /* build DashboardUser[] */
  const dashboardUsers = useMemo<DashboardUser[]>(() => {
    const ordersByUser = new Map<string, AdminOrder[]>();
    orders.forEach((o) => {
      const k = String(o.userId || "").trim();
      if (!k) return;
      const g = ordersByUser.get(k) ?? [];
      g.push(o);
      ordersByUser.set(k, g);
    });

    return users.map((u) => {
      const fullName = getDisplayName(u);
      const uOrders = [...(ordersByUser.get(u.id) ?? [])].sort(
        (a, b) => toTimestamp(b.createdAt) - toTimestamp(a.createdAt)
      );
      const totalOrders = uOrders.length;
      const totalSpend = uOrders.reduce(
        (s, o) => (o.trackingStatus === "cancelled" ? s : s + Number(o.total || 0)),
        0
      );
      const pendingOrders = uOrders.filter(
        (o) => o.trackingStatus !== "delivered" && o.trackingStatus !== "cancelled"
      ).length;
      const cancelledOrders = uOrders.filter((o) => o.trackingStatus === "cancelled").length;
      const openReturns = uOrders.filter((o) => isOpenReturnStatus(o.returnStatus)).length;
      const lastOrderAt = uOrders[0]?.createdAt ?? null;
      const activityAt =
        lastOrderAt && toTimestamp(lastOrderAt) > toTimestamp(u.updatedAt)
          ? lastOrderAt
          : u.updatedAt || u.createdAt;

      return {
        ...u,
        fullName,
        initials: getInitials(fullName),
        totalOrders,
        totalSpend,
        pendingOrders,
        cancelledOrders,
        openReturns,
        lastOrderAt,
        isNewThisMonth: isCurrentMonth(u.createdAt),
        addressProfileCount: 1 + Number(u.savedAddressesCount || 0),
        activityAt,
      };
    });
  }, [orders, users]);

  const summary = useMemo(
    () => ({
      total: dashboardUsers.length,
      buyers: dashboardUsers.filter((u) => u.totalOrders > 0).length,
      repeat: dashboardUsers.filter((u) => u.totalOrders > 1).length,
      newThisMonth: dashboardUsers.filter((u) => u.isNewThisMonth).length,
      noOrders: dashboardUsers.filter((u) => u.totalOrders === 0).length,
    }),
    [dashboardUsers]
  );

  /* filter + search */
  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dashboardUsers.filter((u) => {
      if (filter === "buyers" && u.totalOrders === 0) return false;
      if (filter === "repeat" && u.totalOrders <= 1) return false;
      if (filter === "new" && !u.isNewThisMonth) return false;
      if (filter === "no_orders" && u.totalOrders > 0) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.contact.toLowerCase().includes(q) ||
        u.address.toLowerCase().includes(q)
      );
    });
  }, [dashboardUsers, filter, search]);

  /* sort */
  const sortedUsers = useMemo(() => {
    const list = [...filteredUsers];
    const dir = sortDir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      switch (sortKey) {
        case "name":
          return dir * a.fullName.localeCompare(b.fullName);
        case "orders":
          return dir * (a.totalOrders - b.totalOrders);
        case "spend":
          return dir * (a.totalSpend - b.totalSpend);
        case "joined":
          return dir * (toTimestamp(a.createdAt) - toTimestamp(b.createdAt));
        case "activity":
        default:
          return dir * (toTimestamp(a.activityAt) - toTimestamp(b.activityAt));
      }
    });
    return list;
  }, [filteredUsers, sortDir, sortKey]);

  /* top / recent panels */
  const topCustomers = useMemo(
    () =>
      [...dashboardUsers]
        .filter((u) => u.totalSpend > 0)
        .sort((a, b) => (b.totalSpend !== a.totalSpend ? b.totalSpend - a.totalSpend : b.totalOrders - a.totalOrders))
        .slice(0, TOP_PANEL_COUNT),
    [dashboardUsers]
  );

  const recentSignups = useMemo(
    () =>
      [...dashboardUsers]
        .sort((a, b) => toTimestamp(b.createdAt) - toTimestamp(a.createdAt))
        .slice(0, TOP_PANEL_COUNT),
    [dashboardUsers]
  );

  /* pagination */
  useEffect(() => {
    setPage(1);
  }, [filter, pageSize, search, sortKey, sortDir]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(sortedUsers.length / pageSize)),
    [sortedUsers.length, pageSize]
  );

  useEffect(() => {
    setPage((c) => Math.min(c, totalPages));
  }, [totalPages]);

  const paginatedUsers = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sortedUsers.slice(start, start + pageSize);
  }, [sortedUsers, page, pageSize]);

  const range = useMemo(() => {
    if (sortedUsers.length === 0) return { from: 0, to: 0 };
    return {
      from: (page - 1) * pageSize + 1,
      to: Math.min(page * pageSize, sortedUsers.length),
    };
  }, [sortedUsers.length, page, pageSize]);

  /* Export CSV */
  const handleExport = () => {
    const headers = ["Name", "Email", "Phone", "Orders", "Spend", "Status", "Joined"];
    const rows = sortedUsers.map((u) => [
      u.fullName,
      u.email,
      u.contact,
      u.totalOrders,
      u.totalSpend,
      getRelationshipBadge(u).label,
      formatDate(u.createdAt),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /* ──────────────────── Render ──────────────────── */

  if (loading) {
    return (
      <div className="min-h-screen bg-[#EAEDED]">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          <LoadingState />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EAEDED]">
      {/* Detail Drawer */}
      {selectedUser && (
        <UserDetailDrawer user={selectedUser} onClose={() => setSelectedUser(null)} />
      )}

      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        {/* ─── Header ─── */}
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="mt-1 text-2xl font-bold text-[#0F1111]">Customer Management</h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-[#0F1111] shadow-sm transition hover:bg-gray-50"
            >
              {Icons.download}
              Export
            </button>
            <button
              type="button"
              onClick={() => void fetchData(undefined, true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-lg bg-[#232F3E] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#37475A] disabled:opacity-60"
            >
              {refreshing ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                Icons.refresh
              )}
              Refresh
            </button>
          </div>
        </div>

        {/* ─── Error ─── */}
        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-lg border border-[#CC0C39]/20 bg-[#FFF5F5] p-4 text-sm text-[#CC0C39]">
            {Icons.warning}
            <div>
              <p className="font-bold">Something went wrong</p>
              <p className="mt-0.5 text-[#CC0C39]/80">{error}</p>
            </div>
          </div>
        )}

        {/* ─── Stat Cards ─── */}
        <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatCard
            label="Total Users"
            value={summary.total}
            icon={Icons.users}
            color="bg-[#E7F4FF] text-[#007185]"
            borderColor="border-[#007185]"
            active={filter === "all"}
            onClick={() => setFilter("all")}
          />
          <StatCard
            label="Buyers"
            value={summary.buyers}
            icon={Icons.cart}
            color="bg-[#F0FFF4] text-[#067D62]"
            borderColor="border-[#067D62]"
            active={filter === "buyers"}
            onClick={() => setFilter("buyers")}
          />
          <StatCard
            label="Repeat Buyers"
            value={summary.repeat}
            icon={Icons.repeat}
            color="bg-[#FFF8E7] text-[#C7511F]"
            borderColor="border-[#C7511F]"
            active={filter === "repeat"}
            onClick={() => setFilter("repeat")}
          />
          <StatCard
            label="New This Month"
            value={summary.newThisMonth}
            icon={Icons.sparkle}
            color="bg-[#F3E8FF] text-[#7B2CB5]"
            borderColor="border-[#7B2CB5]"
            active={filter === "new"}
            onClick={() => setFilter("new")}
          />
          <StatCard
            label="No Orders"
            value={summary.noOrders}
            icon={Icons.inbox}
            color="bg-[#F7F8F8] text-[#565959]"
            borderColor="border-[#565959]"
            active={filter === "no_orders"}
            onClick={() => setFilter("no_orders")}
          />
        </div>

        {/* ─── Panels: Top Customers & Recent Signups ─── */}
        <div className="mb-5 grid gap-4 lg:grid-cols-2">
          {/* Top Customers */}
          <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="text-[#C7511F]">{Icons.trophy}</span>
                <h2 className="text-[15px] font-bold text-[#0F1111]">Top 5 Customers by Spend</h2>
              </div>
            </div>
            <div className="divide-y divide-gray-50">
              {topCustomers.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-[#565959]">No purchase activity yet</p>
              ) : (
                topCustomers.map((u, i) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setSelectedUser(u)}
                    className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-[#F7F8F8]"
                  >
                    <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#232F3E] text-sm font-bold text-white">
                      {u.initials}
                      <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#FFD814] text-[10px] font-black text-[#0F1111] shadow-sm">
                        {i + 1}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#0F1111]">{u.fullName}</p>
                      <p className="truncate text-xs text-[#565959]">
                        {u.totalOrders} orders &middot; {formatRelativeTime(u.activityAt)}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-[#0F1111]">{formatINR(u.totalSpend)}</p>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Recent Signups */}
          <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="text-[#007185]">{Icons.calendar}</span>
                <h2 className="text-[15px] font-bold text-[#0F1111]">Top 5 Recent Signups</h2>
              </div>

            </div>
            <div className="divide-y divide-gray-50">
              {recentSignups.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-[#565959]">No users available</p>
              ) : (
                recentSignups.map((u) => {
                  const b = getRelationshipBadge(u);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setSelectedUser(u)}
                      className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-[#F7F8F8]"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#007185] text-sm font-bold text-white">
                        {u.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#0F1111]">{u.fullName}</p>
                        <p className="truncate text-xs text-[#565959]">
                          Joined {formatDate(u.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${b.bg} ${b.text}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${b.dot}`} />
                        {b.label}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* ─── Table Toolbar ─── */}
        <div className="rounded-t-lg border border-b-0 border-gray-200 bg-white px-5 py-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search */}
            <div className="relative w-full max-w-md">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#565959]">
                {Icons.search}
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customers by name, email, phone..."
                className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-9 pr-9 text-sm text-[#0F1111] outline-none transition placeholder:text-gray-400 focus:border-[#FF9900] focus:shadow-[0_0_0_3px_rgba(255,153,0,0.15)]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {Icons.close}
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {/* Filter pills */}
              <div className="hidden items-center gap-1 lg:flex">
                {(
                  [
                    { key: "all" as const, label: "All" },
                    { key: "buyers" as const, label: "Buyers" },
                    { key: "repeat" as const, label: "Repeat" },
                    { key: "new" as const, label: "New" },
                    { key: "no_orders" as const, label: "No Orders" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setFilter(opt.key)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      filter === opt.key
                        ? "bg-[#232F3E] text-white"
                        : "bg-[#F7F8F8] text-[#565959] hover:bg-gray-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Page size */}
              <div className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-1.5">
                <span className="text-xs text-[#565959]">Show</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="border-none bg-transparent text-xs font-semibold text-[#0F1111] outline-none"
                >
                  {PAGE_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Table ─── */}
        <div className="overflow-hidden rounded-b-lg border border-gray-200 bg-white shadow-sm">
          {paginatedUsers.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F7F8F8] text-[#565959]">
                {Icons.users}
              </div>
              <p className="text-sm font-semibold text-[#0F1111]">No customers found</p>
              <p className="mt-1 text-xs text-[#565959]">
                Try adjusting your search or filter to find what you're looking for.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="border-b border-gray-200 bg-[#F7F8F8]">
                    <th className="px-5 py-3 text-left">
                      <SortableHeader
                        label="Customer"
                        sortKey="name"
                        currentSort={sortKey}
                        currentDir={sortDir}
                        onSort={handleSort}
                      />
                    </th>
                    <th className="px-4 py-3 text-left">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#565959]">
                        Status
                      </span>
                    </th>
                    <th className="px-4 py-3 text-center">
                      <SortableHeader
                        label="Orders"
                        sortKey="orders"
                        currentSort={sortKey}
                        currentDir={sortDir}
                        onSort={handleSort}
                        className="justify-center"
                      />
                    </th>
                    <th className="px-4 py-3 text-right">
                      <SortableHeader
                        label="Spend"
                        sortKey="spend"
                        currentSort={sortKey}
                        currentDir={sortDir}
                        onSort={handleSort}
                        className="justify-end"
                      />
                    </th>
                    <th className="px-4 py-3 text-left">
                      <SortableHeader
                        label="Joined"
                        sortKey="joined"
                        currentSort={sortKey}
                        currentDir={sortDir}
                        onSort={handleSort}
                      />
                    </th>
                    <th className="px-4 py-3 text-left">
                      <SortableHeader
                        label="Last Active"
                        sortKey="activity"
                        currentSort={sortKey}
                        currentDir={sortDir}
                        onSort={handleSort}
                      />
                    </th>
                    <th className="px-4 py-3 text-center">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#565959]">
                        Actions
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedUsers.map((u) => {
                    const b = getRelationshipBadge(u);
                    return (
                      <tr
                        key={u.id}
                        className="group transition-colors hover:bg-[#F7FFFE]"
                      >
                        {/* Customer */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#232F3E] text-xs font-bold text-white">
                              {u.initials}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#0F1111]">
                                {u.fullName}
                              </p>
                              <p className="truncate text-xs text-[#565959]">{u.email}</p>
                            </div>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${b.bg} ${b.text}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${b.dot}`} />
                            {b.label}
                          </span>
                        </td>

                        {/* Orders */}
                        <td className="px-4 py-3.5 text-center">
                          <span className="text-sm font-semibold text-[#0F1111]">
                            {u.totalOrders}
                          </span>
                          {u.pendingOrders > 0 && (
                            <span className="ml-1 text-xs text-[#C7511F]">
                              ({u.pendingOrders} active)
                            </span>
                          )}
                        </td>

                        {/* Spend */}
                        <td className="px-4 py-3.5 text-right">
                          <span className="text-sm font-bold text-[#0F1111]">
                            {formatINR(u.totalSpend)}
                          </span>
                        </td>

                        {/* Joined */}
                        <td className="px-4 py-3.5">
                          <span className="text-sm text-[#0F1111]">
                            {formatDate(u.createdAt)}
                          </span>
                        </td>

                        {/* Last Active */}
                        <td className="px-4 py-3.5">
                          <span className="text-sm text-[#565959]">
                            {formatRelativeTime(u.activityAt)}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedUser(u)}
                              className="rounded-lg p-1.5 text-[#565959] transition hover:bg-[#E7F4FF] hover:text-[#007185]"
                              title="View details"
                            >
                              {Icons.eye}
                            </button>
                            <a
                              href={`mailto:${u.email}`}
                              className="rounded-lg p-1.5 text-[#565959] transition hover:bg-[#E7F4FF] hover:text-[#007185]"
                              title="Email"
                            >
                              {Icons.mail}
                            </a>
                            {u.contact ? (
                              <a
                                href={`tel:${u.contact}`}
                                className="rounded-lg p-1.5 text-[#565959] transition hover:bg-[#F0FFF4] hover:text-[#067D62]"
                                title="Call"
                              >
                                {Icons.phone}
                              </a>
                            ) : (
                              <span className="cursor-not-allowed rounded-lg p-1.5 text-gray-200">
                                {Icons.phone}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {sortedUsers.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 bg-[#F7F8F8] px-5 py-3 sm:flex-row">
              <p className="text-xs text-[#565959]">
                Showing{" "}
                <span className="font-bold text-[#0F1111]">
                  {range.from}–{range.to}
                </span>{" "}
                of <span className="font-bold text-[#0F1111]">{sortedUsers.length}</span> results
              </p>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage(1)}
                  disabled={page <= 1}
                  className="rounded-lg border border-gray-300 bg-white p-2 text-[#565959] transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30"
                  title="First page"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m18.75 4.5-7.5 7.5 7.5 7.5m-6-15L5.25 12l7.5 7.5" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => setPage((c) => Math.max(1, c - 1))}
                  disabled={page <= 1}
                  className="rounded-lg border border-gray-300 bg-white p-2 text-[#565959] transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  {Icons.arrowLeft}
                </button>

                {/* Page number buttons */}
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => {
                    if (totalPages <= 7) return true;
                    if (p === 1 || p === totalPages) return true;
                    if (Math.abs(p - page) <= 1) return true;
                    return false;
                  })
                  .reduce<(number | "...")[]>((acc, p, i, arr) => {
                    if (i > 0 && p - (arr[i - 1] ?? 0) > 1) acc.push("...");
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((p, i) =>
                    p === "..." ? (
                      <span key={`ellipsis-${i}`} className="px-1 text-xs text-[#565959]">
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPage(p)}
                        className={`h-8 min-w-[32px] rounded-lg border text-xs font-semibold transition ${
                          page === p
                            ? "border-[#FF9900] bg-[#FFF8E7] text-[#C7511F]"
                            : "border-gray-300 bg-white text-[#0F1111] hover:bg-gray-50"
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
                  className="rounded-lg border border-gray-300 bg-white p-2 text-[#565959] transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  {Icons.arrowRight}
                </button>
                <button
                  type="button"
                  onClick={() => setPage(totalPages)}
                  disabled={page >= totalPages}
                  className="rounded-lg border border-gray-300 bg-white p-2 text-[#565959] transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30"
                  title="Last page"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m5.25 4.5 7.5 7.5-7.5 7.5m6-15 7.5 7.5-7.5 7.5" />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UsersDashboard;