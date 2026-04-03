import mongoose from "mongoose";
import User from "../models/SignUpModel.js";
import { findAdminAccountById } from "./adminAccounts.js";
import { verifySignedToken } from "./jwt.js";

const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(value);
const getTokenUserId = (decoded) => decoded?.id || decoded?._id || decoded?.userId;

const readDecodedToken = (request, reply) => {
  const authHeader = request.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    reply.code(401).send({ message: "Not authorized, token missing" });
    return null;
  }

  const token = authHeader.split(" ")[1]?.trim();
  const decoded = verifySignedToken(token);
  const userId = getTokenUserId(decoded);

  if (!userId || !isValidObjectId(userId)) {
    reply.code(401).send({ message: "Invalid token payload" });
    return null;
  }

  return { decoded, userId };
};

export const requireAuth = async (request, reply) => {
  try {
    const tokenState = readDecodedToken(request, reply);

    if (!tokenState) {
      return;
    }

    if (tokenState.decoded?.scope === "admin") {
      return reply
        .code(403)
        .send({ message: "Customer access required for this request" });
    }

    const user = await User.findById(tokenState.userId);

    if (!user) {
      return reply.code(401).send({ message: "User not found" });
    }

    if (user.role === "admin") {
      return reply
        .code(403)
        .send({ message: "Customer access required for this request" });
    }

    request.user = user;
  } catch (error) {
    return reply.code(401).send({
      message:
        error?.name === "TokenExpiredError"
          ? "Session expired. Please login again."
          : "Not authorized, token failed",
    });
  }
};

export const requireAdmin = async (request, reply) => {
  try {
    const tokenState = readDecodedToken(request, reply);

    if (!tokenState) {
      return;
    }

    if (tokenState.decoded?.scope && tokenState.decoded.scope !== "admin") {
      return reply.code(403).send({ message: "Admin access required" });
    }

    const adminRecord = await findAdminAccountById(tokenState.userId, {
      preferredRole:
        tokenState.decoded?.role === "super_admin"
          ? "super_admin"
          : tokenState.decoded?.role === "admin"
          ? "admin"
          : null,
    });

    if (!adminRecord?.account) {
      return reply.code(401).send({ message: "Admin not found" });
    }

    const approvalStatus = adminRecord.account.approvalStatus || "approved";

    if (approvalStatus === "pending") {
      return reply.code(403).send({
        message: "Your admin account is waiting for super admin approval",
      });
    }

    if (approvalStatus === "rejected") {
      return reply.code(403).send({
        message: "Your admin account request was rejected by the super admin",
      });
    }

    if (adminRecord.account.blocked) {
      return reply.code(403).send({
        message: "Your seller account has been blocked",
      });
    }

    request.user = adminRecord.account;
  } catch (error) {
    return reply.code(401).send({
      message:
        error?.name === "TokenExpiredError"
          ? "Session expired. Please login again."
          : "Not authorized, token failed",
    });
  }
};

export const getOptionalAdminFromRequest = async (request) => {
  try {
    const authHeader = request.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return null;
    }

    const token = authHeader.split(" ")[1]?.trim();
    const decoded = verifySignedToken(token);
    const userId = getTokenUserId(decoded);

    if (!userId || !isValidObjectId(userId)) {
      return null;
    }

    if (decoded?.scope && decoded.scope !== "admin") {
      return null;
    }

    const adminRecord = await findAdminAccountById(userId, {
      preferredRole:
        decoded?.role === "super_admin"
          ? "super_admin"
          : decoded?.role === "admin"
          ? "admin"
          : null,
    });

    if (!adminRecord?.account) {
      return null;
    }

    if ((adminRecord.account.approvalStatus || "approved") !== "approved") {
      return null;
    }

    if (adminRecord.account.blocked) {
      return null;
    }

    return adminRecord.account;
  } catch {
    return null;
  }
};

export const requireSuperAdmin = async (request, reply) => {
  await requireAdmin(request, reply);

  if (!request.user) {
    return;
  }

  if (request.user.role !== "super_admin") {
    return reply.code(403).send({ message: "Super admin access required" });
  }
};
