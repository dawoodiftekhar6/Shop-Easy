// import type { ReactNode } from "react";
// import { Link } from "react-router-dom";

// type SectionPageShellProps = {
//   eyebrow: string;
//   title: string;
//   description: string;
//   children: ReactNode;
// };

// const SectionPageShell = ({
//   eyebrow,
//   title,
//   description,
//   children,
// }: SectionPageShellProps) => {
//   return (
//     <div className="min-h-screen bg-[#EAEDED]">
//       <section className="relative overflow-hidden bg-gradient-to-b from-[#232F3E] via-[#131921] to-[#EAEDED]">
//         <div className="pointer-events-none absolute inset-0">
//           <div className="absolute -left-40 -top-40 h-[420px] w-[420px] rounded-full bg-[#FF9900]/10 blur-[140px]" />
//           <div className="absolute -bottom-40 -right-40 h-[360px] w-[360px] rounded-full bg-sky-500/10 blur-[120px]" />
//         </div>

//         <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pb-24 sm:pt-14 lg:px-8">
//           <div className="max-w-3xl space-y-5">
//             <p className="inline-flex rounded-full border border-[#FF9900]/25 bg-[#FF9900]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#FF9900]">
//               {eyebrow}
//             </p>
//             <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl">
//               {title}
//             </h1>
//             <p className="max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
//               {description}
//             </p>

//             <div className="flex flex-wrap gap-3">
//               <Link
//                 to="/"
//                 className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-6 py-3 text-sm font-medium text-white transition hover:bg-white/15"
//               >
//                 Back to Home
//               </Link>
//               <Link
//                 to="/shop"
//                 className="inline-flex items-center rounded-full border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-6 py-3 text-sm font-semibold text-[#0F1111] transition hover:from-[#F5D78E] hover:to-[#EEB933]"
//               >
//                 Browse All Products
//               </Link>
//             </div>
//           </div>
//         </div>
//       </section>

//       <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8">
//         <div className="-mt-10 rounded-[28px] border border-white/60 bg-white/85 p-4 shadow-[0_20px_60px_rgba(15,17,17,0.12)] backdrop-blur-sm sm:-mt-14 sm:p-6">
//           {children}
//         </div>
//       </div>
//     </div>
//   );
// };

// export default SectionPageShell;



















import type { ReactNode } from "react";
import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

/* ═══════════════════════════════════════════════════════
   TYPES & INTERFACES
   ═══════════════════════════════════════════════════════ */
interface FilterOption {
  id: string;
  label: string;
  count?: number;
}

interface RatingFilter {
  rating: number;
  count?: number;
}

interface PriceRange {
  id: string;
  label: string;
  min?: number;
  max?: number;
}

interface DeliveryOption {
  id: string;
  label: string;
  highlight?: string;
}

interface CategoryChip {
  id: string;
  label: string;
  isActive?: boolean;
}

interface SortOption {
  value: string;
  label: string;
}

interface Stat {
  icon: ReactNode;
  value: string;
  label: string;
}

interface Breadcrumb {
  label: string;
  href: string;
}

interface PromoBar {
  message: string;
  highlight?: string;
  linkText?: string;
  linkHref?: string;
}

interface TrustBadge {
  icon: ReactNode;
  title: string;
  description: string;
}

interface SidebarFilters {
  deliveryOptions?: DeliveryOption[];
  ratingFilters?: RatingFilter[];
  priceRanges?: PriceRange[];
  brands?: FilterOption[];
  categories?: FilterOption[];
  customFilters?: {
    title: string;
    options: FilterOption[];
    type: "checkbox" | "radio" | "link";
  }[];
}

interface SectionPageShellProps {
  // Required
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;

  // Data from database
  totalProducts?: number;
  breadcrumbs?: Breadcrumb[];
  promoBar?: PromoBar;
  stats?: Stat[];
  categoryChips?: CategoryChip[];
  sortOptions?: SortOption[];
  sidebarFilters?: SidebarFilters;
  trustBadges?: TrustBadge[];

