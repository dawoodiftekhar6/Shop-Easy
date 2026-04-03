import mongoose from "mongoose";
import { createAdminAccountSchema } from "./adminAccountSchema.js";

const superAdminSchema = createAdminAccountSchema({
  defaultRole: "super_admin",
  allowedRoles: ["super_admin"],
});

export default mongoose.models.SuperAdmin ||
  mongoose.model("SuperAdmin", superAdminSchema, "superadmins");
