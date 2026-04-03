import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "./Hook";
import { useGetUserOrdersQuery } from "./OrderLogic";
import { isOrderCompleted } from "../utils/userOrderStatus";
import type { ReviewData, ReviewItem, SavedReview } from "../Interface/Review";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const MAX_WORDS = 500;

export const ratingLabels: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

export const ratingTextColors: Record<number, string> = {
  1: "text-red-500",
  2: "text-orange-500",
  3: "text-yellow-500",
  4: "text-green-500",
  5: "text-emerald-500",
};

export const getWordCount = (text: string): number => {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
};

export const getExistingReviewFromProduct = (
  productPayload: any,
  userId: string
): SavedReview | null => {
  const reviews =
    productPayload?.reviews ??
    productPayload?.userReviews ??
    productPayload?.product?.reviews ??
    [];

  if (!Array.isArray(reviews)) return null;

  const matched = reviews.find((item: any) => {
    const reviewUserId =
      item?.user?._id ??
      item?.user?.id ??
      item?.userId ??
      item?.user;

    return String(reviewUserId ?? "") === String(userId);
  });

  if (!matched) return null;

  return {
    rating: Number(matched?.rating ?? 0),
    review: String(matched?.comment ?? matched?.review ?? matched?.text ?? ""),
  };
};

const normalizeOrderItemImage = (value?: string) => {
  const src = String(value || "").trim();

  if (!src) {
    return "https://via.placeholder.com/120?text=Item";
  }

  if (src.startsWith("http://") || src.startsWith("https://")) {
    return src;
  }

  if (src.startsWith("/")) {
    return `${API_URL}${src}`;
  }

  if (/^[a-f0-9]{24}$/i.test(src)) {
    return `${API_URL}/api/products/image/${src}`;
  }

  return src;
};

const getProductImageFromPayload = (productPayload: any) => {
  const firstImage =
    productPayload?.image ||
    productPayload?.images?.[0] ||
    productPayload?.typeImages?.[0] ||
    productPayload?.colorImageMap?.[0]?.images?.[0] ||
    "";

  return normalizeOrderItemImage(firstImage);
};

const fetchExistingReviewForUser = async (
  productId: string,
  userId: string,
  signal?: AbortSignal
): Promise<{ review: SavedReview | null; image: string }> => {
  const response = await fetch(`${API_URL}/api/products/${productId}`, {
    method: "GET",
    signal,
  });

  if (!response.ok) {
    return {
      review: null,
      image: "https://via.placeholder.com/120?text=Item",
    };
  }

  const data = await response.json();
  const productPayload = data?.product ?? data?.data ?? data;

  return {
    review: getExistingReviewFromProduct(productPayload, userId),
    image: getProductImageFromPayload(productPayload),
  };
};

const submitProductReview = async (
  reviewData: ReviewData,
  token: string,
  userId: string
): Promise<void> => {
  const response = await fetch(
    `${API_URL}/api/products/${reviewData.productId}/reviews`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        rating: reviewData.rating,
        comment: reviewData.review,
        review: reviewData.review,
        userId,
      }),
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result?.message || "Failed to submit review.");
  }
};

export const useItemReviews = () => {
  const navigate = useNavigate();
  const auth = useAppSelector((state) => state.auth);

  const userId = auth.user?.id ?? "";
  const token = auth.token ?? "";
  const isLoggedIn = Boolean(auth.user && auth.token);

  const [reviewingItem, setReviewingItem] = useState<ReviewItem | null>(null);
  const [savedReviews, setSavedReviews] = useState<Record<string, SavedReview>>(
    {}
  );
  const [productImages, setProductImages] = useState<Record<string, string>>({});
  const [loadingExistingReviews, setLoadingExistingReviews] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login");
    }
  }, [isLoggedIn, navigate]);

  useEffect(() => {
    document.body.style.overflow = reviewingItem ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [reviewingItem]);

  const { data, isLoading, isError, refetch } = useGetUserOrdersQuery(
    { userId },
    { skip: !userId || !isLoggedIn }
  );

  const baseReviewItems = useMemo(() => {
    const items: ReviewItem[] = [];

    (data?.orders ?? []).forEach((order: any, orderIndex: number) => {
      if (!isOrderCompleted(order.trackingStatus)) return;

      (order.items ?? []).forEach((item: any, itemIndex: number) => {
        const productId = String(item.productId || "");
        if (!productId) return;

        items.push({
          reviewKey: `${String(order._id || order.id || orderIndex)}-${productId}-${itemIndex}`,
          productId,
          name: item.name || "Order item",
          image: normalizeOrderItemImage(item.image),
          completedAt: order.updatedAt || order.createdAt,
        });
      });
    });

    return items;
  }, [data?.orders]);

  const reviewItems = useMemo(
    () =>
      baseReviewItems.map((item) => ({
        ...item,
        image: productImages[item.productId] || item.image,
      })),
    [baseReviewItems, productImages]
  );

  useEffect(() => {
    if (!userId || baseReviewItems.length === 0) {
      setSavedReviews({});
      setProductImages({});
      setLoadingExistingReviews(false);
      return;
    }

    let isMounted = true;
    const controller = new AbortController();

    const loadExistingReviews = async () => {
      setLoadingExistingReviews(true);

      try {
        const results = await Promise.all(
          baseReviewItems.map(async (item) => {
            try {
              const response = await fetchExistingReviewForUser(
                item.productId,
                userId,
                controller.signal
              );
              return [item.productId, response] as const;
            } catch (error: any) {
              if (error?.name === "AbortError") return null;
              return null;
            }
          })
        );

        if (!isMounted) return;

        const next: Record<string, SavedReview> = {};
        const nextImages: Record<string, string> = {};

        results.forEach((entry) => {
          if (!entry) return;
          const [productId, response] = entry;

          if (response.image) {
            nextImages[productId] = response.image;
          }

          if (response.review) {
            next[productId] = response.review;
          }
        });

        setSavedReviews(next);
        setProductImages(nextImages);
      } finally {
        if (isMounted) {
          setLoadingExistingReviews(false);
        }
      }
    };

    loadExistingReviews();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [baseReviewItems, userId]);

  const handleReviewSubmit = useCallback(
    async (reviewData: ReviewData) => {
      if (!token || !userId) {
        throw new Error("Please login again.");
      }

      await submitProductReview(reviewData, token, userId);

      setSavedReviews((prev) => ({
        ...prev,
        [reviewData.productId]: {
          rating: reviewData.rating,
          review: reviewData.review,
        },
      }));
      setReviewingItem(null);
      navigate("/", { replace: true });
    },
    [navigate, token, userId]
  );

  const openReviewModal = useCallback((item: ReviewItem) => {
    setReviewingItem(item);
  }, []);

  const closeReviewModal = useCallback(() => {
    setReviewingItem(null);
  }, []);

  return {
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
  };
};
