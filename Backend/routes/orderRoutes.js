import mongoose from "mongoose";
import Order from "../models/OrderModel.js";
import Shop from "../models/ShopModel.js";
import {
  DEFAULT_STANDARD_DELIVERY_FEE,
  getOrCreateStorefrontSettings,
  normalizeFreeDeliveryThreshold,
} from "../models/StorefrontSettingsModel.js";
import User from "../models/SignUpModel.js";
import {
  applySalesCountForOrder,
  revertSalesCountForOrder,
  scopeOrdersToAdmin,
} from "../utils/adminProductAccess.js";
import { verifySignedToken } from "../utils/jwt.js";
import { requireAdmin } from "../utils/auth.js";

const DELIVERY_TRACKING_STEPS = [
  {
    key: "payment_pending",
    label: "Payment pending",
    description: "Waiting for successful payment.",
  },
  {
    key: "placed",
    label: "Order placed",
    description: "We created your order successfully.",
  },
  {
    key: "confirmed",
    label: "Order confirmed",
    description: "Your order is confirmed and queued for packing.",
  },
  {
    key: "packed",
    label: "Packed",
    description: "Your items are packed and ready to ship.",
  },
  {
    key: "shipped",
    label: "Shipped",
    description: "Your package has left the warehouse.",
  },
  {
    key: "out_for_delivery",
    label: "Out for delivery",
    description: "The courier is bringing your order today.",
  },
  {
    key: "delivered",
    label: "Delivered",
    description: "The order has been delivered successfully.",
  },
];
const CANCELLED_TRACKING_STEP = {
  key: "cancelled",
  label: "Cancelled",
  description: "This order was cancelled.",
};
const TRACKING_STEPS = [...DELIVERY_TRACKING_STEPS, CANCELLED_TRACKING_STEP];
const DEFAULT_TRACKING_STATUS = "placed";
const CANCELLED_TRACKING_STATUS = "cancelled";
const CANCELLABLE_TRACKING_STATUSES = ["placed", "confirmed", "packed"];
const RETURN_WINDOW_DAYS = 7;
const ADMIN_RETURN_STATUSES = [
  "requested",
  "approved",
  "rejected",
  "completed",
];

const toPositiveInt = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;

  const safe = Math.trunc(num);
  return safe > 0 ? safe : null;
};

const toNonNegativeNumber = (value, fallback = 0) => {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
};

const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(value);
const digitsOnly = (value = "") => String(value).replace(/\D/g, "");

const isValidTrackingStatus = (value) =>
  TRACKING_STEPS.some((step) => step.key === value);

const isValidAdminReturnStatus = (value) =>
  ADMIN_RETURN_STATUSES.includes(value);

const normalizeTrackingStatus = (value) =>
  isValidTrackingStatus(value) ? value : DEFAULT_TRACKING_STATUS;

const getTrackingIndex = (status) => {
  const index = DELIVERY_TRACKING_STEPS.findIndex((step) => step.key === status);
  return index >= 0 ? index : 0;
};

const isCancelledStatus = (value) =>
  normalizeTrackingStatus(value) === CANCELLED_TRACKING_STATUS;

const isCancellableTrackingStatus = (value) =>
  CANCELLABLE_TRACKING_STATUSES.includes(normalizeTrackingStatus(value));

const addDays = (value, days) => {
  const baseDate = new Date(value);
  baseDate.setDate(baseDate.getDate() + days);
  return baseDate;
};

const toOrderItemImage = (product, imageValue) => {
  const incoming = String(imageValue || "").trim();

  if (incoming) {
    if (incoming.startsWith("http://") || incoming.startsWith("https://")) {
      return incoming;
    }

    if (incoming.startsWith("/")) {
      return incoming;
    }

    if (mongoose.Types.ObjectId.isValid(incoming)) {
      return `/api/products/image/${incoming}`;
    }

    return incoming;
  }

  const firstImageId = String(
    product?.images?.[0] ||
      product?.typeImages?.[0] ||
      product?.colorImageMap?.[0]?.images?.[0] ||
      ""
  ).trim();

  return firstImageId ? `/api/products/image/${firstImageId}` : "";
};

