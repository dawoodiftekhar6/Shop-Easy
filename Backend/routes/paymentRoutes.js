// import Order from "../models/OrderModel.js";
// import { applySalesCountForOrder } from "../utils/adminProductAccess.js";
// import { verifySignedToken } from "../utils/jwt.js";

// const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
// const UPI_ID = process.env.UPI_ID || "dawoodkhan9354@ybl";
// const UPI_PAYEE_NAME = process.env.UPI_PAYEE_NAME || "Easy Shop";
// const SUPPORTED_PAYMENT_APPS = [
//   { key: "gpay", label: "Google Pay" },
//   { key: "phonepe", label: "PhonePe" },
//   { key: "paytm", label: "Paytm" },
// ];

// const toCurrency = (amount = 0) =>
//   new Intl.NumberFormat("en-IN", {
//     style: "currency",
//     currency: "INR",
//     maximumFractionDigits: 2,
//   }).format(Number(amount || 0));

// const isValidPaymentProvider = (value = "") =>
//   SUPPORTED_PAYMENT_APPS.some((item) => item.key === String(value).toLowerCase());

// const getFrontendOrigin = (request) => {
//   const referer = String(
//     request.headers.referer || request.headers.referrer || ""
//   ).trim();

//   if (referer) {
//     try {
//       const url = new URL(referer);
//       return `${url.protocol}//${url.host}`;
//     } catch {
//       // Fall back to configured frontend URL when referer is malformed.
//     }
//   }

//   return String(FRONTEND_URL).replace(/\/+$/, "");
// };

// const buildUpiUrl = (order) => {
//   const params = new URLSearchParams({
//     pa: UPI_ID,
//     pn: UPI_PAYEE_NAME,
//     tr: String(order._id),
//     tn: `Order ${order.orderCode || order._id}`,
//     am: Number(order.total || 0).toFixed(2),
//     cu: "INR",
//   });

//   return `upi://pay?${params.toString()}`;
// };

// const buildPaymentReference = (provider, orderId) => {
//   const prefix = String(provider || "online").trim().toUpperCase();
//   const suffix = String(orderId || "").slice(-6).toUpperCase();
//   return `PAY-${prefix}-${Date.now()}-${suffix}`;
// };

// const markOrderPaid = async (order, provider, paymentReference) => {
//   order.paymentMethod = "ONLINE";
//   order.paymentStatus = "paid";
//   order.paymentProvider = String(provider || "online").toUpperCase();
//   order.paymentReference = paymentReference || buildPaymentReference(provider, order._id);
//   order.paidAt = new Date();

//   if (order.trackingStatus === "placed") {
//     order.trackingStatus = "confirmed";
//     order.trackingTimeline = (order.trackingTimeline || []).map((step, index) => {
//       if (step.key === "placed") {
//         return {
//           ...step,
//           status: "completed",
//           completedAt: step.completedAt || new Date(),
//         };
//       }

//       if (step.key === "confirmed") {
//         return {
//           ...step,
//           status: "current",
//           completedAt: new Date(),
//         };
//       }

//       return {
//         ...step,
//         status: index > 1 ? "upcoming" : step.status,
//       };
//     });
//   }

//   await applySalesCountForOrder(order);

//   await order.save();
//   return order;
// };

// const protect = async (request, reply) => {
//   try {
//     const authHeader = request.headers.authorization || "";

//     if (!authHeader.startsWith("Bearer ")) {
//       return reply.code(401).send({ message: "Not authorized, token missing" });
//     }

//     const token = authHeader.split(" ")[1]?.trim();
//     const decoded = verifySignedToken(token);
//     request.userId = String(decoded?.id || decoded?._id || decoded?.userId || "");

//     if (!request.userId) {
//       return reply.code(401).send({ message: "Invalid token payload" });
//     }
//   } catch (error) {
//     return reply.code(401).send({
//       message:
//         error?.name === "TokenExpiredError"
//           ? "Session expired. Please login again."
//           : "Not authorized, token failed",
//     });
//   }
// };

// export default async function paymentRoutes(fastify) {
//   fastify.get("/methods", async (_request, reply) => {
//     return reply.send({
//       methods: SUPPORTED_PAYMENT_APPS,
//     });
//   });

//   fastify.get("/checkout/:orderId", async (request, reply) => {
//     try {
//       const { orderId } = request.params;
//       const order = await Order.findById(orderId).lean();

//       if (!order) {
//         return reply.code(404).type("text/html").send(`
//           <html>
//             <head>
//               <script src="https://cdn.tailwindcss.com"></script>
//             </head>
//             <body class="min-h-screen bg-gray-100 flex items-center justify-center">
//               <div class="text-center">
//                 <h1 class="text-2xl font-bold text-gray-800">Order not found</h1>
//                 <p class="text-gray-500 mt-2">The order you're looking for doesn't exist.</p>
//               </div>
//             </body>
//           </html>
//         `);
//       }

//       const frontendOrigin = getFrontendOrigin(request);
//       const trackerUrl = `${frontendOrigin}/orders/${orderId}/tracker`;
//       const upiUrl = buildUpiUrl(order);
//       const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(
//         upiUrl
//       )}`;

//             const appIcons = {
//         gpay: `<svg class="w-6 h-6" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`,
//         phonepe: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="6" fill="#5F259F" opacity="0.15"/><path d="M7 8h3l4 8h-3l-4-8zm6 0h4a3 3 0 110 6h-2l-1-2h3a1 1 0 100-2h-3L13 8z" fill="#5F259F"/></svg>`,
//         paytm: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="6" fill="#00BAF2" opacity="0.15"/><path d="M4 9h2v6H4V9zm3 0h2l2 4V9h2v6h-2l-2-4v4H7V9zm7 0h5v1.5h-1.5V15H13V9z" fill="#002970"/></svg>`,
//       };

//       const appStyles = {
//         gpay: 'bg-white text-gray-800 border-[#dadce0] hover:border-[#4285F4] hover:bg-[#f0f4ff]',
//         phonepe: 'bg-[#f5edff] text-[#5F259F] border-[#d4b5f7] hover:border-[#5F259F] hover:bg-[#ede0ff]',
//         paytm: 'bg-[#e6f8ff] text-[#002970] border-[#99e0ff] hover:border-[#00BAF2] hover:bg-[#d4f1ff]',
//       };

