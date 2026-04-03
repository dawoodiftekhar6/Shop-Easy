import type { MouseEvent } from "react";
import type { ProductUI } from "../../Hooks/ShopPage";
import type { StorefrontSettings } from "../../utils/storefront";

export type HeroSectionProduct = ProductUI;

export type HeroSectionCardProps = {
  product: HeroSectionProduct;
  isWished: boolean;
  onOpen: () => void;
  onCart: (event: MouseEvent<HTMLButtonElement>) => void;
  onWishlist: (event: MouseEvent<HTMLButtonElement>) => void;
  badge?: string;
  storefrontSettings: StorefrontSettings;
};

export type HeroSectionState = {
  products: HeroSectionProduct[];
  isLoading: boolean;
  isError: boolean;
  wishlistIds: Set<string>;
  openProduct: (productId: string) => void;
  handleCart: (product: HeroSectionProduct) => void;
  handleWishlist: (product: HeroSectionProduct) => void;
};

export type ProductCollectionSectionProps = {
  title: string;
  tagLabel?: string;
  loadingCount: number;
  gridClassName: string;
  errorMessage: string;
  badgeResolver?: (index: number) => string | undefined;
  state: HeroSectionState;
};