const buildTrackingTimeline = (
  currentStatus = DEFAULT_TRACKING_STATUS,
  previousTimeline = []
) => {
  const safeStatus = normalizeTrackingStatus(currentStatus);
  const now = new Date();
  const previousStepMap = new Map(
    (Array.isArray(previousTimeline) ? previousTimeline : []).map((step) => [
      step.key,
      step,
    ])
  );

  if (safeStatus === CANCELLED_TRACKING_STATUS) {
    const lastCompletedIndex = DELIVERY_TRACKING_STEPS.reduce(
      (maxIndex, step, index) => {
        const previousStep = previousStepMap.get(step.key);

        return previousStep?.status === "completed" ||
          previousStep?.status === "current"
          ? index
          : maxIndex;
      },
      0
    );

    return [
      ...DELIVERY_TRACKING_STEPS.map((step, index) => ({
        key: step.key,
        label: step.label,
        description: step.description,
        status: index <= lastCompletedIndex ? "completed" : "upcoming",
        completedAt:
          index <= lastCompletedIndex
            ? previousStepMap.get(step.key)?.completedAt || now
            : null,
      })),
      {
        key: CANCELLED_TRACKING_STEP.key,
        label: CANCELLED_TRACKING_STEP.label,
        description: CANCELLED_TRACKING_STEP.description,
        status: "current",
        completedAt:
          previousStepMap.get(CANCELLED_TRACKING_STEP.key)?.completedAt || now,
      },
    ];
  }

  const currentIndex = getTrackingIndex(safeStatus);

  return DELIVERY_TRACKING_STEPS.map((step, index) => ({
    key: step.key,
    label: step.label,
    description: step.description,
    status:
      index < currentIndex
        ? "completed"
        : index === currentIndex
          ? "current"
          : "upcoming",
    completedAt:
      index <= currentIndex
        ? previousStepMap.get(step.key)?.completedAt || now
        : null,
  }));
};

const toOrderObject = (orderDoc) =>
  typeof orderDoc?.toObject === "function" ? orderDoc.toObject() : orderDoc;

const getDeliveredAt = (orderDoc) => {
  const deliveredStep = (Array.isArray(orderDoc?.trackingTimeline)
    ? orderDoc.trackingTimeline
    : []
  ).find((step) => step?.key === "delivered" && step?.completedAt);

  if (!deliveredStep?.completedAt) {
    return null;
  }

  const deliveredAt = new Date(deliveredStep.completedAt);
  return Number.isNaN(deliveredAt.getTime()) ? null : deliveredAt;
};

const getReturnWindowEndsAt = (orderDoc) => {
  if (orderDoc?.returnWindowEndsAt) {
    const storedDate = new Date(orderDoc.returnWindowEndsAt);
    if (!Number.isNaN(storedDate.getTime())) {
      return storedDate;
    }
  }

  const deliveredAt = getDeliveredAt(orderDoc);
  if (!deliveredAt) {
    return null;
  }

  return addDays(deliveredAt, RETURN_WINDOW_DAYS);
};

const isReturnEligible = (orderDoc) => {
  if (normalizeTrackingStatus(orderDoc?.trackingStatus) !== "delivered") {
    return false;
  }

  if (String(orderDoc?.returnStatus || "not_requested") !== "not_requested") {
    return false;
  }

  const returnWindowEndsAt = getReturnWindowEndsAt(orderDoc);
  return Boolean(returnWindowEndsAt && returnWindowEndsAt.getTime() >= Date.now());
};

const toUserOrder = (orderDoc) => {
  const order = toOrderObject(orderDoc);
  const returnWindowEndsAt = getReturnWindowEndsAt(orderDoc);

  return {
    ...order,
    returnStatus: order?.returnStatus || "not_requested",
    returnWindowEndsAt: returnWindowEndsAt
      ? returnWindowEndsAt.toISOString()
      : null,
    returnEligible: isReturnEligible(orderDoc),
  };
};

