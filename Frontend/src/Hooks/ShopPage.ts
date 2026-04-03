import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getAverageRating } from "../utils/rating";
import {
  normalizeStorefrontSettings,
  type StorefrontSettings,
} from "../utils/storefront";
const API_ORIGIN = "http://localhost:5000";
const BASE_URL = `${API_ORIGIN}/api/products`;

export type ProductFromApi = {
  _id: string;
  name: string;
  price: number;
  actualPrice?: number;
  discount?: number;
  rating?: number;
  numReviews?: number;
  reviewCount?: number;
  salesCount?: number;
  isTodayDeal?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  reviews?: { rating?: number }[];
  category?: string;
  description?: string;
  stock?: number;
  createdAt?: string;
  updatedAt?: string;
  images?: string[];
  typeImages?: string[];
  colors?: string[];
  sizes?: string[];
  colorImageMap?: { color?: string; images?: string[] }[];
};

export type ProductUI = {
  _id: string;
  name: string;
  price: number;
  actualPrice: number;
  mrp: number;
  discount: number;
  rating: number;
  reviewCount: number;
  numReviews: number;
  image: string;
  images: string[];
  colors: string[];
  sizes: string[];
  category?: string;
  description?: string;
  stock: number;
  inStock: boolean;
  createdAt?: string;
  updatedAt?: string;
  salesCount: number;
  isTodayDeal: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
};

export type TopReviewApi = {
  _id: string;
  productId: string;
  productName?: string;
  productImage?: string;
  userName: string;
  rating: number;
  review: string;
  createdAt: string;
};

export type TopReviewUI = {
  _id: string;
  productId: string;
  productName: string;
  productImage: string;
  userName: string;
  rating: number;
  review: string;
  createdAt: string;
};

export type StorefrontSettingsApi = {
  freeDeliveryThreshold?: number;
  standardDeliveryFee?: number;
};

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const normalizeOptionList = (values: unknown) => {
  if (!Array.isArray(values)) return [];

  const seen = new Set<string>();
  return values
    .map((value) => String(value ?? "").trim())
    .filter((value) => {
      if (!value) return false;
      const key = value.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

const normalizeColors = (colors: unknown) => normalizeOptionList(colors);
const normalizeSizes = (sizes: unknown) => normalizeOptionList(sizes);

const getFirstImageId = (product: ProductFromApi) => {
  const galleryIds = Array.from(
    new Set([...(product.images ?? []), ...(product.typeImages ?? [])].map(String))
  ).filter(Boolean);

  if (galleryIds[0]) {
    return galleryIds[0];
  }

  const colorImageId = (product.colorImageMap ?? [])
    .flatMap((entry) => (Array.isArray(entry?.images) ? entry.images : []))
    .map((imageId) => String(imageId ?? "").trim())
    .find(Boolean);

  return colorImageId || "";
};

const getReviewCount = (product: ProductFromApi) =>
  Math.max(
    Number(product.reviewCount ?? 0) || 0,
    Number(product.numReviews ?? 0) || 0,
    Array.isArray(product.reviews) ? product.reviews.length : 0
  );

const mapProductFromApi = (p: ProductFromApi): ProductUI => {
  const mrp = Number(p.price) || 0;
  const selling =
    p.actualPrice !== undefined && p.actualPrice !== null
      ? Number(p.actualPrice) || 0
      : mrp;

  const computedDiscount =
    mrp > 0 ? Math.round(clamp(((mrp - selling) / mrp) * 100, 0, 100)) : 0;

  const discount =
    p.discount !== undefined && p.discount !== null
      ? clamp(Math.round(Number(p.discount) || 0), 0, 100)
      : computedDiscount;

  const rating = getAverageRating(p);
  const firstImageId = getFirstImageId(p);
  const stock = Number(p.stock) || 0;
  const reviewCount = getReviewCount(p);

  return {
    _id: p._id,
    name: p.name,
    price: selling,
    actualPrice: selling,
    mrp,
    discount,
    rating,
    reviewCount,
    numReviews: reviewCount,
    image: firstImageId
      ? `${API_ORIGIN}/api/products/image/${firstImageId}`
      : "https://via.placeholder.com/600x600?text=No+Image",
    images: Array.from(
      new Set([...(p.images ?? []), ...(p.typeImages ?? [])].map(String))
    ).filter(Boolean),
    colors: normalizeColors(p.colors),
    sizes: normalizeSizes(p.sizes),
    category: p.category,
    description: p.description,
    stock,
    inStock: stock > 0,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    salesCount: Number(p.salesCount) || 0,
    isTodayDeal: Boolean(p.isTodayDeal),
    isNewArrival: Boolean(p.isNewArrival),
    isBestSeller: Boolean(p.isBestSeller),
  };
};

const mapTopReviewFromApi = (review: TopReviewApi): TopReviewUI => ({
  _id: review._id,
  productId: review.productId,
  productName: review.productName || "Product",
  productImage: review.productImage
    ? review.productImage.startsWith("http")
      ? review.productImage
      : `${API_ORIGIN}${review.productImage}`
    : "https://via.placeholder.com/300?text=Product",
  userName: review.userName,
  rating: Number(review.rating || 0),
  review: review.review || "",
  createdAt: review.createdAt,
});

export const productsApi = createApi({
  reducerPath: "productsApi",
  baseQuery: fetchBaseQuery({ baseUrl: BASE_URL }),
  endpoints: (builder) => ({
    getProducts: builder.query<ProductUI[], void>({
      query: () => "/",
      transformResponse: (response: ProductFromApi[]) =>
        (response ?? []).map(mapProductFromApi),
    }),

    getTodayDeals: builder.query<ProductUI[], number | void>({
      query: (limit = 6) => `/sections/today-deals?limit=${limit}`,
      transformResponse: (response: ProductFromApi[]) =>
        (response ?? []).map(mapProductFromApi),
    }),

    getNewArrivals: builder.query<ProductUI[], number | void>({
      query: (limit = 8) => `/sections/new-arrivals?limit=${limit}`,
      transformResponse: (response: ProductFromApi[]) =>
        (response ?? []).map(mapProductFromApi),
    }),

    getBestSellers: builder.query<ProductUI[], number | void>({
      query: (limit = 6) => `/sections/best-sellers?limit=${limit}`,
      transformResponse: (response: ProductFromApi[]) =>
        (response ?? []).map(mapProductFromApi),
    }),

    getTopReviews: builder.query<TopReviewUI[], number | void>({
      query: (limit = 5) => `/reviews/top?limit=${limit}`,
      transformResponse: (response: { reviews?: TopReviewApi[] }) =>
        (response?.reviews ?? []).map(mapTopReviewFromApi),
    }),

    getStorefrontSettings: builder.query<StorefrontSettings, void>({
      query: () => "/storefront-settings",
      transformResponse: (response: StorefrontSettingsApi) =>
        normalizeStorefrontSettings(response),
    }),

    // (optional) single product endpoint
    getProductById: builder.query<ProductFromApi, string>({
      query: (id) => `/${id}`,
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetTodayDealsQuery,
  useGetNewArrivalsQuery,
  useGetBestSellersQuery,
  useGetTopReviewsQuery,
  useGetStorefrontSettingsQuery,
  useGetProductByIdQuery,
} = productsApi;
