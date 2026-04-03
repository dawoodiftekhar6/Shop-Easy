import mongoose from "mongoose";
import Order from "../models/OrderModel.js";
import Shop from "../models/ShopModel.js";
import User from "../models/SignUpModel.js";
import {
  getOwnedProductsQuery,
  scopeOrdersToAdmin,
} from "../utils/adminProductAccess.js";
import {
  buildAdminActorMeta,
  countAdminAccounts,
  findAdminAccountById,
  findAdminContactConflict,
  findAdminEmailConflict,
  getAdminModelByRole,
  listAdminAccounts,
  moveAdminAccountToRole,
  normalizeAdminRole,
} from "../utils/adminAccounts.js";
import { requireAdmin, requireSuperAdmin } from "../utils/auth.js";
import { hashPassword } from "../utils/passwords.js";

const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(value);
const PINCODE_PATTERN = /^\d{4,10}$/;
const normalizePincode = (value) => String(value || "").trim();
const isValidPincode = (value) => PINCODE_PATTERN.test(normalizePincode(value));

const toActorResponse = (meta) => {
  if (!meta?.id) {
    return null;
  }

  return {
    id: String(meta.id),
    firstName: meta.firstName || "",
    lastName: meta.lastName || "",
    email: meta.email || "",
  };
};

const toAdminResponse = (adminDoc, currentAdminId = "") => {
  const admin =
    typeof adminDoc?.toObject === "function" ? adminDoc.toObject() : adminDoc;

  return {
    id: String(admin?._id || admin?.id || ""),
    firstName: admin?.firstName || "",
    lastName: admin?.lastName || "",
    contact: admin?.contact || "",
    address: admin?.address || "",
    pincode: admin?.pincode || "",
    email: admin?.email || "",
    role: admin?.role === "super_admin" ? "super_admin" : "admin",
    approvalStatus: admin?.approvalStatus || "approved",
    blocked: Boolean(admin?.blocked),
    approvedAt: admin?.approvedAt || null,
    createdAt: admin?.createdAt || null,
    updatedAt: admin?.updatedAt || null,
    lastLoginAt: admin?.lastLoginAt || null,
    isCurrentUser:
      currentAdminId && String(admin?._id || "") === String(currentAdminId),
  };
};

const toRecentOrder = (orderDoc) => {
  const order =
    typeof orderDoc?.toObject === "function" ? orderDoc.toObject() : orderDoc;
  const customer =
    order?.userId && typeof order.userId === "object" ? order.userId : null;

  return {
    id: String(order?._id || ""),
    orderCode: order?.orderCode || "",
    total: Number(order?.total || 0),
    trackingStatus: order?.trackingStatus || "placed",
    returnStatus: order?.returnStatus || "not_requested",
    createdAt: order?.createdAt || null,
    customer: customer
      ? {
          id: String(customer?._id || customer?.id || ""),
          firstName: customer?.firstName || "",
          lastName: customer?.lastName || "",
          email: customer?.email || "",
          contact: customer?.contact || "",
        }
      : null,
  };
};

const validateAdminPayload = ({
  firstName,
  lastName,
  contact,
  address,
  pincode,
  email,
  password,
  confirmPassword,
  requirePassword,
}) => {
  if (!firstName || !lastName || !contact || !address || !pincode || !email) {
    return "All profile fields are required";
  }

  if (!isValidPincode(pincode)) {
    return "Please enter a valid pincode";
  }

  if (requirePassword && !password) {
    return "Password is required";
  }

  if (password && String(password).trim().length < 6) {
    return "Password must be at least 6 characters";
  }

  if (password && password !== confirmPassword) {
    return "Passwords do not match";
  }

  return "";
};

