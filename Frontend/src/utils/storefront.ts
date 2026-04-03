export type StorefrontSettings = {
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
};

export const DEFAULT_FREE_DELIVERY_THRESHOLD = 499;
export const DEFAULT_STANDARD_DELIVERY_FEE = 50;

const toNonNegativeNumber = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return fallback;
  }

  return Math.round(parsed);
};

export const normalizeStorefrontSettings = (
  value?: Partial<StorefrontSettings> | null
): StorefrontSettings => ({
  freeDeliveryThreshold: toNonNegativeNumber(
    value?.freeDeliveryThreshold,
    DEFAULT_FREE_DELIVERY_THRESHOLD
  ),
  standardDeliveryFee: toNonNegativeNumber(
    value?.standardDeliveryFee,
    DEFAULT_STANDARD_DELIVERY_FEE
  ),
});

export const qualifiesForFreeDelivery = (
  amount: number,
  settings: StorefrontSettings
) => {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return safeAmount >= settings.freeDeliveryThreshold;
};

export const getDeliveryCharge = (
  amount: number,
  settings: StorefrontSettings
) => (qualifiesForFreeDelivery(amount, settings) ? 0 : settings.standardDeliveryFee);

export const formatDeliveryThreshold = (settings: StorefrontSettings) =>
  settings.freeDeliveryThreshold.toLocaleString("en-IN");
