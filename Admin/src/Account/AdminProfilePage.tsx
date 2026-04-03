import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  CalendarDays,
  ChevronRight,
  Clock,
  CreditCard,
  IndianRupee,
  Mail,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Shield,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import { useGetAdminProfileQuery } from "../store/adminPanelApi";

/* ─────────── Helpers ─────────── */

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
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatShortDate = (value?: string | null) => {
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
  if (!value) return "Never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Never";
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return formatShortDate(value);
};

const getStatusConfig = (status: string) => {
  const map: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    placed: {
      bg: "bg-blue-50",
      text: "text-blue-700",
      dot: "bg-blue-500",
      label: "Placed",
    },
    confirmed: {
      bg: "bg-indigo-50",
      text: "text-indigo-700",
      dot: "bg-indigo-500",
      label: "Confirmed",
    },
    packed: {
      bg: "bg-purple-50",
      text: "text-purple-700",
      dot: "bg-purple-500",
      label: "Packed",
    },
    shipped: {
      bg: "bg-sky-50",
      text: "text-sky-700",
      dot: "bg-sky-500",
      label: "Shipped",
    },
    out_for_delivery: {
      bg: "bg-amber-50",
      text: "text-amber-700",
      dot: "bg-amber-500",
      label: "Out for Delivery",
    },
    delivered: {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      dot: "bg-emerald-500",
      label: "Delivered",
    },
    cancelled: {
      bg: "bg-red-50",
      text: "text-red-700",
      dot: "bg-red-500",
      label: "Cancelled",
    },
  };
  return (
    map[status] ?? {
      bg: "bg-gray-50",
      text: "text-gray-600",
      dot: "bg-gray-400",
      label: status,
    }
  );
};

/* ─────────── Skeleton ─────────── */

const Skeleton: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={`animate-pulse rounded-md bg-gray-100 ${className}`} />
);

