import { useEffect, useMemo, useState } from "react";
import { API_URL } from "../auth/api";
import {
  useGetHomepageSectionsQuery,
  useGetStorefrontSettingsQuery,
  useUpdateHomepageSectionsMutation,
  useUpdateStorefrontSettingsMutation,
} from "../store/homepageSectionsApi";
import type {
  HomepageSectionApiProduct,
  HomepageSectionCounts,
  HomepageSectionDraft,
  HomepageSectionDraftMap,
  HomepageSectionFlagKey,
  HomepageSectionProduct,
  HomepageSectionsApiResponse,
  HomepageSectionsFeedback,
  HomepageSectionsResponse,
  HomepageSectionUpdate,
  StorefrontSettingsApiResponse,
  StorefrontSettingsResponse,
} from "./types";

const EMPTY_COUNTS: HomepageSectionCounts = {
  todayDealsCount: 0,
  newArrivalsCount: 0,
  bestSellersCount: 0,
};

const toNumber = (value: number | string | undefined | null) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const toNonNegativeNumber = (
  value: number | string | undefined | null,
  fallback: number
) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  return Math.max(0, Math.round(toNumber(value)));
};

const getFirstImageId = (product: HomepageSectionApiProduct) => {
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

export const mapHomepageSectionProduct = (
  product: HomepageSectionApiProduct
): HomepageSectionProduct => {
  const imageId = getFirstImageId(product);
  const mrp = toNumber(product.price);
  const selling =
    product.actualPrice !== undefined && product.actualPrice !== null
      ? toNumber(product.actualPrice)
      : mrp;

  return {
    _id: product._id,
    name: product.name,
    price: mrp,
    actualPrice: selling,
    category: String(product.category ?? "").trim() || "Uncategorized",
    salesCount: toNumber(product.salesCount),
    rating: toNumber(product.rating),
    numReviews: toNumber(product.numReviews),
    updatedAt: String(product.updatedAt ?? ""),
    image: imageId
      ? `${API_URL}/api/products/image/${imageId}`
      : "https://via.placeholder.com/160x160?text=Product",
    isTodayDeal: Boolean(product.isTodayDeal),
    isNewArrival: Boolean(product.isNewArrival),
    isBestSeller: Boolean(product.isBestSeller),
  };
};

export const mapHomepageSectionResponse = (
  response: HomepageSectionsApiResponse
): HomepageSectionsResponse => ({
  products: (response.products ?? []).map(mapHomepageSectionProduct),
  counts: {
    todayDealsCount: Number(response.counts?.todayDealsCount ?? 0),
    newArrivalsCount: Number(response.counts?.newArrivalsCount ?? 0),
    bestSellersCount: Number(response.counts?.bestSellersCount ?? 0),
  },
});

export const createHomepageSectionDraftMap = (
  products: HomepageSectionProduct[]
): HomepageSectionDraftMap =>
  Object.fromEntries(
    products.map((product) => [
      product._id,
      {
        isTodayDeal: product.isTodayDeal,
        isNewArrival: product.isNewArrival,
        isBestSeller: product.isBestSeller,
      },
    ])
  );

export const filterHomepageSectionProducts = (
  products: HomepageSectionProduct[],
  search: string
) => {
  const query = search.trim().toLowerCase();
  if (!query) return products;

  return products.filter((product) =>
    [
      product.name,
      product.category,
      product.salesCount,
      product.rating,
      product.numReviews,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query)
  );
};

export const buildHomepageSectionUpdates = (
  products: HomepageSectionProduct[],
  drafts: HomepageSectionDraftMap
): HomepageSectionUpdate[] =>
  products.flatMap((product) => {
    const nextDraft = drafts[product._id];
    if (!nextDraft) return [];

    if (
      nextDraft.isTodayDeal === product.isTodayDeal &&
      nextDraft.isNewArrival === product.isNewArrival &&
      nextDraft.isBestSeller === product.isBestSeller
    ) {
      return [];
    }

    return [
      {
        productId: product._id,
        isTodayDeal: nextDraft.isTodayDeal,
        isNewArrival: nextDraft.isNewArrival,
        isBestSeller: nextDraft.isBestSeller,
      },
    ];
  });

export const calculateHomepageSectionCounts = (
  products: HomepageSectionProduct[],
  drafts: HomepageSectionDraftMap
): HomepageSectionCounts =>
  products.reduce(
    (counts, product) => {
      const draft = drafts[product._id] ?? {
        isTodayDeal: product.isTodayDeal,
        isNewArrival: product.isNewArrival,
        isBestSeller: product.isBestSeller,
      };

      if (draft.isTodayDeal) counts.todayDealsCount += 1;
      if (draft.isNewArrival) counts.newArrivalsCount += 1;
      if (draft.isBestSeller) counts.bestSellersCount += 1;

      return counts;
    },
    { ...EMPTY_COUNTS }
  );

export const getHomepageSectionBadgeLabels = (draft: HomepageSectionDraft) =>
  [
    draft.isTodayDeal ? "Today's Deal" : "",
    draft.isNewArrival ? "New Arrival" : "",
    draft.isBestSeller ? "Best Seller" : "",
  ].filter(Boolean);

const getMutationErrorMessage = (error: unknown) => {
  if (
    error &&
    typeof error === "object" &&
    "data" in error &&
    error.data &&
    typeof error.data === "object" &&
    "error" in error.data
  ) {
    const message = String((error.data as { error?: string }).error ?? "").trim();
    if (message) return message;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return "Unable to save homepage section changes.";
};

const getQueryErrorMessage = (error: unknown, fallback: string) => {
  if (
    error &&
    typeof error === "object" &&
    "data" in error &&
    error.data &&
    typeof error.data === "object"
  ) {
    const data = error.data as { message?: string; error?: string };
    const message = String(data.message ?? data.error ?? "").trim();
    if (message) return message;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
};

const normalizeStorefrontSettings = (
  value?: Partial<StorefrontSettingsApiResponse> | null
): StorefrontSettingsResponse => ({
  freeDeliveryThreshold: toNonNegativeNumber(value?.freeDeliveryThreshold, 499),
  standardDeliveryFee: toNonNegativeNumber(value?.standardDeliveryFee, 50),
});

export const useHomepageSectionsManager = () => {
  const {
    data,
    isLoading,
    isError,
    error: queryError,
    refetch,
  } = useGetHomepageSectionsQuery();
  const [updateHomepageSections, { isLoading: isSaving }] =
    useUpdateHomepageSectionsMutation();

  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<HomepageSectionDraftMap>({});
  const [feedback, setFeedback] = useState<HomepageSectionsFeedback | null>(null);

  const products = data?.products ?? [];

  useEffect(() => {
    setDrafts(createHomepageSectionDraftMap(products));
  }, [products]);

  const filteredProducts = useMemo(
    () => filterHomepageSectionProducts(products, search),
    [products, search]
  );

  const counts = useMemo(
    () => calculateHomepageSectionCounts(products, drafts),
    [products, drafts]
  );

  const pendingUpdates = useMemo(
    () => buildHomepageSectionUpdates(products, drafts),
    [products, drafts]
  );

  const hasChanges = pendingUpdates.length > 0;

  const toggleSection = (
    productId: string,
    field: HomepageSectionFlagKey,
    checked: boolean
  ) => {
    setFeedback(null);
    setDrafts((current) => ({
      ...current,
      [productId]: {
        ...(current[productId] ?? {
          isTodayDeal: false,
          isNewArrival: false,
          isBestSeller: false,
        }),
        [field]: checked,
      },
    }));
  };

  const resetChanges = () => {
    setDrafts(createHomepageSectionDraftMap(products));
    setFeedback({
      type: "info",
      message: "Unsaved section changes were reset.",
    });
  };

  const saveChanges = async () => {
    if (pendingUpdates.length === 0) {
      setFeedback({
        type: "info",
        message: "No homepage section changes to save.",
      });
      return;
    }

    try {
      const response = await updateHomepageSections({
        updates: pendingUpdates,
      }).unwrap();

      setFeedback({
        type: "success",
        message: `Saved ${response.updatedCount} homepage section assignment(s).`,
      });

      await refetch();
    } catch (error) {
      setFeedback({
        type: "error",
        message: getMutationErrorMessage(error),
      });
    }
  };

  const homepageSectionsErrorMessage = getQueryErrorMessage(
    queryError,
    "Unable to load homepage section assignments right now."
  );

  return {
    products,
    filteredProducts,
    counts,
    serverCounts: data?.counts ?? EMPTY_COUNTS,
    search,
    setSearch,
    drafts,
    feedback,
    isLoading,
    isError,
    errorMessage: homepageSectionsErrorMessage,
    isSaving,
    hasChanges,
    toggleSection,
    resetChanges,
    saveChanges,
  };
};

export const useStorefrontSettingsManager = () => {
  const {
    data,
    isLoading,
    isError,
    error: queryError,
    refetch,
  } = useGetStorefrontSettingsQuery();
  const [updateStorefrontSettings, { isLoading: isSaving }] =
    useUpdateStorefrontSettingsMutation();

  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState("499");
  const [feedback, setFeedback] = useState<HomepageSectionsFeedback | null>(null);

  const settings = useMemo(
    () => normalizeStorefrontSettings(data),
    [data]
  );

  useEffect(() => {
    setFreeDeliveryThreshold(String(settings.freeDeliveryThreshold));
  }, [settings.freeDeliveryThreshold]);

  const parsedThreshold = Math.max(0, Math.round(toNumber(freeDeliveryThreshold)));
  const hasChanges = parsedThreshold !== settings.freeDeliveryThreshold;

  const saveSettings = async () => {
    try {
      await updateStorefrontSettings({
        freeDeliveryThreshold: parsedThreshold,
      }).unwrap();

      setFeedback({
        type: "success",
        message: "Storefront delivery settings saved successfully.",
      });

      await refetch();
    } catch (error) {
      setFeedback({
        type: "error",
        message: getMutationErrorMessage(error),
      });
    }
  };

  const resetSettings = () => {
    setFreeDeliveryThreshold(String(settings.freeDeliveryThreshold));
    setFeedback({
      type: "info",
      message: "Unsaved delivery settings were reset.",
    });
  };

  const storefrontSettingsErrorMessage = getQueryErrorMessage(
    queryError,
    "Unable to load delivery settings right now."
  );

  return {
    settings,
    freeDeliveryThreshold,
    setFreeDeliveryThreshold,
    parsedThreshold,
    feedback,
    isLoading,
    isError,
    errorMessage: storefrontSettingsErrorMessage,
    isSaving,
    hasChanges,
    saveSettings,
    resetSettings,
  };
};
