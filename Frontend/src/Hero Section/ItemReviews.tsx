// import React, { useCallback, useEffect, useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import {
//   Star,
//   Send,
//   RotateCcw,
//   CheckCircle2,
//   AlertTriangle,
//   X,
//   Package,
//   MessageSquarePlus,
//   ArrowLeft,
//   Loader2,
// } from "lucide-react";
// import type {
//   ReviewCardProps,
//   ReviewModalProps,
// } from "../Interface/Review";
// import {
//   MAX_WORDS,
//   getWordCount,
//   ratingLabels,
//   ratingTextColors,
//   useItemReviews,
// } from "../Hooks/ItemReview";

// /* ─────────────────────────────────────────────
//    Review Modal UI
// ───────────────────────────────────────────── */
// const ReviewModal: React.FC<ReviewModalProps> = ({
//   item,
//   initialReview = null,
//   onClose,
//   onSubmit,
// }) => {
//   const [rating, setRating] = useState(initialReview?.rating ?? 0);
//   const [hoveredStar, setHoveredStar] = useState(0);
//   const [review, setReview] = useState(initialReview?.review ?? "");
//   const [error, setError] = useState("");
//   const [submitted, setSubmitted] = useState(false);
//   const [submitting, setSubmitting] = useState(false);

//   const wordCount = getWordCount(review);
//   const isOverLimit = wordCount > MAX_WORDS;
//   const displayRating = hoveredStar || rating;
//   const ratingLabel = ratingLabels[displayRating] || "";
//   const ratingColor = ratingTextColors[displayRating] || "text-gray-400";

//   const progressPercent = Math.min((wordCount / MAX_WORDS) * 100, 100);
//   const progressColor = isOverLimit
//     ? "bg-red-500"
//     : wordCount > MAX_WORDS * 0.9
//     ? "bg-amber-500"
//     : "bg-purple-500";

//   useEffect(() => {
//     setRating(initialReview?.rating ?? 0);
//     setHoveredStar(0);
//     setReview(initialReview?.review ?? "");
//     setError("");
//     setSubmitted(false);
//     setSubmitting(false);
//   }, [item.productId, initialReview]);

//   const handleReviewChange = useCallback(
//     (e: React.ChangeEvent<HTMLTextAreaElement>) => {
//       setReview(e.target.value);
//       if (error) setError("");
//     },
//     [error]
//   );

//   const handleStarClick = useCallback(
//     (star: number) => {
//       setRating(star);
//       if (error) setError("");
//     },
//     [error]
//   );

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();

//     if (rating === 0) {
//       setError("Please select a star rating.");
//       return;
//     }

//     if (isOverLimit) {
//       setError(`Review exceeds the ${MAX_WORDS} word limit.`);
//       return;
//     }

//     setSubmitting(true);
//     setError("");

//     try {
//       await onSubmit({
//         productId: item.productId,
//         rating,
//         review: review.trim(),
//       });

