// import { Link, useNavigate } from "react-router-dom";
// import { useEffect, useMemo, useRef, useState } from "react";
// import { useAppDispatch, useAppSelector } from "../Hooks/Hook";
// import { decreaseQty, increaseQty, removeFromCart } from "../Hooks/CartPage";
// import {
//   useGetProductsQuery,
//   useGetStorefrontSettingsQuery,
// } from "../Hooks/ShopPage";
// import { usePurchase } from "../Hooks/usePurchase";
// import {
//   formatDeliveryThreshold,
//   getDeliveryCharge,
//   normalizeStorefrontSettings,
// } from "../utils/storefront";

// /* ───────────────── helpers ───────────────── */
// const formatINR = (value: number) =>
//   new Intl.NumberFormat("en-IN", {
//     style: "currency",
//     currency: "INR",
//     maximumFractionDigits: 0,
//   }).format(value);

// const toNumber = (v: unknown) => {
//   const n = typeof v === "number" ? v : Number(v);
//   return Number.isFinite(n) ? n : 0;
// };

// /* ───────────────── types ───────────────── */
// type CartItem = {
//   _id: string;
//   productId?: string;
//   name: string;
//   price: number;
//   qty: number;
//   image?: string;
// };

// type ProductUI = {
//   _id: string;
//   name: string;
//   price: number | string;
//   actualPrice?: number | string;
//   mrp?: number | string;
//   discount?: number | string;
//   image?: string;
// };

// const PLACEHOLDER_IMG = "https://via.placeholder.com/200?text=No+Image";

// const getMrpAndSelling = (p: ProductUI) => {
//   const hasMrp =
//     p.mrp !== undefined && p.mrp !== null && String(p.mrp).trim() !== "";
//   const mrp = hasMrp ? toNumber(p.mrp) : toNumber(p.price);
//   const selling = hasMrp
//     ? toNumber(p.price)
//     : toNumber(p.actualPrice ?? p.price);
//   return { mrp, selling };
// };

// const clamp = (n: number, min: number, max: number) =>
//   Math.min(max, Math.max(min, n));

// const getDiscountPct = (
//   p: ProductUI,
//   mrp: number,
//   selling: number
// ) => {
//   if (
//     p.discount !== undefined &&
//     p.discount !== null &&
//     String(p.discount).trim() !== ""
//   ) {
//     const d = toNumber(p.discount);
//     if (Number.isFinite(d)) return clamp(Math.round(d), 0, 100);
//   }
//   if (mrp > 0 && selling <= mrp)
//     return clamp(Math.round(((mrp - selling) / mrp) * 100), 0, 100);
//   return 0;
// };

// /* ═══════════════════ MAIN COMPONENT ═══════════════════ */
// const Cart = () => {
//   const dispatch = useAppDispatch();
//   const navigate = useNavigate();
//   const items = useAppSelector((s) => s.cart.items) as CartItem[];
//   const { isLoggedIn, isBuying, buySingleProduct } = usePurchase();

//   const [removingId, setRemovingId] = useState<string | null>(null);
//   const [orderingItemId, setOrderingItemId] = useState<string | null>(null);
//   const removeTimerRef = useRef<number | null>(null);

//   const { data: allProducts = [] } = useGetProductsQuery() as {
//     data?: ProductUI[];
//   };
//   const { data: storefrontSettingsData } = useGetStorefrontSettingsQuery();
//   const storefrontSettings = normalizeStorefrontSettings(storefrontSettingsData);

//   useEffect(() => {
//     return () => {
//       if (removeTimerRef.current) window.clearTimeout(removeTimerRef.current);
//     };
//   }, []);

//   const viewItems = useMemo(() => {
//     return items.map((ci) => {
//       const db = allProducts.find(
//         (p) => p._id === (ci.productId || ci._id)
//       );
//       const selling = toNumber(ci.price);
//       const mrp = db ? getMrpAndSelling(db).mrp : selling;
//       const showCut = mrp > selling;
//       const savePerUnit = showCut ? Math.max(0, mrp - selling) : 0;
//       const discountPct = db ? getDiscountPct(db, mrp, selling) : 0;

//       return {
//         ...ci,
//         image: ci.image || db?.image || PLACEHOLDER_IMG,
//         mrp,
//         selling,
//         showCut,
//         discountPct,
//         savePerUnit,
//         lineTotal: selling * ci.qty,
//         lineSave: savePerUnit * ci.qty,
//         lineMrpTotal: mrp * ci.qty,
//       };
//     });
//   }, [items, allProducts]);

//   const summary = useMemo(() => {
//     const uniqueItems = viewItems.length;
//     const totalQty = viewItems.reduce((sum, i) => sum + i.qty, 0);
//     const subtotal = viewItems.reduce((sum, i) => sum + i.lineTotal, 0);
//     const mrpTotal = viewItems.reduce(
//       (sum, i) => sum + i.lineMrpTotal,
//       0
//     );
//     const discountTotal = viewItems.reduce(
//       (sum, i) => sum + i.lineSave,
//       0
//     );
//     return { uniqueItems, totalQty, subtotal, mrpTotal, discountTotal };
//   }, [viewItems]);

//   const shipping = getDeliveryCharge(summary.subtotal, storefrontSettings);
//   const total = summary.subtotal + shipping;
//   const freeDeliveryThresholdLabel = formatDeliveryThreshold(storefrontSettings);
//   const remainingForFreeDelivery = Math.max(
//     storefrontSettings.freeDeliveryThreshold - summary.subtotal,
//     0
//   );

//   const handleRemove = (id: string) => {
//     setRemovingId(id);
//     if (removeTimerRef.current) window.clearTimeout(removeTimerRef.current);
//     removeTimerRef.current = window.setTimeout(() => {
//       dispatch(removeFromCart(id));
//       setRemovingId(null);
//     }, 280);
//   };

