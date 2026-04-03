import mongoose from "mongoose";
import { accountMetaSchema } from "./adminAccountSchema.js";

const { Schema } = mongoose;
const trackingStatuses = [
  "payment_pending",
  "placed",
  "confirmed",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
];
const returnStatuses = [
  "not_requested",
  "requested",
  "approved",
  "rejected",
  "completed",
];

const trackingStepSchema = new Schema(
  {
    key: {
      type: String,
      enum: trackingStatuses,
      required: true,
    },
    label: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["completed", "current", "upcoming"],
      required: true,
      default: "upcoming",
    },
    completedAt: { type: Date, default: null },
  },
  { _id: false }
);

const orderItemSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: { type: String, required: true, trim: true },
    image: { type: String, default: "" },
    qty: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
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
  },
  { _id: false }
);

const shippingAddressSchema = new Schema(
  {
    address: { type: String, required: true, trim: true },
    contactNumber: { type: String, required: true, trim: true },
    alternateContactNumber: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    orderCode: {
      type: String,
      trim: true,
      unique: true,
      index: true,
      sparse: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    orderType: {
      type: String,
      enum: ["buy_now", "cart_checkout"],
      default: "cart_checkout",
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: "At least one item is required",
      },
    },
    subtotal: { type: Number, required: true, min: 0 },
    shipping: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    shippingAddress: {
      type: shippingAddressSchema,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ["COD", "ONLINE"],
      default: "COD",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "cod_pending", "paid", "failed"],
      default: "cod_pending",
    },
    paymentProvider: {
      type: String,
      trim: true,
      default: "",
    },
    paymentReference: {
      type: String,
      trim: true,
      default: "",
    },
    paidAt: {
      type: Date,
      default: null,
    },
    returnStatus: {
      type: String,
      enum: returnStatuses,
      default: "not_requested",
    },
    returnReason: {
      type: String,
      trim: true,
      default: "",
    },
    returnRequestedAt: {
      type: Date,
      default: null,
    },
    returnWindowEndsAt: {
      type: Date,
      default: null,
    },
    trackingStatus: {
      type: String,
      enum: trackingStatuses,
      default: "placed",
    },
    trackingTimeline: {
      type: [trackingStepSchema],
      default: [],
    },
    inventoryReserved: {
      type: Boolean,
      default: false,
    },
    salesCountApplied: {
      type: Boolean,
      default: false,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

orderSchema.pre("validate", function () {
  if (!this.paymentStatus) {
    this.paymentStatus = this.paymentMethod === "ONLINE" ? "pending" : "cod_pending";
  }
});

const Order =
  mongoose.models.Order || mongoose.model("Order", orderSchema, "orders");

export default Order;
