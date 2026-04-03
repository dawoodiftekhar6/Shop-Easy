import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { addToCart } from "../../Hooks/CartPage";
import { useAppDispatch, useAppSelector } from "../../Hooks/Hook";
import {
  useGetBestSellersQuery,
  useGetNewArrivalsQuery,
  useGetTodayDealsQuery,
  type ProductUI,
} from "../../Hooks/ShopPage";
import { toggleWishlist } from "../../Hooks/WishList";
import type { HeroSectionProduct, HeroSectionState } from "./types";

const getSafeImage = (product: HeroSectionProduct) =>
  product.image || "https://via.placeholder.com/600x600?text=No+Image";

const getSafePrice = (product: HeroSectionProduct) =>
  Number(product.price ?? product.actualPrice ?? 0) || 0;

const useHeroSectionBase = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const wishlistItems = useAppSelector((state) => state.wishlist.items);

  const wishlistIds = useMemo(
    () => new Set(wishlistItems.map((item) => item._id)),
    [wishlistItems]
  );

  const openProduct = (productId: string) => navigate(`/product/${productId}`);

  const handleCart = (product: ProductUI) => {
    dispatch(
      addToCart({
        _id: product._id,
        name: product.name,
        price: getSafePrice(product),
        image: getSafeImage(product),
      })
    );
  };

  const handleWishlist = (product: ProductUI) => {
    dispatch(
      toggleWishlist({
        _id: product._id,
        name: product.name,
        price: getSafePrice(product),
        image: getSafeImage(product),
      })
    );
  };

  return {
    wishlistIds,
    openProduct,
    handleCart,
    handleWishlist,
  };
};

const useHeroSectionState = (
  products: HeroSectionProduct[] | undefined,
  isLoading: boolean,
  isError: boolean
): HeroSectionState => {
  const base = useHeroSectionBase();

  return {
    ...base,
    products: products ?? [],
    isLoading,
    isError,
  };
};

export const useTodayDealsSection = () => {
  const query = useGetTodayDealsQuery(6);
  return useHeroSectionState(query.data, query.isLoading, query.isError);
};

export const useNewArrivalsSection = () => {
  const query = useGetNewArrivalsQuery(8);
  return useHeroSectionState(query.data, query.isLoading, query.isError);
};

export const useBestSellersSection = () => {
  const query = useGetBestSellersQuery(6);
  return useHeroSectionState(query.data, query.isLoading, query.isError);
};
