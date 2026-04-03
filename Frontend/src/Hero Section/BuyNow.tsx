// import { Link, useParams } from "react-router-dom";
// import {
//   ArrowLeft,
//   BadgeIndianRupee,
//   Loader2,
//   PlusCircle,
//   ShieldCheck,
//   Truck,
//   Wallet,
//   Trash2,
//   Package,
//   ChevronRight,
//   Tag,
//   MapPin,
//   CreditCard,
//   CheckCircle2,
//   Sparkles,
//   Lock,
//   RotateCcw,
//   CircleDot,
//   Circle,
// } from "lucide-react";
// import { useBuyNowCheckout } from "../Hooks/useBuyNow";

// const fmtMoney = (n: number) =>
//   Number(n || 0).toLocaleString("en-IN", {
//     maximumFractionDigits: 2,
//   });

// const BuyNow = () => {
//   const { productId } = useParams<{ productId: string }>();

//   const {
//     token,
//     product,
//     productDisplayName,
//     productImage,
//     selectedColor,
//     selectedSize,
//     isPageLoading,
//     hasPageError,
//     paymentMethod,
//     setPaymentMethod,
//     useNewAddress,
//     openNewAddressForm,
//     showSavedAddresses,
//     savedAddresses,
//     selectedAddressIndex,
//     setSelectedAddressIndex,
//     newAddress,
//     setNewAddressField,
//     saveNewAddress,
//     setSaveNewAddress,
//     savingAddress,
//     saveAddressDraft,
//     removingAddressId,
//     removeSavedAddress,
//     placingOrder,
//     orderError,
//     pricing,
//     hasStockInfo,
//     isOutOfStock,
//     placeOrder,
//     goBack,
//   } = useBuyNowCheckout(productId);

//   if (!token) return null;

//   /* ───── Loading ───── */
//   if (isPageLoading) {
//     return (
//       <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/40">
//         <div className="flex flex-col items-center gap-4">
//           <div className="relative">
//             <div className="h-12 w-12 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-600" />
//             <div className="absolute inset-0 h-12 w-12 animate-ping rounded-full border-[3px] border-blue-200 opacity-20" />
//           </div>
//           <div className="text-center">
//             <p className="text-sm font-medium text-slate-700">
//               Preparing checkout
//             </p>
//             <p className="mt-0.5 text-xs text-slate-400">
//               Just a moment…
//             </p>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   /* ───── Error ───── */
//   if (hasPageError || !product) {
//     return (
//       <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/40 px-4">
//         <div className="w-full max-w-sm rounded-2xl border border-white/60 bg-white/80 p-8 text-center shadow-xl shadow-slate-200/50 backdrop-blur-xl">
//           <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-red-50 to-rose-100">
//             <Package className="h-7 w-7 text-red-500" />
//           </div>
//           <p className="text-base font-semibold text-slate-800">
//             Product not found
//           </p>
//           <p className="mt-1.5 text-sm text-slate-400">
//             We couldn't load this product for checkout.
//           </p>
//           <Link
//             to="/shop"
//             className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-medium text-white shadow-lg shadow-blue-500/25 transition-all hover:shadow-xl hover:shadow-blue-500/30"
//           >
//             <ArrowLeft className="h-4 w-4" />
//             Back to Shop
//           </Link>
//         </div>
//       </div>
//     );
//   }

//   /* ───── Main ───── */
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/30">
//       <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
//         {/* ── Header ── */}
//         <div className="mb-6 flex items-center justify-between">
//           <button
//             type="button"
//             onClick={goBack}
//             className="group inline-flex items-center gap-2 rounded-xl bg-white/70 px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm backdrop-blur-sm transition-all hover:bg-white hover:text-slate-800 hover:shadow-md"
//           >
//             <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
//             Back
//           </button>

//           <div className="flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 backdrop-blur-sm">
//             <Lock className="h-3.5 w-3.5 text-emerald-500" />
//             <span className="text-xs font-medium text-slate-500">
//               Secure Checkout
//             </span>
//           </div>
//         </div>

//         {/* ── Progress Steps ── */}
//         <div className="mb-6 flex items-center justify-center gap-0">
//           <div className="flex items-center gap-2.5 rounded-full bg-blue-600 px-4 py-2 text-white shadow-lg shadow-blue-500/20">
//             <MapPin className="h-4 w-4" />
//             <span className="text-xs font-semibold">Address</span>
//           </div>
//           <div className="h-0.5 w-8 bg-gradient-to-r from-blue-400 to-blue-300 sm:w-16" />
//           <div className="flex items-center gap-2.5 rounded-full bg-blue-600 px-4 py-2 text-white shadow-lg shadow-blue-500/20">
//             <CreditCard className="h-4 w-4" />
//             <span className="text-xs font-semibold">Payment</span>
//           </div>
//           <div className="h-0.5 w-8 bg-gradient-to-r from-blue-300 to-slate-200 sm:w-16" />
//           <div className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-slate-400">
//             <CheckCircle2 className="h-4 w-4" />
//             <span className="text-xs font-semibold">Confirm</span>
//           </div>
//         </div>

//         <div className="grid gap-5 lg:grid-cols-[1fr_400px]">
//           {/* ═══ LEFT COLUMN ═══ */}
//           <div className="space-y-5">
//             {/* ── Section 1: Address ── */}
//             <section className="overflow-hidden rounded-2xl border border-white/60 bg-white/80 shadow-lg shadow-slate-200/40 backdrop-blur-xl">
//               <div className="flex items-center justify-between border-b border-slate-100/80 px-6 py-4">
//                 <div className="flex items-center gap-3">
//                   <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md shadow-blue-500/20">
//                     <MapPin className="h-4 w-4 text-white" />
//                   </div>
//                   <div>
//                     <h2 className="text-sm font-semibold text-slate-800">
//                       Delivery Address
//                     </h2>
//                     <p className="text-[11px] text-slate-400">
//                       Where should we deliver?
//                     </p>
//                   </div>
//                 </div>