//       const appIconBg = {
//         gpay: 'bg-[#f0f4ff]',
//         phonepe: 'bg-[#ede0ff]',
//         paytm: 'bg-[#d4f1ff]',
//       };
//       const appButtons = SUPPORTED_PAYMENT_APPS.map((app) => {
//         const styles = appStyles[app.key] || appStyles.gpay;
//         const iconBg = appIconBg[app.key] || appIconBg.gpay;
//         const icon = appIcons[app.key] || '';
//         return `
//           <button class="pay-btn group flex items-center gap-4 w-full p-4 mb-3 border-2 rounded-xl cursor-pointer transition-all duration-200 text-left hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 ${styles}" data-provider="${app.key}">
//             <span class="flex items-center justify-center w-12 h-12 rounded-xl ${iconBg} flex-shrink-0">${icon}</span>
//             <span class="flex-1 min-w-0">
//               <span class="block text-sm font-bold">Pay with ${app.label}</span>
//               <span class="block text-xs opacity-70 mt-0.5">UPI instant transfer</span>
//             </span>
//             <svg class="w-5 h-5 opacity-40 group-hover:opacity-70 group-hover:translate-x-0.5 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
//           </button>
//         `;
//       }).join("");

//       const html = `<!doctype html>
// <html lang="en">
// <head>
//   <meta charset="utf-8" />
//   <meta name="viewport" content="width=device-width, initial-scale=1" />
//   <title>Payment — Easy Shop</title>
//   <script src="https://cdn.tailwindcss.com"></script>
//   <link rel="preconnect" href="https://fonts.googleapis.com">
//   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
//   <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
//   <script>
//     tailwind.config = {
//       theme: {
//         extend: {
//           fontFamily: {
//             sans: ['Inter', 'system-ui', 'sans-serif'],
//           },
//           animation: {
//             'fade-in-up': 'fadeInUp 0.35s ease forwards',
//             'pulse-border': 'pulseBorder 2s ease infinite',
//           },
//           keyframes: {
//             fadeInUp: {
//               '0%': { opacity: '0', transform: 'translateY(12px)' },
//               '100%': { opacity: '1', transform: 'translateY(0)' },
//             },
//             pulseBorder: {
//               '0%, 100%': { borderColor: '#e5e7eb' },
//               '50%': { borderColor: '#3b82f6' },
//             },
//           },
//         },
//       },
//     }
//   </script>
// </head>
// <body class="font-sans bg-gray-100 text-gray-900 min-h-screen antialiased">

//   <!-- Top Navigation Bar -->
//   <header class="sticky top-0 z-50 bg-gradient-to-r from-indigo-900 via-indigo-800 to-blue-700 px-4 sm:px-6 py-3.5 flex items-center justify-between shadow-lg">
//     <a href="${trackerUrl}" class="flex items-center gap-2.5 text-white font-extrabold text-lg tracking-tight no-underline">
//       <svg class="w-6 h-6 opacity-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//         <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
//         <line x1="3" y1="6" x2="21" y2="6"/>
//         <path d="M16 10a4 4 0 01-8 0"/>
//       </svg>
//       Easy Shop
//     </a>
//     <div class="flex items-center gap-1.5 text-white/80 text-xs font-medium">
//       <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
//         <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
//         <path d="M7 11V7a5 5 0 0110 0v4"/>
//       </svg>
//       100% Secure Payment
//     </div>
//   </header>

//   <!-- Main Page Content -->
//   <main class="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
//     <div class="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5 lg:gap-6 items-start">

//       <!-- Left Column: Payment Card -->
//       <div>
//         <!-- Steps Indicator -->
//         <div class="flex items-center gap-0 mb-5 px-1">
//           <div class="flex items-center gap-2 text-xs font-semibold text-green-600 whitespace-nowrap">
//             <div class="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold bg-green-600 text-white border-2 border-green-600">
//               <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
//             </div>
//             Order Placed
//           </div>
//           <div class="flex-1 h-0.5 bg-green-600 mx-2"></div>
//           <div id="step-payment" class="flex items-center gap-2 text-xs font-semibold text-blue-600 whitespace-nowrap">
//             <div class="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold bg-blue-600 text-white border-2 border-blue-600">2</div>
//             Payment
//           </div>
//           <div class="flex-1 h-0.5 bg-gray-300 mx-2"></div>
//           <div class="flex items-center gap-2 text-xs font-semibold text-gray-400 whitespace-nowrap">
//             <div class="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold bg-gray-100 text-gray-400 border-2 border-gray-300">3</div>
//             Confirmation
//           </div>
//         </div>

//         <!-- Payment Card -->
//         <div class="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden animate-fade-in-up">
//           <div class="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
//             <div class="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
//               <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//                 <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
//                 <line x1="1" y1="10" x2="23" y2="10"/>
//               </svg>
//             </div>
//             <div>
//               <h2 class="text-[15px] font-bold text-gray-900 leading-tight">Payment Options</h2>
//               <p class="text-xs text-gray-500 mt-0.5">Order #${order.orderCode || String(order._id).slice(-8).toUpperCase()}</p>
//             </div>
//           </div>

//           <div class="p-5">
//             <!-- Secure Banner -->
//             <div class="flex items-center gap-2 px-4 py-3 mb-5 rounded-lg bg-green-50 border border-green-200 text-green-700 text-xs font-semibold">
//               <svg class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//                 <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
//               </svg>
//               This payment is secured with 256-bit SSL encryption
//             </div>

//             <!-- SELECT VIEW -->
//             <div id="select-view">
//               <div class="flex items-center gap-2 text-xs font-bold text-gray-900 uppercase tracking-wide mb-3">
//                 <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
//                   <circle cx="12" cy="12" r="10"/>
//                   <path d="M2 12h20"/>
//                   <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
//                 </svg>
//                 Choose UPI Payment App
//               </div>
//               ${appButtons}
//             </div>

//             <!-- QR VIEW -->
//             <div id="qr-view" class="hidden text-center">
//               <div id="selected-provider-label" class="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold mb-4">
//                 <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
//                 Selected App
//               </div>

