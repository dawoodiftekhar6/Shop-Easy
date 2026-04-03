import mongoose from "mongoose";

export const STOREFRONT_SETTINGS_KEY = "default";
export const DEFAULT_FREE_DELIVERY_THRESHOLD = 499;
export const DEFAULT_STANDARD_DELIVERY_FEE = 50;

const toNonNegativeInteger = (value, fallback) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return fallback;
  }

  return Math.round(parsed);
};

export const normalizeFreeDeliveryThreshold = (value) =>
  toNonNegativeInteger(value, DEFAULT_FREE_DELIVERY_THRESHOLD);

const storefrontSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: STOREFRONT_SETTINGS_KEY,
      unique: true,
      trim: true,
    },
    freeDeliveryThreshold: {
      type: Number,
      default: DEFAULT_FREE_DELIVERY_THRESHOLD,
      min: 0,
    },
  },
  { timestamps: true }
);

storefrontSettingsSchema.pre("validate", function () {
  this.freeDeliveryThreshold = normalizeFreeDeliveryThreshold(
    this.freeDeliveryThreshold
  );
});

const StorefrontSettings =
  mongoose.models.StorefrontSettings ||
  mongoose.model(
    "StorefrontSettings",
    storefrontSettingsSchema,
    "storefrontSettings"
  );

export const getOrCreateStorefrontSettings = async () =>
  StorefrontSettings.findOneAndUpdate(
    { key: STOREFRONT_SETTINGS_KEY },
    {
      $setOnInsert: {
        key: STOREFRONT_SETTINGS_KEY,
        freeDeliveryThreshold: DEFAULT_FREE_DELIVERY_THRESHOLD,
      },
    },
    {
      returnDocument: "after",
      upsert: true,
      setDefaultsOnInsert: true,
    }
  );

export const toStorefrontSettingsResponse = (settingsDoc) => ({
  freeDeliveryThreshold: normalizeFreeDeliveryThreshold(
    settingsDoc?.freeDeliveryThreshold
  ),
  standardDeliveryFee: DEFAULT_STANDARD_DELIVERY_FEE,
});

export default StorefrontSettings;