//                 <button
//                   type="button"
//                   onClick={
//                     useNewAddress && savedAddresses.length > 0
//                       ? showSavedAddresses
//                       : openNewAddressForm
//                   }
//                   className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/50 px-3.5 py-2 text-xs font-semibold text-blue-600 transition-all hover:bg-blue-100/70 hover:shadow-sm"
//                 >
//                   <PlusCircle className="h-3.5 w-3.5" />
//                   {useNewAddress && savedAddresses.length > 0
//                     ? "Use Saved"
//                     : "Add New"}
//                 </button>
//               </div>

//               <div className="p-6">
//                 {/* Saved addresses */}
//                 {!useNewAddress && savedAddresses.length > 0 && (
//                   <div className="space-y-3">
//                     {savedAddresses.map((addr, index) => {
//                       const active = selectedAddressIndex === index;
//                       return (
//                         <div
//                           key={addr._id}
//                           onClick={() => setSelectedAddressIndex(index)}
//                           className={`group cursor-pointer rounded-xl border-2 p-4 transition-all duration-200 ${
//                             active
//                               ? "border-blue-500 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 shadow-md shadow-blue-500/10"
//                               : "border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-sm"
//                           }`}
//                         >
//                           <div className="flex items-start gap-3">
//                             <div className="mt-0.5 shrink-0">
//                               {active ? (
//                                 <CircleDot className="h-5 w-5 text-blue-600" />
//                               ) : (
//                                 <Circle className="h-5 w-5 text-slate-300 transition group-hover:text-slate-400" />
//                               )}
//                             </div>

//                             <div className="min-w-0 flex-1">
//                               <div className="flex items-center gap-2">
//                                 <p className="text-sm font-semibold text-slate-800">
//                                   {addr.label}
//                                 </p>
//                                 {addr.isDefault && (
//                                   <span className="rounded-md bg-gradient-to-r from-emerald-50 to-teal-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 ring-1 ring-emerald-200/60">
//                                     Default
//                                   </span>
//                                 )}
//                               </div>

//                               <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
//                                 {addr.address}
//                               </p>

//                               <div className="mt-2.5 flex items-center gap-3">
//                                 <span className="inline-flex items-center gap-1 text-xs text-slate-400">
//                                   📞 {addr.contactNumber || "No contact"}
//                                 </span>
//                                 {addr.alternateContactNumber && (
//                                   <span className="text-xs text-slate-300">
//                                     Alt: {addr.alternateContactNumber}
//                                   </span>
//                                 )}
//                               </div>
//                             </div>

//                             {addr.isRemovable && (
//                               <button
//                                 type="button"
//                                 onClick={(e) => {
//                                   e.stopPropagation();
//                                   removeSavedAddress(addr._id, addr.isDefault);
//                                 }}
//                                 disabled={removingAddressId === addr._id}
//                                 className="shrink-0 rounded-xl p-2.5 text-slate-300 transition-all hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
//                                 title="Remove"
//                               >
//                                 {removingAddressId === addr._id ? (
//                                   <Loader2 className="h-4 w-4 animate-spin" />
//                                 ) : (
//                                   <Trash2 className="h-4 w-4" />
//                                 )}
//                               </button>
//                             )}
//                           </div>
//                         </div>
//                       );
//                     })}
//                   </div>
//                 )}

//                 {/* New address form */}
//                 {useNewAddress && (
//                   <div className="space-y-4">
//                     <div>
//                       <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
//                         Full Address <span className="text-red-400">*</span>
//                       </label>
//                       <textarea
//                         value={newAddress.address}
//                         onChange={(e) =>
//                           setNewAddressField("address", e.target.value)
//                         }
//                         rows={3}
//                         className="w-full rounded-xl border-2 border-slate-200/80 bg-slate-50/50 px-4 py-3 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-300 focus:border-blue-400 focus:bg-white focus:shadow-md focus:shadow-blue-500/5 focus:ring-4 focus:ring-blue-50"
//                         placeholder="House no, Street, Area, City, State, Pincode"
//                       />
//                     </div>

//                     <div className="grid gap-4 sm:grid-cols-2">
//                       <div>
//                         <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
//                           Contact <span className="text-red-400">*</span>
//                         </label>
//                         <input
//                           type="tel"
//                           value={newAddress.contactNumber}
//                           onChange={(e) =>
//                             setNewAddressField("contactNumber", e.target.value)
//                           }
//                           className="h-11 w-full rounded-xl border-2 border-slate-200/80 bg-slate-50/50 px-4 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-300 focus:border-blue-400 focus:bg-white focus:shadow-md focus:shadow-blue-500/5 focus:ring-4 focus:ring-blue-50"
//                           placeholder="10-digit number"
//                         />
//                       </div>
//                       <div>
//                         <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
//                           Alternate
//                         </label>
//                         <input
//                           type="tel"
//                           value={newAddress.alternateContactNumber}
//                           onChange={(e) =>
//                             setNewAddressField(
//                               "alternateContactNumber",
//                               e.target.value
//                             )
//                           }
//                           className="h-11 w-full rounded-xl border-2 border-slate-200/80 bg-slate-50/50 px-4 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-300 focus:border-blue-400 focus:bg-white focus:shadow-md focus:shadow-blue-500/5 focus:ring-4 focus:ring-blue-50"
//                           placeholder="Optional"
//                         />
//                       </div>
//                     </div>

//                     <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl bg-gradient-to-r from-slate-50 to-slate-100/50 px-4 py-3 text-sm text-slate-600 transition hover:from-blue-50 hover:to-indigo-50/30">
//                       <input
//                         type="checkbox"
//                         checked={saveNewAddress}
//                         onChange={(e) => setSaveNewAddress(e.target.checked)}
//                         className="h-4 w-4 rounded-md border-slate-300 text-blue-600 focus:ring-blue-500"
//                       />
//                       Save this address for future orders
//                     </label>

//                     <div className="flex flex-wrap gap-3">
//                       <button
//                         type="button"
//                         onClick={() => void saveAddressDraft()}
//                         disabled={savingAddress}
//                         className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
//                       >
//                         {savingAddress ? "Saving..." : "Save Address"}
//                       </button>

