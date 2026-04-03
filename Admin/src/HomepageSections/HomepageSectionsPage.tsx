import React from "react";
import {
  Search,
  Truck,
  Sparkles,
  BadgePercent,
  Trophy,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAdminAuth } from "../auth/AuthContext";
import {
  getHomepageSectionBadgeLabels,
  useHomepageSectionsManager,
  useStorefrontSettingsManager,
} from "./logic";

const HomepageSectionsPage = () => {
  const {
    filteredProducts,
    counts,
    search,
    setSearch,
    drafts,
    feedback,
    isLoading,
    isError,
    errorMessage: homepageSectionsErrorMessage,
    isSaving,
    hasChanges,
    toggleSection,
    resetChanges,
    saveChanges,
  } = useHomepageSectionsManager();

  const {
    settings,
    freeDeliveryThreshold,
    setFreeDeliveryThreshold,
    parsedThreshold,
    feedback: settingsFeedback,
    isLoading: settingsLoading,
    isError: settingsError,
    errorMessage: settingsErrorMessage,
    isSaving: settingsSaving,
    hasChanges: hasSettingsChanges,
    saveSettings,
    resetSettings,
  } = useStorefrontSettingsManager();

  const { isSuperAdmin } = useAdminAuth();

  const [itemsPerPage, setItemsPerPage] = React.useState(10);
  const [currentPage, setCurrentPage] = React.useState(1);

  const totalItems = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, itemsPerPage]);

  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedProducts = React.useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredProducts.slice(start, end);
  }, [filteredProducts, currentPage, itemsPerPage]);

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const standardDeliveryFee = settings?.standardDeliveryFee ?? 0;
  const currentThreshold = settings?.freeDeliveryThreshold ?? 0;

  return (
    <div className="min-h-screen bg-[#EAEDED] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <section className="overflow-hidden rounded-2xl border border-[#2A3646] bg-gradient-to-r from-[#131921] via-[#1B2635] to-[#232F3E] shadow-lg">
          <div className="px-5 py-6 sm:px-6 sm:py-7">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFD814] to-[#F0C14B] shadow-md">
                  <LayoutGrid className="h-7 w-7 text-[#131921]" />
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#FFD814]">
                    Storefront Control
                  </p>
                  <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
                    Homepage Sections Management
                  </h1>
                  <p className="mt-2 max-w-3xl text-sm text-[#D5D9D9] sm:text-base">
                    Manage free delivery threshold and control which products
                    appear in Today&apos;s Deals, New Arrivals, and Best Sellers.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <div className="rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white backdrop-blur-sm">
                  <p className="text-xs uppercase tracking-wide text-[#D5D9D9]">
                    Standard Delivery Fee
                  </p>
                  <p className="mt-1 text-lg font-bold">
                    ₹{standardDeliveryFee.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Top content */}
        <section
          className={`grid gap-6 ${
            isSuperAdmin ? "lg:grid-cols-[1.3fr_0.7fr]" : "lg:grid-cols-1"
          }`}
        >
          {/* Free delivery settings */}
          {isSuperAdmin && (
            <div className="rounded-2xl border border-[#D5D9D9] bg-white shadow-sm">
              <div className="border-b border-[#EAEEF0] bg-[#F7F8FA] px-5 py-4 sm:px-6">
                <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#232F3E]/10">
                    <Truck className="h-5 w-5 text-[#232F3E]" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#0F1111]">
                      Free Delivery Threshold
                    </h2>
                    <p className="mt-1 text-sm text-[#565959]">
                      Customers will see free delivery when the order value
                      reaches this amount.
                    </p>
                  </div>
                </div>

                <span className="rounded-full border border-[#067D62]/20 bg-[#067D62]/10 px-3 py-1 text-xs font-semibold text-[#067D62]">
                  Live Setting
                </span>
              </div>
            </div>

            <div className="space-y-5 px-5 py-5 sm:px-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-end">
                <label className="flex-1">
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#565959]">
                    Free delivery starts at
                  </span>
                  <div className="mt-2 flex items-center rounded-xl border border-[#D5D9D9] bg-white px-4 py-3 shadow-sm transition focus-within:border-[#FF9900] focus-within:ring-2 focus-within:ring-[#FF9900]/20">
                    <span className="text-base font-bold text-[#565959]">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={freeDeliveryThreshold}
                      onChange={(event) =>
                        setFreeDeliveryThreshold(event.target.value)
                      }
                      className="ml-2 w-full bg-transparent text-lg font-semibold text-[#0F1111] outline-none placeholder:text-[#999]"
                      placeholder="499"
                    />
                  </div>
                </label>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={resetSettings}
                    disabled={!hasSettingsChanges || settingsSaving}
                    className="rounded-lg border border-[#D5D9D9] bg-white px-4 py-3 text-sm font-medium text-[#0F1111] transition hover:bg-[#F7F8FA] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveSettings()}
                    disabled={!hasSettingsChanges || settingsSaving}
                    className="rounded-lg border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-5 py-3 text-sm font-bold text-[#0F1111] transition hover:from-[#F5D78E] hover:to-[#EEB933] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {settingsSaving ? "Saving..." : "Save Threshold"}
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#D5D9D9] bg-[#FAFAFA] px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#565959]">
                    Current
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#0F1111]">
                    ₹{currentThreshold.toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="rounded-xl border border-[#D5D9D9] bg-[#FAFAFA] px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#565959]">
                    Draft
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#0F1111]">
                    ₹{parsedThreshold.toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="rounded-xl border border-[#D5D9D9] bg-[#FAFAFA] px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#565959]">
                    Standard Fee
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#0F1111]">
                    ₹{standardDeliveryFee.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {settingsFeedback && (
                <div
                  className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                    settingsFeedback.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : settingsFeedback.type === "error"
                      ? "border-red-200 bg-red-50 text-red-600"
                      : "border-[#D5D9D9] bg-[#F7F8FA] text-[#565959]"
                  }`}
                >
                  {settingsFeedback.message}
                </div>
              )}

              {settingsLoading && (
                <div className="text-sm text-[#565959]">
                  Loading storefront delivery settings...
                </div>
              )}

              {settingsError && (
                <div className="text-sm text-[#CC0C39]">
                  {settingsErrorMessage}
                </div>
              )}
            </div>
          </div>
          )}

          {/* Section stats */}
          <div className={`grid gap-4 grid-cols-1 ${
            isSuperAdmin ? "lg:grid-cols-1" : "lg:grid-cols-3"
          }`}>
            {[
              {
                label: "Today's Deals",
                value: counts.todayDealsCount,
                icon: BadgePercent,
                tone: "from-[#FFF1F1] to-[#FFE7E7] text-[#B12704] border-[#F5C8C8]",
              },
              {
                label: "New Arrivals",
                value: counts.newArrivalsCount,
                icon: Sparkles,
                tone: "from-[#EEF7FF] to-[#E2F0FF] text-[#007185] border-[#C8DDF5]",
              },
              {
                label: "Best Sellers",
                value: counts.bestSellersCount,
                icon: Trophy,
                tone: "from-[#FFF8E6] to-[#FFF1C7] text-[#B7791F] border-[#F4D48A]",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className={`rounded-2xl border bg-gradient-to-br px-5 py-5 shadow-sm ${card.tone}`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] opacity-80">
                      {card.label}
                    </p>
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mt-4 text-3xl font-bold">
                    {card.value.toLocaleString("en-IN")}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Action bar */}
        <section className="rounded-2xl border border-[#D5D9D9] bg-white shadow-sm">
          <div className="flex flex-col gap-4 px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#0F1111]">
                Collection Product Assignments
              </h2>
              <p className="mt-1 text-sm text-[#565959]">
                Search products and choose which storefront collection pages they
                should appear in.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
              <div className="relative w-full sm:w-[340px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888]" />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by product name or category"
                  className="w-full rounded-lg border border-[#D5D9D9] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0F1111] outline-none transition placeholder:text-[#999] focus:border-[#FF9900] focus:ring-2 focus:ring-[#FF9900]/20"
                />
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-[#D5D9D9] bg-[#F7F8FA] px-3 py-2.5">
                <span className="text-sm font-medium text-[#565959]">Show</span>
                <select
                  value={itemsPerPage}
                  onChange={(event) => setItemsPerPage(Number(event.target.value))}
                  className="rounded-md border border-[#D5D9D9] bg-white px-2 py-1 text-sm font-medium text-[#0F1111] outline-none focus:border-[#FF9900]"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={30}>30</option>
                </select>
                <span className="text-sm font-medium text-[#565959]">per page</span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={resetChanges}
                  disabled={!hasChanges || isSaving}
                  className="rounded-lg border border-[#D5D9D9] bg-white px-4 py-2.5 text-sm font-medium text-[#0F1111] transition hover:bg-[#F7F8FA] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Reset Changes
                </button>
                <button
                  type="button"
                  onClick={() => void saveChanges()}
                  disabled={!hasChanges || isSaving}
                  className="rounded-lg border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-4 py-2.5 text-sm font-bold text-[#0F1111] transition hover:from-[#F5D78E] hover:to-[#EEB933] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>

          {feedback && (
            <div className="px-5 pb-5 sm:px-6">
              <div
                className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : feedback.type === "error"
                    ? "border-red-200 bg-red-50 text-red-600"
                    : "border-[#D5D9D9] bg-[#F7F8FA] text-[#565959]"
                }`}
              >
                {feedback.message}
              </div>
            </div>
          )}
        </section>

        {/* Product table */}
        <section className="overflow-hidden rounded-2xl border border-[#D5D9D9] bg-white shadow-sm">
          {isLoading ? (
            <div className="space-y-3 p-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-xl bg-[#F3F4F6]"
                />
              ))}
            </div>
          ) : isError ? (
            <div className="p-6 text-sm font-medium text-[#CC0C39]">
              {homepageSectionsErrorMessage}
            </div>
          ) : totalItems === 0 ? (
            <div className="p-6 text-sm text-[#565959]">
              No matching products found for the current search.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full text-left">
                  <thead>
                    <tr className="border-b border-[#E7E7E7] bg-[#F7F8FA]">
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#565959]">
                        Product
                      </th>
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#565959]">
                        Performance
                      </th>
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#565959]">
                        Today&apos;s Deals
                      </th>
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#565959]">
                        New Arrivals
                      </th>
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#565959]">
                        Best Sellers
                      </th>
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#565959]">
                        Live UI
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E7E7E7]">
                    {paginatedProducts.map((product) => {
                      const draft = drafts[product._id] ?? {
                        isTodayDeal: product.isTodayDeal,
                        isNewArrival: product.isNewArrival,
                        isBestSeller: product.isBestSeller,
                      };

                      const badges = getHomepageSectionBadgeLabels(draft);

                      return (
                        <tr
                          key={product._id}
                          className="transition-colors hover:bg-[#FAFAFA]"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={product.image}
                                alt={product.name}
                                className="h-16 w-16 rounded-xl border border-[#E7E7E7] bg-white object-cover"
                                onError={(event) => {
                                  event.currentTarget.src =
                                    "https://via.placeholder.com/160x160?text=Product";
                                }}
                              />

                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-[#0F1111]">
                                  {product.name}
                                </p>
                                <p className="mt-1 text-xs text-[#565959]">
                                  {product.category}
                                </p>
                                <p className="mt-1 text-xs text-[#565959]">
                                  MRP ₹{product.price.toLocaleString("en-IN")} • Sell
                                  ₹{product.actualPrice.toLocaleString("en-IN")}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="space-y-1 text-xs text-[#565959]">
                              <p>
                                Sales: {product.salesCount.toLocaleString("en-IN")}
                              </p>
                              <p>
                                Rating: {product.rating.toFixed(1)} • Reviews:{" "}
                                {product.numReviews.toLocaleString("en-IN")}
                              </p>
                            </div>
                          </td>

                          {(
                            [
                              ["isTodayDeal", "Deal"],
                              ["isNewArrival", "New"],
                              ["isBestSeller", "Best"],
                            ] as const
                          ).map(([field, label]) => (
                            <td key={`${product._id}-${field}`} className="px-5 py-4">
                              <label className="inline-flex items-center gap-2 rounded-full border border-[#D5D9D9] bg-[#F7F8FA] px-3 py-2 text-xs font-semibold text-[#0F1111] hover:bg-[#F0F2F2]">
                                <input
                                  type="checkbox"
                                  checked={draft[field]}
                                  onChange={(event) =>
                                    toggleSection(
                                      product._id,
                                      field,
                                      event.target.checked
                                    )
                                  }
                                  className="h-4 w-4 rounded border-[#B8BFC5] text-[#FF9900] focus:ring-[#FF9900]"
                                />
                                {label}
                              </label>
                            </td>
                          ))}

                          <td className="px-5 py-4">
                            {badges.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {badges.map((badge) => (
                                  <span
                                    key={`${product._id}-${badge}`}
                                    className="inline-flex rounded-full border border-[#232F3E]/10 bg-[#232F3E] px-3 py-1 text-xs font-semibold text-white"
                                  >
                                    {badge}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-[#999]">Hidden</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="flex flex-col gap-3 border-t border-[#E7E7E7] bg-[#FCFCFC] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-[#565959]">
                  Showing <span className="font-semibold text-[#0F1111]">{startItem}</span>
                  {" - "}
                  <span className="font-semibold text-[#0F1111]">{endItem}</span> of{" "}
                  <span className="font-semibold text-[#0F1111]">{totalItems}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D5D9D9] bg-white px-3 py-2 text-sm font-medium text-[#0F1111] transition hover:bg-[#F7F8FA] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>

                  <div className="rounded-lg border border-[#D5D9D9] bg-white px-4 py-2 text-sm font-semibold text-[#0F1111]">
                    Page {currentPage} of {totalPages}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                    }
                    disabled={currentPage === totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D5D9D9] bg-white px-3 py-2 text-sm font-medium text-[#0F1111] transition hover:bg-[#F7F8FA] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default HomepageSectionsPage;