const buildPlatformSummary = async () => {
  const [admins, customers, products, orders, lowStockProducts] =
    await Promise.all([
      listAdminAccounts(),
      User.countDocuments(),
      Shop.countDocuments(),
      Order.find({})
        .populate({ path: "userId", select: "firstName lastName email contact" })
        .sort({ createdAt: -1 }),
      Shop.countDocuments({ stock: { $gt: 0, $lte: 10 } }),
    ]);

  const totalOrders = orders.length;
  const deliveredOrders = orders.filter(
    (order) => order.trackingStatus === "delivered"
  ).length;
  const activeOrders = orders.filter(
    (order) =>
      order.trackingStatus !== "delivered" &&
      order.trackingStatus !== "cancelled"
  ).length;
  const cancelledOrders = orders.filter(
    (order) => order.trackingStatus === "cancelled"
  ).length;
  const openReturns = orders.filter((order) =>
    ["requested", "approved"].includes(String(order.returnStatus || ""))
  ).length;
  const totalRevenue = orders.reduce((sum, order) => {
    if (order.trackingStatus === "cancelled") {
      return sum;
    }

    return sum + Number(order.total || 0);
  }, 0);

  return {
    summary: {
      totalAdmins: admins.filter((admin) => admin.role !== "super_admin").length,
      totalSuperAdmins: admins.filter((admin) => admin.role === "super_admin")
        .length,
      pendingAdmins: admins.filter(
        (admin) => String(admin.approvalStatus || "approved") === "pending"
      ).length,
      totalCustomers: customers,
      totalProducts: products,
      lowStockProducts,
      totalOrders,
      activeOrders,
      deliveredOrders,
      cancelledOrders,
      openReturns,
      totalRevenue,
    },
    latestAdmins: admins.slice(0, 5).map((admin) => toAdminResponse(admin)),
    recentOrders: orders.slice(0, 6).map(toRecentOrder),
  };
};

