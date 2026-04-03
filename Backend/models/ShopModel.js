import mongoose from "mongoose";
import { accountMetaSchema } from "./adminAccountSchema.js";

const { Schema } = mongoose;

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    actualPrice: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0, max: 100 },
    category: { type: String, required: true, trim: true },
    stock: { type: Number, default: 0, min: 0 },
    description: { type: String, default: "" },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0, min: 0 },
    salesCount: { type: Number, default: 0, min: 0 },
    ownerAdminId: {
      type: Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    ownerAdminRole: {
      type: String,
      enum: ["admin", "super_admin"],
      default: null,
    },
    ownerAdminModel: {
      type: String,
      enum: ["Admin", "SuperAdmin"],
      default: null,
    },
    ownerAdminMeta: {
      type: accountMetaSchema,
      default: null,
    },
    isTodayDeal: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    images: [{ type: Schema.Types.ObjectId }],
    typeImages: [{ type: Schema.Types.ObjectId }],
    colors: [{ type: String, trim: true }],
    sizes: [{ type: String, trim: true }],
    colorImageMap: [
      {
        color: { type: String, trim: true, required: true },
        images: [{ type: Schema.Types.ObjectId }],
      },
    ],
  },
  { timestamps: true }
);

productSchema.pre("validate", function () {
  if (this.price < 0 || this.actualPrice < 0) {
    this.invalidate("price", "Price/Actual price cannot be negative");
  }

  if (this.actualPrice > this.price) {
    this.invalidate("actualPrice", "Actual price cannot be greater than price");
  }

  if (this.price > 0) {
    const discount = ((this.price - this.actualPrice) / this.price) * 100;
    this.discount = Math.max(0, Math.min(100, Math.round(discount)));
  } else {
    this.discount = 0;
  }

  const safeSalesCount = Number(this.salesCount ?? 0);
  this.salesCount =
    Number.isFinite(safeSalesCount) && safeSalesCount >= 0
      ? Math.round(safeSalesCount)
      : 0;

  if (Array.isArray(this.colors)) {
    const seen = new Set();
    this.colors = this.colors
      .map((color) => String(color ?? "").trim().replace(/\s+/g, " "))
      .filter((color) => {
        if (!color) return false;
        const key = color.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  if (Array.isArray(this.sizes)) {
    const seen = new Set();
    this.sizes = this.sizes
      .map((size) => String(size ?? "").trim().replace(/\s+/g, " "))
      .filter((size) => {
        if (!size) return false;
        const key = size.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  if (Array.isArray(this.colorImageMap)) {
    const seenColors = new Set();
    this.colorImageMap = this.colorImageMap
      .map((entry) => {
        const color = String(entry?.color ?? "").trim().replace(/\s+/g, " ");
        const images = Array.isArray(entry?.images)
          ? Array.from(
              new Map(
                entry.images
                  .filter(Boolean)
                  .map((imageId) => [String(imageId), imageId])
              ).values()
            )
          : [];

        return { color, images };
      })
      .filter((entry) => {
        if (!entry.color) return false;

        const key = entry.color.toLowerCase();
        if (seenColors.has(key)) return false;
        seenColors.add(key);
        return true;
      });

    const colorLabels = this.colorImageMap.map((entry) => entry.color);
    this.colors = Array.from(
      new Map(
        [...(Array.isArray(this.colors) ? this.colors : []), ...colorLabels].map((color) => [
          String(color).toLowerCase(),
          color,
        ])
      ).values()
    );
  }
});

const Product =
  mongoose.models.Product || mongoose.model("Product", productSchema, "products");

export default Product;
