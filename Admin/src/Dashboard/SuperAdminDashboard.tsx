import {
  Boxes,
  Clock3,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Users,
} from "lucide-react";
import {
  type AdminAccount,
  type RecentOrder,
  useGetSuperAdminDashboardQuery,
} from "../store/adminPanelApi";

const formatINR = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatDate = (value?: string | null) => {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const SuperAdminDashboard = () => {
  const { data, isLoading, isError, refetch } =
    useGetSuperAdminDashboardQuery();

  if (isLoading) {
    return (
      <div className="w-full bg-[#EAEDED] px-4 py-6 sm:px-6 lg:px-8">
        <div className="space-y-4">
          <div className="h-32 animate-pulse rounded-lg bg-white border border-[#D5D9D9]" />
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-lg bg-white border border-[#D5D9D9]"
              />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-lg bg-white border border-[#D5D9D9]" />
          <div className="h-64 animate-pulse rounded-lg bg-white border border-[#D5D9D9]" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="w-full bg-[#EAEDED] px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-[#CC0C39]/20 bg-white p-5">
          <p className="text-sm font-semibold text-[#CC0C39]">
            Unable to load the super admin dashboard.
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-3 rounded-lg border border-[#D5D9D9] bg-[#F0F2F2] px-4 py-2 text-sm font-medium text-[#0F1111] transition hover:bg-[#E3E6E6]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const { summary } = data;
  const latestAdmins = ((data?.latestAdmins ?? []) as AdminAccount[]).filter(
    (admin) => admin.role?.toLowerCase() === "admin"
  );
  const recentOrders = (data?.recentOrders ?? []) as RecentOrder[];

  const statCards = [
    {
      label: "Sellers",
      value: String(summary.totalAdmins),
      helper: "Regular sellers only",
      icon: ShieldCheck,
      iconBg: "bg-[#232F3E]",
      iconColor: "text-[#FFD814]",
    },
    {
      label: "Customers",
      value: String(summary.totalCustomers),
      helper: "Registered shoppers",
      icon: Users,
      iconBg: "bg-[#146EB4]",
      iconColor: "text-white",
    },
    {
      label: "Orders",
      value: String(summary.totalOrders),
      helper: `${summary.activeOrders} active`,
      icon: ShoppingCart,
      iconBg: "bg-[#FF9900]",
      iconColor: "text-white",
    },
    {
      label: "Revenue",
      value: formatINR(summary.totalRevenue),
      helper: `${summary.deliveredOrders} delivered`,
      icon: PackageCheck,
      iconBg: "bg-[#067D62]",
      iconColor: "text-white",
    },
    {
      label: "Open Returns",
      value: String(summary.openReturns),
      helper: `${summary.lowStockProducts} low stock`,
      icon: RotateCcw,
      iconBg: "bg-[#CC0C39]",
      iconColor: "text-white",
    },
    {
      label: "Pending",
      value: String(summary.pendingAdmins),
      helper: "Waiting approval",
      icon: Clock3,
      iconBg: "bg-[#C45500]",
      iconColor: "text-white",
    },
  ];

  const getStatusStyle = (status: string) => {
    const s = status?.toLowerCase() || "";
    if (s.includes("deliver"))
      return "bg-[#067D62] text-white";
    if (s.includes("ship") || s.includes("transit"))
      return "bg-[#146EB4] text-white";
    if (s.includes("cancel") || s.includes("return"))
      return "bg-[#CC0C39] text-white";
    if (s.includes("pend") || s.includes("process"))
      return "bg-[#FF9900] text-white";
    return "bg-[#232F3E] text-white";
  };

  const getAdminStatusStyle = (status: string) => {
    if (status === "approved")
      return "bg-[#067D62]/10 text-[#067D62] border border-[#067D62]/20";
    return "bg-[#FF9900]/10 text-[#C45500] border border-[#FF9900]/20";
  };

  return (
    <div className="w-full bg-[#EAEDED] px-4 py-6 sm:px-6 lg:px-8">
      <div className="space-y-4">
        {/* ═══════ HEADER ═══════ */}
        <section className="overflow-hidden rounded-lg border border-[#D5D9D9] bg-white">
          <div className="bg-[#131921] px-5 py-5 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#FFD814]">
                  Admin Control
                </p>
                <h1 className="mt-1.5 text-xl font-bold text-white sm:text-2xl">
                  Marketplace Dashboard
                </h1>
                <p className="mt-1 text-xs text-[#999]">
                  Live admin, customer, product, order & return visibility
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refetch()}
                className="shrink-0 rounded-lg border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-4 py-2 text-xs font-semibold text-[#0F1111] transition hover:from-[#F5D78E] hover:to-[#EEB933]"
              >
                Refresh
              </button>
            </div>
          </div>
        </section>

        {/* ═══════ STAT CARDS ═══════ */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-lg border border-[#D5D9D9] bg-white p-3"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${card.iconBg} ${card.iconColor}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                      {card.label}
                    </p>
                    <p className="text-lg font-bold text-[#0F1111] leading-tight">
                      {card.value}
                    </p>
                  </div>
                </div>
                <p className="mt-1.5 text-[10px] text-[#565959]">
                  {card.helper}
                </p>
              </div>
            );
          })}
        </section>

        {/* ═══════ LATEST SELLERS TABLE ═══════ */}
        <section className="overflow-hidden rounded-lg border border-[#D5D9D9] bg-white">
          <div className="flex items-center justify-between border-b border-[#E7E7E7] px-5 py-3 sm:px-6">
            <div>
              <h2 className="text-sm font-bold text-[#0F1111] sm:text-base">
                Latest Seller Activity
              </h2>
              <p className="text-[11px] text-[#565959]">
                Recently created & active seller accounts
              </p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#F0F2F2] text-[#565959]">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>

          {latestAdmins.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-[#565959]">
              No sellers found.
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#E7E7E7] bg-[#F7F8FA]">
                  <th className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                    Admin
                  </th>
                  <th className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                    Email
                  </th>
                  <th className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                    Role
                  </th>
                  <th className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                    Status
                  </th>
                  <th className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                    Activity
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E7E7]">
                {latestAdmins.map((admin: AdminAccount) => {
                  const fullName =
                    `${admin.firstName} ${admin.lastName}`.trim() || admin.email;
                  const initials =
                    fullName
                      .split(" ")
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part: string) => part[0]?.toUpperCase() || "")
                      .join("") || "AD";

                  return (
                    <tr
                      key={admin.id}
                      className="transition hover:bg-[#F7F8FA]"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#232F3E] text-[10px] font-bold text-white">
                            {initials}
                          </div>
                          <span className="text-xs font-semibold text-[#0F1111]">
                            {fullName}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-[#565959]">
                        {admin.email}
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-xs font-medium text-[#0F1111]">
                          {admin.role === "super_admin" ? "Admin" : "Seller"}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${getAdminStatusStyle(
                            admin.approvalStatus
                          )}`}
                        >
                          {admin.approvalStatus === "approved"
                            ? "Approved"
                            : "Pending"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[11px] text-[#565959]">
                        {admin.approvalStatus === "approved"
                          ? `Login ${formatDate(admin.lastLoginAt)}`
                          : `Requested ${formatDate(admin.createdAt)}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        {/* ═══════ RECENT ORDERS TABLE ═══════ */}
        <section className="overflow-hidden rounded-lg border border-[#D5D9D9] bg-white">
          <div className="flex items-center justify-between border-b border-[#E7E7E7] px-5 py-3 sm:px-6">
            <div>
              <h2 className="text-sm font-bold text-[#0F1111] sm:text-base">
                Recent Orders
              </h2>
              <p className="text-[11px] text-[#565959]">
                Live marketplace order flow
              </p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#F0F2F2] text-[#565959]">
              <Boxes className="h-4 w-4" />
            </div>
          </div>

          {recentOrders.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-[#565959]">
              No recent orders found.
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#E7E7E7] bg-[#F7F8FA]">
                  <th className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                    Order
                  </th>
                  <th className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                    Customer
                  </th>
                  <th className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                    Status
                  </th>
                  <th className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                    Total
                  </th>
                  <th className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#565959]">
                    Created
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E7E7]">
                {recentOrders.map((order: RecentOrder) => (
                  <tr
                    key={order.id}
                    className="transition hover:bg-[#F7F8FA]"
                  >
                    <td className="px-5 py-3">
                      <span className="text-xs font-bold text-[#007185]">
                        {order.orderCode ||
                          order.id.slice(-8).toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-xs font-medium text-[#0F1111]">
                        {order.customer
                          ? `${order.customer.firstName} ${order.customer.lastName}`.trim() ||
                            order.customer.email
                          : "Unknown"}
                      </p>
                      <p className="text-[10px] text-[#565959]">
                        {order.customer?.email || "N/A"}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusStyle(
                          order.trackingStatus
                        )}`}
                      >
                        {order.trackingStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs font-bold text-[#0F1111]">
                      {formatINR(order.total)}
                    </td>
                    <td className="px-5 py-3 text-[11px] text-[#565959]">
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;