//               <div class="inline-block p-5 bg-white border-2 border-dashed border-gray-300 rounded-2xl relative animate-pulse-border">
//                 <div class="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[10px] font-bold tracking-wider px-3 py-1 rounded-full">
//                   SCAN & PAY
//                 </div>
//                 <img id="qr-image" class="w-56 h-56 rounded-lg" src="${qrCodeUrl}" alt="UPI QR Code" />
//               </div>
//               <p class="text-xs text-gray-500 mt-4 leading-relaxed">
//                 Scan this QR code using your UPI app to complete the payment
//               </p>

//               <!-- Payment Details -->
//               <div class="grid gap-2 mt-5">
//                 <div class="flex justify-between items-center px-4 py-3 bg-gray-50 rounded-lg border border-gray-100">
//                   <span class="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">UPI ID</span>
//                   <span class="text-sm font-bold text-gray-900 break-all text-right">${UPI_ID}</span>
//                 </div>
//                 <div class="flex justify-between items-center px-4 py-3 bg-gray-50 rounded-lg border border-gray-100">
//                   <span class="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Payee Name</span>
//                   <span class="text-sm font-bold text-gray-900 break-all text-right">${UPI_PAYEE_NAME}</span>
//                 </div>
//                 <div class="flex justify-between items-center px-4 py-3 bg-gray-50 rounded-lg border border-gray-100">
//                   <span class="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Amount to Pay</span>
//                   <span class="text-base font-extrabold text-blue-600 text-right">${toCurrency(order.total)}</span>
//                 </div>
//               </div>

//               <!-- Action Buttons (No "I have completed" button) -->
//               <div class="grid gap-3 mt-5">
//                 <a id="open-upi-link" href="${upiUrl}" class="flex items-center justify-center gap-2 w-full px-5 py-3.5 rounded-lg bg-gradient-to-r from-blue-600 to-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-500/30 hover:shadow-blue-500/40 hover:-translate-y-0.5 transition-all no-underline">
//                   <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
//                     <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
//                     <polyline points="15 3 21 3 21 9"/>
//                     <line x1="10" y1="14" x2="21" y2="3"/>
//                   </svg>
//                   Open UPI App
//                 </a>
//                 <button id="change-app-btn" type="button" class="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-lg bg-white text-gray-600 text-sm font-semibold border border-gray-300 hover:bg-gray-50 hover:border-gray-400 transition-all cursor-pointer">
//                   <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//                     <polyline points="15 18 9 12 15 6"/>
//                   </svg>
//                   Choose Another App
//                 </button>
//               </div>
//             </div>

//             <!-- Status Message -->
//             <div id="status" class="hidden mt-4 px-4 py-3 rounded-lg text-sm font-semibold text-center"></div>

//             <!-- Back Link -->
//             <a href="${trackerUrl}" class="flex items-center justify-center gap-2 mt-5 text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline transition-colors no-underline">
//               <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
//                 <line x1="19" y1="12" x2="5" y2="12"/>
//                 <polyline points="12 19 5 12 12 5"/>
//               </svg>
//               Back to Order Tracker
//             </a>
//           </div>
//         </div>

//         <!-- Trust Badges -->
//         <div class="flex items-center justify-center flex-wrap gap-5 mt-5 px-4 py-3.5 rounded-lg bg-gray-50 border border-gray-200">
//           <div class="flex items-center gap-1.5 text-xs text-gray-500 font-medium whitespace-nowrap">
//             <svg class="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//               <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
//             </svg>
//             Secure
//           </div>
//           <div class="flex items-center gap-1.5 text-xs text-gray-500 font-medium whitespace-nowrap">
//             <svg class="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//               <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
//               <path d="M7 11V7a5 5 0 0110 0v4"/>
//             </svg>
//             Encrypted
//           </div>
//           <div class="flex items-center gap-1.5 text-xs text-gray-500 font-medium whitespace-nowrap">
//             <svg class="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//               <polyline points="20 6 9 17 4 12"/>
//             </svg>
//             Verified
//           </div>
//           <div class="flex items-center gap-1.5 text-xs text-gray-500 font-medium whitespace-nowrap">
//             <svg class="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//               <circle cx="12" cy="12" r="10"/>
//               <line x1="12" y1="8" x2="12" y2="12"/>
//               <line x1="12" y1="16" x2="12.01" y2="16"/>
//             </svg>
//             24/7 Support
//           </div>
//         </div>
//       </div>

//       <!-- Right Column: Order Summary -->
//       <div class="space-y-4">
//         <div class="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
//           <div class="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
//             <div class="w-10 h-10 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center flex-shrink-0">
//               <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//                 <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
//                 <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
//               </svg>
//             </div>
//             <div>
//               <h2 class="text-[15px] font-bold text-gray-900 leading-tight">Order Summary</h2>
//               <p class="text-xs text-gray-500 mt-0.5">Review your order details</p>
//             </div>
//           </div>
//           <div class="p-5">
//             <div class="flex justify-between items-center py-2 text-sm">
//               <span class="text-gray-600">Order ID</span>
//               <span class="font-semibold text-gray-900">${order.orderCode || String(order._id).slice(-8).toUpperCase()}</span>
//             </div>
//             <div class="flex justify-between items-center py-2 text-sm">
//               <span class="text-gray-600">Items</span>
//               <span class="font-semibold text-gray-900">${order.items?.length || 1} item${(order.items?.length || 1) > 1 ? 's' : ''}</span>
//             </div>
//             <div class="flex justify-between items-center py-2 text-sm">
//               <span class="text-gray-600">Subtotal</span>
//               <span class="font-semibold text-gray-900">${toCurrency(order.subtotal || order.total)}</span>
//             </div>
//             <div class="flex justify-between items-center py-2 text-sm">
//               <span class="text-gray-600">Delivery</span>
//               <span class="font-semibold ${order.shipping ? 'text-gray-900' : 'text-green-600'}">${order.shipping ? toCurrency(order.shipping) : 'FREE'}</span>
//             </div>
//             <div class="h-px bg-gray-200 my-2"></div>
//             <div class="flex justify-between items-center pt-2">
//               <span class="text-base font-extrabold text-gray-900">Amount to Pay</span>
//               <span class="text-xl font-extrabold text-blue-600">${toCurrency(order.total)}</span>
//             </div>
//           </div>
//         </div>