//                       {savedAddresses.length > 0 && (
//                         <button
//                           type="button"
//                           onClick={showSavedAddresses}
//                           className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
//                         >
//                           Cancel
//                         </button>
//                       )}
//                     </div>
//                   </div>
//                 )}

//                 {!useNewAddress && savedAddresses.length === 0 && (
//                   <div className="rounded-xl border-2 border-dashed border-slate-200 bg-gradient-to-br from-slate-50/80 to-blue-50/30 px-6 py-10 text-center">
//                     <MapPin className="mx-auto mb-3 h-8 w-8 text-slate-300" />
//                     <p className="text-sm font-medium text-slate-500">
//                       No saved addresses
//                     </p>
//                     <p className="mt-1 text-xs text-slate-400">
//                       Click "Add New" above to add a delivery address.
//                     </p>
//                   </div>
//                 )}
//               </div>
//             </section>

//             {/* ── Section 2: Payment ── */}
//             <section className="overflow-hidden rounded-2xl border border-white/60 bg-white/80 shadow-lg shadow-slate-200/40 backdrop-blur-xl">
//               <div className="flex items-center gap-3 border-b border-slate-100/80 px-6 py-4">
//                 <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-md shadow-violet-500/20">
//                   <CreditCard className="h-4 w-4 text-white" />
//                 </div>
//                 <div>
//                   <h2 className="text-sm font-semibold text-slate-800">
//                     Payment Method
//                   </h2>
//                   <p className="text-[11px] text-slate-400">
//                     Choose how you'd like to pay
//                   </p>
//                 </div>
//               </div>

//               <div className="p-6">
//                 <div className="space-y-3">
//                   {/* COD */}
//                   <button
//                     type="button"
//                     onClick={() => setPaymentMethod("COD")}
//                     className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition-all duration-200 ${
//                       paymentMethod === "COD"
//                         ? "border-blue-500 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 shadow-md shadow-blue-500/10"
//                         : "border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-sm"
//                     }`}
//                   >
//                     <div
//                       className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all ${
//                         paymentMethod === "COD"
//                           ? "bg-gradient-to-br from-amber-400 to-orange-500 shadow-md shadow-amber-500/20"
//                           : "bg-amber-50"
//                       }`}
//                     >
//                       <Wallet
//                         className={`h-5 w-5 ${
//                           paymentMethod === "COD"
//                             ? "text-white"
//                             : "text-amber-600"
//                         }`}
//                       />
//                     </div>

//                     <div className="flex-1">
//                       <p className="text-sm font-semibold text-slate-800">
//                         Cash on Delivery
//                       </p>
//                       <p className="mt-0.5 text-xs text-slate-400">
//                         Pay when your order is delivered
//                       </p>
//                     </div>

//                     {paymentMethod === "COD" ? (
//                       <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
//                     ) : (
//                       <Circle className="h-5 w-5 shrink-0 text-slate-300" />
//                     )}
//                   </button>

//                   {/* Online */}
//                   <button
//                     type="button"
//                     onClick={() => setPaymentMethod("ONLINE")}
//                     className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition-all duration-200 ${
//                       paymentMethod === "ONLINE"
//                         ? "border-blue-500 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 shadow-md shadow-blue-500/10"
//                         : "border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-sm"
//                     }`}
//                   >
//                     <div
//                       className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all ${
//                         paymentMethod === "ONLINE"
//                           ? "bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md shadow-blue-500/20"
//                           : "bg-blue-50"
//                       }`}
//                     >
//                       <BadgeIndianRupee
//                         className={`h-5 w-5 ${
//                           paymentMethod === "ONLINE"
//                             ? "text-white"
//                             : "text-blue-600"
//                         }`}
//                       />
//                     </div>

//                     <div className="flex-1">
//                       <p className="text-sm font-semibold text-slate-800">
//                         Online Payment
//                       </p>
//                       <p className="mt-0.5 text-xs text-slate-400">
//                         UPI · Cards · Net Banking · Wallets
//                       </p>
//                     </div>

//                     {paymentMethod === "ONLINE" ? (
//                       <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
//                     ) : (
//                       <Circle className="h-5 w-5 shrink-0 text-slate-300" />
//                     )}
//                   </button>
//                 </div>
//               </div>
//             </section>

//             {/* ── Trust Badges ── */}
//             <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
//               {[
//                 {
//                   icon: <ShieldCheck className="h-5 w-5" />,
//                   label: "100% Secure",
//                   color: "from-emerald-500 to-teal-600",
//                   shadow: "shadow-emerald-500/15",
//                   bg: "from-emerald-50 to-teal-50",
//                 },
//                 {
//                   icon: <Truck className="h-5 w-5" />,
//                   label: "Fast Delivery",
//                   color: "from-blue-500 to-indigo-600",
//                   shadow: "shadow-blue-500/15",
//                   bg: "from-blue-50 to-indigo-50",
//                 },
//                 {
//                   icon: <Wallet className="h-5 w-5" />,
//                   label: "COD Available",
//                   color: "from-amber-500 to-orange-500",
//                   shadow: "shadow-amber-500/15",
//                   bg: "from-amber-50 to-orange-50",
//                 },
//                 {
//                   icon: <RotateCcw className="h-5 w-5" />,
//                   label: "Easy Returns",
//                   color: "from-violet-500 to-purple-600",
//                   shadow: "shadow-violet-500/15",
//                   bg: "from-violet-50 to-purple-50",
//                 },
//               ].map((badge) => (
//                 <div
//                   key={badge.label}
//                   className={`flex flex-col items-center gap-2 rounded-xl border border-white/60 bg-gradient-to-br ${badge.bg} p-4 shadow-sm backdrop-blur-sm`}
//                 >
//                   <div
//                     className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${badge.color} text-white shadow-md ${badge.shadow}`}
//                   >
//                     {badge.icon}
//                   </div>
//                   <span className="text-[11px] font-semibold text-slate-600">
//                     {badge.label}
//                   </span>
//                 </div>
//               ))}
//             </div>

