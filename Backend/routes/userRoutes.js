import User from "../models/SignUpModel.js";
import { requireSuperAdmin } from "../utils/auth.js";
import { verifySignedToken } from "../utils/jwt.js";

const digitsOnly = (value = "") => String(value).replace(/\D/g, "");

const protect = async (request, reply) => {
  try {
    const authHeader = request.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return reply.code(401).send({ message: "Not authorized, token missing" });
    }

    const token = authHeader.split(" ")[1]?.trim();
    const decoded = verifySignedToken(token);
    const userId = decoded?.id || decoded?._id || decoded?.userId;

    if (!userId) {
      return reply.code(401).send({ message: "Invalid token payload" });
    }

    const user = await User.findById(userId);

    if (!user) {
      return reply.code(401).send({ message: "User not found" });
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

const toUserResponse = (userDoc) => {
  const user = typeof userDoc?.toObject === "function" ? userDoc.toObject() : userDoc;
  const role = user?.role === "admin" ? "admin" : "customer";

  return {
    id: String(user?._id || user?.id || ""),
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    contact: user?.contact || "",
    address: user?.address || "",
    pincode: user?.pincode || "",
    addresses: Array.isArray(user?.addresses)
      ? user.addresses.map((item, index) => ({
          _id: String(item?._id || `address-${index}`),
          label: item?.label || `Saved Address ${index + 1}`,
          address: item?.address || "",
          contactNumber: item?.contactNumber || "",
          alternateContactNumber: item?.alternateContactNumber || "",
        }))
      : [],
    email: user?.email || "",
    role,
  };
};

const toAdminListUser = (userDoc) => {
  const user = typeof userDoc?.toObject === "function" ? userDoc.toObject() : userDoc;

  return {
    id: String(user?._id || user?.id || ""),
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    contact: user?.contact || "",
    address: user?.address || "",
    pincode: user?.pincode || "",
    email: user?.email || "",
    role: "customer",
    savedAddressesCount: Array.isArray(user?.addresses) ? user.addresses.length : 0,
    createdAt: user?.createdAt || null,
    updatedAt: user?.updatedAt || null,
  };
};

const buildAddressLabel = (user, totalSavedAddresses) => {
  const firstName = String(user?.firstName || "").trim();
  if (firstName) {
    return `${firstName}'s Address ${totalSavedAddresses + 1}`;
  }

  return `Saved Address ${totalSavedAddresses + 1}`;
};

export default async function userRoutes(fastify) {
  fastify.get("/admin/all", { preHandler: requireSuperAdmin }, async (_request, reply) => {
    try {
      const users = await User.find({})
        .select(
          "firstName lastName contact address pincode email addresses createdAt updatedAt"
        )
        .sort({ createdAt: -1 });

      return reply.send({
        users: users.map(toAdminListUser),
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Failed to fetch users" });
    }
  });

  fastify.get("/me", { preHandler: protect }, async (request, reply) => {
    return reply.send({
      user: toUserResponse(request.user),
    });
  });

  fastify.post("/addresses", { preHandler: protect }, async (request, reply) => {
    try {
      const body = request.body || {};
      const address = String(body.address || "").trim();
      const contactNumber = String(body.contactNumber || "").trim();
      const alternateContactNumber = String(body.alternateContactNumber || "").trim();

      if (!address) {
        return reply.code(400).send({ message: "Address is required" });
      }

      const primaryDigits = digitsOnly(contactNumber);
      if (primaryDigits.length < 10 || primaryDigits.length > 13) {
        return reply.code(400).send({ message: "A valid contact number is required" });
      }

      const alternateDigits = digitsOnly(alternateContactNumber);
      if (
        alternateContactNumber &&
        (alternateDigits.length < 10 || alternateDigits.length > 13)
      ) {
        return reply.code(400).send({
          message: "Alternate contact number must be valid",
        });
      }

      const alreadyExists = (request.user.addresses || []).some((item) => {
        return (
          String(item?.address || "").trim().toLowerCase() === address.toLowerCase() &&
          digitsOnly(item?.contactNumber || "") === primaryDigits
        );
      });

      if (!alreadyExists) {
        request.user.addresses.push({
          label:
            String(body.label || "").trim() ||
            buildAddressLabel(request.user, request.user.addresses.length),
          address,
          contactNumber,
          alternateContactNumber,
        });

        await request.user.save();
      }

      return reply.code(201).send({
        message: alreadyExists
          ? "Address already saved"
          : "Address saved successfully",
        user: toUserResponse(request.user),
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Failed to save address" });
    }
  });

  fastify.delete(
    "/addresses/:addressId",
    { preHandler: protect },
    async (request, reply) => {
      try {
        const { addressId } = request.params;
        const currentAddresses = Array.isArray(request.user.addresses)
          ? request.user.addresses
          : [];
        const nextAddresses = currentAddresses.filter(
          (item) => String(item?._id || "") !== String(addressId || "")
        );

        if (nextAddresses.length === currentAddresses.length) {
          return reply.code(404).send({ message: "Address not found" });
        }

        request.user.addresses = nextAddresses;
        await request.user.save();

        return reply.send({
          message: "Address removed successfully",
          user: toUserResponse(request.user),
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({ message: "Failed to remove address" });
      }
    }
  );
}
