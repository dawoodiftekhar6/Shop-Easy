import mongoose from "mongoose";

const savedAddressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: "" },
    address: { type: String, required: true, trim: true },
    contactNumber: { type: String, required: true, trim: true },
    alternateContactNumber: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    contact: { type: String, required: true, trim: true, unique: true },
    address: { type: String, required: true, trim: true },
    pincode: { type: String, trim: true, default: "" },
    addresses: { type: [savedAddressSchema], default: [] },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    role: {
      type: String,
      enum: ["customer"],
      default: "customer",
      trim: true,
    },
    password: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