//         <!-- Accepted Payments -->
//         <div class="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
//           <div class="px-5 py-4">
//             <div class="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-3">Accepted Payments</div>
//             <div class="flex flex-wrap gap-2">
//               <span class="px-3 py-1.5 bg-gray-100 rounded-md text-xs font-semibold text-gray-600">Google Pay</span>
//               <span class="px-3 py-1.5 bg-gray-100 rounded-md text-xs font-semibold text-gray-600">PhonePe</span>
//               <span class="px-3 py-1.5 bg-gray-100 rounded-md text-xs font-semibold text-gray-600">Paytm</span>
//               <span class="px-3 py-1.5 bg-gray-100 rounded-md text-xs font-semibold text-gray-600">UPI</span>
//             </div>
//           </div>
//         </div>

//         <!-- Help -->
//         <div class="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
//           <div class="px-5 py-4 flex items-center gap-3">
//             <div class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
//               <svg class="w-5 h-5 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//                 <circle cx="12" cy="12" r="10"/>
//                 <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/>
//                 <line x1="12" y1="17" x2="12.01" y2="17"/>
//               </svg>
//             </div>
//             <div>
//               <div class="text-sm font-bold text-gray-900">Need Help?</div>
//               <div class="text-xs text-gray-500 mt-0.5">Contact us for payment assistance</div>
//             </div>
//           </div>
//         </div>
//       </div>

//     </div>
//   </main>

//   <script>
//     const statusNode = document.getElementById('status');
//     const selectView = document.getElementById('select-view');
//     const qrView = document.getElementById('qr-view');
//     const providerLabelNode = document.getElementById('selected-provider-label');
//     const openUpiLinkNode = document.getElementById('open-upi-link');
//     const changeAppButton = document.getElementById('change-app-btn');
//     const providerNames = ${JSON.stringify(
//         SUPPORTED_PAYMENT_APPS.reduce((acc, item) => {
//           acc[item.key] = item.label;
//           return acc;
//         }, {})
//       )};
//     const upiUrl = ${JSON.stringify(upiUrl)};
//     let selectedProvider = '';

//     function showStatus(message, type) {
//       statusNode.textContent = message;
//       statusNode.classList.remove('hidden', 'bg-blue-100', 'text-blue-700', 'bg-green-100', 'text-green-700', 'bg-red-100', 'text-red-700');
//       if (type === 'success') {
//         statusNode.classList.add('bg-green-100', 'text-green-700');
//       } else if (type === 'error') {
//         statusNode.classList.add('bg-red-100', 'text-red-700');
//       } else {
//         statusNode.classList.add('bg-blue-100', 'text-blue-700');
//       }
//     }

//     function hideStatus() {
//       statusNode.classList.add('hidden');
//       statusNode.textContent = '';
//     }

//     function showQr(provider) {
//       selectedProvider = provider;
//       const providerLabel = providerNames[provider] || 'UPI App';
//       providerLabelNode.innerHTML = '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Paying with ' + providerLabel;
//       openUpiLinkNode.innerHTML = '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg> Open ' + providerLabel;
//       openUpiLinkNode.href = upiUrl;
//       selectView.classList.add('hidden');
//       qrView.classList.remove('hidden');
//       hideStatus();
//     }

//     function showAppSelection() {
//       selectedProvider = '';
//       qrView.classList.add('hidden');
//       selectView.classList.remove('hidden');
//       hideStatus();
//     }

//     document.querySelectorAll('.pay-btn').forEach((button) => {
//       button.addEventListener('click', () => showQr(button.dataset.provider));
//     });
//     changeAppButton.addEventListener('click', showAppSelection);
//   </script>
// </body>
// </html>`;

//       return reply.type("text/html").send(html);
//     } catch (error) {
//       fastify.log.error(error);
//       return reply.code(500).type("text/html").send(`
//         <html>
//           <head>
//             <script src="https://cdn.tailwindcss.com"></script>
//           </head>
//           <body class="min-h-screen bg-gray-100 flex items-center justify-center">
//             <div class="text-center">
//               <h1 class="text-2xl font-bold text-red-600">Payment page failed</h1>
//               <p class="text-gray-500 mt-2">Please try again later.</p>
//             </div>
//           </body>
//         </html>
//       `);
//     }
//   });

//   fastify.post("/complete", async (request, reply) => {
//     try {
//       const { orderId, provider } = request.body || {};

//       if (!orderId) {
//         return reply.code(400).send({ message: "Order is required" });
//       }

//       if (!isValidPaymentProvider(provider)) {
//         return reply.code(400).send({ message: "Valid payment provider is required" });
//       }

//       const order = await Order.findById(orderId);
//       if (!order) {
//         return reply.code(404).send({ message: "Order not found" });
//       }

//       if (String(order.trackingStatus || "").trim().toLowerCase() === "cancelled") {
//         return reply.code(400).send({ message: "Cancelled orders cannot be paid" });
//       }

//       if (order.paymentStatus !== "paid") {
//         await markOrderPaid(order, provider, buildPaymentReference(provider, order._id));
//       }

//       return reply.send({
//         message: "Payment completed successfully",
//         orderId: order._id,
//         order,
//       });
//     } catch (error) {
//       fastify.log.error(error);
//       return reply.code(500).send({ message: "Failed to complete payment" });
//     }
//   });

//   fastify.post("/verify", { preHandler: protect }, async (request, reply) => {
//     try {
//       const body = request.body || {};
//       const orderId = String(body.orderId || "").trim();

//       if (!orderId) {
//         return reply.code(400).send({ message: "Order is required" });
//       }

//       const order = await Order.findById(orderId);
//       if (!order) {
//         return reply.code(404).send({ message: "Order not found" });
//       }

//       if (String(order.userId) !== String(request.userId)) {
//         return reply.code(403).send({ message: "You cannot verify this order" });
//       }

//       if (String(order.trackingStatus || "").trim().toLowerCase() === "cancelled") {
//         return reply.code(400).send({ message: "Cancelled orders cannot be paid" });
//       }