//             {/* ── Error ── */}
//             {orderError && (
//               <div className="flex items-center gap-3 rounded-xl border-2 border-red-200 bg-gradient-to-r from-red-50 to-rose-50 px-5 py-4 shadow-sm">
//                 <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100">
//                   <Package className="h-4 w-4 text-red-500" />
//                 </div>
//                 <p className="text-sm font-medium text-red-600">
//                   {orderError}
//                 </p>
//               </div>
//             )}
//           </div>

//           {/* ═══ RIGHT COLUMN — Order Summary ═══ */}
//           <aside className="self-start lg:sticky lg:top-20">
//             <div className="overflow-hidden rounded-2xl border border-white/60 bg-white/80 shadow-xl shadow-slate-200/50 backdrop-blur-xl">
//               {/* Header */}
//               <div className="border-b border-slate-100/80 bg-gradient-to-r from-slate-50/80 to-blue-50/30 px-6 py-4">
//                 <div className="flex items-center gap-2">
//                   <Sparkles className="h-4 w-4 text-blue-500" />
//                   <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
//                     Order Summary
//                   </h2>
//                 </div>
//               </div>

//               {/* Product Card */}
//               <div className="border-b border-slate-100/80 p-5">
//                 <div className="flex gap-4">
//                   <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border-2 border-slate-100 bg-white shadow-sm">
//                     <img
//                       src={productImage}
//                       alt={product.name}
//                       className="h-full w-full object-cover transition-transform hover:scale-105"
//                       onError={(e) => {
//                         e.currentTarget.src =
//                           "https://via.placeholder.com/600x600?text=No+Image";
//                       }}
//                     />
//                   </div>

//                   <div className="min-w-0 flex-1">
//                     <p className="truncate text-sm font-semibold text-slate-800">
//                       {productDisplayName || product.name}
//                     </p>

//                     {(selectedSize || selectedColor) && (
//                       <div className="mt-2 flex flex-wrap gap-2">
//                         {selectedSize && (
//                           <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">
//                             Size: {selectedSize}
//                           </span>
//                         )}
//                         {selectedColor && (
//                           <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">
//                             Color: {selectedColor}
//                           </span>
//                         )}
//                       </div>
//                     )}

//                     {product.description && (
//                       <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
//                         {product.description}
//                       </p>
//                     )}

//                     <div className="mt-3 flex flex-wrap items-baseline gap-2">
//                       <span className="text-lg font-bold text-slate-800">
//                         ₹{fmtMoney(pricing.selling)}
//                       </span>

//                       {pricing.mrp > pricing.selling && (
//                         <span className="text-xs text-slate-400 line-through">
//                           ₹{fmtMoney(pricing.mrp)}
//                         </span>
//                       )}

//                       {pricing.mrp > pricing.selling &&
//                         pricing.discountPct > 0 && (
//                           <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-emerald-600 ring-1 ring-emerald-200/60">
//                             {pricing.discountPct}% OFF
//                           </span>
//                         )}
//                     </div>

//                     {hasStockInfo && (
//                       <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1">
//                         <span
//                           className={`h-2 w-2 rounded-full ${
//                             isOutOfStock
//                               ? "animate-pulse bg-red-400"
//                               : "bg-emerald-400"
//                           }`}
//                         />
//                         <span
//                           className={`text-[11px] font-semibold ${
//                             isOutOfStock
//                               ? "text-red-500"
//                               : "text-emerald-600"
//                           }`}
//                         >
//                           {isOutOfStock ? "Out of Stock" : "In Stock"}
//                         </span>
//                       </div>
//                     )}
//                   </div>
//                 </div>
//               </div>

//               {/* Price Breakdown */}
//               <div className="space-y-3 border-b border-dashed border-slate-200/80 px-6 py-5">
//                 <div className="flex items-center justify-between text-sm">
//                   <span className="text-slate-500">Price</span>
//                   <span className="font-medium text-slate-700">
//                     ₹{fmtMoney(pricing.selling)}
//                   </span>
//                 </div>

//                 <div className="flex items-center justify-between text-sm">
//                   <span className="text-slate-500">Delivery</span>
//                   {pricing.shippingFee === 0 ? (
//                     <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-600">
//                       FREE
//                     </span>
//                   ) : (
//                     <span className="font-medium text-slate-700">
//                       ₹{fmtMoney(pricing.shippingFee)}
//                     </span>
//                   )}
//                 </div>

//                 {pricing.platformFee > 0 && (
//                   <div className="flex items-center justify-between text-sm">
//                     <span className="text-slate-500">Platform Fee</span>
//                     <span className="font-medium text-slate-700">
//                       ₹{fmtMoney(pricing.platformFee)}
//                     </span>
//                   </div>
//                 )}

//                 {pricing.mrp > pricing.selling && (
//                   <div className="flex items-center justify-between text-sm">
//                     <span className="text-slate-500">Discount</span>
//                     <span className="font-semibold text-emerald-600">
//                       − ₹{fmtMoney(pricing.mrp - pricing.selling)}
//                     </span>
//                   </div>
//                 )}
//               </div>

//               {/* Total */}
//               <div className="flex items-center justify-between bg-gradient-to-r from-slate-50/50 to-blue-50/30 px-6 py-4">
//                 <span className="text-sm font-bold text-slate-800">
//                   Total Amount
//                 </span>
//                 <span className="text-xl font-bold text-slate-800">
//                   ₹{fmtMoney(pricing.totalAmount)}
//                 </span>
//               </div>

//               {/* Savings */}
//               {pricing.mrp > pricing.selling && (
//                 <div className="mx-5 mb-1 mt-0 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 px-4 py-2.5">
//                   <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
//                     <Tag className="h-3.5 w-3.5" />
//                     You save ₹{fmtMoney(pricing.mrp - pricing.selling)} on
//                     this order 🎉
//                   </p>
//                 </div>
//               )}