const protect = async (request, reply) => {
  try {
    const authHeader = request.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return reply.code(401).send({ message: "Not authorized, token missing" });
    }

    const token = authHeader.split(" ")[1]?.trim();
    const decoded = verifySignedToken(token);
    const userId = decoded?.id || decoded?._id || decoded?.userId;

    if (!userId || !isValidObjectId(userId)) {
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

const getUserFromAuthHeader = async (request) => {
  try {
    const authHeader = request.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) return null;

    const token = authHeader.split(" ")[1]?.trim();
    if (!token) return null;

    const decoded = verifySignedToken(token);
    const userId = decoded?.id || decoded?._id || decoded?.userId;
    if (!userId || !isValidObjectId(userId)) return null;

    return User.findById(userId);
  } catch {
    return null;
  }
};

const toAdminOrder = (orderDoc) => {
  const order = toOrderObject(orderDoc);
  const userValue =
    order?.userId && typeof order.userId === "object" ? order.userId : null;
  const customerId = userValue?._id || userValue?.id || "";

  return {
    ...order,
    userId: userValue ? String(customerId) : String(order?.userId || ""),
    customer: userValue
      ? {
          id: String(customerId),
          firstName: userValue.firstName || "",
          lastName: userValue.lastName || "",
          email: userValue.email || "",
          contact: userValue.contact || "",
        }
      : null,
  };
};

const normalizeShippingAddress = (value, user) => {
  const address = String(
    value?.address || value?.line1 || value?.addressLine1 || user?.address || ""
  ).trim();
  const contactNumber = String(
    value?.contactNumber || value?.contact || value?.mobile || user?.contact || ""
  ).trim();
  const alternateContactNumber = String(
    value?.alternateContactNumber || value?.alternatePhone || ""
  ).trim();

  return {
    address,
    contactNumber,
    alternateContactNumber,
  };
};

const validateShippingAddress = (shippingAddress) => {
  if (!shippingAddress.address) {
    return "A delivery address is required";
  }

  const primaryDigits = digitsOnly(shippingAddress.contactNumber);
  if (primaryDigits.length < 10 || primaryDigits.length > 13) {
    return "A valid contact number is required";
  }

  const alternateDigits = digitsOnly(shippingAddress.alternateContactNumber);
  if (
    shippingAddress.alternateContactNumber &&
    (alternateDigits.length < 10 || alternateDigits.length > 13)
  ) {
    return "Alternate contact number must be valid";
  }

  return "";
};

const groupOrderItemAdjustments = (items = []) => {
  const grouped = new Map();

  for (const item of Array.isArray(items) ? items : []) {
    const productId = String(item?.productId || "").trim();
    const qty = toPositiveInt(item?.qty);

    if (!productId || !qty) {
      continue;
    }

    const existing = grouped.get(productId) || {
      productId,
      qty: 0,
      name: String(item?.name || "").trim() || "This product",
    };

    existing.qty += qty;
    grouped.set(productId, existing);
  }

  return Array.from(grouped.values());
};

const restoreInventoryForItems = async (items = []) => {
  for (const adjustment of groupOrderItemAdjustments(items)) {
    await Shop.updateOne(
      { _id: adjustment.productId },
      { $inc: { stock: adjustment.qty } }
    );
  }
};

const reserveInventoryForItems = async (items = []) => {
  const reservedAdjustments = [];

  try {
    for (const adjustment of groupOrderItemAdjustments(items)) {
      const result = await Shop.updateOne(
        {
          _id: adjustment.productId,
          stock: { $gte: adjustment.qty },
        },
        {
          $inc: { stock: -adjustment.qty },
        }
      );

      const modifiedCount = Number(
        result?.modifiedCount ?? result?.nModified ?? 0
      );

      if (modifiedCount !== 1) {
        throw Object.assign(
          new Error(`${adjustment.name} does not have enough stock`),
          { statusCode: 400 }
        );
      }

      reservedAdjustments.push(adjustment);
    }
  } catch (error) {
    if (reservedAdjustments.length > 0) {
      await restoreInventoryForItems(reservedAdjustments);
    }

    throw error;
  }
};

const buildOrderItems = async (incomingItems) => {
  const normalizedItems = incomingItems.map((item) => ({
    productId: String(item?.productId || "").trim(),
    name: String(item?.name || "").trim(),
    qty: toPositiveInt(item?.qty),
    image: typeof item?.image === "string" ? item.image : "",
  }));

  const hasInvalidItem = normalizedItems.some(
    (item) => !item.productId || !isValidObjectId(item.productId) || !item.qty
  );

  if (hasInvalidItem) {
    return { error: "Order items are invalid" };
  }

  const productIds = normalizedItems.map((item) => item.productId);
  const products = await Shop.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((product) => [String(product._id), product]));

  const missingProduct = productIds.find((productId) => !productMap.has(productId));
  if (missingProduct) {
    return { error: "One or more products were not found", code: 404 };
  }

  const orderItems = [];

  for (const item of normalizedItems) {
    const product = productMap.get(item.productId);
    const availableStock =
      typeof product.stock === "number" ? product.stock : Number.POSITIVE_INFINITY;

    if (availableStock < item.qty) {
      return {
        error: `${product.name} does not have enough stock`,
      };
    }

    const unitPrice = toNonNegativeNumber(product.actualPrice ?? product.price, 0);
    const lineTotal = unitPrice * item.qty;

    orderItems.push({
      productId: product._id,
      name: item.name || product.name,
      image: toOrderItemImage(product, item.image),
      qty: item.qty,
      unitPrice,
      lineTotal,
      ownerAdminId: product.ownerAdminId || null,
      ownerAdminRole: product.ownerAdminRole || null,
      ownerAdminModel: product.ownerAdminModel || null,
      ownerAdminMeta: product.ownerAdminMeta || null,
    });
  }

  return { orderItems };
};