//   const handleCheckout = () => {
//     const firstItem = items[0];
//     if (!firstItem) return;
//     const productId = firstItem.productId || firstItem._id;
//     navigate(`/checkout/buy-now/${productId}`, {
//       state: { from: "/cart" },
//     });
//   };

//   const handleSingleItemOrder = async (
//     item: (typeof viewItems)[number]
//   ) => {
//     setOrderingItemId(item._id);
//     const didBuy = await buySingleProduct({
//       productId: item.productId || item._id,
//       name: item.name,
//       qty: item.qty,
//       image: item.image,
//       shipping: getDeliveryCharge(item.lineTotal, storefrontSettings),
//       onSuccess: () => dispatch(removeFromCart(item._id)),
//     });
//     if (!didBuy) setOrderingItemId(null);
//   };

//   return (
//     <div className="min-h-screen w-full bg-[#EAEDED]">
//       {/* ─── Amazon-style top accent bar ─── */}
//       <div className="h-1 w-full bg-gradient-to-r from-[#FF9900] via-[#FFA41C] to-[#FFD814]" />
//       {/* ─── Main content ─── */}
//       <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
//         {/* Page title */}
//         <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
//           <div>
//             <h1 className="text-2xl font-extrabold text-[#0F1111] sm:text-[28px]">
//               Shopping Cart
//             </h1>
//             {items.length > 0 && (
//               <p className="mt-0.5 text-sm text-[#565959]">
//                 {summary.totalQty} item{summary.totalQty !== 1 && "s"} in your
//                 cart
//               </p>
//             )}
//           </div>

//           {items.length > 0 && (
//             <Link
//               to="/shop"
//               className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#007185] transition-colors hover:text-[#C7511F] hover:underline"
//             >
//               <svg
//                 className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
//                 fill="none"
//                 viewBox="0 0 24 24"
//                 strokeWidth={2}
//                 stroke="currentColor"
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
//                 />
//               </svg>
//               Continue Shopping
//             </Link>
//           )}
//         </div>

//         {/* ─── Empty state ─── */}
//         {items.length === 0 ? (
//           <div className="rounded-lg border border-gray-200 bg-white p-8 text-center shadow-sm sm:p-16">
//             {/* Cart icon */}
//             <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#F7F8FA]">
//               <svg
//                 className="h-10 w-10 text-[#565959]"
//                 fill="none"
//                 viewBox="0 0 24 24"
//                 strokeWidth={1.5}
//                 stroke="currentColor"
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
//                 />
//               </svg>
//             </div>

//             <h2 className="text-xl font-extrabold text-[#0F1111]">
//               Your Amazon-style cart is empty
//             </h2>
//             <p className="mx-auto mt-2 max-w-md text-sm text-[#565959]">
//               Your shopping cart is waiting. Give it purpose — fill it with
//               groceries, clothing, household supplies, electronics, and more.
//             </p>

//             <Link
//               to="/shop"
//               className="mt-6 inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#FFD814] to-[#FF9900] px-8 py-3 text-sm font-bold text-[#0F1111] shadow-sm transition-all hover:from-[#F7CA00] hover:to-[#F08804] hover:shadow-md active:scale-[0.98]"
//             >
//               <svg
//                 className="h-4 w-4"
//                 fill="none"
//                 viewBox="0 0 24 24"
//                 strokeWidth={2}
//                 stroke="currentColor"
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
//                 />
//               </svg>
//               Explore Products
//             </Link>

//             {/* Trust strip */}
//             <div className="mt-8 flex flex-wrap items-center justify-center gap-6 border-t border-gray-100 pt-6 text-xs text-[#565959]">
//               {[
//                 { label: "Secure Checkout", icon: "🔒" },
//                 {
//                   label: `Free delivery from ₹${freeDeliveryThresholdLabel}`,
//                   icon: "🚚",
//                 },
//                 { label: "Easy Returns", icon: "↩️" },
//               ].map((t) => (
//                 <span key={t.label} className="flex items-center gap-1.5">
//                   <span>{t.icon}</span>
//                   {t.label}
//                 </span>
//               ))}
//             </div>
//           </div>
//         ) : (
//           <div className="grid gap-5 lg:grid-cols-[1fr_340px] lg:gap-6">
//             {/* ─── Left: Cart items ─── */}
//             <div className="space-y-0 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
//               {/* Cart header row */}
//               <div className="hidden border-b border-gray-200 bg-[#F7F8FA] px-5 py-3 sm:flex sm:items-center sm:justify-between">
//                 <span className="text-xs font-bold uppercase tracking-wider text-[#565959]">
//                   Product
//                 </span>
//                 <div className="flex gap-16 text-xs font-bold uppercase tracking-wider text-[#565959]">
//                   <span className="w-20 text-center">Quantity</span>
//                   <span className="w-24 text-right">Subtotal</span>
//                 </div>
//               </div>

//               {viewItems.map((item, index) => (
//                 <div
//                   key={item._id}
//                   className={`relative border-b border-gray-100 px-4 py-5 transition-all duration-300 last:border-b-0 sm:px-5 ${
//                     removingId === item._id
//                       ? "max-h-0 scale-95 overflow-hidden opacity-0"
//                       : "max-h-[600px] scale-100 opacity-100"
//                   }`}
//                   style={{ animationDelay: `${index * 30}ms` }}
//                 >
//                   <div className="flex flex-col gap-4 sm:flex-row sm:gap-5">
//                     {/* Image */}
//                     <Link
//                       to={`/product/${item.productId || item._id}`}
//                       className="group relative self-center sm:self-start"
//                     >
//                       <div className="h-[120px] w-[120px] overflow-hidden rounded-lg border border-gray-200 bg-[#F7F8FA] transition-shadow group-hover:shadow-md sm:h-[140px] sm:w-[140px]">
//                         <img
//                           src={item.image}
//                           alt={item.name}
//                           className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
//                           onError={(e) => {
//                             (e.currentTarget as HTMLImageElement).src =
//                               PLACEHOLDER_IMG;
//                           }}
//                         />
//                       </div>
//                     </Link>

//                     {/* Details */}
//                     <div className="min-w-0 flex-1">
//                       {/* Name */}
//                       <Link
//                         to={`/product/${item.productId || item._id}`}
//                         className="text-[15px] font-bold leading-snug text-[#007185] transition-colors hover:text-[#C7511F] hover:underline sm:text-base"
//                       >
//                         {item.name}
//                       </Link>

//                       {/* In stock badge */}
//                       <p className="mt-1.5 text-xs font-semibold text-[#067D62]">
//                         In Stock
//                       </p>

//                       {/* Price row */}
//                       <div className="mt-2 flex flex-wrap items-baseline gap-2">
//                         <span className="text-lg font-extrabold text-[#0F1111]">
//                           {formatINR(item.selling)}
//                         </span>

//                         {item.showCut && (
//                           <span className="text-sm text-[#565959] line-through">
//                             M.R.P: {formatINR(item.mrp)}
//                           </span>
//                         )}

//                         {item.showCut && item.discountPct > 0 && (
//                           <span className="rounded-[4px] bg-[#CC0C39] px-2 py-0.5 text-xs font-bold text-white">
//                             {item.discountPct}% off
//                           </span>
//                         )}
//                       </div>

//                       {/* Savings */}
//                       {item.showCut && item.savePerUnit > 0 && (
//                         <p className="mt-1 text-xs text-[#565959]">
//                           You save{" "}
//                           <span className="font-bold text-[#CC0C39]">
//                             {formatINR(item.lineSave)}
//                           </span>{" "}
//                           ({item.discountPct}%)
//                         </p>
//                       )}

//                       {/* Controls row */}
//                       <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
//                         {/* Quantity selector — Amazon style */}
//                         <div className="inline-flex items-center overflow-hidden rounded-lg border border-[#D5D9D9] bg-[#F0F2F2] shadow-sm">
//                           <button
//                             type="button"
//                             onClick={() => {
//                               if (item.qty <= 1) {
//                                 handleRemove(item._id);
//                               } else {
//                                 dispatch(decreaseQty(item._id));
//                               }
//                             }}
//                             className="flex h-9 w-9 items-center justify-center border-r border-[#D5D9D9] text-[#0F1111] transition-colors hover:bg-[#E3E6E6] active:bg-[#D5D9D9]"
//                             title={
//                               item.qty <= 1
//                                 ? "Remove item"
//                                 : "Decrease quantity"
//                             }
//                           >
//                             {item.qty <= 1 ? (
//                               <svg
//                                 className="h-4 w-4 text-[#565959]"
//                                 fill="none"
//                                 viewBox="0 0 24 24"
//                                 strokeWidth={2}
//                                 stroke="currentColor"
//                               >
//                                 <path
//                                   strokeLinecap="round"
//                                   strokeLinejoin="round"
//                                   d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
//                                 />
//                               </svg>
//                             ) : (
//                               <svg
//                                 className="h-4 w-4"
//                                 fill="none"
//                                 viewBox="0 0 24 24"
//                                 strokeWidth={2.5}
//                                 stroke="currentColor"
//                               >
//                                 <path
//                                   strokeLinecap="round"
//                                   strokeLinejoin="round"
//                                   d="M5 12h14"
//                                 />
//                               </svg>
//                             )}
//                           </button>

//                           <span className="flex h-9 w-12 items-center justify-center border-r border-[#D5D9D9] bg-white text-sm font-bold text-[#0F1111]">
//                             {item.qty}
//                           </span>

//                           <button
//                             type="button"
//                             onClick={() => dispatch(increaseQty(item._id))}
//                             className="flex h-9 w-9 items-center justify-center text-[#0F1111] transition-colors hover:bg-[#E3E6E6] active:bg-[#D5D9D9]"
//                             title="Increase quantity"
//                           >
//                             <svg
//                               className="h-4 w-4"
//                               fill="none"
//                               viewBox="0 0 24 24"
//                               strokeWidth={2.5}
//                               stroke="currentColor"
//                             >
//                               <path
//                                 strokeLinecap="round"
//                                 strokeLinejoin="round"
//                                 d="M12 4.5v15m7.5-7.5h-15"
//                               />
//                             </svg>
//                           </button>
//                         </div>

//                         <span className="text-[#D5D9D9]">|</span>

//                         {/* Delete */}
//                         <button
//                           type="button"
//                           onClick={() => handleRemove(item._id)}
//                           className="text-sm font-medium text-[#007185] transition-colors hover:text-[#C7511F] hover:underline"
//                         >
//                           Delete
//                         </button>

//                         <span className="text-[#D5D9D9]">|</span>

//                         {/* Save for later / Order */}
//                         {isLoggedIn && (
//                           <button
//                             type="button"
//                             onClick={() => void handleSingleItemOrder(item)}
//                             disabled={isBuying}
//                             className="text-sm font-medium text-[#007185] transition-colors hover:text-[#C7511F] hover:underline disabled:cursor-not-allowed disabled:text-gray-400"
//                           >
//                             {isBuying && orderingItemId === item._id
//                               ? "Ordering…"
//                               : "Buy this item only"}
//                           </button>
//                         )}
//                       </div>
//                     </div>

//                     {/* Right — Line total (visible on desktop) */}
//                     <div className="hidden shrink-0 text-right sm:block">
//                       <p className="text-lg font-extrabold text-[#0F1111]">
//                         {formatINR(item.lineTotal)}
//                       </p>
//                       {item.qty > 1 && (
//                         <p className="mt-0.5 text-xs text-[#565959]">
//                           {formatINR(item.selling)} each
//                         </p>
//                       )}
//                     </div>
//                   </div>

//                   {/* Mobile line total */}
//                   <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 sm:hidden">
//                     <span className="text-sm text-[#565959]">Item total</span>
//                     <span className="text-base font-extrabold text-[#0F1111]">
//                       {formatINR(item.lineTotal)}
//                     </span>
//                   </div>
//                 </div>
//               ))}

//               {/* Cart bottom row */}
//               <div className="flex items-center justify-between bg-[#F7F8FA] px-5 py-4">
//                 <div className="flex items-center gap-2 text-xs text-[#565959]">
//                   <svg
//                     className="h-4 w-4 text-[#067D62]"
//                     fill="none"
//                     viewBox="0 0 24 24"
//                     strokeWidth={2}
//                     stroke="currentColor"
//                   >
//                     <path
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                       d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
//                     />
//                   </svg>
//                   <span>
//                     {shipping === 0 ? (
//                       <>
//                         Your order qualifies for{" "}
//                         <strong className="text-[#067D62]">FREE Delivery</strong>.
//                       </>
//                     ) : (
//                       <>
//                         Add {formatINR(remainingForFreeDelivery)} more to unlock{" "}
//                         <strong className="text-[#067D62]">FREE Delivery</strong>{" "}
//                         above ₹{freeDeliveryThresholdLabel}.
//                       </>
//                     )}
//                   </span>
//                 </div>
//                 <p className="text-right text-base font-extrabold text-[#0F1111]">
//                   Total Amount :
//                   <span className="text-lg">{formatINR(summary.subtotal)}</span>
//                 </p>
//               </div>
//             </div>

//             {/* ─── Right: Order Summary Sidebar ─── */}
//             <div className="space-y-4 lg:sticky lg:top-6">
//               {/* Main checkout card */}
//               <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
//                 {/* Free delivery note */}
//                 {shipping === 0 && (
//                   <div className="mb-4 flex items-start gap-2 rounded-md border border-[#067D62]/20 bg-[#F0FCF5] p-3">
//                     <svg
//                       className="mt-0.5 h-4 w-4 shrink-0 text-[#067D62]"
//                       fill="none"
//                       viewBox="0 0 24 24"
//                       strokeWidth={2}
//                       stroke="currentColor"
//                     >
//                       <path
//                         strokeLinecap="round"
//                         strokeLinejoin="round"
//                         d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
//                       />
//                     </svg>
//                     <p className="text-xs leading-relaxed text-[#067D62]">
//                       <strong>Your order is eligible for FREE Delivery.</strong>{" "}
//                       Select this option at checkout.
//                     </p>
//                   </div>
//                 )}

//                 {/* Price breakdown */}
//                 <div className="space-y-2.5 text-sm">
//                   {summary.discountTotal > 0 && (
//                     <>
//                       <div className="flex justify-between">
//                         <span className="text-[#565959]">
//                           MRP ({summary.totalQty} item
//                           {summary.totalQty !== 1 && "s"})
//                         </span>
//                         <span className="text-[#0F1111]">
//                           {formatINR(summary.mrpTotal)}
//                         </span>
//                       </div>
//                       <div className="flex justify-between">
//                         <span className="text-[#565959]">Product Discount</span>
//                         <span className="font-semibold text-[#CC0C39]">
//                           &minus;{formatINR(summary.discountTotal)}
//                         </span>
//                       </div>
//                     </>
//                   )}

//                   <div className="flex justify-between">
//                     <span className="text-[#565959]">Delivery</span>
//                     {shipping === 0 ? (
//                       <span className="font-semibold text-[#067D62]">FREE</span>
//                     ) : (
//                       <span className="text-[#0F1111]">
//                         {formatINR(shipping)}
//                       </span>
//                     )}
//                   </div>

//                   <div className="h-px bg-gray-200" />

//                   {/* Total */}
//                   <div className="flex items-baseline justify-between">
//                     <span className="text-[15px] font-extrabold text-[#0F1111]">
//                       Order Total
//                     </span>
//                     <span className="text-xl font-extrabold text-[#0F1111]">
//                       {formatINR(total)}
//                     </span>
//                   </div>

//                   {summary.discountTotal > 0 && (
//                     <p className="rounded-md bg-[#FFF5EE] px-3 py-2 text-xs font-semibold text-[#C7511F]">
//                       🎉 You're saving{" "}
//                       <strong>{formatINR(summary.discountTotal)}</strong> on this
//                       order!
//                     </p>
//                   )}
//                 </div>

//                 {/* Checkout button */}
//                 {isLoggedIn ? (
//                   <button
//                     type="button"
//                     onClick={handleCheckout}
//                     disabled={isBuying}
//                     className="mt-5 w-full rounded-lg bg-gradient-to-b from-[#FFD814] to-[#FF9900] px-6 py-3.5 text-sm font-bold text-[#0F1111] shadow-sm transition-all hover:from-[#F7CA00] hover:to-[#F08804] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
//                   >
//                     {isBuying
//                       ? "Processing…"
//                       : `Proceed to Buy (${summary.totalQty} item${
//                           summary.totalQty !== 1 ? "s" : ""
//                         })`}
//                   </button>
//                 ) : (
//                   <div className="mt-5 space-y-3">
//                     <Link
//                       to="/login"
//                       className="block w-full rounded-lg bg-gradient-to-b from-[#FFD814] to-[#FF9900] px-6 py-3.5 text-center text-sm font-bold text-[#0F1111] shadow-sm transition-all hover:from-[#F7CA00] hover:to-[#F08804] hover:shadow-md active:scale-[0.98]"
//                     >
//                       Sign in to checkout
//                     </Link>
//                     <p className="text-center text-xs text-[#565959]">
//                       Your cart is saved locally. Sign in to place your order.
//                     </p>
//                   </div>
//                 )}

//                 {/* Divider */}
//                 <div className="my-4 h-px bg-gray-200" />

//                 {/* EMI / Payment note */}
//                 <div className="flex items-start gap-2 text-xs text-[#565959]">
//                   <svg
//                     className="mt-0.5 h-4 w-4 shrink-0 text-[#565959]"
//                     fill="none"
//                     viewBox="0 0 24 24"
//                     strokeWidth={1.5}
//                     stroke="currentColor"
//                   >
//                     <path
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                       d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
//                     />
//                   </svg>
//                   <span>
//                     Safe &amp; secure payments. 100% Authentic products.
//                   </span>
//                 </div>
//               </div>

//               {/* Promo banner */}
//               <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
//                 <div className="flex items-center gap-3">
//                   <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#232F3E] text-[#FF9900]">
//                     <svg
//                       className="h-5 w-5"
//                       fill="none"
//                       viewBox="0 0 24 24"
//                       strokeWidth={1.5}
//                       stroke="currentColor"
//                     >
//                       <path
//                         strokeLinecap="round"
//                         strokeLinejoin="round"
//                         d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"
//                       />
//                     </svg>
//                   </div>
//                   <div>
//                     <p className="text-sm font-bold text-[#0F1111]">
//                       ShopEasy Rewards
//                     </p>
//                     <p className="text-xs text-[#565959]">
//                       Earn 2% cashback on every order
//                     </p>
//                   </div>
//                 </div>
//               </div>

//               {/* Trust signals */}
//               <div className="grid grid-cols-3 gap-2.5">
//                 {[
//                   {
//                     icon: "🔒",
//                     title: "Secure",
//                     desc: "256-bit SSL",
//                   },
//                   {
//                     icon: "🚚",
//                     title: "Free Ship",
//                     desc: `From ₹${freeDeliveryThresholdLabel}`,
//                   },
//                   {
//                     icon: "↩️",
//                     title: "Returns",
//                     desc: "30-day easy",
//                   },
//                 ].map((t) => (
//                   <div
//                     key={t.title}
//                     className="flex flex-col items-center rounded-lg border border-gray-200 bg-white px-2 py-3 text-center shadow-sm"
//                   >
//                     <span className="text-xl">{t.icon}</span>
//                     <p className="mt-1 text-xs font-bold text-[#0F1111]">
//                       {t.title}
//                     </p>
//                     <p className="text-[10px] text-[#565959]">{t.desc}</p>
//                   </div>
//                 ))}
//               </div>
//             </div>
//           </div>
//         )}
//         <div className="h-4" />
//       </div>
//     </div>
//   );
// };

// export default Cart;