//               {/* Payment Info */}
//               <div className="border-t border-slate-100/80 px-6 py-4">
//                 <div className="flex items-center gap-3 rounded-xl bg-slate-50/80 p-3">
//                   {paymentMethod === "COD" ? (
//                     <Wallet className="h-4 w-4 text-amber-500" />
//                   ) : (
//                     <CreditCard className="h-4 w-4 text-blue-500" />
//                   )}
//                   <div>
//                     <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
//                       Payment
//                     </p>
//                     <p className="text-sm font-semibold text-slate-700">
//                       {paymentMethod === "COD"
//                         ? "Cash on Delivery"
//                         : "Online Payment"}
//                     </p>
//                   </div>
//                 </div>
//               </div>

//               {/* CTA Button */}
//               <div className="border-t border-slate-100/80 p-5">
//                 <button
//                   type="button"
//                   disabled={placingOrder || isOutOfStock}
//                   onClick={placeOrder}
//                   className="group flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition-all hover:from-orange-600 hover:to-orange-700 hover:shadow-xl hover:shadow-orange-500/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
//                 >
//                   {placingOrder ? (
//                     <>
//                       <Loader2 className="h-4 w-4 animate-spin" />
//                       Processing…
//                     </>
//                   ) : paymentMethod === "COD" ? (
//                     <>
//                       Place Order
//                       <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
//                     </>
//                   ) : (
//                     <>
//                       Continue to Payment
//                       <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
//                     </>
//                   )}
//                 </button>

//                 {isOutOfStock && (
//                   <p className="mt-3 text-center text-xs font-medium text-red-500">
//                     This product is currently out of stock.
//                   </p>
//                 )}
//               </div>
//             </div>

//             {/* Security Badge */}
//             <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-white/50 px-4 py-3 backdrop-blur-sm">
//               <Lock className="h-3.5 w-3.5 text-slate-400" />
//               <p className="text-[11px] font-medium text-slate-400">
//                 256-bit SSL encrypted · Safe & secure checkout
//               </p>
//             </div>
//           </aside>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default BuyNow;











import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeIndianRupee,
  Loader2,
  PlusCircle,
  ShieldCheck,
  Truck,
  Wallet,
  Trash2,
  Package,
  ChevronRight,
  Tag,
  MapPin,
  CreditCard,
  CheckCircle2,
  Lock,
  RotateCcw,
  CircleDot,
  Circle,
  Star,
  Zap,
  Gift,
  ShoppingBag,
  BadgePercent,
  Clock,
  Heart,
  Info,
  ChevronDown,
  Award,
} from "lucide-react";
import { useState } from "react";
import { useBuyNowCheckout } from "../Hooks/useBuyNow";