const createOrderRecord = async ({
  user,
  items,
  orderType,
  shippingAddress,
  paymentMethod,
  paymentProvider = "",
  inventoryReserved = false,
}) => {
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const storefrontSettings = await getOrCreateStorefrontSettings();
  const freeDeliveryThreshold = normalizeFreeDeliveryThreshold(
    storefrontSettings?.freeDeliveryThreshold
  );
  const shipping =
    subtotal >= freeDeliveryThreshold ? 0 : DEFAULT_STANDARD_DELIVERY_FEE;
  const total = subtotal + shipping;

  // Generate order code
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const firstInitial = user.firstName.charAt(0).toUpperCase();
  const lastInitial = user.lastName.charAt(0).toUpperCase();
  let counter = 1;

  while (true) {
    const suffix = String(counter).padStart(2, "0");
    const orderCode = `OID-${year}-${month}-${day}-${firstInitial}${lastInitial}-${suffix}`;

    try {
      const order = await Order.create({
        orderCode,
        userId: user._id,
        orderType,
        items,
        subtotal,
        shipping,
        total,
        shippingAddress,
        paymentMethod,
        paymentStatus: paymentMethod === "ONLINE" ? "pending" : "cod_pending",
        paymentProvider,
trackingStatus: paymentMethod === "ONLINE" ? "payment_pending" : "placed",
    trackingTimeline: buildTrackingTimeline(
      paymentMethod === "ONLINE" ? "payment_pending" : "placed"
    ),
        inventoryReserved,
      });

      if (paymentMethod !== "ONLINE") {
        await applySalesCountForOrder(order);
        await order.save();
      }

      return order;
    } catch (error) {
      if (error.code === 11000 && error.keyPattern?.orderCode) {
        // Duplicate orderCode, try next counter
        counter++;
        if (counter > 99999) {
          throw new Error("Unable to generate unique order code");
        }
      } else {
        throw error;
      }
    }
  }
};

