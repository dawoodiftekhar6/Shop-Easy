import mongoose from "mongoose";

export const accountMetaSchema = new mongoose.Schema(
  {
    id: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    role: {
      type: String,
      enum: ["admin", "super_admin"],
      default: null,
    },
    model: {
      type: String,
      enum: ["Admin", "SuperAdmin"],
      default: null,
    },
    firstName: {
      type: String,
      trim: true,
      default: "",
    },
    lastName: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
  },
  { _id: false }
);

export const createAdminAccountSchema = ({
  defaultRole = "admin",
  allowedRoles = ["admin", "super_admin"],
} = {}) =>
  new mongoose.Schema(
    {
      firstName: {
        type: String,
        required: true,
        trim: true,
      },
      lastName: {
        type: String,
        required: true,
        trim: true,
      },
      contact: {
        type: String,
        required: true,
        trim: true,
        unique: true,
      },
      address: {
        type: String,
        required: true,
        trim: true,
      },
      pincode: {
        type: String,
        trim: true,
        default: "",
      },
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
      },
      password: {
        type: String,
        required: true,
        select: false,
      },
      role: {
        type: String,
        default: defaultRole,
        enum: allowedRoles,
      },
      approvalStatus: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "approved",
      },
      blocked: {
        type: Boolean,
        default: false,
      },
      approvedAt: {
        type: Date,
        default: null,
      },
      lastLoginAt: {
        type: Date,
        default: null,
      },
    },
    { timestamps: true }
  );