const LoadingState = () => (
  <div className="min-h-screen bg-[#EAEDED]">
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Header skeleton */}
      <div className="mb-6 rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="bg-[#232F3E] px-6 py-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 !rounded-full !bg-white/10" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-48 !bg-white/10" />
              <Skeleton className="h-4 w-32 !bg-white/10" />
            </div>
          </div>
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      </div>

      {/* Stats skeleton */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <Skeleton className="mb-3 h-10 w-10 rounded-lg" />
            <Skeleton className="mb-2 h-7 w-20" />
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </div>

      {/* Table skeleton */}
      <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 p-5">
          <Skeleton className="h-5 w-48" />
        </div>
        <div className="p-5 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </div>
    </div>
  </div>
);

/* ─────────── Main Component ─────────── */

const AdminProfilePage = () => {
  const { data, isLoading, isError, refetch } = useGetAdminProfileQuery();

  if (isLoading) return <LoadingState />;

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-[#EAEDED]">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-red-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
              <Shield className="h-7 w-7 text-red-500" />
            </div>
            <h2 className="text-lg font-bold text-[#0F1111]">
              Unable to load admin profile
            </h2>
            <p className="mt-1 text-sm text-[#565959]">
              Something went wrong while fetching your profile data.
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#FFD814] px-5 py-2.5 text-sm font-bold text-[#0F1111] shadow-sm transition hover:bg-[#F7CA00]"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { admin, summary, recentOrders } = data;
  const fullName = `${admin.firstName} ${admin.lastName}`.trim() || admin.email;
  const initials =
    fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part: string) => part[0]?.toUpperCase() || "")
      .join("") || "AD";

  const roleLabel = admin.role === "super_admin" ? "Admin" : "Seller";

  const contactItems = [
    { icon: Mail, label: "Email", value: admin.email },
    { icon: Phone, label: "Phone", value: admin.contact || "Not provided" },
    {
      icon: MapPin,
      label: "Address",
      value:
        `${admin.address || ""} ${admin.pincode ? `- ${admin.pincode}` : ""}`.trim() ||
        "Not provided",
    },
    {
      icon: Clock,
      label: "Last Login",
      value: formatDate(admin.lastLoginAt),
    },
  ];

  const statCards = [
    {
      label: "Total Orders",
      value: summary.totalOrders,
      formatted: String(summary.totalOrders),
      icon: Package,
      color: "text-[#007185]",
      bgColor: "bg-[#E7F4FF]",
      borderActive: "border-[#007185]",
      description: "All time orders",
    },
    {
      label: "Active Orders",
      value: summary.activeOrders,
      formatted: String(summary.activeOrders),
      icon: ShoppingCart,
      color: "text-[#C7511F]",
      bgColor: "bg-[#FFF8E7]",
      borderActive: "border-[#C7511F]",
      description: "Currently processing",
    },
    {
      label: "Customers",
      value: summary.totalCustomers,
      formatted: String(summary.totalCustomers),
      icon: Users,
      color: "text-[#7B2CB5]",
      bgColor: "bg-[#F3E8FF]",
      borderActive: "border-[#7B2CB5]",
      description: "Registered users",
    },
    {
      label: "Revenue",
      value: summary.totalRevenue,
      formatted: formatINR(summary.totalRevenue),
      icon: IndianRupee,
      color: "text-[#067D62]",
      bgColor: "bg-[#F0FFF4]",
      borderActive: "border-[#067D62]",
      description: "Total earnings",
    },
  ];

  return (
    <div className="min-h-screen bg-[#EAEDED]">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        {/* ─── Breadcrumb ─── */}
        <div className="mb-4 flex items-center gap-1 text-xs text-[#565959]">
          <span className="hover:text-[#C7511F] cursor-pointer transition">Dashboard</span>
          <ChevronRight className="h-3 w-3" />
          <span className="font-semibold text-[#0F1111]">Seller Profile</span>
        </div>

        {/* ─── Profile Card ─── */}
        <section className="mb-6 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          {/* Dark Header */}
          <div className="relative overflow-hidden bg-[#232F3E]">
            {/* Decorative gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#232F3E] via-[#37475A] to-[#232F3E] opacity-80" />
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#FF9900]/5 blur-3xl" />
            <div className="absolute -left-10 bottom-0 h-32 w-32 rounded-full bg-[#007185]/10 blur-2xl" />

            <div className="relative px-6 py-6 sm:px-8">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                {/* Avatar + Name */}
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-gradient-to-br from-[#FF9900] to-[#C7511F] text-xl font-bold text-white shadow-lg shadow-orange-500/20">
                      {initials}
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#232F3E] bg-[#067D62]">
                      <BadgeCheck className="h-3.5 w-3.5 text-white" />
                    </div>
                  </div>

                  <div>
                    <h1 className="text-2xl font-bold text-white">{fullName}</h1>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9900]/15 px-3 py-1 text-xs font-semibold text-[#FFD814]">
                        <ShieldCheck className="h-3 w-3" />
                        {roleLabel}
                      </span>
                      <span className="text-xs text-gray-400">
                        Active · {formatRelativeTime(admin.lastLoginAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void refetch()}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition hover:bg-white/20"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Refresh Data
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Info Bar */}
          <div className="grid border-t border-gray-100 sm:grid-cols-2 lg:grid-cols-4">
            {contactItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-3 px-5 py-4 ${
                    idx < contactItems.length - 1
                      ? "border-b sm:border-b lg:border-b-0 lg:border-r border-gray-100"
                      : ""
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F7F8F8]">
                    <Icon className="h-4 w-4 text-[#565959]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                      {item.label}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-medium text-[#0F1111]">
                      {item.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ─── Stats Cards ─── */}
        <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="group relative overflow-hidden rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md"
              >
                {/* Accent bar top */}
                <div
                  className={`absolute left-0 top-0 h-[3px] w-full ${card.bgColor} transition-all group-hover:h-[4px]`}
                />

                <div className="flex items-start justify-between">
                  <div className={`rounded-lg p-2.5 ${card.bgColor}`}>
                    <Icon className={`h-5 w-5 ${card.color}`} />
                  </div>
                  <div className="flex items-center gap-1 text-[#067D62]">
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span className="text-xs font-semibold">Active</span>
                  </div>
                </div>

                <p className="mt-4 text-2xl font-bold text-[#0F1111]">
                  {card.formatted}
                </p>
                <p className="mt-0.5 text-[13px] font-medium text-[#565959]">
                  {card.label}
                </p>
                <p className="mt-1 text-[11px] text-[#888C8C]">{card.description}</p>
              </div>
            );
          })}
        </section>

        {/* ─── Quick Insights ─── */}
        <section className="mb-6 grid gap-4 lg:grid-cols-3">
          {/* Orders Breakdown */}
          <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
              <BarChart3 className="h-4 w-4 text-[#C7511F]" />
              <h3 className="text-sm font-bold text-[#0F1111]">Orders Snapshot</h3>
            </div>
            <div className="p-5 space-y-4">
              {[
                {
                  label: "Total Orders",
                  value: summary.totalOrders,
                  bar: 100,
                  color: "bg-[#007185]",
                },
                {
                  label: "Active Orders",
                  value: summary.activeOrders,
                  bar: summary.totalOrders
                    ? Math.round((summary.activeOrders / summary.totalOrders) * 100)
                    : 0,
                  color: "bg-[#C7511F]",
                },
                {
                  label: "Completed",
                  value: Math.max(0, summary.totalOrders - summary.activeOrders),
                  bar: summary.totalOrders
                    ? Math.round(
                        ((summary.totalOrders - summary.activeOrders) / summary.totalOrders) * 100
                      )
                    : 0,
                  color: "bg-[#067D62]",
                },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#565959]">{item.label}</span>
                    <span className="text-sm font-bold text-[#0F1111]">{item.value}</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F7F8F8]">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-500`}
                      style={{ width: `${Math.max(item.bar, 2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Revenue Card */}
          <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
              <CreditCard className="h-4 w-4 text-[#067D62]" />
              <h3 className="text-sm font-bold text-[#0F1111]">Revenue Overview</h3>
            </div>
            <div className="flex flex-col items-center justify-center p-8">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[#F0FFF4] to-[#E7F4FF]">
                <IndianRupee className="h-10 w-10 text-[#067D62]" />
              </div>
              <p className="mt-4 text-3xl font-bold text-[#0F1111]">
                {formatINR(summary.totalRevenue)}
              </p>
              <p className="mt-1 text-sm text-[#565959]">Total Revenue Earned</p>
              <div className="mt-4 flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1 text-[#067D62]">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  <span className="font-semibold">
                    {summary.totalOrders > 0
                      ? formatINR(summary.totalRevenue / summary.totalOrders)
                      : "₹0"}
                  </span>
                  <span className="text-[#565959]">avg / order</span>
                </div>
              </div>
            </div>
          </div>

          {/* Account Details */}
          <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
              <User className="h-4 w-4 text-[#7B2CB5]" />
              <h3 className="text-sm font-bold text-[#0F1111]">Account Details</h3>
            </div>
            <div className="divide-y divide-gray-50 p-2">
              {[
                { label: "Account ID", value: admin.id?.slice(-8)?.toUpperCase() || "—" },
                { label: "Role", value: roleLabel },
                { label: "Account Created", value: formatShortDate(admin.createdAt) },
                { label: "Profile Updated", value: formatShortDate(admin.updatedAt) },
                {
                  label: "Status",
                  value: "Active",
                  isStatus: true,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-lg px-3 py-3 transition hover:bg-[#F7F8F8]"
                >
                  <span className="text-xs font-medium text-[#565959]">{item.label}</span>
                  {"isStatus" in item && item.isStatus ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FFF4] px-2.5 py-1 text-[11px] font-semibold text-[#067D62]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#067D62] animate-pulse" />
                      {item.value}
                    </span>
                  ) : (
                    <span className="text-sm font-semibold text-[#0F1111]">{item.value}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Recent Orders Table ─── */}
        <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          {/* Table Header */}
          <div className="flex flex-col gap-3 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E7F4FF]">
                <ShoppingBag className="h-4.5 w-4.5 text-[#007185]" />
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-[#0F1111]">
                  Recent Orders
                </h2>
                <p className="text-xs text-[#565959]">
                  {recentOrders.length} orders in your workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full bg-[#F7F8F8] px-3 py-1.5 text-[11px] font-bold text-[#565959]">
                {summary.activeOrders} active
              </span>
              <button
                type="button"
                onClick={() => void refetch()}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1111] shadow-sm transition hover:bg-gray-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b border-gray-200 bg-[#F7F8F8]">
                  {[
                    { label: "Order ID", width: "w-[15%]" },
                    { label: "Customer", width: "w-[25%]" },
                    { label: "Status", width: "w-[18%]" },
                    { label: "Amount", width: "w-[15%]" },
                    { label: "Date", width: "w-[17%]" },
                    { label: "", width: "w-[10%]" },
                  ].map((col) => (
                    <th
                      key={col.label || "actions"}
                      className={`px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-[#565959] ${col.width}`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F7F8F8]">
                        <Package className="h-6 w-6 text-[#565959]" />
                      </div>
                      <p className="text-sm font-semibold text-[#0F1111]">
                        No recent orders
                      </p>
                      <p className="mt-1 text-xs text-[#565959]">
                        Orders will appear here once customers start placing them.
                      </p>
                    </td>
                  </tr>
                ) : (
                  recentOrders.map(
                    (order: (typeof recentOrders)[number], index: number) => {
                      const statusConfig = getStatusConfig(order.trackingStatus);
                      const customerName = order.customer
                        ? `${order.customer.firstName} ${order.customer.lastName}`.trim() ||
                          order.customer.email
                        : "Unknown";
                      const customerEmail = order.customer?.email || "—";

                      return (
                        <tr
                          key={order.id}
                          className="group transition-colors hover:bg-[#F7FFFE]"
                        >
                          {/* Order ID */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F7F8F8] text-xs font-bold text-[#565959] group-hover:bg-[#E7F4FF] group-hover:text-[#007185] transition">
                                {index + 1}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-[#007185]">
                                  #
                                  {order.orderCode ||
                                    order.id.slice(-8).toUpperCase()}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Customer */}
                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-[#0F1111]">
                              {customerName}
                            </p>
                            <p className="mt-0.5 text-xs text-[#565959]">
                              {customerEmail}
                            </p>
                          </td>

                          {/* Status */}
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusConfig.bg} ${statusConfig.text}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${statusConfig.dot}`}
                              />
                              {statusConfig.label}
                            </span>
                          </td>

                          {/* Amount */}
                          <td className="px-5 py-4">
                            <p className="text-sm font-bold text-[#0F1111]">
                              {formatINR(order.total)}
                            </p>
                          </td>

                          {/* Date */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-1.5">
                              <CalendarDays className="h-3.5 w-3.5 text-[#888C8C]" />
                              <span className="text-sm text-[#565959]">
                                {formatShortDate(order.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 pl-5 text-[11px] text-[#888C8C]">
                              {formatRelativeTime(order.createdAt)}
                            </p>
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-4">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#007185] shadow-sm transition hover:bg-[#E7F4FF] hover:border-[#007185]"
                            >
                              View
                              <ChevronRight className="h-3 w-3" />
                            </button>
                          </td>
                        </tr>
                      );
                    }
                  )
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          {recentOrders.length > 0 && (
            <div className="flex items-center justify-between border-t border-gray-200 bg-[#F7F8F8] px-5 py-3">
              <p className="text-xs text-[#565959]">
                Showing <span className="font-bold text-[#0F1111]">{recentOrders.length}</span>{" "}
                recent orders
              </p>
              <div className="flex items-center gap-1.5 text-xs">
                <Activity className="h-3.5 w-3.5 text-[#067D62]" />
                <span className="text-[#565959]">Last refreshed: </span>
                <span className="font-semibold text-[#0F1111]">Just now</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminProfilePage;