// import { useEffect, useState } from "react";
// import { Link, useNavigate, useParams } from "react-router-dom";
// import { useAppSelector } from "../Hooks/Hook";
// import {
//   useGetOrderByIdQuery,
//   useRequestReturnMutation,
// } from "../Hooks/OrderLogic";

// const formatDate = (value: string | null | undefined) => {
//   if (!value) return "Pending";

//   const date = new Date(value);
//   if (Number.isNaN(date.getTime())) return "Pending";

//   return date.toLocaleString("en-IN", {
//     dateStyle: "medium",
//     timeStyle: "short",
//   });
// };

// const ReturnOrder = () => {
//   const { orderId } = useParams<{ orderId: string }>();
//   const navigate = useNavigate();
//   const auth = useAppSelector((state) => state.auth);
//   const userId = auth.user?.id ?? "";
//   const isLoggedIn = Boolean(auth.user && auth.token);
//   const [reason, setReason] = useState("");
//   const [submitError, setSubmitError] = useState("");

//   useEffect(() => {
//     if (!isLoggedIn) {
//       navigate("/login");
//     }
//   }, [isLoggedIn, navigate]);

//   const { data, isLoading, isError, refetch } = useGetOrderByIdQuery(
//     { orderId: orderId ?? "", userId },
//     { skip: !orderId || !userId || !isLoggedIn }
//   );

//   const [requestReturn, { isLoading: isSubmitting }] =
//     useRequestReturnMutation();

//   if (!isLoggedIn) {
//     return null;
//   }

//   const order = data?.order;
//   const displayOrderCode = order?.orderCode || order?._id || "";
//   const hasReturnRequest =
//     Boolean(order?.returnStatus) && order?.returnStatus !== "not_requested";
//   const canRequestReturn = Boolean(order?.returnEligible);

//   const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
//     event.preventDefault();

//     if (!orderId) {
//       return;
//     }

//     try {
//       setSubmitError("");
//       const response = await requestReturn({ orderId, reason }).unwrap();

//       navigate(`/orders/${orderId}/tracker`, {
//         state: { successMessage: response.message },
//       });
//     } catch (error) {
//       const message =
//         error && typeof error === "object" && "data" in error
//           ? String((error as { data?: { message?: string } }).data?.message || "")
//           : "";

//       setSubmitError(message || "Could not submit your return request");
//     }
//   };

//   if (isLoading) {
//     return (
//       <div className="min-h-screen bg-gray-100">
//         <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
//           <div className="flex items-center justify-center py-20">
//             <div className="text-center">
//               <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
//               <p className="mt-4 text-sm text-gray-600">Loading return page...</p>
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   if (isError || !order) {
//     return (
//       <div className="min-h-screen bg-gray-100">
//         <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
//           <div className="rounded-lg border border-gray-200 bg-white p-8 text-center shadow-sm">
//             <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
//               <svg className="h-8 w-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
//               </svg>
//             </div>
//             <h2 className="mt-4 text-xl font-semibold text-gray-900">Unable to load return page</h2>
//             <p className="mt-2 text-sm text-gray-500">We couldn't find the order you're looking for.</p>
//             <div className="mt-6 flex justify-center gap-3">
//               <button
//                 type="button"
//                 onClick={() => refetch()}
//                 className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
//               >
//                 Try Again
//               </button>
//               <Link
//                 to="/orders"
//                 className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
//               >
//                 Back to Orders
//               </Link>
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen bg-gray-100">
//       {/* Breadcrumb */}
//       <div className="border-b border-gray-200 bg-white">
//         <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
//           <nav className="flex items-center gap-2 text-sm">
//             <Link to="/" className="text-blue-600 hover:text-blue-700 hover:underline">Home</Link>
//             <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
//             </svg>
//             <Link to="/orders" className="text-blue-600 hover:text-blue-700 hover:underline">Your Orders</Link>
//             <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
//             </svg>
//             <Link to={`/orders/${order._id}/tracker`} className="text-blue-600 hover:text-blue-700 hover:underline">Order Details</Link>
//             <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
//             </svg>
//             <span className="text-gray-500">Return Request</span>
//           </nav>
//         </div>
//       </div>

//       <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
//         {/* Page Header */}
//         <div className="mb-6">
//           <h1 className="text-2xl font-bold text-gray-900">Request a Return</h1>
//           <p className="mt-1 text-sm text-gray-500">Order #{displayOrderCode}</p>
//         </div>

//         <div className="grid gap-6 lg:grid-cols-3">
//           {/* Main Content */}
//           <div className="lg:col-span-2 space-y-6">
//             {/* Order Items Preview */}
//             <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
//               <div className="border-b border-gray-200 px-4 py-4 sm:px-6">
//                 <h2 className="font-semibold text-gray-900">Items in this order</h2>
//               </div>
//               <div className="divide-y divide-gray-100">
//                 {order.items?.map((item, index) => (
//                   <div key={index} className="flex gap-4 p-4 sm:p-6">
//                     <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
//                       <img
//                         src={item.image || "https://via.placeholder.com/120?text=Item"}
//                         alt={item.name || "Order item"}
//                         className="h-full w-full object-cover object-center"
//                       />
//                     </div>
//                     <div className="flex-1">
//                       <h3 className="text-sm font-medium text-gray-900">{item.name || "Order item"}</h3>
//                       <p className="mt-1 text-sm text-gray-500">Qty: {item.qty || 1}</p>
//                     </div>
//                   </div>
//                 ))}
//               </div>
//             </div>

//             {/* Return Form or Status */}
//             <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
//               <div className="border-b border-gray-200 px-4 py-4 sm:px-6">
//                 <h2 className="font-semibold text-gray-900">Return Details</h2>
//               </div>

//               <div className="p-4 sm:p-6">
//                 {hasReturnRequest ? (
//                   <div className="rounded-lg border border-green-200 bg-green-50 p-4">
//                     <div className="flex items-start gap-3">
//                       <div className="flex-shrink-0">
//                         <svg className="h-6 w-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
//                           <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
//                         </svg>
//                       </div>
//                       <div>
//                         <h3 className="font-semibold text-green-800">Return request submitted</h3>
//                         <p className="mt-1 text-sm text-green-700">
//                           Your return request was submitted on {formatDate(order.returnRequestedAt)}.
//                           We'll process it and get back to you soon.
//                         </p>
//                         <div className="mt-4">
//                           <Link
//                             to={`/orders/${order._id}/tracker`}
//                             className="inline-flex items-center text-sm font-medium text-green-700 hover:text-green-800"
//                           >
//                             <svg className="mr-1.5 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
//                             </svg>
//                             Track return status
//                           </Link>
//                         </div>
//                       </div>
//                     </div>
//                   </div>
//                 ) : canRequestReturn ? (
//                   <form onSubmit={handleSubmit} className="space-y-6">
//                     {/* Reason Selection */}
//                     <div>
//                       <label className="block text-sm font-medium text-gray-900">
//                         Why are you returning this item?
//                       </label>
//                       <p className="mt-1 text-sm text-gray-500">
//                         Please provide details about your return request
//                       </p>
//                     </div>

//                     {/* Common Reasons */}
//                     <div className="grid gap-3 sm:grid-cols-2">
//                       {[
//                         "Item arrived damaged",
//                         "Wrong item received",
//                         "Item not as described",
//                         "Quality not satisfactory",
//                         "Changed my mind",
//                         "Other reason"
//                       ].map((quickReason) => (
//                         <button
//                           key={quickReason}
//                           type="button"
//                           onClick={() => setReason(quickReason)}
//                           className={`rounded-lg border p-3 text-left text-sm transition-colors ${
//                             reason === quickReason
//                               ? "border-blue-500 bg-blue-50 text-blue-700"
//                               : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
//                           }`}
//                         >
//                           <div className="flex items-center gap-2">
//                             <div className={`flex h-4 w-4 items-center justify-center rounded-full border ${
//                               reason === quickReason
//                                 ? "border-blue-500 bg-blue-500"
//                                 : "border-gray-300"
//                             }`}>
//                               {reason === quickReason && (
//                                 <svg className="h-2.5 w-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
//                                   <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
//                                 </svg>
//                               )}
//                             </div>
//                             {quickReason}
//                           </div>
//                         </button>
//                       ))}
//                     </div>

//                     {/* Additional Comments */}
//                     <div>
//                       <label htmlFor="comments" className="block text-sm font-medium text-gray-900">
//                         Additional comments (optional)
//                       </label>
//                       <textarea
//                         id="comments"
//                         value={reason}
//                         onChange={(event) => setReason(event.target.value)}
//                         rows={4}
//                         maxLength={500}
//                         placeholder="Tell us more about why you want to return this item..."
//                         className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
//                       />
//                       <p className="mt-1 text-xs text-gray-500">{reason.length}/500 characters</p>
//                     </div>

//                     {/* Error Message */}
//                     {submitError && (
//                       <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
//                         <svg className="h-5 w-5 flex-shrink-0 text-red-600" fill="currentColor" viewBox="0 0 20 20">
//                           <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
//                         </svg>
//                         <p className="text-sm font-medium text-red-800">{submitError}</p>
//                       </div>
//                     )}

//                     {/* Submit Button */}
//                     <div className="flex flex-col gap-3 border-t border-gray-200 pt-6 sm:flex-row">
//                       <button
//                         type="submit"
//                         disabled={isSubmitting || !reason.trim()}
//                         className="inline-flex items-center justify-center rounded-lg bg-yellow-400 px-6 py-3 text-sm font-semibold text-gray-900 hover:bg-yellow-500 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
//                       >
//                         {isSubmitting ? (
//                           <>
//                             <svg className="mr-2 h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
//                               <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                               <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
//                             </svg>
//                             Processing...
//                           </>
//                         ) : (
//                           "Submit Return Request"
//                         )}
//                       </button>
//                       <Link
//                         to={`/orders/${order._id}/tracker`}
//                         className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-6 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
//                       >
//                         Cancel
//                       </Link>
//                     </div>
//                   </form>
//                 ) : (
//                   <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
//                     <div className="flex items-start gap-3">
//                       <div className="flex-shrink-0">
//                         <svg className="h-6 w-6 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
//                           <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
//                         </svg>
//                       </div>
//                       <div>
//                         <h3 className="font-semibold text-amber-800">Return not available</h3>
//                         <p className="mt-1 text-sm text-amber-700">
//                           Returns can only be requested after delivery and within 7 days of the delivery date.
//                           Please check if your order has been delivered and if you're within the return window.
//                         </p>
//                       </div>
//                     </div>
//                   </div>
//                 )}
//               </div>
//             </div>
//           </div>

//           {/* Sidebar */}
//           <div className="space-y-6">
//             {/* Return Policy */}
//             <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
//               <h3 className="flex items-center gap-2 font-semibold text-gray-900">
//                 <svg className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
//                 </svg>
//                 Return Policy
//               </h3>
//               <div className="mt-4 space-y-3 text-sm text-gray-600">
//                 <div className="flex items-start gap-2">
//                   <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-500" fill="currentColor" viewBox="0 0 20 20">
//                     <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
//                   </svg>
//                   <span>7-day return window from delivery</span>
//                 </div>
//                 <div className="flex items-start gap-2">
//                   <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-500" fill="currentColor" viewBox="0 0 20 20">
//                     <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
//                   </svg>
//                   <span>Free pickup from your location</span>
//                 </div>
//                 <div className="flex items-start gap-2">
//                   <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-500" fill="currentColor" viewBox="0 0 20 20">
//                     <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
//                   </svg>
//                   <span>Refund within 5-7 business days</span>
//                 </div>
//               </div>
//             </div>

//             {/* Return Window */}
//             <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
//               <h3 className="flex items-center gap-2 font-semibold text-gray-900">
//                 <svg className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
//                 </svg>
//                 Return Window
//               </h3>
//               <div className="mt-4">
//                 {order.returnWindowEndsAt ? (
//                   <div className="rounded-lg bg-blue-50 p-3">
//                     <p className="text-sm text-blue-800">
//                       <span className="font-medium">Eligible until:</span><br />
//                       {formatDate(order.returnWindowEndsAt)}
//                     </p>
//                   </div>
//                 ) : (
//                   <div className="rounded-lg bg-gray-50 p-3">
//                     <p className="text-sm text-gray-600">
//                       Return window information not available
//                     </p>
//                   </div>
//                 )}
//               </div>
//             </div>

//             {/* Need Help */}
//             <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
//               <h3 className="flex items-center gap-2 font-semibold text-gray-900">
//                 <svg className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
//                 </svg>
//                 Need Help?
//               </h3>
//               <div className="mt-4 space-y-3">
//                 <Link
//                   to="/help/returns"
//                   className="flex items-center justify-between rounded-lg border border-gray-200 p-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
//                 >
//                   <span>Return FAQ</span>
//                   <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
//                   </svg>
//                 </Link>
//                 <Link
//                   to="/contact"
//                   className="flex items-center justify-between rounded-lg border border-gray-200 p-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
//                 >
//                   <span>Contact Support</span>
//                   <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
//                   </svg>
//                 </Link>
//               </div>
//             </div>

//             {/* Quick Links */}
//             <div className="flex flex-col gap-2">
//               <Link
//                 to={`/orders/${order._id}/tracker`}
//                 className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
//               >
//                 <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
//                 </svg>
//                 Track Order
//               </Link>
//               <Link
//                 to="/orders"
//                 className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
//               >
//                 <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
//                 </svg>
//                 All Orders
//               </Link>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default ReturnOrder;














import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAppSelector } from "../Hooks/Hook";
import {
  useGetOrderByIdQuery,
  useRequestReturnMutation,
} from "../Hooks/OrderLogic";

