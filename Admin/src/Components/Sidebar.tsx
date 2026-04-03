import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FaChartPie,
  FaCog,
  FaShoppingCart,
  FaUserCircle,
  FaUserShield,
  FaUsers,
  FaClipboardList,
  FaUndoAlt,
  FaSignOutAlt,
  FaChevronLeft,
  FaChevronRight,
  FaBars,
  FaTimes,
} from "react-icons/fa";
import { getAdminHomePath, useAdminAuth } from "../auth/AuthContext";

const Panel: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAdminAuth();
  const homePath = getAdminHomePath(user);

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const menuItems = React.useMemo(() => {
    const items = [
      { path: "/account", label: "My Account", icon: FaUserCircle },
      { path: "/shop", label: "Shop", icon: FaShoppingCart },
      { path: "/orders", label: "Orders", icon: FaClipboardList },
      { path: "/returns", label: "Returns", icon: FaUndoAlt },
    ];

    if (user?.role === "super_admin") {
      items.unshift(
        { path: "/dashboard", label: "Dashboard", icon: FaChartPie },
        { path: "/admins", label: "Sellers", icon: FaUserShield },
        { path: "/users", label: "Users", icon: FaUsers }
      );
    }

    items.push({ path: "/settings", label: "Settings", icon: FaCog });

    return items;
  }, [user?.role]);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  React.useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const displayName =
    `${user?.firstName || ""} ${user?.lastName || ""}`.trim() || "Admin User";

  const roleLabel = user?.role === "super_admin" ? "Admin" : "Seller";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="relative shrink-0 border-b border-[#2D3A4A] bg-gradient-to-b from-[#131921] to-[#1A2332]">
        <div
          className={`flex items-center px-4 py-3 ${
            collapsed ? "lg:justify-center lg:px-2" : "justify-between"
          }`}
        >
          <Link
            to={homePath}
            onClick={() => {
              if (collapsed) setCollapsed(false);
              setMobileOpen(false);
            }}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFD814] to-[#F0C14B] shadow-md shadow-[#FFD814]/20">
              <svg
                viewBox="0 0 24 24"
                className="h-4.5 w-4.5 text-[#131921]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-1.6 7.4M17 13l1.6 7.4M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
              </svg>
            </div>

            {!collapsed && (
              <div className="min-w-0">
                <h2 className="text-sm font-semibold leading-tight text-white">
                  Easy Shop
                </h2>
                <p className="mt-0.5 text-xs text-[#8899AA]">{roleLabel}</p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/50 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <FaTimes className="text-sm" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand" : "Collapse"}
          className="absolute -right-3 top-4 z-20 hidden h-6 w-6 items-center justify-center rounded-full border border-[#D5D9D9] bg-white text-[#565959] shadow-md transition hover:bg-[#F7FAFA] hover:text-[#0F1111] lg:flex"
        >
          {collapsed ? (
            <FaChevronRight className="text-[8px]" />
          ) : (
            <FaChevronLeft className="text-[8px]" />
          )}
        </button>
      </div>

      {/* User Card */}
      <div className="shrink-0 border-b border-[#E7E7E7] bg-white/80">
        {!collapsed && user && (
          <div className="p-3">
            <div className="flex items-center gap-3 rounded-xl border border-[#E7E7E7] bg-gradient-to-r from-[#F7F8FA] to-[#FFFFFF] p-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#232F3E] to-[#37475A] text-xs font-semibold text-white shadow-sm">
                {initials || "AD"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold leading-tight text-[#0F1111]">
                  {displayName}
                </p>
                <p className="mt-0.5 truncate text-xs text-[#565959]">
                  {user.email}
                </p>
              </div>
              <span className="shrink-0 rounded-md bg-[#FF9900]/10 px-1.5 py-0.5 text-xs font-medium text-[#C45500]">
                {roleLabel}
              </span>
            </div>
          </div>
        )}

        {collapsed && user && (
          <div className="flex justify-center py-3">
            <div className="group relative">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#232F3E] to-[#37475A] text-xs font-semibold text-white shadow-sm ring-2 ring-white">
                {initials || "AD"}
              </div>
              <div className="pointer-events-none absolute left-full top-1/2 z-30 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#131921] px-3 py-2 text-xs font-medium text-white shadow-xl opacity-0 transition-opacity group-hover:opacity-100 lg:group-hover:block">
                <p className="font-semibold">{displayName}</p>
                <p className="mt-0.5 text-[#8899AA]">{user.email}</p>
                <div className="absolute right-full top-1/2 -translate-y-1/2 border-[5px] border-transparent border-r-[#131921]" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-hidden px-2 py-2">
        {!collapsed && (
          <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#888]">
          Menu
          </p>
        )}

        <ul className="space-y-0.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <li key={item.path} className="group relative">
                <Link
                  to={item.path}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`
                    flex items-center rounded-xl transition-all duration-200
                    ${collapsed ? "lg:justify-center lg:mx-1 lg:px-0" : "px-3"}
                    gap-2.5 py-2
                    ${
                      active
                        ? "bg-gradient-to-r from-[#FFF8E1] to-[#FFF3CD] text-[#92400E] shadow-sm shadow-[#FFD814]/10 ring-1 ring-[#FFD814]/30"
                        : "text-[#0F1111] hover:bg-[#F3F4F6]"
                    }
                  `}
                >
                  <div
                    className={`
                      flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-200
                      ${
                        active
                          ? "bg-gradient-to-br from-[#FF9900] to-[#E88B00] text-white shadow-md shadow-[#FF9900]/30"
                          : "bg-[#EAEDED] text-[#565959] group-hover:bg-[#E3E6E6] group-hover:text-[#0F1111]"
                      }
                    `}
                  >
                    <Icon className="text-[11px]" />
                  </div>

                  {!collapsed && (
                    <span className="flex-1 text-[13px] font-medium">
                      {item.label}
                    </span>
                  )}

                  {active && !collapsed && (
                    <div className="h-1.5 w-1.5 rounded-full bg-[#FF9900] shadow-sm shadow-[#FF9900]/40" />
                  )}
                </Link>

                {collapsed && (
                  <div className="pointer-events-none absolute left-full top-1/2 z-30 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#131921] px-3 py-1.5 text-xs font-medium text-white shadow-xl opacity-0 transition-opacity group-hover:opacity-100 lg:group-hover:block">
                    {item.label}
                    <div className="absolute right-full top-1/2 -translate-y-1/2 border-[5px] border-transparent border-r-[#131921]" />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Logout */}
      <div className="shrink-0 border-t border-[#E7E7E7] bg-gradient-to-b from-white to-[#F7F8FA] p-2">
        <button
          type="button"
          aria-label="Logout"
          onClick={() => {
            logout();
            setMobileOpen(false);
            navigate("/login", { replace: true });
          }}
          className={`
            group relative flex w-full items-center rounded-xl transition-all duration-200
            gap-2.5 py-2
            ${collapsed ? "lg:justify-center lg:mx-1 lg:px-0" : "px-3"}
            text-[#0F1111] hover:bg-red-50 hover:text-red-700
          `}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAEDED] text-[#565959] transition-all duration-200 group-hover:bg-red-100 group-hover:text-red-600">
            <FaSignOutAlt className="text-[11px]" />
          </div>

          {!collapsed && (
            <span className="flex-1 text-left text-[13px] font-medium">
              Logout
            </span>
          )}

          {collapsed && (
            <div className="pointer-events-none absolute left-full top-1/2 z-30 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#131921] px-3 py-1.5 text-xs font-medium text-white shadow-xl opacity-0 transition-opacity group-hover:opacity-100 lg:group-hover:block">
              Logout
              <div className="absolute right-full top-1/2 -translate-y-1/2 border-[5px] border-transparent border-r-[#131921]" />
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-4 z-[60] inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D5D9D9] bg-white text-[#0F1111] shadow-md transition hover:bg-[#F7FAFA] lg:hidden"
        aria-label="Open sidebar"
      >
        <FaBars className="text-sm" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[55] bg-black/50 backdrop-blur-sm transition-opacity lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed left-0 top-0 z-[70] h-screen
          bg-[#FAFBFC]
          shadow-[4px_0_24px_rgba(0,0,0,0.06)]
          transition-all duration-300 ease-in-out
          w-[272px]
          overflow-hidden
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
          ${collapsed ? "lg:w-[76px]" : "lg:w-[272px]"}
          lg:static lg:translate-x-0 lg:shrink-0
        `}
      >
        {sidebarContent}
      </aside>
    </>
  );
};

export default Panel;