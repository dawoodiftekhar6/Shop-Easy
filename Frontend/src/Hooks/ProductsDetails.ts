import * as React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useGetProductByIdQuery } from "../Hooks/ShopPage";
import { useAppDispatch, useAppSelector } from "../Hooks/Hook";
import { addToCart } from "../Hooks/CartPage";
import { getAverageRating } from "../utils/rating";

const API_URL = "http://localhost:5000";

export type ProductApi = {
  _id: string;
  name: string;
  price: number;
  actualPrice?: number;
  discount?: number;
  rating?: number;
  numReviews?: number;
  reviewCount?: number;
  reviews?: { rating?: number }[];
  stock?: number;
  category?: string;
  description?: string;
  images?: string[];
  typeImages?: string[];
  colors?: string[];
  sizes?: string[];
  colorImageMap?: { color?: string; images?: string[] }[];
};

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const toNum = (value: unknown, fallback = 0) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const normalizeColorImageMap = (colorImageMap: unknown) => {
  if (!Array.isArray(colorImageMap)) return [];

  const seen = new Set<string>();
  return colorImageMap
    .map((entry) => {
      const color = String(entry?.color ?? "").trim();
      const images = Array.isArray(entry?.images)
        ? Array.from(
            new Set(
              entry.images.map((imageId: unknown) => String(imageId ?? "").trim())
            )
          ).filter(
            Boolean
          )
        : [];

      return { color, images };
    })
    .filter((entry) => {
      if (!entry.color) return false;
      const key = entry.color.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

const getDefaultImageIds = (product?: ProductApi) =>
  Array.from(
    new Set([...(product?.images ?? []), ...(product?.typeImages ?? [])].map(String))
  ).filter(Boolean);

const buildImageUrls = (product?: ProductApi, selectedColor?: string) => {
  const colorImageMap = normalizeColorImageMap(product?.colorImageMap);
  const colorKey = String(selectedColor ?? "").trim().toLowerCase();
  const selectedColorImages = colorKey
    ? colorImageMap.find((entry) => entry.color.toLowerCase() === colorKey)?.images ?? []
    : [];
  const defaultImageIds = getDefaultImageIds(product);
  const mergedIds =
    selectedColorImages.length > 0
      ? selectedColorImages
      : defaultImageIds.length > 0
        ? defaultImageIds
        : colorImageMap.find((entry) => entry.images.length > 0)?.images ?? [];

  if (mergedIds.length === 0) {
    return ["https://via.placeholder.com/800x800?text=No+Image"];
  }

  return mergedIds.map((id) => `${API_URL}/api/products/image/${id}`);
};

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

const computePricing = (product?: ProductApi) => {
  const mrp = Math.max(0, toNum(product?.price, 0));
  const selling = Math.max(0, toNum(product?.actualPrice ?? mrp, mrp));
  const showCut = mrp > selling;

  const discountFromDb = toNum(product?.discount, Number.NaN);
  const discountComputed =
    mrp > 0 && selling <= mrp ? ((mrp - selling) / mrp) * 100 : 0;

  const discountPct = Number.isFinite(discountFromDb)
    ? clamp(Math.round(discountFromDb), 0, 100)
    : clamp(Math.round(discountComputed), 0, 100);

  return { mrp, selling, showCut, discountPct };
};

export type UseProductDetailsResult = {
  product?: ProductApi;
  isLoading: boolean;
  isError: boolean;
  imageUrls: string[];
  activeIndex: number;
  setActiveIndex: React.Dispatch<React.SetStateAction<number>>;
  mainImage: string;
  colors: string[];
  sizes: string[];
  mrp: number;
  selling: number;
  showCut: boolean;
  discountPct: number;
  rating: number;
  outOfStock: boolean;
  isLoggedIn: boolean;
  isBuying: boolean;
  onAddToCart: () => void;
  onBuyNow: (options?: {
    selectedColor?: string;
    selectedSize?: string;
    variantLabel?: string;
  }) => void;
};

export function useProductDetails(
  productId?: string,
  selectedColor?: string
): UseProductDetailsResult {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const auth = useAppSelector((state) => state.auth);

  const { data, isLoading, isError } = useGetProductByIdQuery(productId!, {
    skip: !productId,
  });

  const product = data as ProductApi | undefined;
  const imageUrls = React.useMemo(
    () => buildImageUrls(product, selectedColor),
    [product, selectedColor]
  );
  const colors = React.useMemo(() => normalizeColors(product?.colors), [product?.colors]);
  const sizes = React.useMemo(() => normalizeSizes(product?.sizes), [product?.sizes]);
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [imageUrls.length, productId, selectedColor]);

  const mainImage = imageUrls[activeIndex] ?? imageUrls[0];

  const { mrp, selling, showCut, discountPct } = React.useMemo(
    () => computePricing(product),
    [product]
  );

  const rating = getAverageRating(product);
  const outOfStock = typeof product?.stock === "number" ? product.stock <= 0 : false;
  const isLoggedIn = Boolean(auth.user && auth.token);
  const isBuying = false;

  const onAddToCart = React.useCallback(() => {
    if (!product) return;

    dispatch(
      addToCart({
        _id: product._id,
        productId: product._id,
        name: product.name,
        price: selling,
        image: mainImage,
      })
    );
  }, [dispatch, mainImage, product, selling]);

  const onBuyNow = React.useCallback((options?: {
    selectedColor?: string;
    selectedSize?: string;
    variantLabel?: string;
  }) => {
    if (!product) return;

    navigate(`/checkout/buy-now/${product._id}`, {
      state: {
        from: `${location.pathname}${location.search}`,
        selectedColor: options?.selectedColor || "",
        selectedSize: options?.selectedSize || "",
        variantLabel: options?.variantLabel || "",
      },
    });
  }, [location.pathname, location.search, navigate, product]);

  return {
    product,
    isLoading,
    isError,
    imageUrls,
    activeIndex,
    setActiveIndex,
    mainImage,
    colors,
    sizes,
    mrp,
    selling,
    showCut,
    discountPct,
    rating,
    outOfStock,
    isLoggedIn,
    isBuying,
    onAddToCart,
    onBuyNow,
  };
}
