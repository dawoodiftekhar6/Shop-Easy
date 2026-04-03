import Admin from "../models/AdminModel.js";
import SuperAdmin from "../models/SuperAdminModel.js";
import {
  countAdminAccounts,
  findAdminAccountByEmail,
  findAdminContactConflict,
  getAdminModelNameByRole,
} from "../utils/adminAccounts.js";
import { requireAdmin } from "../utils/auth.js";
import { createSignedToken } from "../utils/jwt.js";
import { hashPassword, verifyPassword } from "../utils/passwords.js";

const PINCODE_PATTERN = /^\d{4,10}$/;

const normalizePincode = (value) => String(value || "").trim();
const isValidPincode = (value) => PINCODE_PATTERN.test(normalizePincode(value));

const toAuthAdmin = (admin) => ({
  id: admin._id.toString(),
  firstName: admin.firstName,
  lastName: admin.lastName,
  contact: admin.contact,
  address: admin.address,
  pincode: admin.pincode || "",
  email: admin.email,
  role: admin.role === "super_admin" ? "super_admin" : "admin",
  approvalStatus: admin.approvalStatus || "approved",
  blocked: Boolean(admin.blocked),
  approvedAt: admin.approvedAt || null,
  createdAt: admin.createdAt || null,
  updatedAt: admin.updatedAt || null,
  lastLoginAt: admin.lastLoginAt || null,
});

const createAdminToken = (admin) =>
  createSignedToken(
    {
      id: admin._id.toString(),
      scope: "admin",
      role: admin.role === "super_admin" ? "super_admin" : "admin",
      accountModel: getAdminModelNameByRole(admin.role),
    },
    { expiresIn: "7d" }
  );

export default async function adminRoutes(fastify) {
  fastify.get("/setup-status", async (_request, reply) => {
    const counts = await countAdminAccounts();

    return reply.send({
      canBootstrapSuperAdmin: counts.superAdminCount === 0,
      allowAdminRequestSignup: true,
      hasAdmins: counts.totalCount > 0,
    });
  });

  fastify.post("/signup", async (request, reply) => {
    try {
      const {
        firstName,
        lastName,
        contact,
        address,
        pincode,
        email,
        password,
        confirmPassword,
      } = request.body || {};

      if (
        !firstName ||
        !lastName ||
        !contact ||
        !address ||
        !pincode ||
        !email ||
        !password ||
        !confirmPassword
      ) {
        return reply.code(400).send({ message: "All fields are required" });
      }

      if (password !== confirmPassword) {
        return reply.code(400).send({ message: "Passwords do not match" });
      }

      if (!isValidPincode(pincode)) {
        return reply.code(400).send({
          message: "Please enter a valid pincode",
        });
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const normalizedContact = String(contact).trim();
      const existingEmailAccount = await findAdminAccountByEmail(normalizedEmail);
      const existingContactAccount = await findAdminContactConflict({
        contact: normalizedContact,
      });

      if (existingEmailAccount?.account) {
        return reply.code(409).send({ message: "Admin email already exists" });
      }

      if (existingContactAccount?.account) {
        return reply.code(409).send({ message: "Admin contact already exists" });
      }

      const counts = await countAdminAccounts();
      const passwordValue = hashPassword(password);

      if (counts.superAdminCount === 0) {
        const superAdmin = await SuperAdmin.create({
          firstName: String(firstName).trim(),
          lastName: String(lastName).trim(),
          contact: String(contact).trim(),
          address: String(address).trim(),
          pincode: normalizePincode(pincode),
          email: normalizedEmail,
          password: passwordValue,
          role: "super_admin",
          approvalStatus: "approved",
          approvedAt: new Date(),
        });

        return reply.code(201).send({
          message: "Super admin account created successfully",
          token: createAdminToken(superAdmin),
          user: toAuthAdmin(superAdmin),
        });
      }

      const admin = await Admin.create({
        firstName: String(firstName).trim(),
        lastName: String(lastName).trim(),
        contact: String(contact).trim(),
        address: String(address).trim(),
        pincode: normalizePincode(pincode),
        email: normalizedEmail,
        password: passwordValue,
        role: "admin",
        approvalStatus: "pending",
        approvedAt: null,
      });

      return reply.code(201).send({
        message:
          "Signup request submitted successfully. Please wait for super admin approval before logging in.",
        requiresApproval: true,
        user: toAuthAdmin(admin),
      });
    } catch (error) {
      console.error("Admin Signup Error:", error);

      if (error?.code === 11000) {
        const field = error?.keyValue?.email
          ? "Admin email"
          : error?.keyValue?.contact
          ? "Admin contact"
          : "Admin email";
        return reply.code(409).send({ message: `${field} already exists` });
      }

      return reply.code(500).send({ message: "Server error" });
    }
  });

  fastify.post("/login", async (request, reply) => {
    try {
      const body = request.body || {};
      const email = body.email?.trim().toLowerCase();
      const password = body.password;

      if (!email || !password) {
        return reply.code(400).send({
          message: "Email and password are required",
        });
      }

      const accountRecord = await findAdminAccountByEmail(email, {
        includePassword: true,
      });

      if (!accountRecord?.account) {
        return reply.code(401).send({
          message: "Invalid email or password",
        });
      }

      const admin = accountRecord.account;
      const passwordCheck = await verifyPassword(password, admin.password);

      if (!passwordCheck.isMatch) {
        return reply.code(401).send({
          message: "Invalid email or password",
        });
      }

      const approvalStatus = admin.approvalStatus || "approved";

      if (approvalStatus === "pending") {
        return reply.code(403).send({
          message:
            "Your admin account is waiting for super admin approval. Please try again after approval.",
        });
      }

      if (approvalStatus === "rejected") {
        return reply.code(403).send({
          message:
            "Your admin signup request was rejected by the super admin. Please contact the platform owner.",
        });
      }

      if (admin.blocked) {
        return reply.code(403).send({
          message:
            "Your seller account has been blocked. Please contact a platform administrator.",
        });
      }

      admin.lastLoginAt = new Date();
      await admin.save();

      return reply.code(200).send({
        message: "Admin login successful",
        token: createAdminToken(admin),
        user: toAuthAdmin(admin),
      });
    } catch (error) {
      console.error("Admin Login Error:", error);

      return reply.code(500).send({ message: "Server error" });
    }
  });

  fastify.get("/me", { preHandler: requireAdmin }, async (request, reply) => {
    return reply.code(200).send({
      user: toAuthAdmin(request.user),
    });
  });
}