const ensureTrackingData = async (orderDoc) => {
  const safeStatus = normalizeTrackingStatus(orderDoc.trackingStatus);
  const needsOrderCode = !String(orderDoc.orderCode || "").trim();
  const currentReturnWindowEndsAt = getReturnWindowEndsAt(orderDoc);
  const needsReturnWindow =
    safeStatus === "delivered" &&
    currentReturnWindowEndsAt &&
    !orderDoc.returnWindowEndsAt;

  const hasTimeline =
    Array.isArray(orderDoc.trackingTimeline) && orderDoc.trackingTimeline.length > 0;

  if (
    orderDoc.trackingStatus !== safeStatus ||
    !hasTimeline ||
    needsOrderCode ||
    needsReturnWindow
  ) {
    orderDoc.trackingStatus = safeStatus;
    orderDoc.trackingTimeline = buildTrackingTimeline(
      safeStatus,
      orderDoc.trackingTimeline
    );

    if (needsReturnWindow) {
      orderDoc.returnWindowEndsAt = currentReturnWindowEndsAt;
    }

    await orderDoc.save();
  }

  return toUserOrder(orderDoc);
};

const updateTrackingStatus = async (orderDoc, nextStatus) => {
  const safeStatus = normalizeTrackingStatus(nextStatus);
  orderDoc.trackingStatus = safeStatus;
  orderDoc.trackingTimeline = buildTrackingTimeline(
    safeStatus,
    orderDoc.trackingTimeline
  );

  if (safeStatus === "delivered") {
    orderDoc.returnWindowEndsAt =
      getReturnWindowEndsAt(orderDoc) || addDays(new Date(), RETURN_WINDOW_DAYS);
  }

  await orderDoc.save();
  return orderDoc;
};

const canCancelOrder = (orderDoc) => {
  const safeStatus = normalizeTrackingStatus(orderDoc?.trackingStatus);

  if (safeStatus === CANCELLED_TRACKING_STATUS) {
    return false;
  }

  return isCancellableTrackingStatus(safeStatus);
};

const cancelOrder = async (orderDoc) => {
  if (!canCancelOrder(orderDoc)) {
    throw Object.assign(
      new Error("This order can no longer be cancelled"),
      { statusCode: 400 }
    );
  }

  if (orderDoc.inventoryReserved) {
    await restoreInventoryForItems(orderDoc.items);
    orderDoc.inventoryReserved = false;
  }

  await revertSalesCountForOrder(orderDoc);

  orderDoc.trackingStatus = CANCELLED_TRACKING_STATUS;
  orderDoc.trackingTimeline = buildTrackingTimeline(
    CANCELLED_TRACKING_STATUS,
    orderDoc.trackingTimeline
  );
  orderDoc.cancelledAt = orderDoc.cancelledAt || new Date();

  await orderDoc.save();
  return orderDoc;
};