  // Callbacks
  onSearch?: (query: string) => void;
  onSort?: (sortBy: string) => void;
  onCategoryChange?: (categoryId: string) => void;
  onFilterChange?: (filterType: string, value: string | number) => void;
  onPriceRangeChange?: (min: number, max: number) => void;
  onPageChange?: (page: number) => void;
  onViewModeChange?: (mode: "grid" | "list") => void;

  // Pagination
  currentPage?: number;
  totalPages?: number;
  itemsPerPage?: number;
  showingFrom?: number;
  showingTo?: number;

  // Feature toggles
  showFilters?: boolean;
  showSearch?: boolean;
  showSidebar?: boolean;
  showPromoBar?: boolean;
  showStats?: boolean;
  showTrustBadges?: boolean;
  showPagination?: boolean;

  // State
  isLoading?: boolean;
  selectedFilters?: Record<string, string[]>;
  searchQuery?: string;
  sortBy?: string;
  viewMode?: "grid" | "list";

  // Currency
  currencySymbol?: string;
  currencyLocale?: string;
}

/* ═══════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════ */
const SectionPageShell = ({
  eyebrow,
  title,
  description,
  children,
  breadcrumbs,
  promoBar,
  stats,
  categoryChips,
  sortOptions,
  sidebarFilters,
  trustBadges,
  onSearch,
  onSort,
  onCategoryChange,
  onFilterChange,
  onPriceRangeChange,
  onPageChange,
  currentPage = 1,
  totalPages = 1,
  showFilters = true,
  showSearch = true,
  showSidebar = true,
  showPromoBar = true,
  showStats = true,
  showTrustBadges = true,
  showPagination = true,

  selectedFilters = {},
  searchQuery: initialSearchQuery = "",
  sortBy: initialSortBy = "relevance",
  currencySymbol = "₹",
}: SectionPageShellProps) => {
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const location = useLocation();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Generate default breadcrumbs if not provided
  const defaultBreadcrumbs: Breadcrumb[] = breadcrumbs || [
    { label: "Home", href: "/" },
    { label: title, href: location.pathname },
  ];

  // Handle search
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    onSearch?.(query);
  };

  // Handle sort
  const handleSort = (value: string) => {
    setSortBy(value);
    onSort?.(value);
  };


  // Handle price range
  const handlePriceRangeSubmit = () => {
    const min = parseFloat(priceMin) || 0;
    const max = parseFloat(priceMax) || 0;
    onPriceRangeChange?.(min, max);
  };

  // Generate pagination pages
  const getPaginationPages = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }
    return pages;
  };

  return (
    <div className="min-h-screen bg-[#F1F3F6] font-['Amazon_Ember',system-ui,sans-serif]">
      {/* ═══════════════════════════════════════════════════════
         TOP PROMO BANNER
         ═══════════════════════════════════════════════════════ */}
      {showPromoBar && promoBar && (
        <div className="bg-gradient-to-r from-[#232F3E] via-[#37475A] to-[#232F3E] px-4 py-2">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center text-sm text-white">
            <SparklesIcon />
            <span>
              {promoBar.highlight && (
                <span className="font-semibold text-[#FFD814]">
                  {promoBar.highlight}
                </span>
              )}{" "}
              {promoBar.message}
              {promoBar.linkText && promoBar.linkHref && (
                <>
                  {" — "}
                  <Link
                    to={promoBar.linkHref}
                    className="underline decoration-[#FFD814] underline-offset-2 transition hover:text-[#FFD814]"
                  >
                    {promoBar.linkText}
                  </Link>
                </>
              )}
            </span>
            <SparklesIcon />
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════
         HERO HEADER
         ═══════════════════════════════════════════════════════ */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#232F3E] via-[#131A21] to-[#0F1111]">
        {/* animated gradient orbs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -left-32 -top-32 h-[500px] w-[500px] rounded-full opacity-40 blur-[100px]"
            style={{
              background: "radial-gradient(circle, #FF9900 0%, transparent 70%)",
              animation: "pulse 8s ease-in-out infinite",
            }}
          />
          <div
            className="absolute -bottom-48 -right-32 h-[450px] w-[450px] rounded-full opacity-30 blur-[100px]"
            style={{
              background: "radial-gradient(circle, #146EB4 0%, transparent 70%)",
              animation: "pulse 10s ease-in-out infinite reverse",
            }}
          />
          <div
            className="absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-[80px]"
            style={{
              background: "radial-gradient(circle, #FF6B35 0%, transparent 70%)",
            }}
          />
          {/* grid pattern overlay */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }}
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 sm:pb-32 sm:pt-12 lg:px-8">
          {/* breadcrumb */}
          <nav
            className={`mb-6 transition-all duration-700 ease-out ${
              mounted ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0"
            }`}
          >
            <ol className="flex flex-wrap items-center gap-1.5 text-sm">
              {defaultBreadcrumbs.map((crumb, i) => (
                <li key={crumb.href} className="flex items-center gap-1.5">
                  {i > 0 && (
                    <ChevronRightIcon className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  {i === defaultBreadcrumbs.length - 1 ? (
                    <span className="text-[#FFD814]">{crumb.label}</span>
                  ) : (
                    <Link
                      to={crumb.href}
                      className="text-slate-400 transition hover:text-white hover:underline"
                    >
                      {crumb.label}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>

          {/* main content */}
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            {/* left side - title & description */}
            <div
              className={`max-w-2xl space-y-5 transition-all delay-100 duration-700 ease-out ${
                mounted ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
              }`}
            >
              {/* eyebrow badge */}
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#FF9900]/30 bg-gradient-to-r from-[#FF9900]/20 to-[#FF6B35]/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFD814]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF9900] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FFD814]" />
                  </span>
                  {eyebrow}
                </span>
                <div className="hidden h-px flex-1 bg-gradient-to-r from-[#FF9900]/40 to-transparent sm:block" />
              </div>

              {/* title */}
              <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
                {title.split(" ").map((word, i) => (
                  <span key={i}>
                    {i === 0 ? (
                      <span className="bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                        {word}{" "}
                      </span>
                    ) : (
                      <span className="bg-gradient-to-r from-[#FFD814] to-[#FF9900] bg-clip-text text-transparent">
                        {word}{" "}
                      </span>
                    )}
                  </span>
                ))}
              </h1>

              {/* description */}
              <p className="max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
                {description}
              </p>

              {/* stats row */}
              {showStats && stats && stats.length > 0 && (
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  {stats.map((stat, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 backdrop-blur-sm"
                    >
                      <span className="text-[#FF9900]">{stat.icon}</span>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-white">
                          {stat.value}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {stat.label}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* right side - CTA buttons */}
            <div
              className={`flex flex-col gap-3 transition-all delay-200 duration-700 ease-out sm:flex-row lg:flex-col ${
                mounted ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
              }`}
            >
              <Link
                to="/shop"
                className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-b from-[#FFD814] to-[#FF9900] px-8 py-3.5 text-sm font-bold text-[#0F1111] shadow-lg shadow-[#FF9900]/25 transition-all hover:shadow-xl hover:shadow-[#FF9900]/30"
              >
                <span className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <ShoppingBagIcon />
                Browse All Products
              </Link>
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-8 py-3.5 text-sm font-medium text-white backdrop-blur-sm transition-all hover:border-white/30 hover:bg-white/10"
              >
                <HomeIcon />
                Back to Home
              </Link>
            </div>
          </div>
        </div>

        {/* curved bottom edge */}
        <div className="absolute -bottom-1 left-0 right-0">
          <svg
            viewBox="0 0 1440 60"
            fill="none"
            className="h-8 w-full sm:h-12 lg:h-16"
            preserveAspectRatio="none"
          >
            <path
              d="M0 60V20C240 0 480 0 720 20C960 40 1200 40 1440 20V60H0Z"
              fill="#F1F3F6"
            />
          </svg>
        </div>
      </header>

      {/* ═══════════════════════════════════════════════════════
         FILTERS & SEARCH BAR
         ═══════════════════════════════════════════════════════ */}
      {showFilters && (
        <div className="sticky top-0 z-40 border-b border-[#DDD] bg-white shadow-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              {/* left - filter chips */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                {/* mobile filter toggle */}
                <button
                  onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
                  className="flex flex-shrink-0 items-center gap-1.5 rounded-lg border border-[#D5D9D9] bg-[#F0F2F2] px-3 py-2 text-sm font-medium text-[#0F1111] transition hover:bg-[#E3E6E6] lg:hidden"
                >
                  <FilterIcon />
                  Filters
                  {Object.keys(selectedFilters).length > 0 && (
                    <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF9900] text-xs font-bold text-white">
                      {Object.values(selectedFilters).flat().length}
                    </span>
                  )}
                </button>

                {/* category chips */}
                {categoryChips && categoryChips.length > 0 && (
                  <div className="hidden items-center gap-2 lg:flex">
                    {categoryChips.map((chip) => (
                      <button
                        key={chip.id}
                        onClick={() => onCategoryChange?.(chip.id)}
                        className={`flex-shrink-0 rounded-full border px-4 py-1.5 text-[13px] font-medium transition ${
                          chip.isActive
                            ? "border-[#007185] bg-[#E6F3F7] text-[#007185]"
                            : "border-[#D5D9D9] bg-white text-[#0F1111] hover:border-[#007185] hover:bg-[#F7FAFA]"
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* right - search & sort */}
              <div className="flex items-center gap-3">
                {/* search */}
                {showSearch && (
                  <div className="relative flex-1 sm:w-64 sm:flex-initial">
                    <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => handleSearch(e.target.value)}
                      placeholder="Search in results..."
                      className="w-full rounded-lg border border-[#D5D9D9] bg-white py-2 pl-9 pr-4 text-sm text-[#0F1111] outline-none transition placeholder:text-[#888] focus:border-[#FF9900] focus:ring-2 focus:ring-[#FF9900]/20"
                    />
                  </div>
                )}

                {/* sort */}
                {sortOptions && sortOptions.length > 0 && (
                  <div className="relative flex-shrink-0">
                    <select
                      value={sortBy}
                      onChange={(e) => handleSort(e.target.value)}
                      className="appearance-none rounded-lg border border-[#D5D9D9] bg-[#F0F2F2] py-2 pl-3 pr-8 text-sm text-[#0F1111] outline-none transition hover:bg-[#E3E6E6] focus:border-[#FF9900] focus:ring-2 focus:ring-[#FF9900]/20"
                    >
                      {sortOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555]" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════
         MOBILE FILTER DRAWER
         ═══════════════════════════════════════════════════════ */}
      {isMobileFilterOpen && (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/50 lg:hidden"
            onClick={() => setIsMobileFilterOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 z-50 w-80 overflow-y-auto bg-white shadow-xl lg:hidden">
            <div className="flex items-center justify-between border-b border-[#DDD] px-4 py-3">
              <h2 className="text-lg font-bold text-[#0F1111]">Filters</h2>
              <button
                onClick={() => setIsMobileFilterOpen(false)}
                className="rounded-full p-2 transition hover:bg-[#F0F2F2]"
              >
                <CloseIcon />
              </button>
            </div>
            <div className="p-4">
              <SidebarContent
                filters={sidebarFilters}
                onFilterChange={onFilterChange}
                selectedFilters={selectedFilters}
                priceMin={priceMin}
                priceMax={priceMax}
                setPriceMin={setPriceMin}
                setPriceMax={setPriceMax}
                onPriceRangeSubmit={handlePriceRangeSubmit}
                currencySymbol={currencySymbol}
              />
            </div>
          </div>
        </>
      )}

      {/* ═══════════════════════════════════════════════════════
         MAIN CONTENT AREA
         ═══════════════════════════════════════════════════════ */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex gap-6">
          {/* ── SIDEBAR FILTERS (desktop) ── */}
          {showSidebar && sidebarFilters && (
            <aside className="hidden w-64 flex-shrink-0 lg:block">
              <div className="sticky top-[70px] space-y-4">
                <SidebarContent
                  filters={sidebarFilters}
                  onFilterChange={onFilterChange}
                  selectedFilters={selectedFilters}
                  priceMin={priceMin}
                  priceMax={priceMax}
                  setPriceMin={setPriceMin}
                  setPriceMax={setPriceMax}
                  onPriceRangeSubmit={handlePriceRangeSubmit}
                  currencySymbol={currencySymbol}
                />

                {/* prime banner */}
                <div className="overflow-hidden rounded-lg border border-[#DDD] bg-gradient-to-br from-[#232F3E] to-[#37475A] p-4 text-white">
                  <div className="mb-2 flex items-center gap-2">
                    <PrimeLogo />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#00A8E1]">
                      Members
                    </span>
                  </div>
                  <p className="text-sm leading-snug">
                    Get <span className="font-bold text-[#FFD814]">FREE</span>{" "}
                    delivery on millions of items
                  </p>
                  <button className="mt-3 w-full rounded-lg bg-[#FFD814] py-2 text-sm font-bold text-[#0F1111] transition hover:bg-[#F7CA00]">
                    Try Prime Free
                  </button>
                </div>
              </div>
            </aside>
          )}

          {/* ── MAIN CONTENT ── */}
          <div className="min-w-0 flex-1">
            {/* results header */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
    
              <div className="flex flex-wrap items-center gap-2">
                {Object.entries(selectedFilters).map(([key, values]) =>
                  values.map((value) => (
                    <span
                      key={`${key}-${value}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#007185] bg-[#E6F3F7] px-3 py-1 text-xs font-medium text-[#007185]"
                    >
                      {value}
                      <button
                        onClick={() => onFilterChange?.(key, value)}
                        className="ml-0.5 transition hover:text-[#C45500]"
                      >
                        ×
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* children content */}
            <div className="overflow-hidden rounded-2xl border border-[#DDD] bg-white shadow-sm">
              <div className="p-4 sm:p-6">{children}</div>
            </div>

            {/* pagination */}
            {showPagination && totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-1">
                <button
                  onClick={() => onPageChange?.(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="rounded-l-lg border border-[#D5D9D9] bg-[#F0F2F2] px-3 py-2 text-sm text-[#565959] transition hover:bg-[#E3E6E6] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                {getPaginationPages().map((page, i) => (
                  <button
                    key={i}
                    onClick={() => typeof page === "number" && onPageChange?.(page)}
                    disabled={page === "..."}
                    className={`min-w-[40px] border px-3 py-2 text-sm transition ${
                      page === currentPage
                        ? "border-[#FF9900] bg-[#FEF8F2] font-bold text-[#C45500] shadow-[0_0_3px_2px_rgba(255,153,0,.3)]"
                        : page === "..."
                        ? "cursor-default border-transparent bg-transparent text-[#565959]"
                        : "border-[#D5D9D9] bg-white text-[#0F1111] hover:bg-[#F7FAFA]"
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => onPageChange?.(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="rounded-r-lg border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111] transition hover:bg-[#F7FAFA] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ═══════════════════════════════════════════════════════
         FOOTER TRUST BADGES
         ═══════════════════════════════════════════════════════ */}
      {showTrustBadges && trustBadges && trustBadges.length > 0 && (
        <footer className="border-t border-[#DDD] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div
              className="grid gap-6"
              style={{
                gridTemplateColumns: `repeat(${Math.min(trustBadges.length, 4)}, minmax(0, 1fr))`,
              }}
            >
              {trustBadges.map((badge, index) => (
                <div
                  key={index}
                  className="flex flex-col items-center gap-2 text-center sm:flex-row sm:text-left"
                >
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-[#F0F2F2] text-[#232F3E]">
                    {badge.icon}
                  </div>
                  <div>
                    <p className="font-bold text-[#0F1111]">{badge.title}</p>
                    <p className="text-sm text-[#565959]">{badge.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </footer>
      )}

      {/* ═══════════════════════════════════════════════════════
         GLOBAL STYLES
         ═══════════════════════════════════════════════════════ */}
      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(1.1); opacity: 0.6; }
        }
      `}</style>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   SIDEBAR CONTENT COMPONENT
   ═══════════════════════════════════════════════════════ */
interface SidebarContentProps {
  filters?: SidebarFilters;
  onFilterChange?: (filterType: string, value: string | number) => void;
  selectedFilters: Record<string, string[]>;
  priceMin: string;
  priceMax: string;
  setPriceMin: (value: string) => void;
  setPriceMax: (value: string) => void;
  onPriceRangeSubmit: () => void;
  currencySymbol: string;
}

const SidebarContent = ({
  filters,
  onFilterChange,
  selectedFilters,
  priceMin,
  priceMax,
  setPriceMin,
  setPriceMax,
  onPriceRangeSubmit,
  currencySymbol,
}: SidebarContentProps) => {
  if (!filters) return null;

  return (
    <div className="space-y-4">
      {/* delivery options */}
      {filters.deliveryOptions && filters.deliveryOptions.length > 0 && (
        <FilterSection title="Delivery Day">
          {filters.deliveryOptions.map((option) => (
            <label key={option.id} className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={selectedFilters.delivery?.includes(option.id)}
                onChange={() => onFilterChange?.("delivery", option.id)}
                className="h-4 w-4 rounded border-[#888] text-[#FF9900] focus:ring-[#FF9900]"
              />
              <span className="text-sm text-[#0F1111]">
                {option.label}
                {option.highlight && (
                  <span className="font-bold"> {option.highlight}</span>
                )}
              </span>
            </label>
          ))}
        </FilterSection>
      )}

      {/* customer reviews */}
      {filters.ratingFilters && filters.ratingFilters.length > 0 && (
        <FilterSection title="Customer Reviews">
          {filters.ratingFilters.map((filter) => (
            <button
              key={filter.rating}
              onClick={() => onFilterChange?.("rating", filter.rating)}
              className={`flex items-center gap-2 rounded px-1 py-0.5 transition hover:bg-[#F0F2F2] ${
                selectedFilters.rating?.includes(String(filter.rating))
                  ? "bg-[#E6F3F7]"
                  : ""
              }`}
            >
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }, (_, i) => (
                  <svg
                    key={i}
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill={i < filter.rating ? "#DE7921" : "#E0E0E0"}
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                ))}
              </div>
              <span className="text-sm text-[#0F1111]">
                & Up
                {filter.count !== undefined && (
                  <span className="text-[#565959]"> ({filter.count.toLocaleString("en-IN")})</span>
                )}
              </span>
            </button>
          ))}
        </FilterSection>
      )}

      {/* price range */}
      {filters.priceRanges && filters.priceRanges.length > 0 && (
        <FilterSection title="Price">
          {filters.priceRanges.map((range) => (
            <button
              key={range.id}
              onClick={() => onFilterChange?.("price", range.id)}
              className={`block rounded px-1 py-0.5 text-left text-sm transition hover:bg-[#F0F2F2] hover:text-[#C45500] ${
                selectedFilters.price?.includes(range.id)
                  ? "bg-[#E6F3F7] text-[#007185]"
                  : "text-[#0F1111]"
              }`}
            >
              {range.label}
            </button>
          ))}
          <div className="mt-2 flex items-center gap-2">
            <input
              type="text"
              value={priceMin}
              onChange={(e) => setPriceMin(e.target.value)}
              placeholder={`${currencySymbol} Min`}
              className="w-20 rounded border border-[#888] px-2 py-1.5 text-sm outline-none focus:border-[#FF9900] focus:ring-1 focus:ring-[#FF9900]"
            />
            <span className="text-[#888]">-</span>
            <input
              type="text"
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value)}
              placeholder={`${currencySymbol} Max`}
              className="w-20 rounded border border-[#888] px-2 py-1.5 text-sm outline-none focus:border-[#FF9900] focus:ring-1 focus:ring-[#FF9900]"
            />
            <button
              onClick={onPriceRangeSubmit}
              className="rounded border border-[#888] bg-[#F0F2F2] px-2 py-1.5 text-sm transition hover:bg-[#E3E6E6]"
            >
              Go
            </button>
          </div>
        </FilterSection>
      )}

      {/* brands */}
      {filters.brands && filters.brands.length > 0 && (
        <FilterSection title="Brands">
          {filters.brands.map((brand) => (
            <label key={brand.id} className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={selectedFilters.brands?.includes(brand.id)}
                onChange={() => onFilterChange?.("brands", brand.id)}
                className="h-4 w-4 rounded border-[#888] text-[#FF9900] focus:ring-[#FF9900]"
              />
              <span className="text-sm text-[#0F1111]">
                {brand.label}
                {brand.count !== undefined && (
                  <span className="text-[#565959]"> ({brand.count.toLocaleString("en-IN")})</span>
                )}
              </span>
            </label>
          ))}
        </FilterSection>
      )}

      {/* categories */}
      {filters.categories && filters.categories.length > 0 && (
        <FilterSection title="Categories">
          {filters.categories.map((category) => (
            <label key={category.id} className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={selectedFilters.categories?.includes(category.id)}
                onChange={() => onFilterChange?.("categories", category.id)}
                className="h-4 w-4 rounded border-[#888] text-[#FF9900] focus:ring-[#FF9900]"
              />
              <span className="text-sm text-[#0F1111]">
                {category.label}
                {category.count !== undefined && (
                  <span className="text-[#565959]"> ({category.count.toLocaleString("en-IN")})</span>
                )}
              </span>
            </label>
          ))}
        </FilterSection>
      )}

      {/* custom filters */}
      {filters.customFilters?.map((customFilter, index) => (
        <FilterSection key={index} title={customFilter.title}>
          {customFilter.options.map((option) => (
            <label key={option.id} className="flex cursor-pointer items-center gap-2.5">
              <input
                type={customFilter.type === "radio" ? "radio" : "checkbox"}
                name={customFilter.type === "radio" ? customFilter.title : undefined}
                checked={selectedFilters[customFilter.title]?.includes(option.id)}
                onChange={() => onFilterChange?.(customFilter.title, option.id)}
                className="h-4 w-4 rounded border-[#888] text-[#FF9900] focus:ring-[#FF9900]"
              />
              <span className="text-sm text-[#0F1111]">
                {option.label}
                {option.count !== undefined && (
                  <span className="text-[#565959]"> ({option.count.toLocaleString("en-IN")})</span>
                )}
              </span>
            </label>
          ))}
        </FilterSection>
      ))}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   FILTER SECTION COMPONENT
   ═══════════════════════════════════════════════════════ */
const FilterSection = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <div className="rounded-lg border border-[#DDD] bg-white">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <span className="text-sm font-bold text-[#0F1111]">{title}</span>
        <ChevronDownIcon
          className={`h-4 w-4 text-[#555] transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      {isOpen && (
        <div className="space-y-2 border-t border-[#EDEDED] px-4 py-3">
          {children}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   SVG ICONS
   ═══════════════════════════════════════════════════════ */
const SparklesIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFD814" strokeWidth="2">
    <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);

const ChevronRightIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

const ChevronDownIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const ShoppingBagIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 01-8 0" />
  </svg>
);

const HomeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const SearchIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const FilterIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
  </svg>
);

const CloseIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const PrimeLogo = () => (
  <svg width="53" height="15" viewBox="0 0 70 18">
    <path
      d="M4.06 13.34c3.3 2.43 7.67 3.75 11.58 3.75 5.68 0 10.8-2.1 14.67-5.58.34-.3.03-.72-.37-.48-4.18 2.43-9.35 3.9-14.68 3.9-3.6 0-7.55-.75-11.2-2.3-.54-.22-1 .37-.48.7h.48z"
      fill="#FF9900"
    />
    <path
      d="M2.82 11.82c-.45-.58-2.97-.27-4.1-.14-.34.04-.4-.26-.09-.48 2.01-1.41 5.3-1.01 5.69-.53.38.48-.1 3.82-1.99 5.42-.29.24-.57.11-.44-.21.43-1.06 1.38-3.49.93-4.06z"
      fill="#FF9900"
    />
    <text x="18" y="12" fill="#00A8E1" fontFamily="Arial" fontSize="13" fontWeight="bold" fontStyle="italic">
      prime
    </text>
  </svg>
);

export default SectionPageShell;