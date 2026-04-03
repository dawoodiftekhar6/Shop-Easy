export type HomepageSectionFlagKey =
  | "isTodayDeal"
  | "isNewArrival"
  | "isBestSeller";

export type HomepageSectionApiProduct = {
  _id: string;
  name: string;
  price?: number | string;
  actualPrice?: number | string;
  category?: string;
  salesCount?: number | string;
  rating?: number | string;
  numReviews?: number | string;
  updatedAt?: string;
  images?: string[];
  typeImages?: string[];
  colorImageMap?: { color?: string; images?: string[] }[];
  isTodayDeal?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
};

export type HomepageSectionProduct = {
  _id: string;
  name: string;
  price: number;
  actualPrice: number;
  category: string;
  salesCount: number;
  rating: number;
  numReviews: number;
  updatedAt: string;
  image: string;
  isTodayDeal: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
};

export type HomepageSectionDraft = {
  isTodayDeal: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
};

export type HomepageSectionDraftMap = Record<string, HomepageSectionDraft>;

export type HomepageSectionCounts = {
  todayDealsCount: number;
  newArrivalsCount: number;
  bestSellersCount: number;
};

export type HomepageSectionsApiResponse = {
  products?: HomepageSectionApiProduct[];
  counts?: Partial<HomepageSectionCounts>;
};

export type HomepageSectionsResponse = {
  products: HomepageSectionProduct[];
  counts: HomepageSectionCounts;
};

export type HomepageSectionUpdate = HomepageSectionDraft & {
  productId: string;
};

export type HomepageSectionsFeedback = {
  type: "success" | "error" | "info";
  message: string;
};

export type StorefrontSettingsApiResponse = {
  freeDeliveryThreshold?: number | string;
  standardDeliveryFee?: number | string;
};

export type StorefrontSettingsResponse = {
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
};

export type StorefrontSettingsUpdateInput = {
  freeDeliveryThreshold: number;
};