//       setSubmitted(true);
//     } catch (err) {
//       setError(
//         err instanceof Error
//           ? err.message
//           : "Failed to submit review. Please try again."
//       );
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   const handleClearAll = () => {
//     setRating(0);
//     setHoveredStar(0);
//     setReview("");
//     setError("");
//     setSubmitted(false);
//   };

//   const handleEditAgain = () => {
//     setSubmitted(false);
//     setError("");
//   };

//   return (
//     <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-6">
//       <div
//         className="absolute inset-0 bg-black/40 backdrop-blur-sm"
//         onClick={onClose}
//       />

//       <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-gray-200 bg-white shadow-2xl">
//         <button
//           type="button"
//           onClick={onClose}
//           className="absolute right-4 top-4 z-20 rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
//           aria-label="Close"
//         >
//           <X className="h-5 w-5" />
//         </button>

//         {submitted ? (
//           <div className="p-8 text-center sm:p-10">
//             <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-green-600 shadow-lg shadow-emerald-200">
//               <CheckCircle2
//                 className="h-10 w-10 text-white"
//                 strokeWidth={2.5}
//               />
//             </div>

//             <h3 className="text-2xl font-bold text-gray-900">Thank You!</h3>
//             <p className="mt-2 text-sm text-gray-500">
//               Your review has been submitted successfully.
//             </p>

//             <div className="mt-6 flex items-center justify-center gap-1.5">
//               {Array.from({ length: 5 }).map((_, i) => (
//                 <Star
//                   key={i}
//                   className={`h-7 w-7 ${
//                     i < rating
//                       ? "fill-amber-400 text-amber-400"
//                       : "text-gray-200"
//                   }`}
//                 />
//               ))}
//             </div>

//             <p className="mt-2 text-sm font-semibold text-purple-600">
//               {rating} out of 5 — {ratingLabels[rating]}
//             </p>

//             {review.trim() && (
//               <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-5 text-left">
//                 <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">
//                   Your Review
//                 </p>
//                 <p className="text-sm leading-relaxed text-gray-700">
//                   {review.trim()}
//                 </p>
//               </div>
//             )}

//             <div className="mt-6 flex items-center justify-center gap-3 rounded-2xl border border-gray-100 bg-gray-50 px-4 py-3">
//               <img
//                 src={item.image}
//                 alt={item.name}
//                 className="h-10 w-10 rounded-xl object-cover"
//               />
//               <p className="truncate text-sm font-semibold text-gray-700">
//                 {item.name}
//               </p>
//             </div>

//             <div className="mt-8 grid grid-cols-2 gap-3">
//               <button
//                 type="button"
//                 onClick={handleEditAgain}
//                 className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-gray-50 py-3.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 active:scale-[0.98]"
//               >
//                 <RotateCcw className="h-4 w-4" />
//                 Edit Review
//               </button>

//               <button
//                 type="button"
//                 onClick={onClose}
//                 className="rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 py-3.5 text-sm font-semibold text-white transition hover:opacity-95 active:scale-[0.98]"
//               >
//                 Done
//               </button>
//             </div>
//           </div>
//         ) : (
//           <div className="p-8 sm:p-10">
//             <div className="mb-8 flex items-center gap-4">
//               <img
//                 src={item.image}
//                 alt={item.name}
//                 className="h-16 w-16 shrink-0 rounded-2xl border border-gray-100 object-cover shadow-sm"
//               />
//               <div className="min-w-0 flex-1">
//                 <p className="text-xs font-bold uppercase tracking-wider text-emerald-500">
//                   {initialReview ? "Edit Your Review" : "Write a Review"}
//                 </p>
//                 <p className="mt-1 truncate text-lg font-bold text-gray-900">
//                   {item.name}
//                 </p>
//               </div>
//             </div>

//             <form onSubmit={handleSubmit}>
//               <div className="mb-8">
//                 <label className="mb-3 block text-sm font-semibold text-gray-700">
//                   Your Rating <span className="text-red-500">*</span>
//                 </label>

//                 <div className="flex flex-col items-center gap-4 rounded-2xl border border-gray-200 bg-gray-50 px-6 py-6 sm:flex-row sm:justify-center">
//                   <div className="flex items-center gap-1">
//                     {Array.from({ length: 5 }).map((_, index) => {
//                       const starValue = index + 1;
//                       const isFilled = starValue <= displayRating;

//                       return (
//                         <button
//                           key={index}
//                           type="button"
//                           onClick={() => handleStarClick(starValue)}
//                           onMouseEnter={() => setHoveredStar(starValue)}
//                           onMouseLeave={() => setHoveredStar(0)}
//                           className={`rounded-lg p-1 transition-transform duration-200 ${
//                             hoveredStar === starValue
//                               ? "scale-125"
//                               : "scale-100 hover:scale-110"
//                           }`}
//                           aria-label={`Rate ${starValue} out of 5`}
//                         >
//                           <Star
//                             className={`h-10 w-10 transition-colors duration-200 ${
//                               isFilled
//                                 ? "fill-amber-400 text-amber-400 drop-shadow-md"
//                                 : "text-gray-300"
//                             }`}
//                           />
//                         </button>
//                       );
//                     })}
//                   </div>

//                   <div className="min-w-[100px] text-center">
//                     {displayRating > 0 ? (
//                       <>
//                         <span className="text-xl font-bold text-gray-900">
//                           {displayRating}
//                         </span>
//                         <span className="text-sm text-gray-400">/5</span>
//                         <p
//                           className={`mt-0.5 text-sm font-semibold ${ratingColor}`}
//                         >
//                           {ratingLabel}
//                         </p>
//                       </>
//                     ) : (
//                       <p className="text-sm text-gray-400">Select rating</p>
//                     )}
//                   </div>
//                 </div>
//               </div>

//               <div className="mb-7">
//                 <div className="mb-2.5 flex items-center justify-between">
//                   <label
//                     htmlFor="review-text"
//                     className="text-sm font-semibold text-gray-700"
//                   >
//                     Your Review{" "}
//                     <span className="font-normal text-gray-400">(optional)</span>
//                   </label>

//                   <span
//                     className={`text-xs font-medium ${
//                       isOverLimit ? "text-red-500" : "text-gray-400"
//                     }`}
//                   >
//                     {wordCount} / {MAX_WORDS} words
//                   </span>
//                 </div>

//                 <textarea
//                   id="review-text"
//                   value={review}
//                   onChange={handleReviewChange}
//                   disabled={submitting}
//                   rows={5}
//                   placeholder="Tell us about your experience... What did you like? What could be improved?"
//                   className={`w-full resize-y rounded-2xl border bg-gray-50 px-5 py-4 text-[15px] leading-relaxed text-gray-900 placeholder-gray-400 outline-none transition-all duration-300 disabled:opacity-60 ${
//                     isOverLimit
//                       ? "border-red-300 focus:border-red-500 focus:ring-4 focus:ring-red-500/10"
//                       : "border-gray-200 focus:border-purple-500 focus:ring-4 focus:ring-purple-500/10"
//                   } focus:bg-white`}
//                   style={{ minHeight: "120px", maxHeight: "260px" }}
//                 />

//                 <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-gray-100">
//                   <div
//                     className={`h-full rounded-full transition-all duration-300 ease-out ${progressColor}`}
//                     style={{ width: `${progressPercent}%` }}
//                   />
//                 </div>

//                 {isOverLimit && (
//                   <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-500">
//                     <AlertTriangle className="h-3.5 w-3.5" />
//                     You've exceeded the {MAX_WORDS} word limit by{" "}
//                     {wordCount - MAX_WORDS} word
//                     {wordCount - MAX_WORDS > 1 ? "s" : ""}.
//                   </p>
//                 )}
//               </div>

//               {error && (
//                 <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
//                   <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
//                   <p className="text-sm font-medium text-red-600">{error}</p>
//                 </div>
//               )}

//               <div className="grid grid-cols-2 gap-4">
//                 <button
//                   type="submit"
//                   disabled={submitting || isOverLimit}
//                   className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 py-4 text-white transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-purple-500/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
//                 >
//                   <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
//                   <div className="relative flex items-center justify-center gap-2 text-sm font-semibold">
//                     {submitting ? (
//                       <>
//                         <Loader2 className="h-4 w-4 animate-spin" />
//                         <span>Submitting...</span>
//                       </>
//                     ) : (
//                       <>
//                         <Send className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
//                         <span>
//                           {initialReview ? "Update Review" : "Submit Review"}
//                         </span>
//                       </>
//                     )}
//                   </div>
//                 </button>

//                 <button
//                   type="button"
//                   onClick={handleClearAll}
//                   disabled={submitting}
//                   className="flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-gray-50 py-4 text-sm font-semibold text-gray-700 transition-all duration-200 hover:border-gray-300 hover:bg-gray-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
//                 >
//                   <RotateCcw className="h-4 w-4" />
//                   <span>Clear All</span>
//                 </button>
//               </div>
//             </form>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// /* ─────────────────────────────────────────────
//    Review Card UI
// ───────────────────────────────────────────── */
// const ReviewCard: React.FC<ReviewCardProps> = ({
//   item,
//   existingReview,
//   onReview,
// }) => {
//   const isReviewed = Boolean(existingReview);

//   return (
//     <div
//       className={`group rounded-2xl border bg-white p-5 transition-all duration-300 hover:shadow-md ${
//         isReviewed
//           ? "border-emerald-200 bg-emerald-50/30"
//           : "border-gray-200 hover:border-purple-200"
//       }`}
//     >
//       <div className="flex gap-4">
//         <img
//           src={item.image}
//           alt={item.name}
//           className="h-20 w-20 shrink-0 rounded-2xl border border-gray-100 object-cover shadow-sm"
//           onError={(event) => {
//             event.currentTarget.src =
//               "https://via.placeholder.com/120?text=Item";
//           }}
//         />

//         <div className="min-w-0 flex-1">
//           <p className="truncate text-base font-bold text-gray-900">
//             {item.name}
//           </p>

//           <p className="mt-1 text-xs text-gray-400">
//             Completed on{" "}
//             {new Date(item.completedAt).toLocaleDateString("en-IN", {
//               day: "numeric",
//               month: "short",
//               year: "numeric",
//             })}
//           </p>

//           {isReviewed ? (
//             <>
//               <div className="mt-2 flex items-center gap-1.5">
//                 <CheckCircle2 className="h-4 w-4 text-emerald-500" />
//                 <span className="text-xs font-semibold text-emerald-600">
//                   Review Submitted
//                 </span>
//               </div>

//               <p className="mt-1 text-xs font-medium text-slate-500">
//                 Your rating: {existingReview?.rating}/5
//               </p>
//             </>
//           ) : (
//             <div className="mt-2 flex items-center gap-1.5">
//               <Star className="h-4 w-4 text-amber-400" />
//               <span className="text-xs font-semibold text-amber-600">
//                 Ready for review
//               </span>
//             </div>
//           )}

//           <div className="mt-3 flex flex-wrap gap-2">
//             {!isReviewed && (
//               <button
//                 type="button"
//                 onClick={() => onReview(item)}
//                 className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-2 text-xs font-bold text-white transition hover:opacity-95 active:scale-[0.97]"
//               >
//                 <Star className="h-3.5 w-3.5" />
//                 Write Review
//               </button>
//             )}

//             <Link
//               to={`/product/${item.productId}`}
//               className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 text-xs font-bold text-gray-600 transition hover:bg-gray-100 active:scale-[0.97]"
//             >
//               <Package className="h-3.5 w-3.5" />
//               View Product
//             </Link>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// /* ─────────────────────────────────────────────
//    Main UI Page
// ───────────────────────────────────────────── */
// const ItemReviews: React.FC = () => {
//   const navigate = useNavigate();

//   const {
//     isLoggedIn,
//     isLoading,
//     isError,
//     refetch,
//     reviewItems,
//     reviewingItem,
//     savedReviews,
//     loadingExistingReviews,
//     openReviewModal,
//     closeReviewModal,
//     handleReviewSubmit,
//   } = useItemReviews();

//   const sortedReviewItems = React.useMemo(() => {
//     const items = [...reviewItems];

//     return items.sort((a, b) => {
//       const aReviewed = Boolean(savedReviews[a.productId]);
//       const bReviewed = Boolean(savedReviews[b.productId]);

//       if (aReviewed !== bReviewed) {
//         return aReviewed ? 1 : -1;
//       }

//       return (
//         new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
//       );
//     });
//   }, [reviewItems, savedReviews]);

//   if (!isLoggedIn) return null;

//   if (isLoading) {
//     return (
//       <div className="min-h-screen bg-white px-4 py-16">
//         <div className="mx-auto max-w-5xl">
//           <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
//             <div className="flex items-center gap-3">
//               <div className="h-5 w-5 animate-spin rounded-full border-2 border-purple-600 border-t-transparent" />
//               <p className="text-sm font-semibold text-gray-500">
//                 Loading review items...
//               </p>
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   if (isError) {
//     return (
//       <div className="min-h-screen bg-white px-4 py-16">
//         <div className="mx-auto max-w-5xl">
//           <div className="rounded-3xl border border-red-200 bg-white p-8 shadow-sm">
//             <div className="mb-4 flex items-center gap-3">
//               <AlertTriangle className="h-6 w-6 text-red-500" />
//               <h1 className="text-2xl font-bold text-gray-900">
//                 Could not load item reviews
//               </h1>
//             </div>

//             <p className="mb-6 text-sm text-gray-500">
//               Something went wrong. Please try again.
//             </p>

//             <div className="grid max-w-sm grid-cols-2 gap-3">
//               <button
//                 type="button"
//                 onClick={() => refetch()}
//                 className="rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 px-5 py-3 text-sm font-bold text-white transition hover:opacity-95 active:scale-[0.98]"
//               >
//                 Retry
//               </button>

//               <Link
//                 to="/account"
//                 className="flex items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 px-5 py-3 text-sm font-bold text-gray-700 transition hover:bg-gray-100"
//               >
//                 Back to Account
//               </Link>
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <>
//       {reviewingItem && (
//         <ReviewModal
//           item={reviewingItem}
//           initialReview={savedReviews[reviewingItem.productId] ?? null}
//           onClose={closeReviewModal}
//           onSubmit={handleReviewSubmit}
//         />
//       )}

//       <div className="relative min-h-screen bg-white">
//         <div className="pointer-events-none absolute inset-0 overflow-hidden">
//           <div
//             className="animate-blob absolute -left-20 top-0 h-96 w-96 rounded-full blur-3xl"
//             style={{ backgroundColor: "rgba(147,51,234,0.06)" }}
//           />
//           <div
//             className="animate-blob animation-delay-2000 absolute -right-20 top-40 h-96 w-96 rounded-full blur-3xl"
//             style={{ backgroundColor: "rgba(16,185,129,0.06)" }}
//           />
//         </div>

//         <div className="relative mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
//           <button
//             type="button"
//             onClick={() => navigate("/account")}
//             className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-gray-900"
//           >
//             <ArrowLeft className="h-4 w-4" />
//             Back to Account
//           </button>

//           <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-lg shadow-gray-100/50 sm:p-8">
//             <div className="mb-1 flex items-center gap-3">
//               <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 shadow-md">
//                 <MessageSquarePlus className="h-5 w-5 text-white" />
//               </div>
//               <p className="text-xs font-bold uppercase tracking-[0.3em] text-purple-600">
//                 Item Reviews
//               </p>
//             </div>

//             <h1 className="mt-3 text-3xl font-bold text-gray-900">
//               Completed Items
//             </h1>

//             <p className="mt-2 text-sm text-gray-500">
//               Items from completed orders appear here — tap "Write Review" to
//               submit review on that same product.
//             </p>

//             {loadingExistingReviews && (
//               <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">
//                 <Loader2 className="h-3.5 w-3.5 animate-spin" />
//                 Checking your submitted reviews...
//               </div>
//             )}

//             {sortedReviewItems.length === 0 ? (
//               <div className="mt-8 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
//                 <Package className="mx-auto h-12 w-12 text-gray-300" />
//                 <h2 className="mt-4 text-xl font-bold text-gray-900">
//                   No completed items yet
//                 </h2>
//                 <p className="mt-2 text-sm text-gray-500">
//                   Once an order is completed, its items will appear here for
//                   review.
//                 </p>
//                 <Link
//                   to="/"
//                   className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 text-sm font-semibold text-white transition hover:opacity-95 active:scale-[0.98]"
//                 >
//                   Continue Shopping
//                 </Link>
//               </div>
//             ) : (
//               <div className="mt-8 grid gap-4 sm:grid-cols-2">
//                 {sortedReviewItems.map((item) => (
//                   <ReviewCard
//                     key={item.reviewKey}
//                     item={item}
//                     existingReview={savedReviews[item.productId] ?? null}
//                     onReview={openReviewModal}
//                   />
//                 ))}
//               </div>
//             )}
//           </div>
//         </div>
//       </div>

//       <style>{`
//         @keyframes blob {
//           0%, 100% { transform: translate(0, 0) scale(1); }
//           33% { transform: translate(30px, -50px) scale(1.1); }
//           66% { transform: translate(-20px, 20px) scale(0.9); }
//         }

//         .animate-blob {
//           animation: blob 7s infinite;
//         }

//         .animation-delay-2000 {
//           animation-delay: 2s;
//         }
//       `}</style>
//     </>
//   );
// };

// export default ItemReviews;







import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Star,
  CheckCircle2,
  AlertTriangle,
  X,
  Package,
  ArrowLeft,
  Loader2,
  ChevronRight,
  ShieldCheck,
  Pencil,
} from "lucide-react";
import type { ReviewCardProps, ReviewModalProps } from "../Interface/Review";
import {
  MAX_WORDS,
  getWordCount,
  ratingLabels,
  useItemReviews,
} from "../Hooks/ItemReview";

/* ───────────────────────────────────────────── */
/*  Amazon-style Star Rating Row                 */
/* ───────────────────────────────────────────── */
const StarRatingDisplay: React.FC<{ rating: number; size?: string }> = ({
  rating,
  size = "h-4 w-4",
}) => (
  <div className="inline-flex items-center gap-0.5">
    {Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className={`${size} ${
          i < rating
            ? "fill-[#FFA41C] text-[#FFA41C]"
            : "fill-gray-200 text-gray-200"
        }`}
      />
    ))}
  </div>
);

/* ───────────────────────────────────────────── */
/*  Amazon-style Review Modal                    */
/* ───────────────────────────────────────────── */
const ReviewModal: React.FC<ReviewModalProps> = ({
  item,
  initialReview = null,
  onClose,
  onSubmit,
}) => {
  const [rating, setRating] = useState(initialReview?.rating ?? 0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [review, setReview] = useState(initialReview?.review ?? "");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const wordCount = getWordCount(review);
  const isOverLimit = wordCount > MAX_WORDS;
  const displayRating = hoveredStar || rating;

  const starLabels: Record<number, string> = {
    1: "I hate it",
    2: "I don't like it",
    3: "It's okay",
    4: "I like it",
    5: "I love it",
  };

  useEffect(() => {
    setRating(initialReview?.rating ?? 0);
    setHoveredStar(0);
    setReview(initialReview?.review ?? "");
    setError("");
    setSubmitted(false);
    setSubmitting(false);
  }, [item.productId, initialReview]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const handleReviewChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setReview(e.target.value);
      if (error) setError("");
    },
    [error]
  );

  const handleStarClick = useCallback(
    (star: number) => {
      setRating(star);
      if (error) setError("");
    },
    [error]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      setError("Please select a star rating.");
      return;
    }
    if (isOverLimit) {
      setError(`Review exceeds the ${MAX_WORDS} word limit.`);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await onSubmit({
        productId: item.productId,
        rating,
        review: review.trim(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to submit review. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClearAll = () => {
    setRating(0);
    setHoveredStar(0);
    setReview("");
    setError("");
    setSubmitted(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 px-4 py-8 sm:items-center sm:py-6">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl rounded-lg border border-gray-300 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-bold text-[#0F1111]">
            {initialReview ? "Edit Your Review" : "Create Review"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submitted ? (
          /* ── Success State ── */
          <div className="px-6 py-8">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#067D62]">
                <CheckCircle2 className="h-8 w-8 text-white" strokeWidth={2} />
              </div>

              <h3 className="text-xl font-bold text-[#0F1111]">
                Thank you for your review!
              </h3>
              <p className="mt-1.5 text-sm text-[#565959]">
                Your feedback helps other customers make better decisions.
              </p>

              {/* Review summary */}
              <div className="mx-auto mt-6 max-w-sm rounded-lg border border-gray-200 bg-[#F7F8F8] p-4">
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-14 w-14 rounded-md border border-gray-200 object-cover"
                  />
                  <div className="min-w-0 flex-1 text-left">
                    <p className="truncate text-sm font-medium text-[#0F1111]">
                      {item.name}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <StarRatingDisplay rating={rating} />
                      <span className="text-xs font-medium text-[#565959]">
                        {starLabels[rating]}
                      </span>
                    </div>
                  </div>
                </div>

                {review.trim() && (
                  <p className="mt-3 border-t border-gray-200 pt-3 text-left text-sm leading-relaxed text-[#333]">
                    "{review.trim()}"
                  </p>
                )}
              </div>

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setError("");
                  }}
                  className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-[#0F1111] shadow-sm transition hover:bg-[#F7FAFA] active:bg-[#EDEDED]"
                >
                  Edit Review
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-5 py-2.5 text-sm font-medium text-[#0F1111] shadow-sm transition hover:from-[#F5D78E] hover:to-[#EEB933] active:from-[#F2C94C] active:to-[#E5A800]"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ── Form State ── */
          <form onSubmit={handleSubmit}>
            {/* Product info */}
            <div className="border-b border-gray-200 px-6 py-4">
              <div className="flex items-center gap-4">
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-[72px] w-[72px] shrink-0 rounded-md border border-gray-200 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium leading-snug text-[#007185] hover:text-[#C7511F] hover:underline">
                    <Link to={`/product/${item.productId}`}>{item.name}</Link>
                  </p>
                </div>
              </div>
            </div>

            {/* Overall Rating */}
            <div className="border-b border-gray-200 px-6 py-5">
              <h3 className="mb-3 text-base font-bold text-[#0F1111]">
                Overall rating
              </h3>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, index) => {
                    const starValue = index + 1;
                    const isFilled = starValue <= displayRating;

                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => handleStarClick(starValue)}
                        onMouseEnter={() => setHoveredStar(starValue)}
                        onMouseLeave={() => setHoveredStar(0)}
                        className="group/star rounded p-0.5 transition-transform hover:scale-110"
                        aria-label={`Rate ${starValue} out of 5`}
                      >
                        <Star
                          className={`h-9 w-9 transition-colors ${
                            isFilled
                              ? "fill-[#FFA41C] text-[#FFA41C]"
                              : "fill-gray-200 text-gray-200 group-hover/star:fill-[#FFA41C]/30 group-hover/star:text-[#FFA41C]/30"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {displayRating > 0 && (
                  <span className="text-sm font-medium text-[#0F1111]">
                    {starLabels[displayRating]}
                  </span>
                )}
              </div>
            </div>

            {/* Written Review */}
            <div className="px-6 py-5">
              <h3 className="mb-1 text-base font-bold text-[#0F1111]">
                Add a written review
              </h3>
              <p className="mb-3 text-xs text-[#565959]">
                Share your experience to help other buyers (optional)
              </p>

              <textarea
                id="review-text"
                value={review}
                onChange={handleReviewChange}
                disabled={submitting}
                rows={5}
                placeholder="What did you like or dislike? What did you use this product for?"
                className={`w-full resize-y rounded-lg border px-4 py-3 text-sm leading-relaxed text-[#0F1111] placeholder-[#AAB7B8] outline-none transition ${
                  isOverLimit
                    ? "border-[#D00] focus:border-[#D00] focus:shadow-[0_0_0_3px_rgba(221,0,0,0.1)]"
                    : "border-gray-300 focus:border-[#007185] focus:shadow-[0_0_0_3px_rgba(0,113,133,0.15)]"
                } disabled:bg-[#F7F8F8] disabled:opacity-60`}
                style={{ minHeight: "100px", maxHeight: "240px" }}
              />

              <div className="mt-2 flex items-center justify-between">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-gray-100 mr-3">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isOverLimit
                        ? "bg-[#D00]"
                        : wordCount > MAX_WORDS * 0.9
                        ? "bg-[#FFA41C]"
                        : "bg-[#067D62]"
                    }`}
                    style={{
                      width: `${Math.min(
                        (wordCount / MAX_WORDS) * 100,
                        100
                      )}%`,
                    }}
                  />
                </div>
                <span
                  className={`shrink-0 text-xs ${
                    isOverLimit
                      ? "font-semibold text-[#D00]"
                      : "text-[#565959]"
                  }`}
                >
                  {wordCount}/{MAX_WORDS} words
                </span>
              </div>

              {isOverLimit && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-[#D00]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Exceeded by {wordCount - MAX_WORDS} word
                  {wordCount - MAX_WORDS > 1 ? "s" : ""}
                </p>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="mx-6 mb-4 flex items-start gap-2.5 rounded-lg border border-[#CC0C39]/20 bg-[#FFF5F5] px-4 py-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#CC0C39]" />
                <p className="text-sm text-[#CC0C39]">{error}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4">
              <button
                type="button"
                onClick={handleClearAll}
                disabled={submitting}
                className="text-sm font-medium text-[#007185] transition hover:text-[#C7511F] hover:underline disabled:opacity-50"
              >
                Clear all
              </button>

              <button
                type="submit"
                disabled={submitting || isOverLimit}
                className="min-w-[140px] rounded-lg border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-6 py-2.5 text-sm font-medium text-[#0F1111] shadow-sm transition hover:from-[#F5D78E] hover:to-[#EEB933] active:from-[#F2C94C] active:to-[#E5A800] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting…
                  </span>
                ) : initialReview ? (
                  "Update"
                ) : (
                  "Submit"
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

/* ───────────────────────────────────────────── */
/*  Amazon-style Review Card                     */
/* ───────────────────────────────────────────── */
const ReviewCard: React.FC<ReviewCardProps> = ({
  item,
  existingReview,
  onReview,
}) => {
  const isReviewed = Boolean(existingReview);

  return (
    <div
      className={`group relative rounded-lg border bg-white transition-shadow duration-200 hover:shadow-md ${
        isReviewed ? "border-[#067D62]/30" : "border-gray-200"
      }`}
    >
      {/* Reviewed badge */}
      {isReviewed && (
        <div className="absolute -top-2.5 right-4 z-10 flex items-center gap-1 rounded-full bg-[#067D62] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
          <CheckCircle2 className="h-3 w-3" />
          Reviewed
        </div>
      )}

      <div className="p-4 sm:p-5">
        <div className="flex gap-4">
          {/* Product Image */}
          <Link
            to={`/product/${item.productId}`}
            className="shrink-0"
          >
            <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-[#F7F8F8]">
              <img
                src={item.image}
                alt={item.name}
                className="h-24 w-24 object-contain p-1 transition-transform duration-300 group-hover:scale-105"
                onError={(event) => {
                  event.currentTarget.src =
                    "https://via.placeholder.com/120?text=Item";
                }}
              />
            </div>
          </Link>

          {/* Product Info */}
          <div className="min-w-0 flex-1">
            <Link
              to={`/product/${item.productId}`}
              className="line-clamp-2 text-sm font-medium leading-snug text-[#007185] transition hover:text-[#C7511F] hover:underline"
            >
              {item.name}
            </Link>

            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#565959]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#067D62]" />
              <span>
                Delivered{" "}
                {new Date(item.completedAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </p>

            {/* Existing review display */}
            {isReviewed && existingReview && (
              <div className="mt-3">
                <div className="flex items-center gap-2">
                  <StarRatingDisplay rating={existingReview.rating} />
                  <span className="text-xs font-medium text-[#0F1111]">
                    {ratingLabels[existingReview.rating]}
                  </span>
                </div>
                {existingReview.review && (
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#333]">
                    {existingReview.review}
                  </p>
                )}
              </div>
            )}

            {/* Action buttons */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {isReviewed ? (
                <button
                  type="button"
                  onClick={() => onReview(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-[#0F1111] shadow-sm transition hover:bg-[#F7FAFA] active:bg-[#EDEDED]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit your review
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onReview(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-4 py-2 text-xs font-medium text-[#0F1111] shadow-sm transition hover:from-[#F5D78E] hover:to-[#EEB933] active:from-[#F2C94C] active:to-[#E5A800]"
                >
                  <Star className="h-3.5 w-3.5" />
                  Write a review
                </button>
              )}

              <Link
                to={`/product/${item.productId}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#007185] transition hover:text-[#C7511F] hover:underline"
              >
                View product
                <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ───────────────────────────────────────────── */
/*  Main Page                                    */
/* ───────────────────────────────────────────── */
const ItemReviews: React.FC = () => {
  const navigate = useNavigate();

  const {
    isLoggedIn,
    isLoading,
    isError,
    refetch,
    reviewItems,
    reviewingItem,
    savedReviews,
    loadingExistingReviews,
    openReviewModal,
    closeReviewModal,
    handleReviewSubmit,
  } = useItemReviews();

  const reviewedCount = React.useMemo(
    () =>
      reviewItems.filter((item) => Boolean(savedReviews[item.productId]))
        .length,
    [reviewItems, savedReviews]
  );

  const sortedReviewItems = React.useMemo(() => {
    const items = [...reviewItems];
    return items.sort((a, b) => {
      const aReviewed = Boolean(savedReviews[a.productId]);
      const bReviewed = Boolean(savedReviews[b.productId]);
      if (aReviewed !== bReviewed) return aReviewed ? 1 : -1;
      return (
        new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      );
    });
  }, [reviewItems, savedReviews]);

  if (!isLoggedIn) return null;

  /* Loading */
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#EAEDED]">
        <div className="mx-auto max-w-4xl px-4 py-10">
          <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#FF9900] border-t-transparent" />
              <p className="text-sm text-[#565959]">
                Loading your review items…
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Error */
  if (isError) {
    return (
      <div className="min-h-screen bg-[#EAEDED]">
        <div className="mx-auto max-w-4xl px-4 py-10">
          <div className="rounded-lg border border-[#CC0C39]/20 bg-white p-8 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <AlertTriangle className="h-6 w-6 text-[#CC0C39]" />
              <h1 className="text-lg font-bold text-[#0F1111]">
                There was a problem loading your reviews
              </h1>
            </div>
            <p className="mb-6 text-sm text-[#565959]">
              We couldn't retrieve your items. Please try again.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => refetch()}
                className="rounded-lg border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-5 py-2.5 text-sm font-medium text-[#0F1111] shadow-sm transition hover:from-[#F5D78E] hover:to-[#EEB933]"
              >
                Try again
              </button>
              <Link
                to="/account"
                className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-[#0F1111] shadow-sm transition hover:bg-[#F7FAFA]"
              >
                Back to Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {reviewingItem && (
        <ReviewModal
          item={reviewingItem}
          initialReview={savedReviews[reviewingItem.productId] ?? null}
          onClose={closeReviewModal}
          onSubmit={handleReviewSubmit}
        />
      )}

      <div className="min-h-screen bg-[#EAEDED]">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="mb-4">
            <button
              type="button"
              onClick={() => navigate("/account")}
              className="inline-flex items-center gap-1.5 text-sm text-[#007185] transition hover:text-[#C7511F] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Your Account
            </button>
          </nav>

          {/* Main Card */}
          <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
            {/* Header */}
            <div className="border-b border-gray-200 px-6 py-5">
              <h1 className="text-2xl font-bold text-[#0F1111]">
                Review Your Purchases
              </h1>
              <p className="mt-1 text-sm text-[#565959]">
                Share your experience to help other customers
              </p>

              {/* Stats */}
              {reviewItems.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-4 rounded-lg bg-[#F7F8F8] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-[#565959]" />
                    <span className="text-sm text-[#0F1111]">
                      <strong>{reviewItems.length}</strong> item
                      {reviewItems.length !== 1 ? "s" : ""} to review
                    </span>
                  </div>

                  <div className="h-4 w-px bg-gray-300" />

                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#067D62]" />
                    <span className="text-sm text-[#0F1111]">
                      <strong>{reviewedCount}</strong> reviewed
                    </span>
                  </div>

                  {reviewItems.length > 0 && (
                    <>
                      <div className="h-4 w-px bg-gray-300" />
                      <div className="flex items-center gap-2">
                        <Star className="h-4 w-4 text-[#FFA41C]" />
                        <span className="text-sm text-[#0F1111]">
                          <strong>
                            {reviewItems.length - reviewedCount}
                          </strong>{" "}
                          pending
                        </span>
                      </div>
                    </>
                  )}

                  {loadingExistingReviews && (
                    <>
                      <div className="h-4 w-px bg-gray-300" />
                      <div className="flex items-center gap-1.5">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#565959]" />
                        <span className="text-xs text-[#565959]">
                          Syncing…
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Items List */}
            {sortedReviewItems.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <Package className="mx-auto h-16 w-16 text-gray-300" />
                <h2 className="mt-4 text-lg font-bold text-[#0F1111]">
                  No items to review
                </h2>
                <p className="mt-1.5 text-sm text-[#565959]">
                  Once your orders are delivered, you can review the items here.
                </p>
                <Link
                  to="/"
                  className="mt-6 inline-flex items-center gap-2 rounded-lg border border-[#FCD200] bg-gradient-to-b from-[#F7DFA5] to-[#F0C14B] px-6 py-2.5 text-sm font-medium text-[#0F1111] shadow-sm transition hover:from-[#F5D78E] hover:to-[#EEB933]"
                >
                  Continue shopping
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {sortedReviewItems.map((item) => (
                  <div key={item.reviewKey} className="px-2 py-2 sm:px-4 sm:py-3">
                    <ReviewCard
                      item={item}
                      existingReview={savedReviews[item.productId] ?? null}
                      onReview={openReviewModal}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer info */}
          <p className="mt-4 text-center text-xs text-[#565959]">
            Your reviews help millions of customers make better purchase
            decisions.
          </p>
        </div>
      </div>
    </>
  );
};

export default ItemReviews;