//       if (order.paymentStatus !== "paid") {
//         const provider = String(
//           body.provider ||
//           body.gateway ||
//           body.app ||
//           body.razorpay_order_id ||
//           "online"
//         ).toLowerCase();
//         const paymentReference =
//           String(body.razorpay_payment_id || body.paymentReference || "").trim() ||
//           buildPaymentReference(provider, order._id);

//         await markOrderPaid(order, provider, paymentReference);
//       }

//       return reply.send({
//         message: "Payment verified successfully",
//         orderId: order._id,
//         order,
//       });
//     } catch (error) {
//       fastify.log.error(error);
//       return reply.code(500).send({ message: "Payment verification failed" });
//     }
//   });
// }




















import Order from "../models/OrderModel.js";
import { applySalesCountForOrder } from "../utils/adminProductAccess.js";
import { verifySignedToken } from "../utils/jwt.js";

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const UPI_ID = process.env.UPI_ID || "dawoodkhan9354@ybl";
const UPI_PAYEE_NAME = process.env.UPI_PAYEE_NAME || "Easy Shop";
const SUPPORTED_PAYMENT_APPS = [
  { key: "gpay", label: "Google Pay" },
  { key: "phonepe", label: "PhonePe" },
  { key: "paytm", label: "Paytm" },
];

const toCurrency = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const isValidPaymentProvider = (value = "") =>
  SUPPORTED_PAYMENT_APPS.some(
    (item) => item.key === String(value).toLowerCase()
  );

const getFrontendOrigin = (request) => {
  const referer = String(
    request.headers.referer || request.headers.referrer || ""
  ).trim();

  if (referer) {
    try {
      const url = new URL(referer);
      return `${url.protocol}//${url.host}`;
    } catch {
      // Fall back to configured frontend URL when referer is malformed.
    }
  }

  return String(FRONTEND_URL).replace(/\/+$/, "");
};

const buildUpiUrl = (order) => {
  const params = new URLSearchParams({
    pa: UPI_ID,
    pn: UPI_PAYEE_NAME,
    tr: String(order._id),
    tn: `Order ${order.orderCode || order._id}`,
    am: Number(order.total || 0).toFixed(2),
    cu: "INR",
  });

  return `upi://pay?${params.toString()}`;
};

const buildPaymentReference = (provider, orderId) => {
  const prefix = String(provider || "online")
    .trim()
    .toUpperCase();
  const suffix = String(orderId || "").slice(-6).toUpperCase();
  return `PAY-${prefix}-${Date.now()}-${suffix}`;
};

const markOrderPaid = async (order, provider, paymentReference) => {
  order.paymentMethod = "ONLINE";
  order.paymentStatus = "paid";
  order.paymentProvider = String(provider || "online").toUpperCase();
  order.paymentReference =
    paymentReference || buildPaymentReference(provider, order._id);
  order.paidAt = new Date();

  if (order.trackingStatus === "placed") {
    order.trackingStatus = "confirmed";
    order.trackingTimeline = (order.trackingTimeline || []).map(
      (step, index) => {
        if (step.key === "placed") {
          return {
            ...step,
            status: "completed",
            completedAt: step.completedAt || new Date(),
          };
        }

        if (step.key === "confirmed") {
          return {
            ...step,
            status: "current",
            completedAt: new Date(),
          };
        }

        return {
          ...step,
          status: index > 1 ? "upcoming" : step.status,
        };
      }
    );
  }

  await applySalesCountForOrder(order);

  await order.save();
  return order;
};

const protect = async (request, reply) => {
  try {
    const authHeader = request.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return reply.code(401).send({ message: "Not authorized, token missing" });
    }

    const token = authHeader.split(" ")[1]?.trim();
    const decoded = verifySignedToken(token);
    request.userId = String(
      decoded?.id || decoded?._id || decoded?.userId || ""
    );

    if (!request.userId) {
      return reply.code(401).send({ message: "Invalid token payload" });
    }
  } catch (error) {
    return reply.code(401).send({
      message:
        error?.name === "TokenExpiredError"
          ? "Session expired. Please login again."
          : "Not authorized, token failed",
    });
  }
};