const FALLBACK_IMAGE = "https://via.placeholder.com/120?text=Item";

const formatDate = (value: string | null | undefined) => {
  if (!value) return "Pending";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Pending";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getItemImage = (item: any) => {
  const rawImage =
    item?.image ||
    item?.images?.[0] ||
    item?.product?.image ||
    item?.product?.images?.[0] ||
    "";

  if (!rawImage) return FALLBACK_IMAGE;

  if (/^https?:\/\//i.test(rawImage)) return rawImage;

  const baseUrl =
    (import.meta.env.VITE_IMAGE_BASE_URL ||
      import.meta.env.VITE_API_URL ||
      "").replace(/\/$/, "");

  return baseUrl ? `${baseUrl}/${String(rawImage).replace(/^\//, "")}` : rawImage;
};

const quickReasons = [
  "Item arrived damaged",
  "Wrong item received",
  "Item not as described",
  "Quality not satisfactory",
  "Changed my mind",
  "Other reason",
];

const ReturnOrder = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();

  const auth = useAppSelector((state) => state.auth);
  const userId = auth.user?.id ?? "";
  const isLoggedIn = Boolean(auth.user && auth.token);

  const [selectedReason, setSelectedReason] = useState("");
  const [additionalComments, setAdditionalComments] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login");
    }
  }, [isLoggedIn, navigate]);

  const { data, isLoading, isError, refetch } = useGetOrderByIdQuery(
    { orderId: orderId ?? "", userId },
    { skip: !orderId || !userId || !isLoggedIn }
  );

  const [requestReturn, { isLoading: isSubmitting }] =
    useRequestReturnMutation();

  const order = data?.order;
  const displayOrderCode = order?.orderCode || order?._id || "";

  const hasReturnRequest =
    Boolean(order?.returnStatus) && order?.returnStatus !== "not_requested";

  const canRequestReturn = Boolean(order?.returnEligible);

  const finalReason = useMemo(() => {
    const comments = additionalComments.trim();

    if (selectedReason && comments) {
      return `${selectedReason} - ${comments}`;
    }

    return comments || selectedReason;
  }, [selectedReason, additionalComments]);

  // If return already requested, redirect to tracker
  useEffect(() => {
    if (order?._id && hasReturnRequest) {
      navigate(`/orders/${order._id}/tracker`, { replace: true });
    }
  }, [order?._id, hasReturnRequest, navigate]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!orderId || !finalReason.trim()) return;

    try {
      setSubmitError("");

      const response = await requestReturn({
        orderId,
        reason: finalReason.trim(),
      }).unwrap();

      await refetch();

      navigate(`/orders/${orderId}/tracker`, {
        replace: true,
        state: {
          successMessage: response?.message || "Return request submitted successfully",
        },
      });
    } catch (error) {
      const message =
        error && typeof error === "object" && "data" in error
          ? String((error as { data?: { message?: string } }).data?.message || "")
          : "";

      setSubmitError(message || "Could not submit your return request");
    }
  };

  if (!isLoggedIn) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
              <p className="mt-4 text-sm text-gray-600">Loading return page...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-gray-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
              <svg
                className="h-8 w-8 text-red-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-gray-900">
              Unable to load return page
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              We couldn't find the order you're looking for.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => refetch()}
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
              >
                Try Again
              </button>
              <Link
                to="/orders"
                className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                Back to Orders
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Breadcrumb */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-2 text-sm">
            <Link to="/" className="text-blue-600 hover:text-blue-700 hover:underline">
              Home
            </Link>
            <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <Link
              to="/orders"
              className="text-blue-600 hover:text-blue-700 hover:underline"
            >
              Your Orders
            </Link>
            <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <Link
              to={`/orders/${order._id}/tracker`}
              className="text-blue-600 hover:text-blue-700 hover:underline"
            >
              Order Details
            </Link>
            <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <span className="text-gray-500">Return Request</span>
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Request a Return</h1>
          <p className="mt-1 text-sm text-gray-500">Order #{displayOrderCode}</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Order Items */}
            <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-4 py-4 sm:px-6">
                <h2 className="font-semibold text-gray-900">Items in this order</h2>
              </div>

              <div className="divide-y divide-gray-100">
                {order.items?.length ? (
                  order.items.map((item: any, index: number) => (
                    <div
                      key={`${item?._id || item?.productId || item?.name || "item"}-${index}`}
                      className="flex gap-4 p-4 sm:p-6"
                    >
                      <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                        <img
                          src={getItemImage(item)}
                          alt={item?.name || "Order item"}
                          className="h-full w-full object-cover object-center"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_IMAGE;
                          }}
                        />
                      </div>

                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-gray-900">
                          {item?.name || "Order item"}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                          Qty: {item?.qty || 1}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-sm text-gray-500">No items found in this order.</div>
                )}
              </div>
            </div>

            {/* Return Form */}
            <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-4 py-4 sm:px-6">
                <h2 className="font-semibold text-gray-900">Return Details</h2>
              </div>

              <div className="p-4 sm:p-6">
                {canRequestReturn ? (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-900">
                        Why are you returning this item?
                      </label>
                      <p className="mt-1 text-sm text-gray-500">
                        Select a reason and add more details if needed
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {quickReasons.map((quickReason) => (
                        <button
                          key={quickReason}
                          type="button"
                          onClick={() => {
                            setSelectedReason(quickReason);
                            setSubmitError("");
                          }}
                          className={`rounded-lg border p-3 text-left text-sm transition-colors ${
                            selectedReason === quickReason
                              ? "border-blue-500 bg-blue-50 text-blue-700"
                              : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                                selectedReason === quickReason
                                  ? "border-blue-500 bg-blue-500"
                                  : "border-gray-300"
                              }`}
                            >
                              {selectedReason === quickReason && (
                                <svg
                                  className="h-2.5 w-2.5 text-white"
                                  fill="currentColor"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                              )}
                            </div>
                            {quickReason}
                          </div>
                        </button>
                      ))}
                    </div>

                    <div>
                      <label htmlFor="comments" className="block text-sm font-medium text-gray-900">
                        Additional comments (optional)
                      </label>
                      <textarea
                        id="comments"
                        value={additionalComments}
                        onChange={(event) => {
                          setAdditionalComments(event.target.value);
                          setSubmitError("");
                        }}
                        rows={4}
                        maxLength={500}
                        placeholder="Tell us more about why you want to return this item..."
                        className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        {additionalComments.length}/500 characters
                      </p>
                    </div>

                    {submitError && (
                      <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                        <svg className="h-5 w-5 flex-shrink-0 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                            clipRule="evenodd"
                          />
                        </svg>
                        <p className="text-sm font-medium text-red-800">{submitError}</p>
                      </div>
                    )}

                    <div className="flex flex-col gap-3 border-t border-gray-200 pt-6 sm:flex-row">
                      <button
                        type="submit"
                        disabled={isSubmitting || !finalReason.trim()}
                        className="inline-flex items-center justify-center rounded-lg bg-yellow-400 px-6 py-3 text-sm font-semibold text-gray-900 transition-colors hover:bg-yellow-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <>
                            <svg className="mr-2 h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              />
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                              />
                            </svg>
                            Processing...
                          </>
                        ) : (
                          "Submit Return Request"
                        )}
                      </button>

                      <Link
                        to={`/orders/${order._id}/tracker`}
                        className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-6 py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                      >
                        Cancel
                      </Link>
                    </div>
                  </form>
                ) : (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        <svg className="h-6 w-6 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-semibold text-amber-800">Return not available</h3>
                        <p className="mt-1 text-sm text-amber-700">
                          Returns can only be requested after delivery and within 7 days of
                          the delivery date.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
              <h3 className="font-semibold text-gray-900">Return Policy</h3>
              <div className="mt-4 space-y-2 text-sm text-gray-600">
                <p>• 7-day return window from delivery</p>
                <p>• Free pickup from your location</p>
                <p>• Refund within 5-7 business days</p>
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
              <h3 className="font-semibold text-gray-900">Return Window</h3>
              <div className="mt-4">
                {order.returnWindowEndsAt ? (
                  <div className="rounded-lg bg-blue-50 p-3">
                    <p className="text-sm text-blue-800">
                      <span className="font-medium">Eligible until:</span>
                      <br />
                      {formatDate(order.returnWindowEndsAt)}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-sm text-gray-600">
                      Return window information not available
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Link
                to={`/orders/${order._id}/tracker`}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                Track Order
              </Link>
              <Link
                to="/orders"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                All Orders
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReturnOrder;