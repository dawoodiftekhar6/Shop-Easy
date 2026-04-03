// import {
//   useState,
//   useMemo,
//   useRef,
//   useCallback,
//   type MouseEvent as ReactMouseEvent,
//   type TouchEvent as ReactTouchEvent,
// } from "react";
// import { useGetProductsQuery, useGetStorefrontSettingsQuery } from "../Hooks/ShopPage";
// import {
//   ShoppingCart,
//   AlertCircle,
//   Heart,
//   Search,
//   Star,
//   ChevronDown,
//   Zap,
//   X,
//   Check,
//   Truck,
//   Clock,
//   Grid3X3,
//   List,
//   SlidersHorizontal,
// } from "lucide-react";
// import { useAppDispatch, useAppSelector } from "../Hooks/Hook";
// import { addToCart } from "../Hooks/CartPage";
// import { toggleWishlist } from "../Hooks/WishList";
// import { useLocation, useNavigate } from "react-router-dom";
// import {
//   formatDeliveryThreshold,
//   getDeliveryCharge,
//   normalizeStorefrontSettings,
//   qualifiesForFreeDelivery,
// } from "../utils/storefront";

// const API_URL = "http://localhost:5000";

// type Product = {
//   _id: string;
//   name: string;
//   description?: string;
//   price: number;
//   actualPrice?: number;
//   images?: string[];
//   mrp?: number;
//   image?: string;
//   discount?: number;
//   rating?: number;
//   reviewCount?: number;
//   numReviews?: number;
//   category?: string;
//   inStock?: boolean;
//   createdAt?: string;
// };

// type SortOption =
//   | "featured"
//   | "price-low"
//   | "price-high"
//   | "rating"
//   | "newest"
//   | "discount";

// type ViewMode = "grid" | "list";

// type OpenDropdown =
//   | null
//   | "sort"
//   | "department"
//   | "price"
//   | "rating"
//   | "availability";

// const clamp = (n: number, min: number, max: number) =>
//   Math.min(max, Math.max(min, n));

// const fmtMoney = (n: number) =>
//   Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });

// const PRICE_OPTIONS = [
//   [0, 500, "Under ₹500"],
//   [500, 1000, "₹500 – ₹1,000"],
//   [1000, 2000, "₹1,000 – ₹2,000"],
//   [2000, 5000, "₹2,000 – ₹5,000"],
//   [5000, 100000, "Over ₹5,000"],
// ] as const;

// const Shop = () => {
//   const dispatch = useAppDispatch();
//   const navigate = useNavigate();
//   const location = useLocation();

//   const token = useAppSelector((s) => s.auth?.token);
//   const isLoggedIn = Boolean(token);

//   const scrollRef = useRef<HTMLDivElement>(null);
//   const isDragging = useRef(false);
//   const dragMoved = useRef(false);
//   const startX = useRef(0);
//   const scrollLeftPos = useRef(0);

//   const { data, isLoading, isError } = useGetProductsQuery() as {
//     data?: Product[];
//     isLoading: boolean;
//     isError: boolean;
//   };
//   const { data: storefrontSettingsData } = useGetStorefrontSettingsQuery();

//   const products: Product[] = data ?? [];
//   const storefrontSettings = normalizeStorefrontSettings(storefrontSettingsData);

//   const wishlistItems = useAppSelector((s) => s.wishlist.items);
//   const wishlistIds = useMemo(
//     () => new Set(wishlistItems.map((w) => w._id)),
//     [wishlistItems]
//   );

//   const [searchQuery, setSearchQuery] = useState("");
//   const [sortBy, setSortBy] = useState<SortOption>("featured");
//   const [openDropdown, setOpenDropdown] = useState<OpenDropdown>(null);
//   const [addedToCartId, setAddedToCartId] = useState<string | null>(null);
//   const [showFilters, setShowFilters] = useState(false);
//   const [viewMode, setViewMode] = useState<ViewMode>("grid");
//   const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000]);
//   const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
//   const [onlyInStock, setOnlyInStock] = useState(false);
//   const [minRating, setMinRating] = useState(0);

//   const categories = useMemo(() => {
//     const cats = new Set<string>();
//     products.forEach((p) => {
//       if (p.category) cats.add(p.category);
//     });
//     return Array.from(cats).sort();
//   }, [products]);

//   const openProduct = (item: Product) => {
//     navigate(`/shop/${item._id}`);
//   };

//   const normalizeImage = (src: string) => {
//     if (!src) return "https://via.placeholder.com/400?text=No+Image";
//     if (src.startsWith("http")) return src;
//     if (src.startsWith("/")) return `${API_URL}${src}`;
//     return src;
//   };

//   const getImageSrc = (item: Product) => {
//     if (item.image) return normalizeImage(item.image);
//     const firstImage = item.images?.[0];
//     if (!firstImage) return "https://via.placeholder.com/400?text=No+Image";
//     if (firstImage.startsWith("http") || firstImage.startsWith("/")) {
//       return normalizeImage(firstImage);
//     }
//     return `${API_URL}/api/products/image/${firstImage}`;
//   };

//   const getMrpAndSelling = useCallback((item: Product) => {
//     const hasMrpField = Number.isFinite(Number(item.mrp));
//     const mrp = hasMrpField ? Number(item.mrp) : Number(item.price);
//     const selling = hasMrpField
//       ? Number(item.price)
//       : Number.isFinite(Number(item.actualPrice))
//         ? Number(item.actualPrice)
//         : mrp;

//     return {
//       mrp: Number.isFinite(mrp) ? mrp : 0,
//       selling: Number.isFinite(selling) ? selling : 0,
//     };
//   }, []);

//   const getDiscountPct = useCallback(
//     (item: Product, mrp: number, selling: number) => {
//       const d = Number(item.discount);
//       if (Number.isFinite(d)) return clamp(Math.round(d), 0, 100);
//       if (mrp > 0 && selling <= mrp) {
//         return clamp(Math.round(((mrp - selling) / mrp) * 100), 0, 100);
//       }
//       return 0;
//     },
//     []
//   );

//   const filteredAndSorted = useMemo(() => {
//     let result = [...products];

//     if (searchQuery.trim()) {
//       const q = searchQuery.toLowerCase();
//       result = result.filter(
//         (p) =>
//           p.name.toLowerCase().includes(q) ||
//           p.description?.toLowerCase().includes(q) ||
//           p.category?.toLowerCase().includes(q)
//       );
//     }

//     if (selectedCategories.length > 0) {
//       result = result.filter((p) =>
//         p.category ? selectedCategories.includes(p.category) : false
//       );
//     }

//     result = result.filter((p) => {
//       const { selling } = getMrpAndSelling(p);
//       return selling >= priceRange[0] && selling <= priceRange[1];
//     });

//     if (onlyInStock) {
//       result = result.filter((p) => p.inStock !== false);
//     }

//     if (minRating > 0) {
//       result = result.filter((p) => (p.rating ?? 0) >= minRating);
//     }

//     switch (sortBy) {
//       case "price-low":
//         result.sort(
//           (a, b) => getMrpAndSelling(a).selling - getMrpAndSelling(b).selling
//         );
//         break;

//       case "price-high":
//         result.sort(
//           (a, b) => getMrpAndSelling(b).selling - getMrpAndSelling(a).selling
//         );
//         break;

//       case "rating":
//         result.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
//         break;

//       case "discount":
//         result.sort((a, b) => {
//           const aData = getMrpAndSelling(a);
//           const bData = getMrpAndSelling(b);
//           return (
//             getDiscountPct(b, bData.mrp, bData.selling) -
//             getDiscountPct(a, aData.mrp, aData.selling)
//           );
//         });
//         break;

//       case "newest":
//         result.sort(
//           (a, b) =>
//             new Date(b.createdAt ?? 0).getTime() -
//             new Date(a.createdAt ?? 0).getTime()
//         );
//         break;

//       default:
//         break;
//     }

//     return result;
//   }, [
//     products,
//     searchQuery,
//     sortBy,
//     selectedCategories,
//     priceRange,
//     onlyInStock,
//     minRating,
//     getMrpAndSelling,
//     getDiscountPct,
//   ]);

//   const dealsProducts = useMemo(() => {
//     return products
//       .filter((p) => {
//         const { mrp, selling } = getMrpAndSelling(p);
//         return getDiscountPct(p, mrp, selling) >= 20;
//       })
//       .sort((a, b) => {
//         const aData = getMrpAndSelling(a);
//         const bData = getMrpAndSelling(b);
//         return (
//           getDiscountPct(b, bData.mrp, bData.selling) -
//           getDiscountPct(a, aData.mrp, aData.selling)
//         );
//       })
//       .slice(0, 12);
//   }, [products, getMrpAndSelling, getDiscountPct]);

//   const handleAddToCart = (item: Product) => {
//     const { selling } = getMrpAndSelling(item);
//     dispatch(
//       addToCart({
//         _id: item._id,
//         name: item.name,
//         price: selling,
//         image: getImageSrc(item),
//       })
//     );
//     setAddedToCartId(item._id);
//     window.setTimeout(() => setAddedToCartId(null), 2000);
//   };

//   const handleBuyNow = (item: Product) => {
//     navigate(`/checkout/buy-now/${item._id}`, {
//       state: { from: `${location.pathname}${location.search}` },
//     });
//   };

//   const handleToggleWishlist = (item: Product) => {
//     const { selling } = getMrpAndSelling(item);
//     dispatch(
//       toggleWishlist({
//         _id: item._id,
//         name: item.name,
//         price: selling,
//         image: getImageSrc(item),
//       })
//     );
//   };

//   const getRelativeX = useCallback((clientX: number) => {
//     if (!scrollRef.current) return 0;
//     return clientX - scrollRef.current.getBoundingClientRect().left;
//   }, []);

//   const startDrag = useCallback(
//     (clientX: number) => {
//       if (!scrollRef.current) return;
//       isDragging.current = true;
//       dragMoved.current = false;
//       startX.current = getRelativeX(clientX);
//       scrollLeftPos.current = scrollRef.current.scrollLeft;
//     },
//     [getRelativeX]
//   );

//   const moveDrag = useCallback(
//     (clientX: number) => {
//       if (!isDragging.current || !scrollRef.current) return;
//       const x = getRelativeX(clientX);
//       const walk = (x - startX.current) * 1.5;
//       if (Math.abs(walk) > 5) dragMoved.current = true;
//       scrollRef.current.scrollLeft = scrollLeftPos.current - walk;
//     },
//     [getRelativeX]
//   );

//   const endDrag = useCallback(() => {
//     isDragging.current = false;
//   }, []);

//   const onMouseDown = useCallback(
//     (e: ReactMouseEvent<HTMLDivElement>) => startDrag(e.clientX),
//     [startDrag]
//   );

//   const onMouseMove = useCallback(
//     (e: ReactMouseEvent<HTMLDivElement>) => {
//       if (!isDragging.current) return;
//       e.preventDefault();
//       moveDrag(e.clientX);
//     },
//     [moveDrag]
//   );

//   const onTouchStart = useCallback(
//     (e: ReactTouchEvent<HTMLDivElement>) => startDrag(e.touches[0].clientX),
//     [startDrag]
//   );

//   const onTouchMove = useCallback(
//     (e: ReactTouchEvent<HTMLDivElement>) => {
//       if (!isDragging.current) return;
//       moveDrag(e.touches[0].clientX);
//     },
//     [moveDrag]
//   );

//   const sortLabels: Record<SortOption, string> = {
//     featured: "Featured",
//     "price-low": "Price: Low to High",
//     "price-high": "Price: High to Low",
//     rating: "Avg. Customer Review",
//     newest: "Newest Arrivals",
//     discount: "Best Discount",
//   };

//   const activeFilterCount = [
//     selectedCategories.length > 0,
//     priceRange[0] !== 0 || priceRange[1] !== 100000,
//     minRating > 0,
//     onlyInStock,
//   ].filter(Boolean).length;

//   const clearAllFilters = () => {
//     setSelectedCategories([]);
//     setPriceRange([0, 100000]);
//     setMinRating(0);
//     setOnlyInStock(false);
//     setSearchQuery("");
//     setSortBy("featured");
//     setOpenDropdown(null);
//   };

//   const toggleCategory = (cat: string) => {
//     setSelectedCategories((prev) =>
//       prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
//     );
//   };

//   const selectedPriceLabel = useMemo(() => {
//     const found = PRICE_OPTIONS.find(
//       ([min, max]) => priceRange[0] === min && priceRange[1] === max
//     );
//     return found?.[2] ?? "Price";
//   }, [priceRange]);

//   const departmentLabel = useMemo(() => {
//     if (selectedCategories.length === 0) return "Department";
//     if (selectedCategories.length === 1) return selectedCategories[0];
//     return `${selectedCategories[0]} +${selectedCategories.length - 1}`;
//   }, [selectedCategories]);

//   const ratingLabel = minRating > 0 ? `${minRating}★ & Up` : "Customer Review";
//   const availabilityLabel = onlyInStock ? "In Stock Only" : "Availability";

//   const RatingStars = ({
//     rating,
//     size = 14,
//   }: {
//     rating: number;
//     size?: number;
//   }) => (
//     <div className="flex items-center gap-px">
//       {[1, 2, 3, 4, 5].map((s) => (
//         <Star
//           key={s}
//           className={
//             s <= rating
//               ? "fill-[#FFA41C] text-[#FFA41C]"
//               : "fill-[#E0E0E0] text-[#E0E0E0]"
//           }
//           style={{ width: size, height: size }}
//         />
//       ))}
//     </div>
//   );

//   if (isLoading) {
//     return (
//       <div className="flex min-h-screen flex-col items-center justify-center bg-[#EAEDED]">
//         <div className="h-1 w-full bg-gradient-to-r from-[#FF9900] via-[#FFA41C] to-[#FFD814]" />
//         <div className="flex flex-1 flex-col items-center justify-center gap-4">
//           <div className="h-14 w-14 animate-spin rounded-full border-[3px] border-[#FFD814] border-t-[#131921]" />
//           <p className="text-sm font-medium text-[#0F1111]">
//             Finding the best deals for you…
//           </p>
//         </div>
//       </div>
//     );
//   }

//   if (isError) {
//     return (
//       <div className="flex min-h-screen flex-col bg-[#EAEDED]">
//         <div className="h-1 w-full bg-gradient-to-r from-[#FF9900] via-[#FFA41C] to-[#FFD814]" />
//         <div className="flex flex-1 items-center justify-center px-4">
//           <div className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-10 text-center shadow-sm">
//             <AlertCircle className="mx-auto mb-4 h-12 w-12 text-[#CC0C39]" />
//             <h2 className="mb-2 text-lg font-bold text-[#0F1111]">
//               Something went wrong
//             </h2>
//             <p className="mb-6 text-sm text-[#565959]">
//               We're having trouble loading products. Please try again.
//             </p>
//             <button
//               onClick={() => window.location.reload()}
//               className="rounded-lg bg-gradient-to-b from-[#FFD814] to-[#FF9900] px-8 py-2.5 text-sm font-bold text-[#0F1111] shadow-sm transition hover:from-[#F7CA00] hover:to-[#F08804]"
//             >
//               Try Again
//             </button>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen bg-[#EAEDED]">
//       <div className="h-1 w-full bg-gradient-to-r from-[#FF9900] via-[#FFA41C] to-[#FFD814]" />

//       <div className="mx-auto max-w-[1500px] px-2 py-4 sm:px-4">
//         {/* ───── Deals Carousel ───── */}
//         {dealsProducts.length > 0 && (
//           <div className="relative mb-5 rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
//             <div className="mb-4 flex items-center justify-between">
//               <div className="flex items-center gap-2.5">
//                 <div className="flex items-center gap-1.5 rounded-md bg-[#CC0C39] px-2.5 py-1">
//                   <Clock className="h-3.5 w-3.5 text-white" />
//                   <span className="text-xs font-bold text-white sm:text-sm">
//                     Today's Deals
//                   </span>
//                 </div>
//                 <span className="hidden text-sm text-[#565959] sm:block">
//                   Limited time offers — don't miss out!
//                 </span>
//               </div>
//             </div>

//             <div
//               ref={scrollRef}
//               onMouseDown={onMouseDown}
//               onMouseMove={onMouseMove}
//               onMouseUp={endDrag}
//               onMouseLeave={endDrag}
//               onTouchStart={onTouchStart}
//               onTouchMove={onTouchMove}
//               onTouchEnd={endDrag}
//               className="no-scrollbar flex cursor-grab select-none gap-3 overflow-x-auto active:cursor-grabbing"
//             >
//               {dealsProducts.map((item) => {
//                 const { mrp, selling } = getMrpAndSelling(item);
//                 const discountPct = getDiscountPct(item, mrp, selling);
//                 const isWished = wishlistIds.has(item._id);
//                 const justAdded = addedToCartId === item._id;
//                 const inStock = item.inStock !== false;

//                 return (
//                   <div
//                     key={`deal-${item._id}`}
//                     onClick={() => {
//                       if (!dragMoved.current) openProduct(item);
//                     }}
//                     className="group relative w-[180px] min-w-[180px] cursor-pointer overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-lg sm:w-[210px] sm:min-w-[210px]"
//                   >
//                     <div className="absolute left-0 top-0 z-10 rounded-br-lg bg-[#CC0C39] px-2 py-1">
//                       <span className="text-[11px] font-bold text-white">
//                         {discountPct}% off
//                       </span>
//                     </div>

//                     <button
//                       onClick={(e) => {
//                         e.stopPropagation();
//                         handleToggleWishlist(item);
//                       }}
//                       className={`absolute right-2 top-2 z-10 rounded-full p-1.5 shadow-sm transition ${isWished
//                         ? "bg-red-50 text-red-500"
//                         : "bg-white/90 text-gray-400 opacity-0 hover:text-red-500 group-hover:opacity-100"
//                         }`}
//                     >
//                       <Heart
//                         className="h-4 w-4"
//                         fill={isWished ? "currentColor" : "none"}
//                       />
//                     </button>

//                     <div className="flex h-[160px] items-center justify-center bg-[#F7F8FA] p-4 sm:h-[180px]">
//                       <img
//                         src={getImageSrc(item)}
//                         alt={item.name}
//                         className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
//                         onError={(e) => {
//                           e.currentTarget.src =
//                             "https://via.placeholder.com/200?text=No+Image";
//                         }}
//                       />
//                     </div>

//                     <div className="p-3">
//                       <h3 className="line-clamp-2 h-[2.6em] text-[13px] leading-[1.3] text-[#0F1111] group-hover:text-[#C45500]">
//                         {item.name}
//                       </h3>

//                       <div className="mt-1.5 flex items-baseline gap-1.5">
//                         <span className="text-[15px] font-bold text-[#B12704]">
//                           ₹{fmtMoney(selling)}
//                         </span>
//                         <span className="text-[11px] text-[#565959] line-through">
//                           ₹{fmtMoney(mrp)}
//                         </span>
//                       </div>

//                       <div className="mt-2.5 flex gap-1.5">
//                         <button
//                           onClick={(e) => {
//                             e.stopPropagation();
//                             handleAddToCart(item);
//                           }}
//                           disabled={!inStock}
//                           className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-[7px] text-[11px] font-bold shadow-sm transition ${justAdded
//                             ? "bg-[#067D62] text-white"
//                             : !inStock
//                               ? "cursor-not-allowed bg-gray-200 text-gray-400"
//                               : "bg-gradient-to-b from-[#FFD814] to-[#FFA41C] text-[#0F1111] hover:from-[#F7CA00] hover:to-[#FA8900]"
//                             }`}
//                         >
//                           {justAdded ? (
//                             <Check className="h-3.5 w-3.5" />
//                           ) : (
//                             <ShoppingCart className="h-3.5 w-3.5" />
//                           )}
//                           {justAdded ? "Added" : "Add"}
//                         </button>

//                         {isLoggedIn && inStock && (
//                           <button
//                             onClick={(e) => {
//                               e.stopPropagation();
//                               handleBuyNow(item);
//                             }}
//                             className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#FFA41C] py-[7px] text-[11px] font-bold text-[#0F1111] shadow-sm transition hover:bg-[#FA8900]"
//                           >
//                             <Zap className="h-3.5 w-3.5" />
//                             Buy Now
//                           </button>
//                         )}
//                       </div>
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           </div>
//         )}

//         {/* ───── Main Content ───── */}
//         <main className="min-w-0">
//           {/* Overlay for dropdown close */}
//           {openDropdown && (
//             <button
//               type="button"
//               aria-label="Close dropdown"
//               onClick={() => setOpenDropdown(null)}
//               className="fixed inset-0 z-10 cursor-default bg-transparent"
//             />
//           )}

//           {/* ───── Top Toolbar + Dropdown Filter Row ───── */}
//           <div className="relative z-20 mb-3 rounded-lg border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
//             <div className=" flex-col gap-3">
//               {/* Top row */}
//               <div className="flex w-full flex-col gap-3">
//                 {/* Single full-width row (wraps when needed) */}
//                 <div className="flex w-full flex-wrap items-center gap-3">
//                   {/* Mobile filter button */}
//                   <button
//                     onClick={() => setShowFilters(true)}
//                     className="flex flex-none items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-[13px] font-medium text-[#0F1111] shadow-sm transition hover:bg-gray-50 md:hidden"
//                   >
//                     <SlidersHorizontal className="h-4 w-4" />
//                     Filters
//                     {activeFilterCount > 0 && (
//                       <span className="rounded-full bg-[#FF9900] px-1.5 py-0.5 text-[11px] font-bold text-white">
//                         {activeFilterCount}
//                       </span>
//                     )}
//                   </button>

                  

//                    {/* View toggle */}
//                   <div className="hidden flex-none items-center rounded-lg border border-gray-200 p-0.5 sm:flex">
//                     <button
//                       onClick={() => setViewMode("grid")}
//                       className={`rounded-md p-1.5 transition ${viewMode === "grid"
//                         ? "bg-[#232F3E] text-white"
//                         : "text-[#565959] hover:bg-gray-100"
//                         }`}
//                     >
//                       <Grid3X3 className="h-4 w-4" />
//                     </button>
//                     <button
//                       onClick={() => setViewMode("list")}
//                       className={`rounded-md p-1.5 transition ${viewMode === "list"
//                         ? "bg-[#232F3E] text-white"
//                         : "text-[#565959] hover:bg-gray-100"
//                         }`}
//                     >
//                       <List className="h-4 w-4" />
//                     </button>
//                   </div>
// {/* Department */}
//                   {categories.length > 0 && (
//                     <div className="relative z-20 flex-1 basis-0 min-w-[220px]">
//                       <button
//                         onClick={() =>
//                           setOpenDropdown((prev) =>
//                             prev === "department" ? null : "department"
//                           )
//                         }
//                         className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px] shadow-sm transition ${selectedCategories.length > 0
//                           ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
//                           : "border-gray-300 bg-white text-[#0F1111] hover:bg-gray-50"
//                           }`}
//                       >
//                         <span className="flex items-center gap-1.5">
//                           <span className="font-medium">Department:</span>
//                           <span className="truncate">{departmentLabel}</span>
//                         </span>

//                         <ChevronDown
//                           className={`h-4 w-4 shrink-0 transition ${openDropdown === "department" ? "rotate-180" : ""
//                             }`}
//                         />
//                       </button>

//                       {openDropdown === "department" && (
//                         <div className="absolute left-0 top-full z-30 mt-2 w-full min-w-64 rounded-lg border border-gray-200 bg-white p-3 shadow-xl">
//                           <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
//                             Department
//                           </h3>

//                           <div className="max-h-64 space-y-1 overflow-y-auto">
//                             {categories.map((cat) => {
//                               const isActive = selectedCategories.includes(cat);
//                               return (
//                                 <button
//                                   key={cat}
//                                   onClick={() => toggleCategory(cat)}
//                                   className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-[13px] transition ${isActive
//                                     ? "bg-[#EDFDFF] font-semibold text-[#007185]"
//                                     : "text-[#0F1111] hover:bg-gray-50"
//                                     }`}
//                                 >
//                                   <div
//                                     className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${isActive
//                                       ? "border-[#FF9900] bg-[#FF9900]"
//                                       : "border-gray-300 bg-white"
//                                       }`}
//                                   >
//                                     {isActive && <Check className="h-3 w-3 text-white" />}
//                                   </div>
//                                   {cat}
//                                 </button>
//                               );
//                             })}
//                           </div>

//                           {selectedCategories.length > 0 && (
//                             <button
//                               onClick={() => setSelectedCategories([])}
//                               className="mt-3 text-xs font-medium text-[#007185] hover:text-[#C45500] hover:underline"
//                             >
//                               Clear Department
//                             </button>
//                           )}
//                         </div>
//                       )}
//                     </div>
//                   )}

//                   {/* Sort dropdown */}
//                   <div className="relative z-20 flex-1 basis-0 min-w-[240px]">
//                     <button
//                       onClick={() =>
//                         setOpenDropdown((prev) => (prev === "sort" ? null : "sort"))
//                       }
//                       className="flex w-full items-center justify-between gap-2 rounded-lg border border-gray-300 bg-[#F0F2F2] px-3 py-2 text-[13px] text-[#0F1111] shadow-sm transition hover:bg-[#E3E6E6]"
//                     >
//                       <span className="flex items-center gap-1.5">
//                         <span>Sort by:</span>
//                         <span className="font-medium truncate">{sortLabels[sortBy]}</span>
//                       </span>

//                       <ChevronDown
//                         className={`h-4 w-4 shrink-0 transition ${openDropdown === "sort" ? "rotate-180" : ""
//                           }`}
//                       />
//                     </button>

//                     {openDropdown === "sort" && (
//                       <div className="absolute right-0 top-full z-30 mt-2 w-full min-w-56 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
//                         {(Object.keys(sortLabels) as SortOption[]).map((key) => (
//                           <button
//                             key={key}
//                             onClick={() => {
//                               setSortBy(key);
//                               setOpenDropdown(null);
//                             }}
//                             className={`flex w-full items-center gap-2 px-4 py-2.5 text-left text-[13px] transition ${sortBy === key
//                               ? "bg-[#EDFDFF] font-medium text-[#007185]"
//                               : "text-[#0F1111] hover:bg-[#F7F8FA]"
//                               }`}
//                           >
//                             {sortBy === key && <Check className="h-4 w-4 text-[#007185]" />}
//                             <span className={sortBy !== key ? "ml-6" : ""}>
//                               {sortLabels[key]}
//                             </span>
//                           </button>
//                         ))}
//                       </div>
//                     )}
//                   </div>

                 
//                   {/* Price */}
//                   <div className="relative z-20 flex-1 basis-0 min-w-[220px]">
//                     <button
//                       onClick={() =>
//                         setOpenDropdown((prev) => (prev === "price" ? null : "price"))
//                       }
//                       className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px] shadow-sm transition ${priceRange[0] !== 0 || priceRange[1] !== 100000
//                         ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
//                         : "border-gray-300 bg-white text-[#0F1111] hover:bg-gray-50"
//                         }`}
//                     >
//                       <span className="flex items-center gap-1.5">
//                         <span className="font-medium">Price:</span>
//                         <span className="truncate">{selectedPriceLabel}</span>
//                       </span>

//                       <ChevronDown
//                         className={`h-4 w-4 shrink-0 transition ${openDropdown === "price" ? "rotate-180" : ""
//                           }`}
//                       />
//                     </button>

//                     {openDropdown === "price" && (
//                       <div className="absolute left-0 top-full z-30 mt-2 w-full min-w-64 rounded-lg border border-gray-200 bg-white p-3 shadow-xl">
//                         <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
//                           Price Range
//                         </h3>

//                         <div className="space-y-1">
//                           {PRICE_OPTIONS.map(([min, max, label]) => {
//                             const isActive = priceRange[0] === min && priceRange[1] === max;

//                             return (
//                               <button
//                                 key={label}
//                                 onClick={() => {
//                                   setPriceRange(isActive ? [0, 100000] : [min, max]);
//                                   setOpenDropdown(null);
//                                 }}
//                                 className={`block w-full rounded-md px-2 py-2 text-left text-[13px] transition ${isActive
//                                   ? "bg-[#FFF8EE] font-semibold text-[#C45500]"
//                                   : "text-[#0F1111] hover:bg-gray-50"
//                                   }`}
//                               >
//                                 {label}
//                               </button>
//                             );
//                           })}
//                         </div>
//                       </div>
//                     )}
//                   </div>

//                   {/* Customer Review */}
//                   <div className="relative z-20 flex-1 basis-0 min-w-[220px]">
//                     <button
//                       onClick={() =>
//                         setOpenDropdown((prev) => (prev === "rating" ? null : "rating"))
//                       }
//                       className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px] shadow-sm transition ${minRating > 0
//                         ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
//                         : "border-gray-300 bg-white text-[#0F1111] hover:bg-gray-50"
//                         }`}
//                     >
//                       <span className="flex items-center gap-1.5">
//                         <span className="font-medium">Review:</span>
//                         <span className="truncate">{ratingLabel}</span>
//                       </span>

//                       <ChevronDown
//                         className={`h-4 w-4 shrink-0 transition ${openDropdown === "rating" ? "rotate-180" : ""
//                           }`}
//                       />
//                     </button>

//                     {openDropdown === "rating" && (
//                       <div className="absolute left-0 top-full z-30 mt-2 w-full min-w-60 rounded-lg border border-gray-200 bg-white p-3 shadow-xl">
//                         <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
//                           Customer Review
//                         </h3>

//                         <div className="space-y-1.5">
//                           {[4, 3, 2, 1].map((stars) => {
//                             const isActive = minRating === stars;
//                             return (
//                               <button
//                                 key={stars}
//                                 onClick={() => {
//                                   setMinRating(isActive ? 0 : stars);
//                                   setOpenDropdown(null);
//                                 }}
//                                 className={`flex w-full items-center gap-1.5 rounded-md px-2 py-2 transition ${isActive ? "bg-[#EDFDFF]" : "hover:bg-gray-50"
//                                   }`}
//                               >
//                                 <RatingStars rating={stars} size={14} />
//                                 <span className="text-[13px] text-[#007185]">& Up</span>
//                               </button>
//                             );
//                           })}
//                         </div>
//                       </div>
//                     )}
//                   </div>

//                   {/* Availability */}
//                   <div className="relative z-20 flex-1 basis-0 min-w-[240px]">
//                     <button
//                       onClick={() =>
//                         setOpenDropdown((prev) =>
//                           prev === "availability" ? null : "availability"
//                         )
//                       }
//                       className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px] shadow-sm transition ${onlyInStock
//                         ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
//                         : "border-gray-300 bg-white text-[#0F1111] hover:bg-gray-50"
//                         }`}
//                     >
//                       <span className="flex items-center gap-1.5">
//                         <span className="font-medium">Availability:</span>
//                         <span className="truncate">{availabilityLabel}</span>
//                       </span>

//                       <ChevronDown
//                         className={`h-4 w-4 shrink-0 transition ${openDropdown === "availability" ? "rotate-180" : ""
//                           }`}
//                       />
//                     </button>

//                     {openDropdown === "availability" && (
//                       <div className="absolute left-0 top-full z-30 mt-2 w-full min-w-60 rounded-lg border border-gray-200 bg-white p-3 shadow-xl">
//                         <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
//                           Availability
//                         </h3>

//                         <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 hover:bg-gray-50">
//                           <input
//                             type="checkbox"
//                             checked={onlyInStock}
//                             onChange={(e) => setOnlyInStock(e.target.checked)}
//                             className="h-4 w-4 rounded border-gray-300 accent-[#FF9900]"
//                           />
//                           <span className="text-[13px] text-[#0F1111]">In Stock Only</span>
//                         </label>
//                       </div>
//                     )}
//                   </div>



//                   {/* Clear all (stays at the end) */}
//                   {activeFilterCount > 0 && (
//                     <button
//                       onClick={clearAllFilters}
//                       className="flex-none ml-auto rounded-lg border border-gray-300 bg-white px-3 py-2 text-[13px] font-medium text-[#0F1111] shadow-sm transition hover:bg-gray-50"
//                     >
//                       Clear All Filters
//                     </button>
//                   )}
//                 </div>
//               </div>
//             </div>
//           </div>

//           {/* ───── Mobile Filter Drawer ───── */}
//           {showFilters && (
//             <div className="fixed inset-0 z-[100] md:hidden">
//               <div
//                 className="absolute inset-0 bg-black/40"
//                 onClick={() => setShowFilters(false)}
//               />
//               <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white pb-6">
//                 <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3">
//                   <h2 className="text-lg font-bold text-[#0F1111]">Filters</h2>
//                   <button
//                     onClick={() => setShowFilters(false)}
//                     className="rounded-full p-1.5 hover:bg-gray-100"
//                   >
//                     <X className="h-5 w-5 text-[#565959]" />
//                   </button>
//                 </div>

//                 <div className="space-y-5 px-4 pt-4">
//                   {/* Categories */}
//                   {categories.length > 0 && (
//                     <div>
//                       <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
//                         Department
//                       </h3>
//                       <div className="flex flex-wrap gap-2">
//                         {categories.map((cat) => (
//                           <button
//                             key={cat}
//                             onClick={() => toggleCategory(cat)}
//                             className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${selectedCategories.includes(cat)
//                               ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
//                               : "border-gray-300 text-[#0F1111] hover:border-gray-400"
//                               }`}
//                           >
//                             {cat}
//                           </button>
//                         ))}
//                       </div>
//                     </div>
//                   )}

//                   {/* Price */}
//                   <div>
//                     <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
//                       Price Range
//                     </h3>
//                     <div className="grid grid-cols-2 gap-2">
//                       {PRICE_OPTIONS.map(([min, max, label]) => {
//                         const isActive =
//                           priceRange[0] === min && priceRange[1] === max;

//                         return (
//                           <button
//                             key={label}
//                             onClick={() =>
//                               setPriceRange(isActive ? [0, 100000] : [min, max])
//                             }
//                             className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${isActive
//                               ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
//                               : "border-gray-300 text-[#0F1111]"
//                               }`}
//                           >
//                             {label}
//                           </button>
//                         );
//                       })}
//                     </div>
//                   </div>

//                   {/* Rating */}
//                   <div>
//                     <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
//                       Customer Review
//                     </h3>
//                     <div className="flex flex-wrap gap-2">
//                       {[4, 3, 2, 1].map((s) => (
//                         <button
//                           key={s}
//                           onClick={() => setMinRating(minRating === s ? 0 : s)}
//                           className={`flex items-center gap-1 rounded-lg border px-3 py-2 text-sm transition ${minRating === s
//                             ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
//                             : "border-gray-300 text-[#0F1111]"
//                             }`}
//                         >
//                           {s}
//                           <Star className="h-3.5 w-3.5 fill-[#FFA41C] text-[#FFA41C]" />
//                           +
//                         </button>
//                       ))}
//                     </div>
//                   </div>

//                   {/* In Stock */}
//                   <label className="flex cursor-pointer items-center gap-2.5">
//                     <input
//                       type="checkbox"
//                       checked={onlyInStock}
//                       onChange={(e) => setOnlyInStock(e.target.checked)}
//                       className="h-5 w-5 rounded border-gray-300 accent-[#FF9900]"
//                     />
//                     <span className="text-sm text-[#0F1111]">
//                       In Stock Only
//                     </span>
//                   </label>
//                 </div>

//                 <div className="sticky bottom-0 mt-4 flex gap-3 border-t border-gray-200 bg-white px-4 pt-3">
//                   <button
//                     onClick={clearAllFilters}
//                     className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-bold text-[#0F1111] transition hover:bg-gray-50"
//                   >
//                     Clear All
//                   </button>
//                   <button
//                     onClick={() => setShowFilters(false)}
//                     className="flex-1 rounded-lg bg-gradient-to-b from-[#FFD814] to-[#FFA41C] py-3 text-sm font-bold text-[#0F1111] shadow-sm transition hover:from-[#F7CA00] hover:to-[#FA8900]"
//                   >
//                     Show {filteredAndSorted.length} Results
//                   </button>
//                 </div>
//               </div>
//             </div>
//           )}

//           {/* ───── Active Filters ───── */}
//           {activeFilterCount > 0 && (
//             <div className="mb-3 flex flex-wrap items-center gap-2">
//               {selectedCategories.map((cat) => (
//                 <span
//                   key={cat}
//                   className="inline-flex items-center gap-1 rounded-full border border-[#007185]/30 bg-[#EDFDFF] px-3 py-1 text-xs font-medium text-[#007185]"
//                 >
//                   {cat}
//                   <button onClick={() => toggleCategory(cat)}>
//                     <X className="h-3 w-3" />
//                   </button>
//                 </span>
//               ))}

//               {(priceRange[0] !== 0 || priceRange[1] !== 100000) && (
//                 <span className="inline-flex items-center gap-1 rounded-full border border-[#007185]/30 bg-[#EDFDFF] px-3 py-1 text-xs font-medium text-[#007185]">
//                   {selectedPriceLabel}
//                   <button onClick={() => setPriceRange([0, 100000])}>
//                     <X className="h-3 w-3" />
//                   </button>
//                 </span>
//               )}

//               {minRating > 0 && (
//                 <span className="inline-flex items-center gap-1 rounded-full border border-[#007185]/30 bg-[#EDFDFF] px-3 py-1 text-xs font-medium text-[#007185]">
//                   {minRating}★ & Up
//                   <button onClick={() => setMinRating(0)}>
//                     <X className="h-3 w-3" />
//                   </button>
//                 </span>
//               )}

//               {onlyInStock && (
//                 <span className="inline-flex items-center gap-1 rounded-full border border-[#007185]/30 bg-[#EDFDFF] px-3 py-1 text-xs font-medium text-[#007185]">
//                   In Stock Only
//                   <button onClick={() => setOnlyInStock(false)}>
//                     <X className="h-3 w-3" />
//                   </button>
//                 </span>
//               )}

//               <button
//                 onClick={clearAllFilters}
//                 className="text-xs font-medium text-[#007185] hover:text-[#C45500] hover:underline"
//               >
//                 Clear all
//               </button>
//             </div>
//           )}

//           {/* ───── No Results ───── */}
//           {filteredAndSorted.length === 0 && (
//             <div className="flex flex-col items-center rounded-lg border border-gray-200 bg-white py-16 text-center shadow-sm">
//               <Search className="mb-4 h-16 w-16 text-gray-300" />
//               <h3 className="mb-2 text-lg font-bold text-[#0F1111]">
//                 No results found
//               </h3>
//               <p className="mb-4 text-sm text-[#565959]">
//                 Try adjusting your search or filter criteria
//               </p>
//               <button
//                 onClick={clearAllFilters}
//                 className="rounded-lg bg-gradient-to-b from-[#FFD814] to-[#FFA41C] px-6 py-2.5 text-sm font-bold text-[#0F1111] shadow-sm transition hover:from-[#F7CA00] hover:to-[#FA8900]"
//               >
//                 Clear All Filters
//               </button>
//             </div>
//           )}

//           {/* ───── Product Grid / List ───── */}
//           <div
//             className={
//               viewMode === "grid"
//                 ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
//                 : "space-y-3"
//             }
//           >
//             {filteredAndSorted.map((item) => {
//               const { mrp, selling } = getMrpAndSelling(item);
//               const showCut = mrp > selling;
//               const discountPct = getDiscountPct(item, mrp, selling);
//               const rating = Number(item.rating ?? 0);
//               const reviewCount = Math.max(
//                 Number(item.reviewCount ?? 0),
//                 Number(item.numReviews ?? 0)
//               );
//               const isFreeDelivery = qualifiesForFreeDelivery(
//                 selling,
//                 storefrontSettings
//               );
//               const deliveryCharge = getDeliveryCharge(
//                 selling,
//                 storefrontSettings
//               );
//               const deliveryLabel = isFreeDelivery
//                 ? "FREE delivery by ShopEasy"
//                 : `Delivery ₹${fmtMoney(deliveryCharge)}`;
//               const compactDeliveryLabel = isFreeDelivery
//                 ? "FREE delivery"
//                 : `Delivery ₹${fmtMoney(deliveryCharge)}`;
//               const isWished = wishlistIds.has(item._id);
//               const imgSrc = getImageSrc(item);
//               const justAdded = addedToCartId === item._id;
//               const inStock = item.inStock !== false;

//               if (viewMode === "list") {
//                 return (
//                   <div
//                     key={item._id}
//                     className="group flex cursor-pointer gap-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:gap-5"
//                     onClick={() => openProduct(item)}
//                   >
//                     <div className="relative flex h-[140px] w-[140px] shrink-0 items-center justify-center rounded-lg bg-[#F7F8FA] p-3 sm:h-[200px] sm:w-[200px]">
//                       <img
//                         src={imgSrc}
//                         alt={item.name}
//                         className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
//                         onError={(e) => {
//                           e.currentTarget.src =
//                             "https://via.placeholder.com/200?text=No+Image";
//                         }}
//                       />
//                       {showCut && discountPct > 0 && (
//                         <div className="absolute left-0 top-0 rounded-br-lg rounded-tl-lg bg-[#CC0C39] px-2 py-0.5">
//                           <span className="text-[11px] font-bold text-white">
//                             {discountPct}% off
//                           </span>
//                         </div>
//                       )}
//                     </div>

//                     <div className="flex min-w-0 flex-1 flex-col py-1">
//                       <h3 className="line-clamp-2 text-[15px] font-medium text-[#0F1111] group-hover:text-[#C45500] sm:text-base">
//                         {item.name}
//                       </h3>

//                       {item.description && (
//                         <p className="mt-1 line-clamp-2 hidden text-[13px] text-[#565959] sm:block">
//                           {item.description}
//                         </p>
//                       )}

//                       {rating > 0 && (
//                         <div className="mt-1.5 flex items-center gap-1.5">
//                           <RatingStars rating={rating} size={14} />
//                           <span className="text-[13px] font-medium text-[#007185]">
//                             {rating.toFixed(1)}
//                           </span>
//                           {reviewCount > 0 && (
//                             <span className="text-[13px] text-[#007185]">
//                               ({reviewCount.toLocaleString()})
//                             </span>
//                           )}
//                         </div>
//                       )}

//                       <div className="mt-2">
//                         <div className="flex items-baseline gap-1">
//                           <span className="text-[11px] text-[#0F1111]">₹</span>
//                           <span className="text-xl font-medium text-[#0F1111] sm:text-2xl">
//                             {fmtMoney(selling)}
//                           </span>
//                         </div>

//                         {showCut && (
//                           <p className="mt-0.5 text-[13px] text-[#565959]">
//                             M.R.P:{" "}
//                             <span className="line-through">
//                               ₹{fmtMoney(mrp)}
//                             </span>
//                             <span className="ml-1.5 text-[#CC0C39]">
//                               ({discountPct}% off)
//                             </span>
//                           </p>
//                         )}
//                       </div>

//                       <p
//                         className={`mt-1.5 text-[13px] font-medium ${inStock ? "text-[#067D62]" : "text-[#CC0C39]"
//                           }`}
//                       >
//                         {inStock ? "In Stock" : "Currently Unavailable"}
//                       </p>

//                       <p
//                         className={`mt-1 text-[13px] ${
//                           isFreeDelivery ? "text-[#067D62]" : "text-[#565959]"
//                         }`}
//                       >
//                         <Truck className="mr-1 inline h-3.5 w-3.5" />
//                         {isFreeDelivery
//                           ? "FREE delivery by ShopEasy"
//                           : `Delivery ₹${fmtMoney(deliveryCharge)}`}
//                       </p>

//                       {false && isFreeDelivery && (
//                         <p className="mt-1 hidden text-[13px] text-[#067D62] sm:block">
//                           <Truck className="mr-1 inline h-3.5 w-3.5" />
//                           FREE delivery by ShopEasy
//                         </p>
//                       )}

//                       <p
//                         className={`hidden mt-1 text-[13px] ${
//                           isFreeDelivery ? "text-[#067D62]" : "text-[#565959]"
//                         }`}
//                       >
//                         <Truck className="mr-1 inline h-3.5 w-3.5" />
//                         {deliveryLabel}
//                       </p>

//                       <div className="mt-auto flex items-center gap-2 pt-3">
//                         <button
//                           onClick={(e) => {
//                             e.stopPropagation();
//                             handleAddToCart(item);
//                           }}
//                           disabled={!inStock}
//                           className={`flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold shadow-sm transition ${justAdded
//                             ? "bg-[#067D62] text-white"
//                             : !inStock
//                               ? "cursor-not-allowed bg-gray-200 text-gray-400"
//                               : "bg-gradient-to-b from-[#FFD814] to-[#FFA41C] text-[#0F1111] hover:from-[#F7CA00] hover:to-[#FA8900]"
//                             }`}
//                         >
//                           {justAdded ? (
//                             <Check className="h-4 w-4" />
//                           ) : (
//                             <ShoppingCart className="h-4 w-4" />
//                           )}
//                           {justAdded
//                             ? "Added"
//                             : !inStock
//                               ? "Unavailable"
//                               : "Add to Cart"}
//                         </button>

//                         {isLoggedIn && inStock && (
//                           <button
//                             onClick={(e) => {
//                               e.stopPropagation();
//                               handleBuyNow(item);
//                             }}
//                             className="flex items-center justify-center gap-1.5 rounded-full bg-[#FFA41C] px-4 py-2 text-[13px] font-bold text-[#0F1111] shadow-sm transition hover:bg-[#FA8900]"
//                           >
//                             <Zap className="h-4 w-4" />
//                             Buy Now
//                           </button>
//                         )}

//                         <button
//                           onClick={(e) => {
//                             e.stopPropagation();
//                             handleToggleWishlist(item);
//                           }}
//                           className={`rounded-full border p-2 transition ${isWished
//                             ? "border-red-200 bg-red-50 text-red-500"
//                             : "border-gray-200 text-gray-400 hover:border-red-200 hover:text-red-500"
//                             }`}
//                         >
//                           <Heart
//                             className="h-4 w-4"
//                             fill={isWished ? "currentColor" : "none"}
//                           />
//                         </button>
//                       </div>
//                     </div>
//                   </div>
//                 );
//               }

//               return (
//                 <div
//                   key={item._id}
//                   onClick={() => openProduct(item)}
//                   className="group relative flex cursor-pointer flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-lg"
//                 >
//                   {showCut && discountPct > 0 && (
//                     <div className="absolute left-0 top-0 z-10 rounded-br-lg bg-[#CC0C39] px-2 py-1">
//                       <span className="text-[11px] font-bold text-white">
//                         {discountPct}% off
//                       </span>
//                     </div>
//                   )}

//                   <button
//                     onClick={(e) => {
//                       e.stopPropagation();
//                       handleToggleWishlist(item);
//                     }}
//                     className={`absolute right-2 top-2 z-10 rounded-full p-1.5 shadow-sm transition ${isWished
//                       ? "bg-red-50 text-red-500"
//                       : "bg-white/90 text-gray-400 opacity-0 hover:text-red-500 group-hover:opacity-100"
//                       }`}
//                   >
//                     <Heart
//                       className="h-4 w-4"
//                       fill={isWished ? "currentColor" : "none"}
//                     />
//                   </button>

//                   <div className="flex h-[180px] items-center justify-center bg-[#F7F8FA] p-4 sm:h-[220px]">
//                     <img
//                       src={imgSrc}
//                       alt={item.name}
//                       loading="lazy"
//                       className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
//                       onError={(e) => {
//                         e.currentTarget.src =
//                           "https://via.placeholder.com/200?text=No+Image";
//                       }}
//                     />
//                   </div>

//                   <div className="flex flex-1 flex-col p-3 sm:p-3.5">
//                     <h3 className="line-clamp-2 h-[2.6em] text-[13px] leading-[1.3] text-[#0F1111] group-hover:text-[#C45500] sm:text-sm">
//                       {item.name}
//                     </h3>

//                     {rating > 0 ? (
//                       <div className="mt-1 flex items-center gap-1">
//                         <RatingStars rating={rating} size={12} />
//                         <span className="text-[11px] font-medium text-[#007185]">
//                           {rating.toFixed(1)}
//                         </span>
//                         {reviewCount > 0 && (
//                           <span className="text-[11px] text-[#007185]">
//                             ({reviewCount.toLocaleString()})
//                           </span>
//                         )}
//                       </div>
//                     ) : (
//                       <div className="mt-1 h-[18px]" />
//                     )}

//                     <div className="mt-1.5">
//                       <div className="flex items-baseline gap-0.5">
//                         <span className="text-[11px] text-[#0F1111]">₹</span>
//                         <span className="text-[17px] font-medium text-[#0F1111] sm:text-lg">
//                           {fmtMoney(selling)}
//                         </span>
//                       </div>
//                       {showCut ? (
//                         <p className="text-[11px] text-[#565959]">
//                           M.R.P:{" "}
//                           <span className="line-through">
//                             ₹{fmtMoney(mrp)}
//                           </span>
//                         </p>
//                       ) : (
//                         <p className="h-[16px]" />
//                       )}
//                     </div>

//                     <p
//                       className={`mt-1 text-[11px] font-medium sm:text-xs ${inStock ? "text-[#067D62]" : "text-[#CC0C39]"
//                         }`}
//                     >
//                       {inStock ? "In Stock" : "Out of Stock"}
//                     </p>

//                     <p
//                       className={`mt-0.5 hidden text-[11px] sm:hidden ${
//                         isFreeDelivery ? "text-[#067D62]" : "text-[#565959]"
//                       }`}
//                     >
//                       {isFreeDelivery
//                         ? "FREE delivery"
//                         : `Delivery ₹${fmtMoney(deliveryCharge)}`}
//                     </p>
//                     {false && (
//                       <p className="hidden text-[10px] text-[#565959] sm:block">
//                         Free delivery from ₹
//                         {formatDeliveryThreshold(storefrontSettings)}
//                       </p>
//                     )}

//                     {false && isFreeDelivery && (
//                       <p className="mt-0.5 hidden text-[11px] text-[#067D62] sm:block">
//                         FREE delivery
//                       </p>
//                     )}

//                     <p
//                       className={`mt-0.5 text-[11px] ${
//                         isFreeDelivery ? "text-[#067D62]" : "text-[#565959]"
//                       }`}
//                     >
//                       {compactDeliveryLabel}
//                     </p>

//                     <div className="mt-auto flex gap-1.5 pt-2.5">
//                       <button
//                         onClick={(e) => {
//                           e.stopPropagation();
//                           handleAddToCart(item);
//                         }}
//                         disabled={!inStock}
//                         className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-[8px] text-[11px] font-bold shadow-sm transition sm:text-xs ${justAdded
//                           ? "bg-[#067D62] text-white"
//                           : !inStock
//                             ? "cursor-not-allowed bg-gray-100 text-gray-400"
//                             : "bg-gradient-to-b from-[#FFD814] to-[#FFA41C] text-[#0F1111] hover:from-[#F7CA00] hover:to-[#FA8900]"
//                           }`}
//                       >
//                         {justAdded ? (
//                           <>
//                             <Check className="h-3.5 w-3.5" />
//                             Added
//                           </>
//                         ) : !inStock ? (
//                           "Sold Out"
//                         ) : (
//                           <>
//                             <ShoppingCart className="h-3.5 w-3.5" />
//                             Add
//                           </>
//                         )}
//                       </button>

//                       {isLoggedIn && inStock && (
//                         <button
//                           onClick={(e) => {
//                             e.stopPropagation();
//                             handleBuyNow(item);
//                           }}
//                           className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#FFA41C] py-[8px] text-[11px] font-bold text-[#0F1111] shadow-sm transition hover:bg-[#FA8900] sm:text-xs"
//                         >
//                           <Zap className="h-3.5 w-3.5" />
//                           Buy
//                         </button>
//                       )}
//                     </div>
//                   </div>
//                 </div>
//               );
//             })}
//           </div>
//         </main>
//       </div>

//       <style>{`
//         .no-scrollbar {
//           -ms-overflow-style: none;
//           scrollbar-width: none;
//         }
//         .no-scrollbar::-webkit-scrollbar {
//           display: none;
//         }
//       `}</style>
//     </div>
//   );
// };

// export default Shop;

















import {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  useGetProductsQuery,
  useGetStorefrontSettingsQuery,
} from "../Hooks/ShopPage";
import {
  ShoppingCart,
  AlertCircle,
  Heart,
  Search,
  Star,
  ChevronDown,
  Zap,
  X,
  Check,
  Truck,
  Clock,
  Grid3X3,
  List,
  SlidersHorizontal,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../Hooks/Hook";
import { addToCart } from "../Hooks/CartPage";
import { toggleWishlist } from "../Hooks/WishList";
import { useLocation, useNavigate } from "react-router-dom";
import {
  normalizeStorefrontSettings,
  qualifiesForFreeDelivery,
} from "../utils/storefront";

const API_URL = "http://localhost:5000";

type Product = {
  _id: string;
  name: string;
  description?: string;
  price: number;
  actualPrice?: number;
  images?: string[];
  mrp?: number;
  image?: string;
  discount?: number;
  rating?: number;
  reviewCount?: number;
  numReviews?: number;
  category?: string;
  inStock?: boolean;
  createdAt?: string;
};

type SortOption =
  | "featured"
  | "price-low"
  | "price-high"
  | "rating"
  | "newest"
  | "discount";

type ViewMode = "grid" | "list";

type OpenDropdown =
  | null
  | "sort"
  | "department"
  | "price"
  | "rating"
  | "availability";

const DEFAULT_MIN_PRICE = 0;
const DEFAULT_MAX_PRICE = 100000;
const DEFAULT_PRICE_RANGE: [number, number] = [
  DEFAULT_MIN_PRICE,
  DEFAULT_MAX_PRICE,
];

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const fmtMoney = (n: number) =>
  Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });

const PRICE_OPTIONS = [
  [0, 500, "Under ₹500"],
  [500, 1000, "₹500 – ₹1,000"],
  [1000, 2000, "₹1,000 – ₹2,000"],
  [2000, 5000, "₹2,000 – ₹5,000"],
  [5000, 10000000, "Over ₹5,000"],
] as const;

const Shop = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const token = useAppSelector((s) => s.auth?.token);
  const isLoggedIn = Boolean(token);

  const scrollRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const dragMoved = useRef(false);
  const startX = useRef(0);
  const scrollLeftPos = useRef(0);

  const { data, isLoading, isError } = useGetProductsQuery() as {
    data?: Product[];
    isLoading: boolean;
    isError: boolean;
  };

  const { data: storefrontSettingsData } = useGetStorefrontSettingsQuery();

  const products: Product[] = data ?? [];
  const storefrontSettings = normalizeStorefrontSettings(storefrontSettingsData);

  const wishlistItems = useAppSelector((s) => s.wishlist.items);
  const wishlistIds = useMemo(
    () => new Set(wishlistItems.map((w) => w._id)),
    [wishlistItems]
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [openDropdown, setOpenDropdown] = useState<OpenDropdown>(null);
  const [addedToCartId, setAddedToCartId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [priceRange, setPriceRange] =
    useState<[number, number]>(DEFAULT_PRICE_RANGE);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [minRating, setMinRating] = useState(0);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    products.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats).sort();
  }, [products]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const categoryParam = params.get("category")?.trim();

    if (!categoryParam) {
      setSelectedCategories([]);
      return;
    }

    const categoryValues = categoryParam
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    setSelectedCategories(categoryValues);
  }, [location.search]);

  const openProduct = (item: Product) => {
    navigate(`/shop/${item._id}`);
  };

  const normalizeImage = (src: string) => {
    if (!src) return "https://via.placeholder.com/400?text=No+Image";
    if (src.startsWith("http")) return src;
    if (src.startsWith("/")) return `${API_URL}${src}`;
    return src;
  };

  const getImageSrc = (item: Product) => {
    if (item.image) return normalizeImage(item.image);

    const firstImage = item.images?.[0];
    if (!firstImage) return "https://via.placeholder.com/400?text=No+Image";

    if (firstImage.startsWith("http") || firstImage.startsWith("/")) {
      return normalizeImage(firstImage);
    }

    return `${API_URL}/api/products/image/${firstImage}`;
  };

  const getMrpAndSelling = useCallback((item: Product) => {
    const hasMrpField = Number.isFinite(Number(item.mrp));
    const mrp = hasMrpField ? Number(item.mrp) : Number(item.price);

    const selling = hasMrpField
      ? Number(item.price)
      : Number.isFinite(Number(item.actualPrice))
      ? Number(item.actualPrice)
      : mrp;

    return {
      mrp: Number.isFinite(mrp) ? mrp : 0,
      selling: Number.isFinite(selling) ? selling : 0,
    };
  }, []);

  const getDiscountPct = useCallback(
    (item: Product, mrp: number, selling: number) => {
      const d = Number(item.discount);
      if (Number.isFinite(d)) return clamp(Math.round(d), 0, 100);

      if (mrp > 0 && selling <= mrp) {
        return clamp(Math.round(((mrp - selling) / mrp) * 100), 0, 100);
      }

      return 0;
    },
    []
  );

  const filteredAndSorted = useMemo(() => {
    let result = [...products];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q)
      );
    }

    if (selectedCategories.length > 0) {
      result = result.filter((p) =>
        p.category ? selectedCategories.includes(p.category) : false
      );
    }

    result = result.filter((p) => {
      const { selling } = getMrpAndSelling(p);
      return selling >= priceRange[0] && selling <= priceRange[1];
    });

    if (onlyInStock) {
      result = result.filter((p) => p.inStock !== false);
    }

    if (minRating > 0) {
      result = result.filter((p) => (p.rating ?? 0) >= minRating);
    }

    switch (sortBy) {
      case "price-low":
        result.sort(
          (a, b) => getMrpAndSelling(a).selling - getMrpAndSelling(b).selling
        );
        break;

      case "price-high":
        result.sort(
          (a, b) => getMrpAndSelling(b).selling - getMrpAndSelling(a).selling
        );
        break;

      case "rating":
        result.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
        break;

      case "discount":
        result.sort((a, b) => {
          const aData = getMrpAndSelling(a);
          const bData = getMrpAndSelling(b);
          return (
            getDiscountPct(b, bData.mrp, bData.selling) -
            getDiscountPct(a, aData.mrp, aData.selling)
          );
        });
        break;

      case "newest":
        result.sort(
          (a, b) =>
            new Date(b.createdAt ?? 0).getTime() -
            new Date(a.createdAt ?? 0).getTime()
        );
        break;

      default:
        break;
    }

    return result;
  }, [
    products,
    searchQuery,
    sortBy,
    selectedCategories,
    priceRange,
    onlyInStock,
    minRating,
    getMrpAndSelling,
    getDiscountPct,
  ]);

  const dealsProducts = useMemo(() => {
    return products
      .filter((p) => {
        const { mrp, selling } = getMrpAndSelling(p);
        return getDiscountPct(p, mrp, selling) >= 20;
      })
      .sort((a, b) => {
        const aData = getMrpAndSelling(a);
        const bData = getMrpAndSelling(b);
        return (
          getDiscountPct(b, bData.mrp, bData.selling) -
          getDiscountPct(a, aData.mrp, aData.selling)
        );
      })
      .slice(0, 12);
  }, [products, getMrpAndSelling, getDiscountPct]);

  const handleAddToCart = (item: Product) => {
    const { selling } = getMrpAndSelling(item);

    dispatch(
      addToCart({
        _id: item._id,
        name: item.name,
        price: selling,
        image: getImageSrc(item),
      })
    );

    setAddedToCartId(item._id);
    window.setTimeout(() => setAddedToCartId(null), 2000);
  };

  const handleBuyNow = (item: Product) => {
    navigate(`/checkout/buy-now/${item._id}`, {
      state: { from: `${location.pathname}${location.search}` },
    });
  };

  const handleToggleWishlist = (item: Product) => {
    const { selling } = getMrpAndSelling(item);

    dispatch(
      toggleWishlist({
        _id: item._id,
        name: item.name,
        price: selling,
        image: getImageSrc(item),
      })
    );
  };

  const getRelativeX = useCallback((clientX: number) => {
    if (!scrollRef.current) return 0;
    return clientX - scrollRef.current.getBoundingClientRect().left;
  }, []);

  const startDrag = useCallback(
    (clientX: number) => {
      if (!scrollRef.current) return;
      isDragging.current = true;
      dragMoved.current = false;
      startX.current = getRelativeX(clientX);
      scrollLeftPos.current = scrollRef.current.scrollLeft;
    },
    [getRelativeX]
  );

  const moveDrag = useCallback(
    (clientX: number) => {
      if (!isDragging.current || !scrollRef.current) return;
      const x = getRelativeX(clientX);
      const walk = (x - startX.current) * 1.5;
      if (Math.abs(walk) > 5) dragMoved.current = true;
      scrollRef.current.scrollLeft = scrollLeftPos.current - walk;
    },
    [getRelativeX]
  );

  const endDrag = useCallback(() => {
    isDragging.current = false;
  }, []);

  const onMouseDown = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => startDrag(e.clientX),
    [startDrag]
  );

  const onMouseMove = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      if (!isDragging.current) return;
      e.preventDefault();
      moveDrag(e.clientX);
    },
    [moveDrag]
  );

  const onTouchStart = useCallback(
    (e: ReactTouchEvent<HTMLDivElement>) => startDrag(e.touches[0].clientX),
    [startDrag]
  );

  const onTouchMove = useCallback(
    (e: ReactTouchEvent<HTMLDivElement>) => {
      if (!isDragging.current) return;
      moveDrag(e.touches[0].clientX);
    },
    [moveDrag]
  );

  const sortLabels: Record<SortOption, string> = {
    featured: "Featured",
    "price-low": "Price: Low to High",
    "price-high": "Price: High to Low",
    rating: "Avg. Customer Review",
    newest: "Newest Arrivals",
    discount: "Best Discount",
  };

  const hasCustomPriceRange =
    priceRange[0] !== DEFAULT_MIN_PRICE || priceRange[1] !== DEFAULT_MAX_PRICE;

  const activeFilterCount = [
    selectedCategories.length > 0,
    hasCustomPriceRange,
    minRating > 0,
    onlyInStock,
  ].filter(Boolean).length;

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setPriceRange(DEFAULT_PRICE_RANGE);
    setMinRating(0);
    setOnlyInStock(false);
    setSearchQuery("");
    setSortBy("featured");
    setOpenDropdown(null);
  };

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const selectedPriceLabel = useMemo(() => {
    const found = PRICE_OPTIONS.find(
      ([min, max]) => priceRange[0] === min && priceRange[1] === max
    );
    return found?.[2] ?? "Price";
  }, [priceRange]);

  const departmentLabel = useMemo(() => {
    if (selectedCategories.length === 0) return "Department";
    if (selectedCategories.length === 1) return selectedCategories[0];
    return `${selectedCategories[0]} +${selectedCategories.length - 1}`;
  }, [selectedCategories]);

  const ratingLabel = minRating > 0 ? `${minRating}★ & Up` : "Customer Review";
  const availabilityLabel = onlyInStock ? "In Stock Only" : "Availability";

  const RatingStars = ({
    rating,
    size = 14,
  }: {
    rating: number;
    size?: number;
  }) => (
    <div className="flex items-center gap-px">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={
            s <= rating
              ? "fill-[#FFA41C] text-[#FFA41C]"
              : "fill-[#E0E0E0] text-[#E0E0E0]"
          }
          style={{ width: size, height: size }}
        />
      ))}
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#EAEDED]">
        <div className="h-1 w-full bg-gradient-to-r from-[#FF9900] via-[#FFA41C] to-[#FFD814]" />
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <div className="h-14 w-14 animate-spin rounded-full border-[3px] border-[#FFD814] border-t-[#131921]" />
          <p className="text-sm font-medium text-[#0F1111]">
            Finding the best deals for you…
          </p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-screen flex-col bg-[#EAEDED]">
        <div className="h-1 w-full bg-gradient-to-r from-[#FF9900] via-[#FFA41C] to-[#FFD814]" />
        <div className="flex flex-1 items-center justify-center px-4">
          <div className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-10 text-center shadow-sm">
            <AlertCircle className="mx-auto mb-4 h-12 w-12 text-[#CC0C39]" />
            <h2 className="mb-2 text-lg font-bold text-[#0F1111]">
              Something went wrong
            </h2>
            <p className="mb-6 text-sm text-[#565959]">
              We&apos;re having trouble loading products. Please try again.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-lg bg-gradient-to-b from-[#FFD814] to-[#FF9900] px-8 py-2.5 text-sm font-bold text-[#0F1111] shadow-sm transition hover:from-[#F7CA00] hover:to-[#F08804]"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EAEDED]">
      <div className="h-1 w-full bg-gradient-to-r from-[#FF9900] via-[#FFA41C] to-[#FFD814]" />

      <div className="mx-auto max-w-[1500px] px-2 py-4 sm:px-4">
        {dealsProducts.length > 0 && (
          <div className="relative mb-5 rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 rounded-md bg-[#CC0C39] px-2.5 py-1">
                  <Clock className="h-3.5 w-3.5 text-white" />
                  <span className="text-xs font-bold text-white sm:text-sm">
                    Today&apos;s Deals
                  </span>
                </div>
                <span className="hidden text-sm text-[#565959] sm:block">
                  Limited time offers — don&apos;t miss out!
                </span>
              </div>
            </div>

            <div
              ref={scrollRef}
              onMouseDown={onMouseDown}
              onMouseMove={onMouseMove}
              onMouseUp={endDrag}
              onMouseLeave={endDrag}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={endDrag}
              className="no-scrollbar flex cursor-grab select-none gap-3 overflow-x-auto active:cursor-grabbing"
            >
              {dealsProducts.map((item) => {
                const { mrp, selling } = getMrpAndSelling(item);
                const discountPct = getDiscountPct(item, mrp, selling);
                const isWished = wishlistIds.has(item._id);
                const justAdded = addedToCartId === item._id;
                const inStock = item.inStock !== false;

                return (
                  <div
                    key={`deal-${item._id}`}
                    onClick={() => {
                      if (!dragMoved.current) openProduct(item);
                    }}
                    className="group relative w-[180px] min-w-[180px] cursor-pointer overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-lg sm:w-[210px] sm:min-w-[210px]"
                  >
                    <div className="absolute left-0 top-0 z-10 rounded-br-lg bg-[#CC0C39] px-2 py-1">
                      <span className="text-[11px] font-bold text-white">
                        {discountPct}% off
                      </span>
                    </div>

                    {inStock && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleWishlist(item);
                        }}
                        className={`absolute right-2 top-2 z-10 rounded-full p-1.5 shadow-sm transition ${
                          isWished
                            ? "bg-red-50 text-red-500"
                            : "bg-white/90 text-gray-400 opacity-0 hover:text-red-500 group-hover:opacity-100"
                        }`}
                      >
                        <Heart
                          className="h-4 w-4"
                          fill={isWished ? "currentColor" : "none"}
                        />
                      </button>
                    )}

                    <div className="flex h-[160px] items-center justify-center bg-[#F7F8FA] p-4 sm:h-[180px]">
                      <img
                        src={getImageSrc(item)}
                        alt={item.name}
                        className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                        onError={(e) => {
                          e.currentTarget.src =
                            "https://via.placeholder.com/200?text=No+Image";
                        }}
                      />
                    </div>

                    <div className="p-3">
                      <h3 className="line-clamp-2 h-[2.6em] text-[13px] leading-[1.3] text-[#0F1111] group-hover:text-[#C45500]">
                        {item.name}
                      </h3>

                      <div className="mt-1.5 flex items-baseline gap-1.5">
                        <span className="text-[15px] font-bold text-[#B12704]">
                          ₹{fmtMoney(selling)}
                        </span>
                        <span className="text-[11px] text-[#565959] line-through">
                          ₹{fmtMoney(mrp)}
                        </span>
                      </div>

                      <div className="mt-2.5 flex gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToCart(item);
                          }}
                          disabled={!inStock}
                          className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-[7px] text-[11px] font-bold shadow-sm transition ${
                            justAdded
                              ? "bg-[#067D62] text-white"
                              : !inStock
                              ? "cursor-not-allowed bg-gray-200 text-gray-400"
                              : "bg-gradient-to-b from-[#FFD814] to-[#FFA41C] text-[#0F1111] hover:from-[#F7CA00] hover:to-[#FA8900]"
                          }`}
                        >
                          {justAdded ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <ShoppingCart className="h-3.5 w-3.5" />
                          )}
                          {justAdded
                            ? "Added"
                            : !inStock
                            ? "Out of Stock"
                            : "Add"}
                        </button>

                        {isLoggedIn && inStock && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleBuyNow(item);
                            }}
                            className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#FFA41C] py-[7px] text-[11px] font-bold text-[#0F1111] shadow-sm transition hover:bg-[#FA8900]"
                          >
                            <Zap className="h-3.5 w-3.5" />
                            Buy Now
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <main className="min-w-0">
          {openDropdown && (
            <button
              type="button"
              aria-label="Close dropdown"
              onClick={() => setOpenDropdown(null)}
              className="fixed inset-0 z-10 cursor-default bg-transparent"
            />
          )}

          <div className="relative z-20 mb-3 rounded-lg border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
            <div className="flex flex-col gap-3">
              <div className="flex w-full flex-col gap-3">
                <div className="flex w-full flex-wrap items-center gap-3">
                  <button
                    onClick={() => setShowFilters(true)}
                    className="flex flex-none items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-[13px] font-medium text-[#0F1111] shadow-sm transition hover:bg-gray-50 md:hidden"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    Filters
                    {activeFilterCount > 0 && (
                      <span className="rounded-full bg-[#FF9900] px-1.5 py-0.5 text-[11px] font-bold text-white">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  <div className="hidden flex-none items-center rounded-lg border border-gray-200 p-0.5 sm:flex">
                    <button
                      onClick={() => setViewMode("grid")}
                      className={`rounded-md p-1.5 transition ${
                        viewMode === "grid"
                          ? "bg-[#232F3E] text-white"
                          : "text-[#565959] hover:bg-gray-100"
                      }`}
                    >
                      <Grid3X3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setViewMode("list")}
                      className={`rounded-md p-1.5 transition ${
                        viewMode === "list"
                          ? "bg-[#232F3E] text-white"
                          : "text-[#565959] hover:bg-gray-100"
                      }`}
                    >
                      <List className="h-4 w-4" />
                    </button>
                  </div>

                  {categories.length > 0 && (
                    <div className="relative z-20 min-w-[220px] flex-1 basis-0">
                      <button
                        onClick={() =>
                          setOpenDropdown((prev) =>
                            prev === "department" ? null : "department"
                          )
                        }
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px] shadow-sm transition ${
                          selectedCategories.length > 0
                            ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
                            : "border-gray-300 bg-white text-[#0F1111] hover:bg-gray-50"
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="font-medium">Department:</span>
                          <span className="truncate">{departmentLabel}</span>
                        </span>

                        <ChevronDown
                          className={`h-4 w-4 shrink-0 transition ${
                            openDropdown === "department" ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {openDropdown === "department" && (
                        <div className="absolute left-0 top-full z-30 mt-2 w-full min-w-64 rounded-lg border border-gray-200 bg-white p-3 shadow-xl">
                          <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
                            Department
                          </h3>

                          <div className="max-h-64 space-y-1 overflow-y-auto">
                            {categories.map((cat) => {
                              const isActive =
                                selectedCategories.includes(cat);

                              return (
                                <button
                                  key={cat}
                                  onClick={() => toggleCategory(cat)}
                                  className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-[13px] transition ${
                                    isActive
                                      ? "bg-[#EDFDFF] font-semibold text-[#007185]"
                                      : "text-[#0F1111] hover:bg-gray-50"
                                  }`}
                                >
                                  <div
                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                      isActive
                                        ? "border-[#FF9900] bg-[#FF9900]"
                                        : "border-gray-300 bg-white"
                                    }`}
                                  >
                                    {isActive && (
                                      <Check className="h-3 w-3 text-white" />
                                    )}
                                  </div>
                                  {cat}
                                </button>
                              );
                            })}
                          </div>

                          {selectedCategories.length > 0 && (
                            <button
                              onClick={() => setSelectedCategories([])}
                              className="mt-3 text-xs font-medium text-[#007185] hover:text-[#C45500] hover:underline"
                            >
                              Clear Department
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="relative z-20 min-w-[240px] flex-1 basis-0">
                    <button
                      onClick={() =>
                        setOpenDropdown((prev) =>
                          prev === "sort" ? null : "sort"
                        )
                      }
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-gray-300 bg-[#F0F2F2] px-3 py-2 text-[13px] text-[#0F1111] shadow-sm transition hover:bg-[#E3E6E6]"
                    >
                      <span className="flex items-center gap-1.5">
                        <span>Sort by:</span>
                        <span className="truncate font-medium">
                          {sortLabels[sortBy]}
                        </span>
                      </span>

                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition ${
                          openDropdown === "sort" ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {openDropdown === "sort" && (
                      <div className="absolute right-0 top-full z-30 mt-2 w-full min-w-56 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
                        {(Object.keys(sortLabels) as SortOption[]).map((key) => (
                          <button
                            key={key}
                            onClick={() => {
                              setSortBy(key);
                              setOpenDropdown(null);
                            }}
                            className={`flex w-full items-center gap-2 px-4 py-2.5 text-left text-[13px] transition ${
                              sortBy === key
                                ? "bg-[#EDFDFF] font-medium text-[#007185]"
                                : "text-[#0F1111] hover:bg-[#F7F8FA]"
                            }`}
                          >
                            {sortBy === key && (
                              <Check className="h-4 w-4 text-[#007185]" />
                            )}
                            <span className={sortBy !== key ? "ml-6" : ""}>
                              {sortLabels[key]}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative z-20 min-w-[220px] flex-1 basis-0">
                    <button
                      onClick={() =>
                        setOpenDropdown((prev) =>
                          prev === "price" ? null : "price"
                        )
                      }
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px] shadow-sm transition ${
                        hasCustomPriceRange
                          ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
                          : "border-gray-300 bg-white text-[#0F1111] hover:bg-gray-50"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="font-medium">Price:</span>
                        <span className="truncate">{selectedPriceLabel}</span>
                      </span>

                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition ${
                          openDropdown === "price" ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {openDropdown === "price" && (
                      <div className="absolute left-0 top-full z-30 mt-2 w-full min-w-64 rounded-lg border border-gray-200 bg-white p-3 shadow-xl">
                        <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
                          Price Range
                        </h3>

                        <div className="space-y-1">
                          {PRICE_OPTIONS.map(([min, max, label]) => {
                            const isActive =
                              priceRange[0] === min && priceRange[1] === max;

                            return (
                              <button
                                key={label}
                                onClick={() => {
                                  setPriceRange(
                                    isActive ? DEFAULT_PRICE_RANGE : [min, max]
                                  );
                                  setOpenDropdown(null);
                                }}
                                className={`block w-full rounded-md px-2 py-2 text-left text-[13px] transition ${
                                  isActive
                                    ? "bg-[#FFF8EE] font-semibold text-[#C45500]"
                                    : "text-[#0F1111] hover:bg-gray-50"
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="relative z-20 min-w-[220px] flex-1 basis-0">
                    <button
                      onClick={() =>
                        setOpenDropdown((prev) =>
                          prev === "rating" ? null : "rating"
                        )
                      }
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px] shadow-sm transition ${
                        minRating > 0
                          ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
                          : "border-gray-300 bg-white text-[#0F1111] hover:bg-gray-50"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="font-medium">Review:</span>
                        <span className="truncate">{ratingLabel}</span>
                      </span>

                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition ${
                          openDropdown === "rating" ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {openDropdown === "rating" && (
                      <div className="absolute left-0 top-full z-30 mt-2 w-full min-w-60 rounded-lg border border-gray-200 bg-white p-3 shadow-xl">
                        <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
                          Customer Review
                        </h3>

                        <div className="space-y-1.5">
                          {[4, 3, 2, 1].map((stars) => {
                            const isActive = minRating === stars;
                            return (
                              <button
                                key={stars}
                                onClick={() => {
                                  setMinRating(isActive ? 0 : stars);
                                  setOpenDropdown(null);
                                }}
                                className={`flex w-full items-center gap-1.5 rounded-md px-2 py-2 transition ${
                                  isActive
                                    ? "bg-[#EDFDFF]"
                                    : "hover:bg-gray-50"
                                }`}
                              >
                                <RatingStars rating={stars} size={14} />
                                <span className="text-[13px] text-[#007185]">
                                  & Up
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="relative z-20 min-w-[240px] flex-1 basis-0">
                    <button
                      onClick={() =>
                        setOpenDropdown((prev) =>
                          prev === "availability" ? null : "availability"
                        )
                      }
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px] shadow-sm transition ${
                        onlyInStock
                          ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
                          : "border-gray-300 bg-white text-[#0F1111] hover:bg-gray-50"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="font-medium">Availability:</span>
                        <span className="truncate">{availabilityLabel}</span>
                      </span>

                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition ${
                          openDropdown === "availability" ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {openDropdown === "availability" && (
                      <div className="absolute left-0 top-full z-30 mt-2 w-full min-w-60 rounded-lg border border-gray-200 bg-white p-3 shadow-xl">
                        <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
                          Availability
                        </h3>

                        <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 hover:bg-gray-50">
                          <input
                            type="checkbox"
                            checked={onlyInStock}
                            onChange={(e) => setOnlyInStock(e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 accent-[#FF9900]"
                          />
                          <span className="text-[13px] text-[#0F1111]">
                            In Stock Only
                          </span>
                        </label>
                      </div>
                    )}
                  </div>

                  {activeFilterCount > 0 && (
                    <button
                      onClick={clearAllFilters}
                      className="ml-auto flex-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-[13px] font-medium text-[#0F1111] shadow-sm transition hover:bg-gray-50"
                    >
                      Clear All Filters
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {showFilters && (
            <div className="fixed inset-0 z-[100] md:hidden">
              <div
                className="absolute inset-0 bg-black/40"
                onClick={() => setShowFilters(false)}
              />
              <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white pb-6">
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3">
                  <h2 className="text-lg font-bold text-[#0F1111]">Filters</h2>
                  <button
                    onClick={() => setShowFilters(false)}
                    className="rounded-full p-1.5 hover:bg-gray-100"
                  >
                    <X className="h-5 w-5 text-[#565959]" />
                  </button>
                </div>

                <div className="space-y-5 px-4 pt-4">
                  {categories.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
                        Department
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => (
                          <button
                            key={cat}
                            onClick={() => toggleCategory(cat)}
                            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                              selectedCategories.includes(cat)
                                ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
                                : "border-gray-300 text-[#0F1111] hover:border-gray-400"
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
                      Price Range
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {PRICE_OPTIONS.map(([min, max, label]) => {
                        const isActive =
                          priceRange[0] === min && priceRange[1] === max;

                        return (
                          <button
                            key={label}
                            onClick={() =>
                              setPriceRange(
                                isActive ? DEFAULT_PRICE_RANGE : [min, max]
                              )
                            }
                            className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                              isActive
                                ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
                                : "border-gray-300 text-[#0F1111]"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-sm font-bold text-[#0F1111]">
                      Customer Review
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {[4, 3, 2, 1].map((s) => (
                        <button
                          key={s}
                          onClick={() => setMinRating(minRating === s ? 0 : s)}
                          className={`flex items-center gap-1 rounded-lg border px-3 py-2 text-sm transition ${
                            minRating === s
                              ? "border-[#FF9900] bg-[#FFF8EE] text-[#C45500]"
                              : "border-gray-300 text-[#0F1111]"
                          }`}
                        >
                          {s}
                          <Star className="h-3.5 w-3.5 fill-[#FFA41C] text-[#FFA41C]" />
                          +
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={onlyInStock}
                      onChange={(e) => setOnlyInStock(e.target.checked)}
                      className="h-5 w-5 rounded border-gray-300 accent-[#FF9900]"
                    />
                    <span className="text-sm text-[#0F1111]">
                      In Stock Only
                    </span>
                  </label>
                </div>

                <div className="sticky bottom-0 mt-4 flex gap-3 border-t border-gray-200 bg-white px-4 pt-3">
                  <button
                    onClick={clearAllFilters}
                    className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-bold text-[#0F1111] transition hover:bg-gray-50"
                  >
                    Clear All
                  </button>
                  <button
                    onClick={() => setShowFilters(false)}
                    className="flex-1 rounded-lg bg-gradient-to-b from-[#FFD814] to-[#FFA41C] py-3 text-sm font-bold text-[#0F1111] shadow-sm transition hover:from-[#F7CA00] hover:to-[#FA8900]"
                  >
                    Show {filteredAndSorted.length} Results
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeFilterCount > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {selectedCategories.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1 rounded-full border border-[#007185]/30 bg-[#EDFDFF] px-3 py-1 text-xs font-medium text-[#007185]"
                >
                  {cat}
                  <button onClick={() => toggleCategory(cat)}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}

              {hasCustomPriceRange && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#007185]/30 bg-[#EDFDFF] px-3 py-1 text-xs font-medium text-[#007185]">
                  {selectedPriceLabel}
                  <button onClick={() => setPriceRange(DEFAULT_PRICE_RANGE)}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {minRating > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#007185]/30 bg-[#EDFDFF] px-3 py-1 text-xs font-medium text-[#007185]">
                  {minRating}★ & Up
                  <button onClick={() => setMinRating(0)}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {onlyInStock && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#007185]/30 bg-[#EDFDFF] px-3 py-1 text-xs font-medium text-[#007185]">
                  In Stock Only
                  <button onClick={() => setOnlyInStock(false)}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              <button
                onClick={clearAllFilters}
                className="text-xs font-medium text-[#007185] hover:text-[#C45500] hover:underline"
              >
                Clear all
              </button>
            </div>
          )}

          {filteredAndSorted.length === 0 && (
            <div className="flex flex-col items-center rounded-lg border border-gray-200 bg-white py-16 text-center shadow-sm">
              <Search className="mb-4 h-16 w-16 text-gray-300" />
              <h3 className="mb-2 text-lg font-bold text-[#0F1111]">
                No results found
              </h3>
              <p className="mb-4 text-sm text-[#565959]">
                Try adjusting your search or filter criteria
              </p>
              <button
                onClick={clearAllFilters}
                className="rounded-lg bg-gradient-to-b from-[#FFD814] to-[#FFA41C] px-6 py-2.5 text-sm font-bold text-[#0F1111] shadow-sm transition hover:from-[#F7CA00] hover:to-[#FA8900]"
              >
                Clear All Filters
              </button>
            </div>
          )}

          <div
            className={
              viewMode === "grid"
                ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
                : "space-y-3"
            }
          >
            {filteredAndSorted.map((item) => {
              const { mrp, selling } = getMrpAndSelling(item);
              const showCut = mrp > selling;
              const discountPct = getDiscountPct(item, mrp, selling);
              const rating = Number(item.rating ?? 0);
              const reviewCount = Math.max(
                Number(item.reviewCount ?? 0),
                Number(item.numReviews ?? 0)
              );
              const isWished = wishlistIds.has(item._id);
              const imgSrc = getImageSrc(item);
              const justAdded = addedToCartId === item._id;
              const inStock = item.inStock !== false;
              const showFreeDelivery =
                inStock && qualifiesForFreeDelivery(selling, storefrontSettings);

              if (viewMode === "list") {
                return (
                  <div
                    key={item._id}
                    className="group flex cursor-pointer gap-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:gap-5"
                    onClick={() => openProduct(item)}
                  >
                    <div className="relative flex h-[140px] w-[140px] shrink-0 items-center justify-center rounded-lg bg-[#F7F8FA] p-3 sm:h-[200px] sm:w-[200px]">
                      <img
                        src={imgSrc}
                        alt={item.name}
                        className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                        onError={(e) => {
                          e.currentTarget.src =
                            "https://via.placeholder.com/200?text=No+Image";
                        }}
                      />
                      {showCut && discountPct > 0 && (
                        <div className="absolute left-0 top-0 rounded-br-lg rounded-tl-lg bg-[#CC0C39] px-2 py-0.5">
                          <span className="text-[11px] font-bold text-white">
                            {discountPct}% off
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col py-1">
                      <h3 className="line-clamp-2 text-[15px] font-medium text-[#0F1111] group-hover:text-[#C45500] sm:text-base">
                        {item.name}
                      </h3>

                      {item.description && (
                        <p className="mt-1 hidden line-clamp-2 text-[13px] text-[#565959] sm:block">
                          {item.description}
                        </p>
                      )}

                      {rating > 0 && (
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <RatingStars rating={rating} size={14} />
                          <span className="text-[13px] font-medium text-[#007185]">
                            {rating.toFixed(1)}
                          </span>
                          {reviewCount > 0 && (
                            <span className="text-[13px] text-[#007185]">
                              ({reviewCount.toLocaleString()})
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-2">
                        <div className="flex items-baseline gap-1">
                          <span className="text-[11px] text-[#0F1111]">₹</span>
                          <span className="text-xl font-medium text-[#0F1111] sm:text-2xl">
                            {fmtMoney(selling)}
                          </span>
                        </div>

                        {showCut && (
                          <p className="mt-0.5 text-[13px] text-[#565959]">
                            M.R.P:{" "}
                            <span className="line-through">
                              ₹{fmtMoney(mrp)}
                            </span>
                            <span className="ml-1.5 text-[#CC0C39]">
                              ({discountPct}% off)
                            </span>
                          </p>
                        )}
                      </div>

                      <p
                        className={`mt-1.5 text-[13px] font-medium ${
                          inStock ? "text-[#067D62]" : "text-[#CC0C39]"
                        }`}
                      >
                        {inStock ? "In Stock" : "Currently Unavailable"}
                      </p>

                      {showFreeDelivery && (
                        <p className="mt-1 text-[13px] text-[#067D62]">
                          <Truck className="mr-1 inline h-3.5 w-3.5" />
                          FREE delivery by ShopEasy
                        </p>
                      )}

                      <div className="mt-auto flex items-center gap-2 pt-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToCart(item);
                          }}
                          disabled={!inStock}
                          className={`flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold shadow-sm transition ${
                            !inStock ? "flex-1" : ""
                          } ${
                            justAdded
                              ? "bg-[#067D62] text-white"
                              : !inStock
                              ? "cursor-not-allowed bg-gray-200 text-gray-400"
                              : "bg-gradient-to-b from-[#FFD814] to-[#FFA41C] text-[#0F1111] hover:from-[#F7CA00] hover:to-[#FA8900]"
                          }`}
                        >
                          {justAdded ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <ShoppingCart className="h-4 w-4" />
                          )}
                          {justAdded
                            ? "Added"
                            : !inStock
                            ? "Out of Stock"
                            : "Add to Cart"}
                        </button>

                        {isLoggedIn && inStock && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleBuyNow(item);
                            }}
                            className="flex items-center justify-center gap-1.5 rounded-full bg-[#FFA41C] px-4 py-2 text-[13px] font-bold text-[#0F1111] shadow-sm transition hover:bg-[#FA8900]"
                          >
                            <Zap className="h-4 w-4" />
                            Buy Now
                          </button>
                        )}

                        {inStock && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleWishlist(item);
                            }}
                            className={`rounded-full border p-2 transition ${
                              isWished
                                ? "border-red-200 bg-red-50 text-red-500"
                                : "border-gray-200 text-gray-400 hover:border-red-200 hover:text-red-500"
                            }`}
                          >
                            <Heart
                              className="h-4 w-4"
                              fill={isWished ? "currentColor" : "none"}
                            />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item._id}
                  onClick={() => openProduct(item)}
                  className="group relative flex cursor-pointer flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-lg"
                >
                  {showCut && discountPct > 0 && (
                    <div className="absolute left-0 top-0 z-10 rounded-br-lg bg-[#CC0C39] px-2 py-1">
                      <span className="text-[11px] font-bold text-white">
                        {discountPct}% off
                      </span>
                    </div>
                  )}

                  {inStock && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleWishlist(item);
                      }}
                      className={`absolute right-2 top-2 z-10 rounded-full p-1.5 shadow-sm transition ${
                        isWished
                          ? "bg-red-50 text-red-500"
                          : "bg-white/90 text-gray-400 opacity-0 hover:text-red-500 group-hover:opacity-100"
                      }`}
                    >
                      <Heart
                        className="h-4 w-4"
                        fill={isWished ? "currentColor" : "none"}
                      />
                    </button>
                  )}

                  <div className="flex h-[180px] items-center justify-center bg-[#F7F8FA] p-4 sm:h-[220px]">
                    <img
                      src={imgSrc}
                      alt={item.name}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.src =
                          "https://via.placeholder.com/200?text=No+Image";
                      }}
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-3 sm:p-3.5">
                    <h3 className="line-clamp-2 h-[2.6em] text-[13px] leading-[1.3] text-[#0F1111] group-hover:text-[#C45500] sm:text-sm">
                      {item.name}
                    </h3>

                    {rating > 0 ? (
                      <div className="mt-1 flex items-center gap-1">
                        <RatingStars rating={rating} size={12} />
                        <span className="text-[11px] font-medium text-[#007185]">
                          {rating.toFixed(1)}
                        </span>
                        {reviewCount > 0 && (
                          <span className="text-[11px] text-[#007185]">
                            ({reviewCount.toLocaleString()})
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="mt-1 h-[18px]" />
                    )}

                    <div className="mt-1.5">
                      <div className="flex items-baseline gap-0.5">
                        <span className="text-[11px] text-[#0F1111]">₹</span>
                        <span className="text-[17px] font-medium text-[#0F1111] sm:text-lg">
                          {fmtMoney(selling)}
                        </span>
                      </div>
                      {showCut ? (
                        <p className="text-[11px] text-[#565959]">
                          M.R.P:{" "}
                          <span className="line-through">
                            ₹{fmtMoney(mrp)}
                          </span>
                        </p>
                      ) : (
                        <p className="h-[16px]" />
                      )}
                    </div>

                    <p
                      className={`mt-1 text-[11px] font-medium sm:text-xs ${
                        inStock ? "text-[#067D62]" : "text-[#CC0C39]"
                      }`}
                    >
                      {inStock ? "In Stock" : "Out of Stock"}
                    </p>

                    {showFreeDelivery ? (
                      <p className="mt-0.5 text-[11px] text-[#067D62]">
                        FREE delivery
                      </p>
                    ) : (
                      <p className="h-[16px]" />
                    )}

                    <div className="mt-auto flex gap-1.5 pt-2.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddToCart(item);
                        }}
                        disabled={!inStock}
                        className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-[8px] text-[11px] font-bold shadow-sm transition sm:text-xs ${
                          justAdded
                            ? "bg-[#067D62] text-white"
                            : !inStock
                            ? "cursor-not-allowed bg-gray-100 text-gray-400"
                            : "bg-gradient-to-b from-[#FFD814] to-[#FFA41C] text-[#0F1111] hover:from-[#F7CA00] hover:to-[#FA8900]"
                        }`}
                      >
                        {justAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Added
                          </>
                        ) : !inStock ? (
                          "Out of Stock"
                        ) : (
                          <>
                            <ShoppingCart className="h-3.5 w-3.5" />
                            Add
                          </>
                        )}
                      </button>

                      {isLoggedIn && inStock && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleBuyNow(item);
                          }}
                          className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#FFA41C] py-[8px] text-[11px] font-bold text-[#0F1111] shadow-sm transition hover:bg-[#FA8900] sm:text-xs"
                        >
                          <Zap className="h-3.5 w-3.5" />
                          Buy
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      </div>

      <style>{`
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
};

export default Shop;