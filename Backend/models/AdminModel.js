import mongoose from "mongoose";
import { createAdminAccountSchema } from "./adminAccountSchema.js";

const adminSchema = createAdminAccountSchema({
  defaultRole: "admin",
  allowedRoles: ["admin"],
});

export default mongoose.models.Admin ||
  mongoose.model("Admin", adminSchema, "admins");