export default async function adminPanelRoutes(fastify) {
  fastify.get("/dashboard", { preHandler: requireSuperAdmin }, async (_request, reply) => {
    try {
      return reply.send(await buildPlatformSummary());
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Failed to load dashboard data" });
    }
  });

  fastify.get("/profile", { preHandler: requireAdmin }, async (request, reply) => {
    try {
      const allOrders = await Order.find({})
        .populate({ path: "userId", select: "firstName lastName email contact" })
        .sort({ createdAt: -1 });
      const scopedOrders = await scopeOrdersToAdmin(allOrders, request.user);
      const recentOrders = scopedOrders.slice(0, 5);
      const customerIds = new Set(
        scopedOrders
          .map((order) =>
            String(order?.customer?.id || order?.userId?._id || order?.userId || "").trim()
          )
          .filter(Boolean)
      );
      const totalOrders = scopedOrders.length;
      const deliveredOrders = scopedOrders.filter(
        (order) => order.trackingStatus === "delivered"
      ).length;
      const activeOrders = scopedOrders.filter(
        (order) =>
          order.trackingStatus !== "delivered" &&
          order.trackingStatus !== "cancelled"
      ).length;
      const openReturns = scopedOrders.filter((order) =>
        ["requested", "approved"].includes(String(order.returnStatus || ""))
      ).length;
      const products = await Shop.countDocuments(getOwnedProductsQuery(request.user));
      const totalRevenue = scopedOrders.reduce((sum, order) => {
        if (order.trackingStatus === "cancelled") {
          return sum;
        }

        return sum + Number(order.total || 0);
      }, 0);

      return reply.send({
        admin: toAdminResponse(request.user, request.user._id),
        summary: {
          totalOrders,
          deliveredOrders,
          activeOrders,
          openReturns,
          totalCustomers: customerIds.size,
          totalProducts: products,
          totalRevenue,
        },
        recentOrders: recentOrders.map(toRecentOrder),
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Failed to load admin profile" });
    }
  });

  fastify.get("/admins", { preHandler: requireSuperAdmin }, async (request, reply) => {
    try {
      const admins = await listAdminAccounts();

      return reply.send({
        admins: admins.map((admin) =>
          toAdminResponse(admin, request.user?._id || "")
        ),
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Failed to load admins" });
    }
  });

  fastify.get("/admins/:adminId", { preHandler: requireSuperAdmin }, async (request, reply) => {
    try {
      const { adminId } = request.params;

      if (!isValidObjectId(adminId)) {
        return reply.code(400).send({ message: "A valid admin is required" });
      }

      const adminRecord = await findAdminAccountById(adminId);

      if (!adminRecord?.account) {
        return reply.code(404).send({ message: "Admin not found" });
      }

      return reply.send({
        admin: toAdminResponse(adminRecord.account, request.user?._id || ""),
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Failed to load admin" });
    }
  });

  fastify.post("/admins", { preHandler: requireSuperAdmin }, async (request, reply) => {
    try {
      const body = request.body || {};
      const validationError = validateAdminPayload({
        ...body,
        requirePassword: true,
      });

      if (validationError) {
        return reply.code(400).send({ message: validationError });
      }

      const normalizedEmail = String(body.email || "").trim().toLowerCase();
      const normalizedContact = String(body.contact || "").trim();
      const existingAdmin = await findAdminEmailConflict({ email: normalizedEmail });
      const existingContact = await findAdminContactConflict({
        contact: normalizedContact,
      });

      if (existingAdmin?.account) {
        return reply.code(409).send({ message: "Admin email already exists" });
      }

      if (existingContact?.account) {
        return reply.code(409).send({ message: "Admin contact already exists" });
      }

      const nextRole = normalizeAdminRole(body.role);
      const targetModel = getAdminModelByRole(nextRole);
      const actorMeta = buildAdminActorMeta(request.user);
      const hashedPassword = await hashPassword(String(body.password));

      const admin = await targetModel.create({
        firstName: String(body.firstName).trim(),
        lastName: String(body.lastName).trim(),
        contact: String(body.contact).trim(),
        address: String(body.address).trim(),
        pincode: normalizePincode(body.pincode),
        email: normalizedEmail,
        password: hashedPassword,
        role: nextRole,
        approvalStatus: "approved",
        approvedAt: new Date(),
      });

      return reply.code(201).send({
        message: "Admin created successfully",
        admin: toAdminResponse(admin, request.user?._id || ""),
      });
    } catch (error) {
      fastify.log.error(error);

      if (error?.code === 11000) {
        const field = error?.keyValue?.email
          ? "Admin email"
          : error?.keyValue?.contact
          ? "Admin contact"
          : "Admin email";
        return reply.code(409).send({ message: `${field} already exists` });
      }

      return reply.code(500).send({ message: "Failed to create admin" });
    }
  });

  fastify.put("/admins/:adminId", { preHandler: requireSuperAdmin }, async (request, reply) => {
    try {
      const { adminId } = request.params;
      const body = request.body || {};

      if (!isValidObjectId(adminId)) {
        return reply.code(400).send({ message: "A valid admin is required" });
      }

      const adminRecord = await findAdminAccountById(adminId, {
        includePassword: true,
      });

      if (!adminRecord?.account) {
        return reply.code(404).send({ message: "Admin not found" });
      }

      const validationError = validateAdminPayload({
        ...body,
        requirePassword: false,
      });

      if (validationError) {
        return reply.code(400).send({ message: validationError });
      }

      const normalizedEmail = String(body.email || "").trim().toLowerCase();
      const normalizedContact = String(body.contact || "").trim();
      const emailTaken = await findAdminEmailConflict({
        email: normalizedEmail,
        excludeId: adminRecord.account._id,
      });
      const contactTaken = await findAdminContactConflict({
        contact: normalizedContact,
        excludeId: adminRecord.account._id,
      });

      if (emailTaken?.account) {
        return reply.code(409).send({ message: "Admin email already exists" });
      }

      if (contactTaken?.account) {
        return reply.code(409).send({ message: "Admin contact already exists" });
      }

      const nextRole = normalizeAdminRole(body.role);
      const counts = await countAdminAccounts();

      if (adminRecord.role === "super_admin" && nextRole !== "super_admin") {
        if (counts.superAdminCount <= 1) {
          return reply.code(400).send({
            message: "At least one super admin must remain in the system",
          });
        }
      }

      const actorMeta = buildAdminActorMeta(request.user);

      adminRecord.account.firstName = String(body.firstName).trim();
      adminRecord.account.lastName = String(body.lastName).trim();
      adminRecord.account.contact = String(body.contact).trim();
      adminRecord.account.address = String(body.address).trim();
      adminRecord.account.pincode = normalizePincode(body.pincode);
      adminRecord.account.email = normalizedEmail;
      adminRecord.account.role = nextRole;

      if (nextRole === "super_admin") {
        adminRecord.account.approvalStatus = "approved";
        adminRecord.account.approvedAt =
          adminRecord.account.approvedAt || new Date();
      }

      if (String(body.password || "").trim()) {
        adminRecord.account.password = await hashPassword(String(body.password));
      }

      let updatedRecord;

      if (adminRecord.role !== nextRole) {
        updatedRecord = await moveAdminAccountToRole(adminRecord, nextRole);
      } else {
        await adminRecord.account.save();
        updatedRecord = await findAdminAccountById(adminRecord.account._id, {
          preferredRole: nextRole,
        });
      }

      return reply.send({
        message: "Admin updated successfully",
        admin: toAdminResponse(updatedRecord.account, request.user?._id || ""),
      });
    } catch (error) {
      fastify.log.error(error);

      if (error?.code === 11000) {
        const field = error?.keyValue?.email
          ? "Admin email"
          : error?.keyValue?.contact
          ? "Admin contact"
          : "Admin email";
        return reply.code(409).send({ message: `${field} already exists` });
      }

      return reply.code(500).send({ message: "Failed to update admin" });
    }
  });

  fastify.delete("/admins/:adminId", { preHandler: requireSuperAdmin }, async (request, reply) => {
    try {
      const { adminId } = request.params;

      if (!isValidObjectId(adminId)) {
        return reply.code(400).send({ message: "A valid admin is required" });
      }

      if (String(adminId) === String(request.user?._id || "")) {
        return reply.code(400).send({
          message: "You cannot delete the currently logged in super admin",
        });
      }

      const adminRecord = await findAdminAccountById(adminId);

      if (!adminRecord?.account) {
        return reply.code(404).send({ message: "Admin not found" });
      }

      if (adminRecord.role === "super_admin") {
        const counts = await countAdminAccounts();

        if (counts.superAdminCount <= 1) {
          return reply.code(400).send({
            message: "At least one super admin must remain in the system",
          });
        }
      }

      await adminRecord.model.findByIdAndDelete(adminId);

      return reply.send({ message: "Admin deleted successfully" });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Failed to delete admin" });
    }
  });

  fastify.patch(
    "/admins/:adminId/approve",
    { preHandler: requireSuperAdmin },
    async (request, reply) => {
      try {
        const { adminId } = request.params;

        if (!isValidObjectId(adminId)) {
          return reply.code(400).send({ message: "A valid admin is required" });
        }

        const adminRecord = await findAdminAccountById(adminId);

        if (!adminRecord?.account) {
          return reply.code(404).send({ message: "Admin not found" });
        }

        const actorMeta = buildAdminActorMeta(request.user);

        adminRecord.account.approvalStatus = "approved";
        adminRecord.account.approvedAt = new Date();

        await adminRecord.account.save();

        return reply.send({
          message: "Admin approved successfully",
          admin: toAdminResponse(adminRecord.account, request.user?._id || ""),
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({ message: "Failed to approve admin" });
      }
    }
  );

  fastify.patch(
    "/admins/:adminId/reject",
    { preHandler: requireSuperAdmin },
    async (request, reply) => {
      try {
        const { adminId } = request.params;

        if (!isValidObjectId(adminId)) {
          return reply.code(400).send({ message: "A valid admin is required" });
        }

        const adminRecord = await findAdminAccountById(adminId);

        if (!adminRecord?.account) {
          return reply.code(404).send({ message: "Admin not found" });
        }

        if (adminRecord.role !== "admin") {
          return reply.code(400).send({
            message: "Only admin signup requests can be rejected",
          });
        }

        if ((adminRecord.account.approvalStatus || "approved") !== "pending") {
          return reply.code(400).send({
            message: "Only pending admin requests can be rejected",
          });
        }

        adminRecord.account.approvalStatus = "rejected";
        adminRecord.account.approvedAt = null;

        await adminRecord.account.save();

        return reply.send({
          message: "Admin request rejected successfully",
          admin: toAdminResponse(adminRecord.account, request.user?._id || ""),
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({ message: "Failed to reject admin" });
      }
    }
  );

  fastify.patch(
    "/admins/:adminId/block",
    { preHandler: requireSuperAdmin },
    async (request, reply) => {
      try {
        const { adminId } = request.params;

        if (!isValidObjectId(adminId)) {
          return reply.code(400).send({ message: "A valid admin is required" });
        }

        const adminRecord = await findAdminAccountById(adminId);

        if (!adminRecord?.account) {
          return reply.code(404).send({ message: "Admin not found" });
        }

        if (adminRecord.role !== "admin") {
          return reply.code(400).send({
            message: "Only seller accounts can be blocked",
          });
        }

        if (String(adminId) === String(request.user?._id || "")) {
          return reply.code(400).send({
            message: "You cannot block your own seller account",
          });
        }

        adminRecord.account.blocked = true;
        await adminRecord.account.save();

        return reply.send({
          message: "Seller blocked successfully",
          admin: toAdminResponse(adminRecord.account, request.user?._id || ""),
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({ message: "Failed to block seller" });
      }
    }
  );

  fastify.patch(
    "/admins/:adminId/unblock",
    { preHandler: requireSuperAdmin },
    async (request, reply) => {
      try {
        const { adminId } = request.params;

        if (!isValidObjectId(adminId)) {
          return reply.code(400).send({ message: "A valid admin is required" });
        }

        const adminRecord = await findAdminAccountById(adminId);

        if (!adminRecord?.account) {
          return reply.code(404).send({ message: "Admin not found" });
        }

        if (adminRecord.role !== "admin") {
          return reply.code(400).send({
            message: "Only seller accounts can be unblocked",
          });
        }

        adminRecord.account.blocked = false;
        await adminRecord.account.save();

        return reply.send({
          message: "Seller unblocked successfully",
          admin: toAdminResponse(adminRecord.account, request.user?._id || ""),
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({ message: "Failed to unblock seller" });
      }
    }
  );
}