const fmtMoney = (n: number) =>
  Number(n || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

const BuyNow = () => {
  const { productId } = useParams<{ productId: string }>();
  const [showAllOffers, setShowAllOffers] = useState(false);

  const {
    token,
    product,
    productDisplayName,
    productImage,
    selectedColor,
    selectedSize,
    isPageLoading,
    hasPageError,
    paymentMethod,
    setPaymentMethod,
    useNewAddress,
    openNewAddressForm,
    showSavedAddresses,
    savedAddresses,
    selectedAddressIndex,
    setSelectedAddressIndex,
    newAddress,
    setNewAddressField,
    saveNewAddress,
    setSaveNewAddress,
    savingAddress,
    saveAddressDraft,
    removingAddressId,
    removeSavedAddress,
    placingOrder,
    orderError,
    pricing,
    hasStockInfo,
    isOutOfStock,
    placeOrder,
    goBack,
  } = useBuyNowCheckout(productId);

  const discountAmount = Math.max(
    0,
    (pricing?.mrp || 0) - (pricing?.selling || 0)
  );
  const hasDiscount = discountAmount > 0;
  const discountPct = pricing?.discountPct || 0;

  if (!token) return null;

  /* ───── Loading ───── */
  if (isPageLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-10 shadow-lg">
          <div className="relative">
            <div className="h-14 w-14 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          </div>
          <div className="text-center">
            <p className="text-base font-semibold text-gray-800">
              Loading checkout...
            </p>
            <p className="mt-1 text-sm text-gray-400">
              Please wait while we prepare your order
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* ───── Error ───── */
  if (hasPageError || !product) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-10 text-center shadow-xl">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-red-50">
            <Package className="h-10 w-10 text-red-400" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">
            Product Not Found
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Sorry, we couldn't load this product. It may have been removed or
            the link is incorrect.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              to="/shop"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-blue-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Continue Shopping
            </Link>
            <button
              type="button"
              onClick={goBack}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ───── Main ───── */
  return (
    <div className="min-h-screen bg-gray-100">
      {/* ── Top Bar ── */}
      <div className="sticky top-0 z-30 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={goBack}
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 transition hover:text-blue-600"
            >
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
              <span className="hidden sm:inline">Back</span>
            </button>

            <div className="hidden h-6 w-px bg-gray-200 sm:block" />

            <h1 className="text-base font-bold text-gray-900 sm:text-lg">
              <ShoppingBag className="mr-2 inline-block h-5 w-5 text-blue-600" />
              Checkout
            </h1>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5">
            <Lock className="h-3.5 w-3.5 text-green-600" />
            <span className="text-xs font-semibold text-green-700">
              100% Secure
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="border-t border-gray-100 bg-gray-50/80">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-0 px-4 py-2.5 sm:px-6">
            {[
              { label: "Delivery Address", done: true },
              { label: "Payment", active: true },
              { label: "Place Order", active: false },
            ].map((step, i, arr) => (
              <div key={step.label} className="flex items-center">
                <div className="flex items-center gap-1.5">
                  <div
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                      step.done
                        ? "bg-blue-600 text-white"
                        : step.active
                        ? "bg-blue-600 text-white"
                        : "border-2 border-gray-300 bg-white text-gray-400"
                    }`}
                  >
                    {step.done ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      i + 1
                    )}
                  </div>
                  <span
                    className={`hidden text-xs font-semibold sm:inline ${
                      step.done || step.active
                        ? "text-blue-600"
                        : "text-gray-400"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {i < arr.length - 1 && (
                  <div
                    className={`mx-2 h-0.5 w-6 sm:mx-3 sm:w-12 ${
                      step.done || step.active
                        ? "bg-blue-600"
                        : "bg-gray-300"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6">
        <div className="grid gap-5 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_400px]">
          {/* ═══ LEFT COLUMN ═══ */}
          <div className="space-y-4">
            {/* ── Section 1: Delivery Address ── */}
            <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white">
                    1
                  </span>
                  <h2 className="text-sm font-bold uppercase tracking-wide text-gray-800">
                    Delivery Address
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={
                    useNewAddress && savedAddresses.length > 0
                      ? showSavedAddresses
                      : openNewAddressForm
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  {useNewAddress && savedAddresses.length > 0
                    ? "Use Saved"
                    : "Add New"}
                </button>
              </div>

              <div className="p-5">
                {/* Saved addresses */}
                {!useNewAddress && savedAddresses.length > 0 && (
                  <div className="space-y-3">
                    {savedAddresses.map((addr, index) => {
                      const active = selectedAddressIndex === index;
                      return (
                        <div
                          key={addr._id}
                          onClick={() => setSelectedAddressIndex(index)}
                          className={`group cursor-pointer rounded-lg border-2 p-4 transition-all ${
                            active
                              ? "border-blue-500 bg-blue-50/40 shadow-sm"
                              : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 shrink-0">
                              {active ? (
                                <CircleDot className="h-5 w-5 text-blue-600" />
                              ) : (
                                <Circle className="h-5 w-5 text-gray-300 transition group-hover:text-gray-400" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-bold text-gray-900">
                                  {addr.label}
                                </p>
                                {addr.isDefault && (
                                  <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                                    Default
                                  </span>
                                )}
                              </div>

                              <p className="mt-1 text-sm leading-relaxed text-gray-600">
                                {addr.address}
                              </p>

                              <div className="mt-2 flex flex-wrap items-center gap-3">
                                <span className="text-xs font-medium text-gray-500">
                                  📞 {addr.contactNumber || "No contact"}
                                </span>
                                {addr.alternateContactNumber && (
                                  <span className="text-xs text-gray-400">
                                    | Alt: {addr.alternateContactNumber}
                                  </span>
                                )}
                              </div>

                              {active && (
                                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1">
                                  <Truck className="h-3.5 w-3.5 text-green-600" />
                                  <span className="text-xs font-semibold text-green-700">
                                    Deliver to this address
                                  </span>
                                </div>
                              )}
                            </div>

                            {addr.isRemovable && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeSavedAddress(addr._id, addr.isDefault);
                                }}
                                disabled={removingAddressId === addr._id}
                                className="shrink-0 rounded-lg p-2 text-gray-300 transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                                title="Remove"
                              >
                                {removingAddressId === addr._id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* New address form */}
                {useNewAddress && (
                  <div className="space-y-4 rounded-lg border-2 border-dashed border-blue-200 bg-blue-50/20 p-5">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-blue-600" />
                      <h3 className="text-sm font-bold text-gray-800">
                        Add New Address
                      </h3>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                        Full Address <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        value={newAddress.address}
                        onChange={(e) =>
                          setNewAddressField("address", e.target.value)
                        }
                        rows={3}
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        placeholder="House no, Street, Area, City, State, Pincode"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                          Contact Number{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="tel"
                          value={newAddress.contactNumber}
                          onChange={(e) =>
                            setNewAddressField(
                              "contactNumber",
                              e.target.value
                            )
                          }
                          className="h-11 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                          placeholder="10-digit mobile number"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                          Alternate Contact
                        </label>
                        <input
                          type="tel"
                          value={newAddress.alternateContactNumber}
                          onChange={(e) =>
                            setNewAddressField(
                              "alternateContactNumber",
                              e.target.value
                            )
                          }
                          className="h-11 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                          placeholder="Optional"
                        />
                      </div>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg bg-white px-4 py-3 text-sm text-gray-600 shadow-sm transition hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={saveNewAddress}
                        onChange={(e) => setSaveNewAddress(e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      Save this address for future orders
                    </label>

                    <div className="flex flex-wrap gap-3 border-t border-blue-100 pt-4">
                      <button
                        type="button"
                        onClick={() => void saveAddressDraft()}
                        disabled={savingAddress}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {savingAddress ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          "Save & Deliver Here"
                        )}
                      </button>

                      {savedAddresses.length > 0 && (
                        <button
                          type="button"
                          onClick={showSavedAddresses}
                          className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {!useNewAddress && savedAddresses.length === 0 && (
                  <div className="rounded-lg border-2 border-dashed border-gray-200 bg-gray-50 px-6 py-12 text-center">
                    <MapPin className="mx-auto mb-3 h-10 w-10 text-gray-300" />
                    <p className="text-sm font-semibold text-gray-600">
                      No saved addresses found
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Add a delivery address to continue with your order
                    </p>
                    <button
                      type="button"
                      onClick={openNewAddressForm}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                      <PlusCircle className="h-4 w-4" />
                      Add New Address
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* ── Section 2: Payment Method ── */}
            <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-3.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white">
                  2
                </span>
                <h2 className="text-sm font-bold uppercase tracking-wide text-gray-800">
                  Payment Method
                </h2>
              </div>

              <div className="p-5">
                <div className="space-y-3">
                  {/* COD */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("COD")}
                    className={`flex w-full items-center gap-4 rounded-lg border-2 p-4 text-left transition-all ${
                      paymentMethod === "COD"
                        ? "border-blue-500 bg-blue-50/40 shadow-sm"
                        : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm"
                    }`}
                  >
                    <div className="shrink-0">
                      {paymentMethod === "COD" ? (
                        <CircleDot className="h-5 w-5 text-blue-600" />
                      ) : (
                        <Circle className="h-5 w-5 text-gray-300" />
                      )}
                    </div>

                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                        paymentMethod === "COD"
                          ? "bg-amber-500 shadow-md"
                          : "bg-amber-50"
                      }`}
                    >
                      <Wallet
                        className={`h-5 w-5 ${
                          paymentMethod === "COD"
                            ? "text-white"
                            : "text-amber-600"
                        }`}
                      />
                    </div>

                    <div className="flex-1">
                      <p className="text-sm font-bold text-gray-900">
                        Cash on Delivery
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Pay when your order arrives at your doorstep
                      </p>
                    </div>

                    {paymentMethod === "COD" && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
                    )}
                  </button>

                  {/* Online */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("ONLINE")}
                    className={`flex w-full items-center gap-4 rounded-lg border-2 p-4 text-left transition-all ${
                      paymentMethod === "ONLINE"
                        ? "border-blue-500 bg-blue-50/40 shadow-sm"
                        : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm"
                    }`}
                  >
                    <div className="shrink-0">
                      {paymentMethod === "ONLINE" ? (
                        <CircleDot className="h-5 w-5 text-blue-600" />
                      ) : (
                        <Circle className="h-5 w-5 text-gray-300" />
                      )}
                    </div>

                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                        paymentMethod === "ONLINE"
                          ? "bg-blue-600 shadow-md"
                          : "bg-blue-50"
                      }`}
                    >
                      <BadgeIndianRupee
                        className={`h-5 w-5 ${
                          paymentMethod === "ONLINE"
                            ? "text-white"
                            : "text-blue-600"
                        }`}
                      />
                    </div>

                    <div className="flex-1">
                      <p className="text-sm font-bold text-gray-900">
                        Pay Online
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        UPI · Credit/Debit Cards · Net Banking · Wallets
                      </p>
                    </div>

                    {paymentMethod === "ONLINE" && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
                    )}
                  </button>
                </div>

                {/* Payment info badges */}
                <div className="mt-4 flex flex-wrap gap-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1">
                    <ShieldCheck className="h-3 w-3 text-green-600" />
                    <span className="text-[10px] font-semibold text-gray-600">
                      Secure Payment
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1">
                    <Lock className="h-3 w-3 text-blue-600" />
                    <span className="text-[10px] font-semibold text-gray-600">
                      256-bit SSL
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* ── Available Offers ── */}
            <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-3.5">
                <Tag className="h-4 w-4 text-green-600" />
                <h2 className="text-sm font-bold text-gray-800">
                  Available Offers
                </h2>
              </div>

              <div className="p-5">
                <div className="space-y-3">
                  {[
                    {
                      icon: <BadgePercent className="h-4 w-4 text-green-600" />,
                      text: "10% Instant Discount on HDFC Bank Credit Cards on a min spend of ₹3,000. TCA",
                    },
                    {
                      icon: <Gift className="h-4 w-4 text-blue-600" />,
                      text: "Flat ₹50 off on first order above ₹500. Use code FIRST50",
                    },
                    {
                      icon: <Zap className="h-4 w-4 text-orange-500" />,
                      text: "5% Cashback on purchases with UPI payments. Max cashback ₹100",
                    },
                    ...(showAllOffers
                      ? [
                          {
                            icon: (
                              <Award className="h-4 w-4 text-purple-600" />
                            ),
                            text: "Get extra 15% off on orders above ₹2,000 with Kotak Cards",
                          },
                          {
                            icon: (
                              <Star className="h-4 w-4 text-amber-500" />
                            ),
                            text: "Free delivery on all prepaid orders above ₹499",
                          },
                        ]
                      : []),
                  ].map((offer, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50/50 p-3"
                    >
                      <div className="mt-0.5 shrink-0">{offer.icon}</div>
                      <p className="text-xs leading-relaxed text-gray-600">
                        {offer.text}
                      </p>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowAllOffers(!showAllOffers)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-600 transition hover:text-blue-700"
                >
                  {showAllOffers ? "Show Less" : "View All Offers"}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      showAllOffers ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>
            </section>

            {/* ── Trust Strip ── */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                {
                  icon: <ShieldCheck className="h-5 w-5 text-green-600" />,
                  title: "Safe Payment",
                  desc: "100% Secure",
                },
                {
                  icon: <Truck className="h-5 w-5 text-blue-600" />,
                  title: "Fast Delivery",
                  desc: "2-5 Days",
                },
                {
                  icon: <RotateCcw className="h-5 w-5 text-orange-500" />,
                  title: "Easy Return",
                  desc: "7-Day Policy",
                },
                {
                  icon: <Heart className="h-5 w-5 text-red-500" />,
                  title: "Top Quality",
                  desc: "Guaranteed",
                },
              ].map((badge) => (
                <div
                  key={badge.title}
                  className="flex flex-col items-center gap-2 rounded-lg border border-gray-200 bg-white p-4 text-center shadow-sm"
                >
                  {badge.icon}
                  <div>
                    <p className="text-xs font-bold text-gray-800">
                      {badge.title}
                    </p>
                    <p className="text-[10px] text-gray-400">{badge.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* ── Error ── */}
            {orderError && (
              <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-5 py-4">
                <Info className="h-5 w-5 shrink-0 text-red-500" />
                <p className="text-sm font-medium text-red-700">
                  {orderError}
                </p>
              </div>
            )}
          </div>

          {/* ═══ RIGHT COLUMN — Order Summary ═══ */}
          <aside className="self-start lg:sticky lg:top-36">
            <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
              {/* Header */}
              <div className="border-b border-gray-100 bg-gray-50 px-5 py-3.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Order Summary
                </h2>
              </div>

              {/* Product Card */}
              <div className="border-b border-gray-100 p-5">
                <div className="flex gap-4">
                  <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                    <img
                      src={productImage}
                      alt={product.name}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src =
                          "https://via.placeholder.com/600x600?text=No+Image";
                      }}
                    />
                    {hasDiscount && (
                      <div className="absolute left-0 top-0 rounded-br-lg bg-red-500 px-1.5 py-0.5">
                        <span className="text-[9px] font-bold text-white">
                          {discountPct}% OFF
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug text-gray-900">
                      {productDisplayName || product.name}
                    </p>

                    {(selectedSize || selectedColor) && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {selectedSize && (
                          <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                            Size: {selectedSize}
                          </span>
                        )}
                        {selectedColor && (
                          <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                            Color: {selectedColor}
                          </span>
                        )}
                      </div>
                    )}

                    <p className="mt-1 text-xs text-gray-400">Qty: 1</p>

                    {/* Price Block — MRP first, then Selling Price */}
                    <div className="mt-3 space-y-1">
                      {/* MRP */}
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400">MRP:</span>
                        <span
                          className={`text-sm ${
                            hasDiscount
                              ? "text-gray-400 line-through"
                              : "font-bold text-gray-900"
                          }`}
                        >
                          ₹{fmtMoney(pricing.mrp)}
                        </span>
                      </div>

                      {/* Selling Price */}
                      {hasDiscount && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-400">Price:</span>
                          <span className="text-lg font-bold text-gray-900">
                            ₹{fmtMoney(pricing.selling)}
                          </span>
                          <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-bold text-green-700">
                            {discountPct}% OFF
                          </span>
                        </div>
                      )}

                      {!hasDiscount && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-400">Price:</span>
                          <span className="text-lg font-bold text-gray-900">
                            ₹{fmtMoney(pricing.selling)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Stock */}
                    {hasStockInfo && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isOutOfStock
                              ? "animate-pulse bg-red-400"
                              : "bg-green-500"
                          }`}
                        />
                        <span
                          className={`text-[11px] font-semibold ${
                            isOutOfStock ? "text-red-500" : "text-green-600"
                          }`}
                        >
                          {isOutOfStock ? "Out of Stock" : "In Stock"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Estimated Delivery */}
              <div className="border-b border-gray-100 px-5 py-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-green-600" />
                  <p className="text-xs text-gray-600">
                    <span className="font-semibold text-green-700">
                      Estimated Delivery:
                    </span>{" "}
                    6-7 working Days
                  </p>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2.5 border-b border-gray-100 px-5 py-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Price Details
                </h3>

                {/* MRP */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">
                    MRP <span className="text-xs text-gray-400">(1 item)</span>
                  </span>
                  <span className="font-medium text-gray-800">
                    ₹{fmtMoney(pricing.mrp)}
                  </span>
                </div>

                {/* Discount */}
                {hasDiscount && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-green-600">Product Discount</span>
                    <span className="font-semibold text-green-600">
                      − ₹{fmtMoney(discountAmount)}
                    </span>
                  </div>
                )}

                {/* Delivery */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Delivery Charges</span>
                  {pricing.shippingFee === 0 ? (
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-bold text-green-700">
                        FREE
                      </span>
                    </div>
                  ) : (
                    <span className="font-medium text-gray-800">
                      ₹{fmtMoney(pricing.shippingFee)}
                    </span>
                  )}
                </div>

                {/* Platform Fee */}
                {pricing.platformFee > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Platform Fee</span>
                    <span className="font-medium text-gray-800">
                      ₹{fmtMoney(pricing.platformFee)}
                    </span>
                  </div>
                )}
              </div>

              {/* Total */}
              <div className="flex items-center justify-between bg-gray-50 px-5 py-3.5">
                <span className="text-sm font-bold text-gray-900">
                  Total Amount
                </span>
                <span className="text-lg font-extrabold text-gray-900">
                  ₹{fmtMoney(pricing.totalAmount)}
                </span>
              </div>

              {/* Savings Badge */}
              {hasDiscount && (
                <div className="mx-4 my-2 rounded-lg bg-green-50 px-4 py-2.5">
                  <p className="flex items-center gap-2 text-xs font-bold text-green-700">
                    <Tag className="h-3.5 w-3.5" />
                    You will save ₹{fmtMoney(discountAmount)} on this order
                  </p>
                </div>
              )}

              {/* Payment Method Display */}
              <div className="border-t border-gray-100 px-5 py-3.5">
                <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3">
                  {paymentMethod === "COD" ? (
                    <Wallet className="h-4 w-4 text-amber-500" />
                  ) : (
                    <CreditCard className="h-4 w-4 text-blue-600" />
                  )}
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Payment
                    </p>
                    <p className="text-sm font-semibold text-gray-800">
                      {paymentMethod === "COD"
                        ? "Cash on Delivery"
                        : "Online Payment"}
                    </p>
                  </div>
                </div>
              </div>

              {/* CTA Button */}
              <div className="p-4">
                <button
                  type="button"
                  disabled={placingOrder || isOutOfStock}
                  onClick={placeOrder}
                  className="group flex w-full items-center justify-center gap-2.5 rounded-lg bg-amber-400 px-6 py-3.5 text-sm font-bold text-gray-900 shadow-md transition-all hover:bg-amber-500 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                >
                  {placingOrder ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Placing Order…
                    </>
                  ) : isOutOfStock ? (
                    "Out of Stock"
                  ) : paymentMethod === "COD" ? (
                    <>
                      Place Order · ₹{fmtMoney(pricing.totalAmount)}
                      <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </>
                  ) : (
                    <>
                      Continue to Payment · ₹{fmtMoney(pricing.totalAmount)}
                      <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>

                {isOutOfStock && (
                  <p className="mt-3 text-center text-xs font-medium text-red-500">
                    This product is currently out of stock
                  </p>
                )}

                <p className="mt-3 text-center text-[10px] text-gray-400">
                  By placing your order, you agree to our{" "}
                  <Link
                    to="/terms"
                    className="text-blue-600 underline hover:text-blue-700"
                  >
                    Terms of Use
                  </Link>{" "}
                  &{" "}
                  <Link
                    to="/privacy"
                    className="text-blue-600 underline hover:text-blue-700"
                  >
                    Privacy Policy
                  </Link>
                </p>
              </div>
            </div>

            {/* Security badges below card */}
            <div className="mt-3 flex items-center justify-center gap-4 rounded-lg bg-white/80 px-4 py-3 shadow-sm">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gray-400" />
                <span className="text-[10px] font-medium text-gray-400">
                  Safe & Secure
                </span>
              </div>
              <div className="h-3 w-px bg-gray-200" />
              <div className="flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-gray-400" />
                <span className="text-[10px] font-medium text-gray-400">
                  SSL Encrypted
                </span>
              </div>
              <div className="h-3 w-px bg-gray-200" />
              <div className="flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5 text-gray-400" />
                <span className="text-[10px] font-medium text-gray-400">
                  Easy Returns
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default BuyNow;