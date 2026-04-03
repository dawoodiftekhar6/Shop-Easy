import { useEffect, useMemo, useState } from "react";

const API_URL = "http://localhost:5000";
const FALLBACK_IMAGE = "https://via.placeholder.com/120?text=Item";

const normalizeImage = (value?: string) => {
  const src = String(value || "").trim();

  if (!src) {
    return "";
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

const getProductImageFromPayload = (product: any) => {
  const firstImage =
    product?.image ||
    product?.images?.[0] ||
    product?.typeImages?.[0] ||
    product?.colorImageMap?.[0]?.images?.[0] ||
    "";

  return normalizeImage(firstImage) || FALLBACK_IMAGE;
};

export const useOrderItemImages = (items: Array<{ productId?: string; image?: string }>) => {
  const [productImages, setProductImages] = useState<Record<string, string>>({});

  const normalizedItems = useMemo(
    () =>
      (Array.isArray(items) ? items : []).map((item) => ({
        productId: String(item?.productId || "").trim(),
        image: normalizeImage(item?.image),
      })),
    [items]
  );

  useEffect(() => {
    const missingProductIds = normalizedItems
      .filter((item) => item.productId && !item.image)
      .map((item) => item.productId);

    if (missingProductIds.length === 0) {
      return;
    }

    let cancelled = false;

    const loadImages = async () => {
      const nextEntries = await Promise.all(
        Array.from(new Set(missingProductIds)).map(async (productId) => {
          try {
            const response = await fetch(`${API_URL}/api/products/${productId}`);
            if (!response.ok) {
              return [productId, FALLBACK_IMAGE] as const;
            }

            const data = await response.json().catch(() => null);
            const product = data?.product ?? data?.data ?? data;
            return [productId, getProductImageFromPayload(product)] as const;
          } catch {
            return [productId, FALLBACK_IMAGE] as const;
          }
        })
      );

      if (cancelled) {
        return;
      }

      setProductImages((prev) => {
        const next = { ...prev };
        nextEntries.forEach(([productId, image]) => {
          next[productId] = image;
        });
        return next;
      });
    };

    void loadImages();

    return () => {
      cancelled = true;
    };
  }, [normalizedItems]);

  return {
    getImageForItem: (item?: { productId?: string; image?: string }) => {
      const productId = String(item?.productId || "").trim();
      const directImage = normalizeImage(item?.image);

      if (directImage) {
        return directImage;
      }

      if (productId && productImages[productId]) {
        return productImages[productId];
      }

      return FALLBACK_IMAGE;
    },
  };
};