export default async function orderRoutes(fastify) {
  fastify.post("/", async (request, reply) => {
    try {
      const body = request.body || {};
      const userId = String(body.userId || "").trim();
      const incomingItems = Array.isArray(body.items) ? body.items : [];
      const orderType =
        body.orderType === "buy_now" ? "buy_now" : "cart_checkout";
      const paymentMethod = body.paymentMethod === "ONLINE" ? "ONLINE" : "COD";

      if (!userId || !isValidObjectId(userId)) {
        return reply.code(400).send({ message: "A valid user is required" });
      }

      if (incomingItems.length === 0) {
        return reply.code(400).send({ message: "Add at least one item to buy" });
      }

      const user = await User.findById(userId);
      if (!user) {
        return reply.code(404).send({ message: "User not found" });
      }

      const itemsResult = await buildOrderItems(incomingItems);
      if (itemsResult.error) {
        return reply
          .code(itemsResult.code || 400)
          .send({ message: itemsResult.error });
      }

      const shippingAddress = normalizeShippingAddress(body.shippingAddress, user);
      const shippingAddressError = validateShippingAddress(shippingAddress);
      if (shippingAddressError) {
        return reply.code(400).send({ message: shippingAddressError });
      }

      await reserveInventoryForItems(itemsResult.orderItems);

      let order;
      try {
        order = await createOrderRecord({
          user,
          items: itemsResult.orderItems,
          orderType,
          shippingAddress,
          paymentMethod,
          inventoryReserved: true,
        });
      } catch (error) {
        await restoreInventoryForItems(itemsResult.orderItems);
        throw error;
      }

      if (paymentMethod === "ONLINE") {
        const checkoutUrl = `${request.protocol}://${request.hostname}:${process.env.PORT || 5000}/api/payments/checkout/${order._id}`;

        return reply.code(201).send({
          message: "Online payment initiated",
          order: toUserOrder(order),
          orderId: order._id,
          checkoutUrl,
          payment: {
            provider: "UPI",
            gateway: "UPI",
            checkoutUrl,
            amount: Math.round(order.total * 100),
            currency: "INR",
            methods: ["gpay", "phonepe", "paytm"],
          },
        });
      }

      return reply.code(201).send({
        message: "Order placed successfully",
        order: toUserOrder(order),
      });
    } catch (error) {
      fastify.log.error(error);
      if (error?.statusCode) {
        return reply
          .code(error.statusCode)
          .send({ message: error.message || "Unable to place order" });
      }
      return reply.code(500).send({ message: "Server error" });
    }
  });

  fastify.post("/buy-now", { preHandler: protect }, async (request, reply) => {
    try {
      const body = request.body || {};
      const productId = String(body.productId || "").trim();
      const qty = toPositiveInt(body.qty) || 1;
      const paymentMethod = body.paymentMethod === "ONLINE" ? "ONLINE" : "COD";

      if (!productId || !isValidObjectId(productId)) {
        return reply.code(400).send({ message: "A valid product is required" });
      }

      let shippingAddress = normalizeShippingAddress(body.shippingAddress, request.user);

      if (body.addressId) {
        const matchedAddress = (request.user.addresses || []).find(
          (item) => String(item?._id || "") === String(body.addressId)
        );

        if (matchedAddress) {
          shippingAddress = normalizeShippingAddress(matchedAddress, request.user);
        }
      }

      const shippingAddressError = validateShippingAddress(shippingAddress);
      if (shippingAddressError) {
        return reply.code(400).send({ message: shippingAddressError });
      }

      const itemsResult = await buildOrderItems([
        {
          productId,
          name: String(body.name || "").trim(),
          qty,
          image: body.image,
        },
      ]);

      if (itemsResult.error) {
        return reply
          .code(itemsResult.code || 400)
          .send({ message: itemsResult.error });
      }

      await reserveInventoryForItems(itemsResult.orderItems);

      let order;
      try {
        order = await createOrderRecord({
          user: request.user,
          items: itemsResult.orderItems,
          orderType: "buy_now",
          shippingAddress,
          paymentMethod,
          paymentProvider: paymentMethod === "ONLINE" ? "UPI" : "",
          inventoryReserved: true,
        });
      } catch (error) {
        await restoreInventoryForItems(itemsResult.orderItems);
        throw error;
      }

      if (paymentMethod === "ONLINE") {
        const checkoutUrl = `${request.protocol}://${request.hostname}:${process.env.PORT || 5000}/api/payments/checkout/${order._id}`;

        return reply.code(201).send({
          message: "Online payment initiated",
          order: toUserOrder(order),
          orderId: order._id,
          checkoutUrl,
          payment: {
            provider: "UPI",
            gateway: "UPI",
            checkoutUrl,
            amount: Math.round(order.total * 100),
            currency: "INR",
            methods: ["gpay", "phonepe", "paytm"],
          },
        });
      }

      return reply.code(201).send({
        message: "Order placed successfully",
        order: toUserOrder(order),
        orderId: order._id,
      });
    } catch (error) {
      fastify.log.error(error);
      if (error?.statusCode) {
        return reply
          .code(error.statusCode)
          .send({ message: error.message || "Unable to place order" });
      }
      return reply.code(500).send({ message: "Server error" });
    }
  });

  fastify.get("/admin/all", { preHandler: requireAdmin }, async (request, reply) => {
    try {
      const orders = await Order.find({})
        .populate({
          path: "userId",
          select: "firstName lastName email contact",
        })
        .sort({ createdAt: -1 });

      const normalizedOrders = await Promise.all(orders.map(ensureTrackingData));
      const scopedOrders = await scopeOrdersToAdmin(normalizedOrders, request.user);

      return reply.send({ orders: scopedOrders.map(toAdminOrder) });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Server error" });
    }
  });

  fastify.patch("/:orderId/status", { preHandler: requireAdmin }, async (request, reply) => {
    try {
      const { orderId } = request.params;
      const nextStatus = String(request.body?.status || "").trim();

      if (!orderId || !isValidObjectId(orderId)) {
        return reply.code(400).send({ message: "A valid order is required" });
      }

      if (!isValidTrackingStatus(nextStatus)) {
        return reply.code(400).send({ message: "A valid order status is required" });
      }

      const order = await Order.findById(orderId);

      if (!order) {
        return reply.code(404).send({ message: "Order not found" });
      }

      await ensureTrackingData(order);
      const [scopedOrder] = await scopeOrdersToAdmin([order], request.user);

      if (!scopedOrder) {
        return reply.code(404).send({ message: "Order not found" });
      }

      if (!scopedOrder.canManage) {
        return reply.code(403).send({
          message: "Only super admin can manage mixed-admin orders",
        });
      }

      if (isCancelledStatus(order.trackingStatus) && nextStatus !== CANCELLED_TRACKING_STATUS) {
        return reply.code(400).send({
          message: "Cancelled orders cannot be moved to another status",
        });
      }

      if (nextStatus === CANCELLED_TRACKING_STATUS) {
        if (!canCancelOrder(order)) {
          return reply.code(400).send({
            message: "This order can no longer be cancelled",
          });
        }

        await cancelOrder(order);
      } else {
        await updateTrackingStatus(order, nextStatus);
      }

      await order.populate({
        path: "userId",
        select: "firstName lastName email contact",
      });

      const statusLabel =
        TRACKING_STEPS.find((step) => step.key === nextStatus)?.label ||
        "Order updated";

      return reply.send({
        message: `${statusLabel} successfully`,
        order: toAdminOrder(order),
      });
    } catch (error) {
      fastify.log.error(error);
      if (error?.statusCode) {
        return reply
          .code(error.statusCode)
          .send({ message: error.message || "Unable to update order" });
      }
      return reply.code(500).send({ message: "Server error" });
    }
  });

  fastify.post("/:orderId/cancel", { preHandler: protect }, async (request, reply) => {
    try {
      const { orderId } = request.params;

      if (!orderId || !isValidObjectId(orderId)) {
        return reply.code(400).send({ message: "A valid order is required" });
      }

      const order = await Order.findById(orderId);

      if (!order) {
        return reply.code(404).send({ message: "Order not found" });
      }

      if (String(order.userId) !== String(request.user._id)) {
        return reply.code(403).send({ message: "You cannot cancel this order" });
      }

      await ensureTrackingData(order);
      await cancelOrder(order);

      return reply.send({
        message: "Order cancelled successfully",
        order: toUserOrder(order),
      });
    } catch (error) {
      fastify.log.error(error);
      if (error?.statusCode) {
        return reply
          .code(error.statusCode)
          .send({ message: error.message || "Unable to cancel order" });
      }
      return reply.code(500).send({ message: "Server error" });
    }
  });

  fastify.patch(
    "/:orderId/return-status",
    { preHandler: requireAdmin },
    async (request, reply) => {
    try {
      const { orderId } = request.params;
      const nextStatus = String(request.body?.returnStatus || "").trim();

      if (!orderId || !isValidObjectId(orderId)) {
        return reply.code(400).send({ message: "A valid order is required" });
      }

      if (!isValidAdminReturnStatus(nextStatus)) {
        return reply
          .code(400)
          .send({ message: "A valid return status is required" });
      }

      const order = await Order.findById(orderId).populate({
        path: "userId",
        select: "firstName lastName email contact",
      });

      if (!order) {
        return reply.code(404).send({ message: "Order not found" });
      }

      const [scopedOrder] = await scopeOrdersToAdmin(
        [await ensureTrackingData(order)],
        request.user
      );

      if (!scopedOrder) {
        return reply.code(404).send({ message: "Order not found" });
      }

      if (!scopedOrder.canManage) {
        return reply.code(403).send({
          message: "Only super admin can manage returns for mixed-admin orders",
        });
      }

      if (
        nextStatus !== "requested" &&
        String(order.returnStatus || "not_requested") === "not_requested"
      ) {
        return reply
          .code(400)
          .send({ message: "No return request exists for this order" });
      }

      if (nextStatus === "requested" && !order.returnRequestedAt) {
        order.returnRequestedAt = new Date();
      }

      order.returnStatus = nextStatus;

      if (nextStatus === "completed") {
        await revertSalesCountForOrder(order);
      }

      await order.save();

      return reply.send({
        message: "Return status updated successfully",
        order: toAdminOrder(await ensureTrackingData(order)),
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Server error" });
    }
    }
  );

  fastify.post("/:orderId/return", { preHandler: protect }, async (request, reply) => {
    try {
      const { orderId } = request.params;
      const reason = String(request.body?.reason || "").trim().slice(0, 500);

      if (!orderId || !isValidObjectId(orderId)) {
        return reply.code(400).send({ message: "A valid order is required" });
      }

      const order = await Order.findById(orderId);

      if (!order) {
        return reply.code(404).send({ message: "Order not found" });
      }

      if (String(order.userId) !== String(request.user._id)) {
        return reply.code(403).send({ message: "You cannot return this order" });
      }

      await ensureTrackingData(order);

      if (normalizeTrackingStatus(order.trackingStatus) !== "delivered") {
        return reply.code(400).send({
          message: "Return is available only after the item is delivered",
        });
      }

      if (String(order.returnStatus || "not_requested") !== "not_requested") {
        return reply.code(400).send({
          message: "A return request already exists for this order",
        });
      }

      const returnWindowEndsAt = getReturnWindowEndsAt(order);
      if (!returnWindowEndsAt || returnWindowEndsAt.getTime() < Date.now()) {
        return reply.code(400).send({
          message: `Return is available for only ${RETURN_WINDOW_DAYS} days after delivery`,
        });
      }

      order.returnStatus = "requested";
      order.returnReason = reason;
      order.returnRequestedAt = new Date();
      order.returnWindowEndsAt = returnWindowEndsAt;
      await order.save();

      return reply.send({
        message: "Return request submitted successfully",
        order: toUserOrder(order),
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Server error" });
    }
  });

  fastify.get("/", async (request, reply) => {
    try {
      const queryUserId = String(request.query?.userId || "").trim();
      const authUser = await getUserFromAuthHeader(request);
      const userId =
        queryUserId && isValidObjectId(queryUserId)
          ? queryUserId
          : authUser?._id
            ? String(authUser._id)
            : "";

      if (!userId) {
        return reply.code(400).send({ message: "A valid user is required" });
      }

      const orders = await Order.find({ userId }).sort({ createdAt: -1 });
      const normalizedOrders = await Promise.all(orders.map(ensureTrackingData));

      return reply.send({ orders: normalizedOrders });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Server error" });
    }
  });

  fastify.get("/:orderId", async (request, reply) => {
    try {
      const { orderId } = request.params;
      const queryUserId = String(request.query?.userId || "").trim();
      const authUser = await getUserFromAuthHeader(request);
      const userId =
        queryUserId && isValidObjectId(queryUserId)
          ? queryUserId
          : authUser?._id
            ? String(authUser._id)
            : "";

      if (!orderId || !isValidObjectId(orderId)) {
        return reply.code(400).send({ message: "A valid order is required" });
      }

      if (!userId) {
        return reply.code(400).send({ message: "A valid user is required" });
      }

      const order = await Order.findById(orderId);

      if (!order) {
        return reply.code(404).send({ message: "Order not found" });
      }

      if (String(order.userId) !== userId) {
        return reply.code(403).send({ message: "You cannot access this order" });
      }

      const normalizedOrder = await ensureTrackingData(order);

      return reply.send({ order: normalizedOrder });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ message: "Server error" });
    }
  });
}