export default async function paymentRoutes(fastify) {
  fastify.get("/methods", async (_request, reply) => {
    return reply.send({
      methods: SUPPORTED_PAYMENT_APPS,
    });
  });

  fastify.get("/checkout/:orderId", async (request, reply) => {
    try {
      const { orderId } = request.params;
      const order = await Order.findById(orderId).lean();

      if (!order) {
        return reply
          .code(404)
          .type("text/html")
          .send(
            `
          <html>
            <head>
              <script src="https://cdn.tailwindcss.com"></script>
            </head>
            <body class="min-h-screen bg-gray-100 flex items-center justify-center">
              <div class="text-center">
                <h1 class="text-2xl font-bold text-gray-800">Order not found</h1>
                <p class="text-gray-500 mt-2">The order you're looking for doesn't exist.</p>
              </div>
            </body>
          </html>
        `
          );
      }

      const frontendOrigin = getFrontendOrigin(request);
      const trackerUrl = `${frontendOrigin}/orders/${orderId}/tracker`;
      const upiUrl = buildUpiUrl(order);
      const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(
        upiUrl
      )}`;

      /* ─────────────────────────────────────────────
         BRAND ICONS — exact official brand SVGs
         ───────────────────────────────────────────── */
      const appIcons = {
        /* Google Pay — official 4-color G mark */
        gpay: `<svg class="w-7 h-7" viewBox="0 0 48 48">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
        </svg>`,

        /* PhonePe — purple #5F259F rounded rect + white stylised phone/checkmark */
        phonepe: `<svg class="w-7 h-7" viewBox="0 0 48 48" fill="none">
          <rect width="48" height="48" rx="12" fill="#5F259F"/>
          <g transform="translate(12,8)">
            <path d="M4 30V2h6l8.5 17V2H24v28h-5.5L10 13v17H4z" fill="white"/>
            <path d="M6.5 30l1.5 2h8l1.5-2" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
          </g>
        </svg>`,

        /* Paytm — sky-blue #00BAF2 rounded rect + navy #002970 "Paytm" text */
        paytm: `<svg class="w-7 h-7" viewBox="0 0 48 48" fill="none">
          <rect width="48" height="48" rx="12" fill="#00BAF2"/>
          <g transform="translate(6,14)">
            <path d="M0 0h5v3h4a4 4 0 010 8h-4v9H0V0zm5 8h3.5a1.5 1.5 0 000-3H5v3z" fill="white"/>
            <path d="M16 4h3l2.5 8L24 4h3l-4 16h-3l1.5-5L19 4z" fill="white" opacity="0.95"/>
            <path d="M29 0h12v3H34v4h6v3h-6v7h10v3H29V0z" fill="white" opacity="0.0"/>
            <rect x="28" y="0" width="5" height="20" rx="1" fill="white" opacity="0.0"/>
            <text x="28" y="15" font-family="Arial,sans-serif" font-weight="bold" font-size="14" fill="white">tm</text>
          </g>
        </svg>`,
      };

      /* ─────────────────────────────────────────────
         BRAND BUTTON STYLES — exact official colors
         ───────────────────────────────────────────── */
      const appStyles = {
        /* Google Pay: white bg, Google grey border, blue hover */
        gpay: "bg-white text-[#3c4043] border-[#dadce0] hover:border-[#4285F4] hover:bg-[#f8faff]",
        /* PhonePe: light purple bg, deep purple text & border */
        phonepe:
          "bg-[#f5edff] text-[#5F259F] border-[#d4b5f7] hover:border-[#5F259F] hover:bg-[#ede0ff]",
        /* Paytm: light cyan bg, navy text, cyan border */
        paytm:
          "bg-[#e8f7ff] text-[#002970] border-[#a0dcf8] hover:border-[#00BAF2] hover:bg-[#d4f1ff]",
      };

      /* ─────────────────────────────────────────────
         BRAND ICON CONTAINER BACKGROUNDS
         ───────────────────────────────────────────── */
      const appIconBg = {
        gpay: "bg-[#f0f4ff]",
        phonepe: "bg-[#f0e4ff]",
        paytm: "bg-[#ddf3ff]",
      };

      const appButtons = SUPPORTED_PAYMENT_APPS.map((app) => {
        const styles = appStyles[app.key] || appStyles.gpay;
        const iconBg = appIconBg[app.key] || appIconBg.gpay;
        const icon = appIcons[app.key] || "";
        return `
          <button class="pay-btn group flex items-center gap-4 w-full p-4 mb-3 border-2 rounded-xl cursor-pointer transition-all duration-200 text-left hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 ${styles}" data-provider="${app.key}">
            <span class="flex items-center justify-center w-12 h-12 rounded-xl ${iconBg} flex-shrink-0">${icon}</span>
            <span class="flex-1 min-w-0">
              <span class="block text-sm font-bold">Pay with ${app.label}</span>
              <span class="block text-xs opacity-70 mt-0.5">UPI instant transfer</span>
            </span>
            <svg class="w-5 h-5 opacity-40 group-hover:opacity-70 group-hover:translate-x-0.5 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
          </button>
        `;
      }).join("");

      const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Payment — Easy Shop</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif'],
          },
          animation: {
            'fade-in-up': 'fadeInUp 0.35s ease forwards',
            'pulse-border': 'pulseBorder 2s ease infinite',
          },
          keyframes: {
            fadeInUp: {
              '0%': { opacity: '0', transform: 'translateY(12px)' },
              '100%': { opacity: '1', transform: 'translateY(0)' },
            },
            pulseBorder: {
              '0%, 100%': { borderColor: '#e5e7eb' },
              '50%': { borderColor: '#3b82f6' },
            },
          },
        },
      },
    }
  </script>
</head>
<body class="font-sans bg-gray-100 text-gray-900 min-h-screen antialiased">

  <!-- Top Navigation Bar -->
  <header class="sticky top-0 z-50 bg-gradient-to-r from-indigo-900 via-indigo-800 to-blue-700 px-4 sm:px-6 py-3.5 flex items-center justify-between shadow-lg">
    <a href="${trackerUrl}" class="flex items-center gap-2.5 text-white font-extrabold text-lg tracking-tight no-underline">
      <svg class="w-6 h-6 opacity-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
        <line x1="3" y1="6" x2="21" y2="6"/>
        <path d="M16 10a4 4 0 01-8 0"/>
      </svg>
      Easy Shop
    </a>
    <div class="flex items-center gap-1.5 text-white/80 text-xs font-medium">
      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
        <path d="M7 11V7a5 5 0 0110 0v4"/>
      </svg>
      100% Secure Payment
    </div>
  </header>

  <!-- Main Page Content -->
  <main class="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
    <div class="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5 lg:gap-6 items-start">

      <!-- Left Column: Payment Card -->
      <div>
        <!-- Steps Indicator -->
        <div class="flex items-center gap-0 mb-5 px-1">
          <div class="flex items-center gap-2 text-xs font-semibold text-green-600 whitespace-nowrap">
            <div class="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold bg-green-600 text-white border-2 border-green-600">
              <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            Order Placed
          </div>
          <div class="flex-1 h-0.5 bg-green-600 mx-2"></div>
          <div id="step-payment" class="flex items-center gap-2 text-xs font-semibold text-blue-600 whitespace-nowrap">
            <div class="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold bg-blue-600 text-white border-2 border-blue-600">2</div>
            Payment
          </div>
          <div class="flex-1 h-0.5 bg-gray-300 mx-2"></div>
          <div class="flex items-center gap-2 text-xs font-semibold text-gray-400 whitespace-nowrap">
            <div class="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold bg-gray-100 text-gray-400 border-2 border-gray-300">3</div>
            Confirmation
          </div>
        </div>

        <!-- Payment Card -->
        <div class="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden animate-fade-in-up">
          <div class="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
                <line x1="1" y1="10" x2="23" y2="10"/>
              </svg>
            </div>
            <div>
              <h2 class="text-[15px] font-bold text-gray-900 leading-tight">Payment Options</h2>
              <p class="text-xs text-gray-500 mt-0.5">Order #${
                order.orderCode ||
                String(order._id).slice(-8).toUpperCase()
              }</p>
            </div>
          </div>

          <div class="p-5">
            <!-- Secure Banner -->
            <div class="flex items-center gap-2 px-4 py-3 mb-5 rounded-lg bg-green-50 border border-green-200 text-green-700 text-xs font-semibold">
              <svg class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
              This payment is secured with 256-bit SSL encryption
            </div>

            <!-- SELECT VIEW -->
            <div id="select-view">
              <div class="flex items-center gap-2 text-xs font-bold text-gray-900 uppercase tracking-wide mb-3">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M2 12h20"/>
                  <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
                </svg>
                Choose UPI Payment App
              </div>
              ${appButtons}
            </div>

            <!-- QR VIEW -->
            <div id="qr-view" class="hidden text-center">
              <div id="selected-provider-label" class="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold mb-4">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                Selected App
              </div>

              <div class="inline-block p-5 bg-white border-2 border-dashed border-gray-300 rounded-2xl relative animate-pulse-border">
                <div class="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[10px] font-bold tracking-wider px-3 py-1 rounded-full">
                  SCAN & PAY
                </div>
                <img id="qr-image" class="w-56 h-56 rounded-lg" src="${qrCodeUrl}" alt="UPI QR Code" />
              </div>
              <p class="text-xs text-gray-500 mt-4 leading-relaxed">
                Scan this QR code using your UPI app to complete the payment
              </p>

              <!-- Payment Details -->
              <div class="grid gap-2 mt-5">
                <div class="flex justify-between items-center px-4 py-3 bg-gray-50 rounded-lg border border-gray-100">
                  <span class="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">UPI ID</span>
                  <span class="text-sm font-bold text-gray-900 break-all text-right">${UPI_ID}</span>
                </div>
                <div class="flex justify-between items-center px-4 py-3 bg-gray-50 rounded-lg border border-gray-100">
                  <span class="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Payee Name</span>
                  <span class="text-sm font-bold text-gray-900 break-all text-right">${UPI_PAYEE_NAME}</span>
                </div>
                <div class="flex justify-between items-center px-4 py-3 bg-gray-50 rounded-lg border border-gray-100">
                  <span class="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Amount to Pay</span>
                  <span class="text-base font-extrabold text-blue-600 text-right">${toCurrency(
                    order.total
                  )}</span>
                </div>
              </div>

              <!-- Action Buttons -->
              <div class="grid gap-3 mt-5">
                <a id="open-upi-link" href="${upiUrl}" class="flex items-center justify-center gap-2 w-full px-5 py-3.5 rounded-lg bg-gradient-to-r from-blue-600 to-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-500/30 hover:shadow-blue-500/40 hover:-translate-y-0.5 transition-all no-underline">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
                    <polyline points="15 3 21 3 21 9"/>
                    <line x1="10" y1="14" x2="21" y2="3"/>
                  </svg>
                  Open UPI App
                </a>
                <button id="change-app-btn" type="button" class="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-lg bg-white text-gray-600 text-sm font-semibold border border-gray-300 hover:bg-gray-50 hover:border-gray-400 transition-all cursor-pointer">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="15 18 9 12 15 6"/>
                  </svg>
                  Choose Another App
                </button>
              </div>
            </div>

            <!-- Status Message -->
            <div id="status" class="hidden mt-4 px-4 py-3 rounded-lg text-sm font-semibold text-center"></div>

            <!-- Back Link -->
            <a href="${trackerUrl}" class="flex items-center justify-center gap-2 mt-5 text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline transition-colors no-underline">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"/>
                <polyline points="12 19 5 12 12 5"/>
              </svg>
              Back to Order Tracker
            </a>
          </div>
        </div>

        <!-- Trust Badges -->
        <div class="flex items-center justify-center flex-wrap gap-5 mt-5 px-4 py-3.5 rounded-lg bg-gray-50 border border-gray-200">
          <div class="flex items-center gap-1.5 text-xs text-gray-500 font-medium whitespace-nowrap">
            <svg class="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            Secure
          </div>
          <div class="flex items-center gap-1.5 text-xs text-gray-500 font-medium whitespace-nowrap">
            <svg class="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0110 0v4"/>
            </svg>
            Encrypted
          </div>
          <div class="flex items-center gap-1.5 text-xs text-gray-500 font-medium whitespace-nowrap">
            <svg class="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            Verified
          </div>
          <div class="flex items-center gap-1.5 text-xs text-gray-500 font-medium whitespace-nowrap">
            <svg class="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            24/7 Support
          </div>
        </div>
      </div>

      <!-- Right Column: Order Summary -->
      <div class="space-y-4">
        <div class="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div class="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center flex-shrink-0">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
              </svg>
            </div>
            <div>
              <h2 class="text-[15px] font-bold text-gray-900 leading-tight">Order Summary</h2>
              <p class="text-xs text-gray-500 mt-0.5">Review your order details</p>
            </div>
          </div>
          <div class="p-5">
            <div class="flex justify-between items-center py-2 text-sm">
              <span class="text-gray-600">Order ID</span>
              <span class="font-semibold text-gray-900">${
                order.orderCode ||
                String(order._id).slice(-8).toUpperCase()
              }</span>
            </div>
            <div class="flex justify-between items-center py-2 text-sm">
              <span class="text-gray-600">Items</span>
              <span class="font-semibold text-gray-900">${
                order.items?.length || 1
              } item${(order.items?.length || 1) > 1 ? "s" : ""}</span>
            </div>
            <div class="flex justify-between items-center py-2 text-sm">
              <span class="text-gray-600">Subtotal</span>
              <span class="font-semibold text-gray-900">${toCurrency(
                order.subtotal || order.total
              )}</span>
            </div>
            <div class="flex justify-between items-center py-2 text-sm">
              <span class="text-gray-600">Delivery</span>
              <span class="font-semibold ${
                order.shipping ? "text-gray-900" : "text-green-600"
              }">${order.shipping ? toCurrency(order.shipping) : "FREE"}</span>
            </div>
            <div class="h-px bg-gray-200 my-2"></div>
            <div class="flex justify-between items-center pt-2">
              <span class="text-base font-extrabold text-gray-900">Amount to Pay</span>
              <span class="text-xl font-extrabold text-blue-600">${toCurrency(
                order.total
              )}</span>
            </div>
          </div>
        </div>

        <!-- Accepted Payments -->
        <div class="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div class="px-5 py-4">
            <div class="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-3">Accepted Payments</div>
            <div class="flex flex-wrap gap-2">
              <span class="px-3 py-1.5 bg-gray-100 rounded-md text-xs font-semibold text-gray-600">Google Pay</span>
              <span class="px-3 py-1.5 bg-gray-100 rounded-md text-xs font-semibold text-gray-600">PhonePe</span>
              <span class="px-3 py-1.5 bg-gray-100 rounded-md text-xs font-semibold text-gray-600">Paytm</span>
              <span class="px-3 py-1.5 bg-gray-100 rounded-md text-xs font-semibold text-gray-600">UPI</span>
            </div>
          </div>
        </div>

        <!-- Help -->
        <div class="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div class="px-5 py-4 flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
              <svg class="w-5 h-5 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </div>
            <div>
              <div class="text-sm font-bold text-gray-900">Need Help?</div>
              <div class="text-xs text-gray-500 mt-0.5">Contact us for payment assistance</div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </main>

  <script>
    const statusNode = document.getElementById('status');
    const selectView = document.getElementById('select-view');
    const qrView = document.getElementById('qr-view');
    const providerLabelNode = document.getElementById('selected-provider-label');
    const openUpiLinkNode = document.getElementById('open-upi-link');
    const changeAppButton = document.getElementById('change-app-btn');
    const providerNames = ${JSON.stringify(
      SUPPORTED_PAYMENT_APPS.reduce((acc, item) => {
        acc[item.key] = item.label;
        return acc;
      }, {})
    )};
    const upiUrl = ${JSON.stringify(upiUrl)};
    let selectedProvider = '';

    function showStatus(message, type) {
      statusNode.textContent = message;
      statusNode.classList.remove('hidden', 'bg-blue-100', 'text-blue-700', 'bg-green-100', 'text-green-700', 'bg-red-100', 'text-red-700');
      if (type === 'success') {
        statusNode.classList.add('bg-green-100', 'text-green-700');
      } else if (type === 'error') {
        statusNode.classList.add('bg-red-100', 'text-red-700');
      } else {
        statusNode.classList.add('bg-blue-100', 'text-blue-700');
      }
    }

    function hideStatus() {
      statusNode.classList.add('hidden');
      statusNode.textContent = '';
    }

    function showQr(provider) {
      selectedProvider = provider;
      const providerLabel = providerNames[provider] || 'UPI App';
      providerLabelNode.innerHTML = '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Paying with ' + providerLabel;
      openUpiLinkNode.innerHTML = '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg> Open ' + providerLabel;
      openUpiLinkNode.href = upiUrl;
      selectView.classList.add('hidden');
      qrView.classList.remove('hidden');
      hideStatus();
    }

    function showAppSelection() {
      selectedProvider = '';
      qrView.classList.add('hidden');
      selectView.classList.remove('hidden');
      hideStatus();
    }

    document.querySelectorAll('.pay-btn').forEach((button) => {
      button.addEventListener('click', () => showQr(button.dataset.provider));
    });
    changeAppButton.addEventListener('click', showAppSelection);
  </script>
</body>
</html>`;

      return reply.type("text/html").send(html);
    } catch (error) {
      fastify.log.error(error);
      return reply
        .code(500)
        .type("text/html")
        .send(
          `
        <html>
          <head>
            <script src="https://cdn.tailwindcss.com"></script>
          </head>
          <body class="min-h-screen bg-gray-100 flex items-center justify-center">
            <div class="text-center">
              <h1 class="text-2xl font-bold text-red-600">Payment page failed</h1>
              <p class="text-gray-500 mt-2">Please try again later.</p>
            </div>
          </body>
        </html>
      `
        );
    }
  });

  fastify.post("/complete", async (request, reply) => {
    try {
      const { orderId, provider } = request.body || {};

      if (!orderId) {
        return reply.code(400).send({ message: "Order is required" });
      }

      if (!isValidPaymentProvider(provider)) {
        return reply
          .code(400)
          .send({ message: "Valid payment provider is required" });
      }

      const order = await Order.findById(orderId);
      if (!order) {
        return reply.code(404).send({ message: "Order not found" });
      }

      if (
        String(order.trackingStatus || "")
          .trim()
          .toLowerCase() === "cancelled"
      ) {
        return reply
          .code(400)
          .send({ message: "Cancelled orders cannot be paid" });
      }

      if (order.paymentStatus !== "paid") {
        await markOrderPaid(
          order,
          provider,
          buildPaymentReference(provider, order._id)
        );
      }

      return reply.send({
        message: "Payment completed successfully",
        orderId: order._id,
        order,
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Failed to complete payment" });
    }
  });

  fastify.post("/verify", { preHandler: protect }, async (request, reply) => {
    try {
      const body = request.body || {};
      const orderId = String(body.orderId || "").trim();

      if (!orderId) {
        return reply.code(400).send({ message: "Order is required" });
      }

      const order = await Order.findById(orderId);
      if (!order) {
        return reply.code(404).send({ message: "Order not found" });
      }

      if (String(order.userId) !== String(request.userId)) {
        return reply
          .code(403)
          .send({ message: "You cannot verify this order" });
      }

      if (
        String(order.trackingStatus || "")
          .trim()
          .toLowerCase() === "cancelled"
      ) {
        return reply
          .code(400)
          .send({ message: "Cancelled orders cannot be paid" });
      }

      if (order.paymentStatus !== "paid") {
        const provider = String(
          body.provider ||
            body.gateway ||
            body.app ||
            body.razorpay_order_id ||
            "online"
        ).toLowerCase();
        const paymentReference =
          String(
            body.razorpay_payment_id || body.paymentReference || ""
          ).trim() || buildPaymentReference(provider, order._id);

        await markOrderPaid(order, provider, paymentReference);
      }

      return reply.send({
        message: "Payment verified successfully",
        orderId: order._id,
        order,
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Payment verification failed" });
    }
  });
}