import { Link, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "../Hooks/Hook";
import { decreaseQty, increaseQty, removeFromCart } from "../Hooks/CartPage";
import {
  useGetProductsQuery,
  useGetStorefrontSettingsQuery,
} from "../Hooks/ShopPage";
import { usePurchase } from "../Hooks/usePurchase";
import {
  formatDeliveryThreshold,
  getDeliveryCharge,
  normalizeStorefrontSettings,
} from "../utils/storefront";

/* ───────────────── helpers ───────────────── */
const formatINR = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

const toNumber = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

/* ───────────────── types ───────────────── */
type CartItem = {
  _id: string;
  productId?: string;
  name: string;
  price: number;
  qty: number;
  image?: string;
};

type ProductUI = {
  _id: string;
  name: string;
  price: number | string;
  actualPrice?: number | string;
  mrp?: number | string;
  discount?: number | string;
  image?: string;
};

const PLACEHOLDER_IMG = "https://via.placeholder.com/200?text=No+Image";

const getMrpAndSelling = (p: ProductUI) => {
  const hasMrp =
    p.mrp !== undefined && p.mrp !== null && String(p.mrp).trim() !== "";
  const mrp = hasMrp ? toNumber(p.mrp) : toNumber(p.price);
  const selling = hasMrp
    ? toNumber(p.price)
    : toNumber(p.actualPrice ?? p.price);
  return { mrp, selling };
};

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const getDiscountPct = (p: ProductUI, mrp: number, selling: number) => {
  if (
    p.discount !== undefined &&
    p.discount !== null &&
    String(p.discount).trim() !== ""
  ) {
    const d = toNumber(p.discount);
    if (Number.isFinite(d)) return clamp(Math.round(d), 0, 100);
  }
  if (mrp > 0 && selling <= mrp)
    return clamp(Math.round(((mrp - selling) / mrp) * 100), 0, 100);
  return 0;
};

/* ═══════════════════ MAIN COMPONENT ═══════════════════ */
const Cart = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const items = useAppSelector((s) => s.cart.items) as CartItem[];
  const { isLoggedIn, isBuying, buySingleProduct } = usePurchase();

  const [removingId, setRemovingId] = useState<string | null>(null);
  const [orderingItemId, setOrderingItemId] = useState<string | null>(null);
  const removeTimerRef = useRef<number | null>(null);

  const { data: allProducts = [] } = useGetProductsQuery() as {
    data?: ProductUI[];
  };
  const { data: storefrontSettingsData } = useGetStorefrontSettingsQuery();
  const storefrontSettings = normalizeStorefrontSettings(storefrontSettingsData);

  useEffect(() => {
    return () => {
      if (removeTimerRef.current) window.clearTimeout(removeTimerRef.current);
    };
  }, []);

  const viewItems = useMemo(() => {
    return items.map((ci) => {
      const db = allProducts.find(
        (p) => p._id === (ci.productId || ci._id)
      );
      const selling = toNumber(ci.price);
      const mrp = db ? getMrpAndSelling(db).mrp : selling;
      const showCut = mrp > selling;
      const savePerUnit = showCut ? Math.max(0, mrp - selling) : 0;
      const discountPct = db ? getDiscountPct(db, mrp, selling) : 0;

      return {
        ...ci,
        image: ci.image || db?.image || PLACEHOLDER_IMG,
        mrp,
        selling,
        showCut,
        discountPct,
        savePerUnit,
        lineTotal: selling * ci.qty,
        lineSave: savePerUnit * ci.qty,
        lineMrpTotal: mrp * ci.qty,
      };
    });
  }, [items, allProducts]);

  const summary = useMemo(() => {
    const uniqueItems = viewItems.length;
    const totalQty = viewItems.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = viewItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const mrpTotal = viewItems.reduce((sum, i) => sum + i.lineMrpTotal, 0);
    const discountTotal = viewItems.reduce((sum, i) => sum + i.lineSave, 0);
    return { uniqueItems, totalQty, subtotal, mrpTotal, discountTotal };
  }, [viewItems]);

  const shipping = getDeliveryCharge(summary.subtotal, storefrontSettings);
  const total = summary.subtotal + shipping;
  const freeDeliveryThresholdLabel =
    formatDeliveryThreshold(storefrontSettings);
  const remainingForFreeDelivery = Math.max(
    storefrontSettings.freeDeliveryThreshold - summary.subtotal,
    0
  );

  const handleRemove = (id: string) => {
    setRemovingId(id);
    if (removeTimerRef.current) window.clearTimeout(removeTimerRef.current);
    removeTimerRef.current = window.setTimeout(() => {
      dispatch(removeFromCart(id));
      setRemovingId(null);
    }, 280);
  };

  const handleCheckout = () => {
    const firstItem = items[0];
    if (!firstItem) return;
    const productId = firstItem.productId || firstItem._id;
    navigate(`/checkout/buy-now/${productId}`, {
      state: { from: "/cart" },
    });
  };

  const handleSingleItemOrder = async (
    item: (typeof viewItems)[number]
  ) => {
    setOrderingItemId(item._id);
    const didBuy = await buySingleProduct({
      productId: item.productId || item._id,
      name: item.name,
      qty: item.qty,
      image: item.image,
      shipping: getDeliveryCharge(item.lineTotal, storefrontSettings),
      onSuccess: () => dispatch(removeFromCart(item._id)),
    });
    if (!didBuy) setOrderingItemId(null);
  };

  return (
    <div className="min-h-screen w-full bg-[#EAEDED]">
      {/* ─── Main content ─── */}
      <div className="mx-auto max-w-[1500px] px-3 py-4 sm:px-4 sm:py-5 lg:px-5">
        {/* ─── Empty state ─── */}
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-6 rounded-sm bg-white px-6 py-10 shadow-sm sm:flex-row sm:items-start sm:gap-8 sm:px-8 sm:py-12">
            <div className="flex h-[200px] w-[200px] shrink-0 items-center justify-center sm:h-[250px] sm:w-[250px]">
              <svg
                className="h-full w-full text-[#E8E8E8]"
                viewBox="0 0 128 128"
                fill="none"
              >
                <circle cx="64" cy="64" r="60" fill="#F5F5F5" />
                <path
                  d="M32 40h8l8 40h40l8-28H48"
                  stroke="#BDBDBD"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <circle cx="56" cy="92" r="5" fill="#BDBDBD" />
                <circle cx="80" cy="92" r="5" fill="#BDBDBD" />
              </svg>
            </div>

            <div className="text-center sm:text-left">
              <h1 className="text-[28px] font-normal text-[#0F1111]">
                Your Shopping Cart is empty
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#565959]">
                Your shopping cart lives to serve. Give it purpose — fill it
                with groceries, clothing, household supplies, electronics, and
                more.
              </p>
              <p className="mt-1 text-sm text-[#565959]">
                Continue shopping on the{" "}
                <Link
                  to="/"
                  className="text-[#007185] hover:text-[#C7511F] hover:underline"
                >
                  homepage
                </Link>
                , learn about today's deals, or visit your Wish List.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {isLoggedIn ? (
                  <Link
                    to="/shop"
                    className="inline-block rounded-lg bg-[#FFD814] px-10 py-2.5 text-center text-[13px] text-[#0F1111] shadow-[0_2px_5px_0_rgba(213,217,217,.5)] transition-all hover:bg-[#F7CA00] active:scale-[0.98]"
                    style={{
                      borderColor: "#FCD200",
                      borderWidth: "1px",
                      borderStyle: "solid",
                    }}
                  >
                    Continue shopping
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="inline-block rounded-lg bg-[#FFD814] px-10 py-2.5 text-center text-[13px] text-[#0F1111] shadow-[0_2px_5px_0_rgba(213,217,217,.5)] transition-all hover:bg-[#F7CA00] active:scale-[0.98]"
                      style={{
                        borderColor: "#FCD200",
                        borderWidth: "1px",
                        borderStyle: "solid",
                      }}
                    >
                      Sign in to your account
                    </Link>
                    <Link
                      to="/register"
                      className="inline-block rounded-lg bg-white px-10 py-2.5 text-center text-[13px] text-[#0F1111] shadow-[0_2px_5px_0_rgba(213,217,217,.5)] transition-all hover:bg-[#F7FAFA] active:scale-[0.98]"
                      style={{
                        borderColor: "#D5D9D9",
                        borderWidth: "1px",
                        borderStyle: "solid",
                      }}
                    >
                      Sign up now
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1fr_300px] lg:gap-5 xl:grid-cols-[1fr_320px]">
            {/* ─── Left: Cart items card ─── */}
            <div className="rounded-sm bg-white p-5 shadow-sm">
              {/* Heading */}
              <h1 className="border-b border-[#E7E7E7] pb-2 text-[28px] font-normal text-[#0F1111]">
                Shopping Cart
              </h1>

              {/* Deselect all row — no Price header */}
              <div className="border-b border-[#E7E7E7] py-2">
                <span className="text-xs text-[#565959]">
                  Deselect all items
                </span>
              </div>

              {/* Items */}
              {viewItems.map((item) => (
                <div
                  key={item._id}
                  className={`border-b border-[#E7E7E7] py-5 transition-all duration-300 ${
                    removingId === item._id
                      ? "max-h-0 scale-95 overflow-hidden opacity-0"
                      : "max-h-[600px] scale-100 opacity-100"
                  }`}
                >
                  <div className="flex gap-4">
                    {/* Product image */}
                    <Link
                      to={`/product/${item.productId || item._id}`}
                      className="shrink-0"
                    >
                      <div className="h-[180px] w-[180px] overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-contain transition-opacity hover:opacity-90"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              PLACEHOLDER_IMG;
                          }}
                        />
                      </div>
                    </Link>

                    {/* Details — price moved here, above In Stock */}
                    <div className="min-w-0 flex-1">
                      {/* Product name */}
                      <Link
                        to={`/product/${item.productId || item._id}`}
                        className="text-lg font-normal leading-tight text-[#0F1111] hover:text-[#C7511F]"
                      >
                        {item.name}
                      </Link>

                      {/* Price block — now on left side, above In Stock */}
                      <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                        <span className="text-lg font-medium text-[#0F1111]">
                          {formatINR(item.selling)}
                        </span>

                        {item.showCut && (
                          <span className="text-xs text-[#565959]">
                            M.R.P.:{" "}
                            <span className="line-through">
                              {formatINR(item.mrp)}
                            </span>
                          </span>
                        )}

                        {item.showCut && item.discountPct > 0 && (
                          <span className="text-xs text-[#CC0C39]">
                            ({item.discountPct}% off)
                          </span>
                        )}
                      </div>

                      {/* In stock */}
                      <p className="mt-1 text-xs text-[#007600]">In Stock</p>

                      {/* Free shipping badge */}
                      {shipping === 0 && (
                        <p className="mt-0.5 text-xs text-[#565959]">
                          Eligible for FREE Shipping
                        </p>
                      )}

                      {/* Quantity & action buttons */}
                      <div className="mt-3 flex flex-wrap items-center gap-0">
                        {/* Quantity selector */}
                        <div className="inline-flex items-center rounded-lg border border-[#D5D9D9] bg-[#F0F2F2] shadow-[0_2px_5px_0_rgba(213,217,217,.5)]">
                          <button
                            type="button"
                            onClick={() => {
                              if (item.qty <= 1) {
                                handleRemove(item._id);
                              } else {
                                dispatch(decreaseQty(item._id));
                              }
                            }}
                            className="flex h-[30px] w-[30px] items-center justify-center rounded-l-lg text-[#0F1111] transition-colors hover:bg-[#E3E6E6] active:bg-[#D5D9D9]"
                            title={
                              item.qty <= 1
                                ? "Remove item"
                                : "Decrease quantity"
                            }
                          >
                            {item.qty <= 1 ? (
                              <svg
                                className="h-[14px] w-[14px] text-[#555]"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={2}
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                                />
                              </svg>
                            ) : (
                              <span className="text-sm">−</span>
                            )}
                          </button>

                          <span className="flex h-[30px] w-[40px] items-center justify-center border-x border-[#D5D9D9] bg-white text-[13px] text-[#0F1111]">
                            {item.qty}
                          </span>

                          <button
                            type="button"
                            onClick={() => dispatch(increaseQty(item._id))}
                            className="flex h-[30px] w-[30px] items-center justify-center rounded-r-lg text-[#0F1111] transition-colors hover:bg-[#E3E6E6] active:bg-[#D5D9D9]"
                            title="Increase quantity"
                          >
                            <span className="text-sm">+</span>
                          </button>
                        </div>

                        
                        {isLoggedIn && (
                          <>
                            <span className="mx-2 text-[#D5D9D9]">|</span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleSingleItemOrder(item)
                              }
                              disabled={isBuying}
                              className="text-xs text-[#007185] hover:text-[#C7511F] hover:underline disabled:cursor-not-allowed disabled:text-gray-400"
                            >
                              {isBuying && orderingItemId === item._id
                                ? "Ordering…"
                                : "Buy this only"}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Subtotal at bottom */}
              <div className="flex items-center justify-end py-4">
                <p className="text-lg text-[#0F1111]">
                  Subtotal ({summary.totalQty} item
                  {summary.totalQty !== 1 ? "s" : ""}):{" "}
                  <span className="font-medium">
                    {formatINR(summary.subtotal)}
                  </span>
                </p>
              </div>

              {/* Delivery progress */}
              {shipping > 0 && (
                <div className="border-t border-[#E7E7E7] pt-3">
                  <p className="text-sm text-[#565959]">
                    Add{" "}
                    <span className="text-[#0F1111]">
                      {formatINR(remainingForFreeDelivery)}
                    </span>{" "}
                    of eligible items to your order to qualify for FREE
                    Delivery.{" "}
                    <Link
                      to="/shop"
                      className="text-[#007185] hover:text-[#C7511F] hover:underline"
                    >
                      See eligible items
                    </Link>
                  </p>
                </div>
              )}

              {shipping === 0 && (
                <div className="border-t border-[#E7E7E7] pt-3">
                  <p className="flex items-center gap-1.5 text-sm text-[#067D62]">
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                      />
                    </svg>
                    Your order qualifies for <strong>FREE Delivery</strong>.
                    Choose this option at checkout.
                  </p>
                </div>
              )}
            </div>

            {/* ─── Right: Checkout Sidebar ─── */}
            <div className="space-y-3 lg:sticky lg:top-4">
              {/* Checkout card */}
              <div className="rounded-sm bg-white p-4 shadow-sm">
                {/* Free delivery message */}
                {shipping === 0 && (
                  <p className="mb-3 text-sm leading-snug text-[#067D62]">
                    <svg
                      className="mr-1 inline-block h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                      />
                    </svg>
                    Your order is eligible for{" "}
                    <strong>FREE Delivery</strong>.
                  </p>
                )}

                {/* Subtotal */}
                <p className="text-sm text-[#0F1111]">
                  Subtotal ({summary.totalQty} item
                  {summary.totalQty !== 1 ? "s" : ""}):{" "}
                  <span className="text-lg font-medium">
                    {formatINR(summary.subtotal)}
                  </span>
                </p>

                {/* Savings */}
                {summary.discountTotal > 0 && (
                  <p className="mt-1 text-sm text-[#565959]">
                    Your savings:{" "}
                    <span className="text-[#CC0C39]">
                      −{formatINR(summary.discountTotal)}
                    </span>
                  </p>
                )}

                {/* Gift checkbox */}
                <label className="mt-3 flex items-start gap-2 text-xs text-[#0F1111]">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-3.5 w-3.5 rounded border-[#D5D9D9] accent-[#007185]"
                    disabled
                  />
                  <span>This order contains a gift</span>
                </label>

                {/* Checkout button */}
                {isLoggedIn ? (
                  <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={isBuying}
                    className="mt-4 w-full rounded-lg bg-[#FFD814] py-[7px] text-[13px] text-[#0F1111] shadow-[0_2px_5px_0_rgba(213,217,217,.5)] transition-all hover:bg-[#F7CA00] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    style={{
                      borderColor: "#FCD200",
                      borderWidth: "1px",
                      borderStyle: "solid",
                    }}
                  >
                    {isBuying
                      ? "Processing…"
                      : `Proceed to Buy (${summary.totalQty} item${
                          summary.totalQty !== 1 ? "s" : ""
                        })`}
                  </button>
                ) : (
                  <div className="mt-4 space-y-2">
                    <Link
                      to="/login"
                      className="block w-full rounded-lg bg-[#FFD814] py-[7px] text-center text-[13px] text-[#0F1111] shadow-[0_2px_5px_0_rgba(213,217,217,.5)] transition-all hover:bg-[#F7CA00] active:scale-[0.99]"
                      style={{
                        borderColor: "#FCD200",
                        borderWidth: "1px",
                        borderStyle: "solid",
                      }}
                    >
                      Sign in to checkout
                    </Link>
                    <p className="text-center text-[11px] text-[#565959]">
                      Your cart is saved. Sign in to place your order.
                    </p>
                  </div>
                )}

                <div className="my-3 h-px bg-[#E7E7E7]" />

                {/* Price breakdown */}
                <div className="space-y-1.5 text-xs text-[#565959]">
                  <div className="flex justify-between">
                    <span>Items:</span>
                    <span className="text-[#0F1111]">
                      {formatINR(summary.subtotal)}
                    </span>
                  </div>
                  {summary.discountTotal > 0 && (
                    <div className="flex justify-between">
                      <span>Discount:</span>
                      <span className="text-[#CC0C39]">
                        −{formatINR(summary.discountTotal)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Delivery:</span>
                    {shipping === 0 ? (
                      <span className="text-[#067D62]">FREE</span>
                    ) : (
                      <span className="text-[#0F1111]">
                        {formatINR(shipping)}
                      </span>
                    )}
                  </div>
                  <div className="h-px bg-[#E7E7E7]" />
                  <div className="flex justify-between text-sm text-[#0F1111]">
                    <span className="font-medium">Order Total:</span>
                    <span className="font-medium">{formatINR(total)}</span>
                  </div>
                </div>

                {/* Savings highlight */}
                {summary.discountTotal > 0 && (
                  <div className="mt-3 rounded border border-[#CC0C39]/20 bg-[#FEF8F2] px-3 py-2">
                    <p className="text-xs text-[#CC0C39]">
                      You will save {formatINR(summary.discountTotal)} on
                      this order.
                    </p>
                  </div>
                )}
              </div>

              {/* EMI info */}
              <div className="rounded-sm bg-white p-4 shadow-sm">
                <p className="text-xs text-[#565959]">
                  EMI Available on select cards.{" "}
                  <span className="text-[#007185]">
                    EMI options at checkout.
                  </span>
                </p>
              </div>

              {/* Features */}
              <div className="rounded-sm bg-white p-4 shadow-sm">
                <div className="space-y-3">
                  {[
                    {
                      icon: (
                        <svg
                          className="h-5 w-5 text-[#232F3E]"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={1.5}
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"
                          />
                        </svg>
                      ),
                      title: "Safe & Secure Payments",
                      desc: "100% secure checkout",
                    },
                    {
                      icon: (
                        <svg
                          className="h-5 w-5 text-[#232F3E]"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={1.5}
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H18.75m-7.5 0h7.5m-7.5 0-1 3m8.5-3h2.25m0 0L19.5 7.125M18.75 14.25 16.5 7.125m0 0 .375-1.125h4.75L23.25 9l-4.5 5.25M7.5 14.25 5.106 5.272M7.5 14.25H4.875"
                          />
                        </svg>
                      ),
                      title: `FREE Delivery on ₹${freeDeliveryThresholdLabel}+`,
                      desc: "On eligible orders",
                    },
                    {
                      icon: (
                        <svg
                          className="h-5 w-5 text-[#232F3E]"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={1.5}
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 0 0-3.7-3.7 48.678 48.678 0 0 0-7.324 0 4.006 4.006 0 0 0-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3-3-3m-12 3c0 1.232.046 2.453.138 3.662a4.006 4.006 0 0 0 3.7 3.7 48.656 48.656 0 0 0 7.324 0 4.006 4.006 0 0 0 3.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3-3 3"
                          />
                        </svg>
                      ),
                      title: "Easy Returns",
                      desc: "7-day return policy",
                    },
                  ].map((f) => (
                    <div key={f.title} className="flex items-start gap-3">
                      <div className="mt-0.5 shrink-0">{f.icon}</div>
                      <div>
                        <p className="text-xs font-medium text-[#0F1111]">
                          {f.title}
                        </p>
                        <p className="text-[11px] text-[#565959]">{f.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="h-6" />
      </div>
    </div>
  );
};

export default Cart;