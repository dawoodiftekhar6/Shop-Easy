import Shop from "../models/ShopModel.js";
import { getAdminModelNameByRole, normalizeAdminRole } from "./adminAccounts.js";

const toAdminId = (admin) => String(admin?._id || admin?.id || "").trim();

export const isSuperAdminAccount = (admin) =>
  normalizeAdminRole(admin?.role) === "super_admin";

export const buildProductOwnerMeta = (admin) => {
  const id = toAdminId(admin);

  if (!id) {
    return null;
  }

  const role = normalizeAdminRole(admin?.role);

  return {
    id: admin._id,
    role,
    model: getAdminModelNameByRole(role),
    firstName: String(admin?.firstName || "").trim(),
    lastName: String(admin?.lastName || "").trim(),
    email: String(admin?.email || "").trim().toLowerCase(),
  };
};

export const buildProductOwnershipPayload = (admin) => {
  const ownerMeta = buildProductOwnerMeta(admin);

  if (!ownerMeta?.id) {
    return {
      ownerAdminId: null,
      ownerAdminRole: null,
      ownerAdminModel: null,
      ownerAdminMeta: null,
    };
  }

  return {
    ownerAdminId: ownerMeta.id,
    ownerAdminRole: ownerMeta.role,
    ownerAdminModel: ownerMeta.model,
    ownerAdminMeta: ownerMeta,
  };
};

export const getOwnedProductsQuery = (admin) =>
  isSuperAdminAccount(admin) ? {} : { ownerAdminId: admin?._id || null };

export const doesProductBelongToAdmin = (product, admin) => {
  if (!product || !admin) {
    return false;
  }

  if (isSuperAdminAccount(admin)) {
    return true;
  }

  const ownerId = String(
    product?.ownerAdminId || product?.ownerAdminMeta?.id || ""
  ).trim();

  return Boolean(ownerId && ownerId === toAdminId(admin));
};

export const getOrderItemOwnerId = (item, ownershipMap = new Map()) => {
  const directOwnerId = String(
    item?.ownerAdminId || item?.ownerAdminMeta?.id || ""
  ).trim();

  if (directOwnerId) {
    return directOwnerId;
  }

  const fallbackProduct = ownershipMap.get(String(item?.productId || "").trim());
  return String(
    fallbackProduct?.ownerAdminId || fallbackProduct?.ownerAdminMeta?.id || ""
  ).trim();
};

export const doesOrderItemBelongToAdmin = (item, admin, ownershipMap = new Map()) => {
  if (!item || !admin) {
    return false;
  }

  if (isSuperAdminAccount(admin)) {
    return true;
  }

  const ownerId = getOrderItemOwnerId(item, ownershipMap);
  return Boolean(ownerId && ownerId === toAdminId(admin));
};

export const loadProductOwnershipMap = async (productIds = []) => {
  const uniqueIds = Array.from(
    new Set(productIds.map((productId) => String(productId || "").trim()).filter(Boolean))
  );

  if (uniqueIds.length === 0) {
    return new Map();
  }

  const products = await Shop.find({ _id: { $in: uniqueIds } }).select(
    "_id ownerAdminId ownerAdminRole ownerAdminModel ownerAdminMeta"
  );

  return new Map(products.map((product) => [String(product._id), product]));
};

export const groupOrderItemAdjustments = (items = []) => {
  const grouped = new Map();

  for (const item of Array.isArray(items) ? items : []) {
    const productId = String(item?.productId || "").trim();
    const qty = Number(item?.qty || 0);

    if (!productId || !Number.isFinite(qty) || qty <= 0) {
      continue;
    }

    const existing = grouped.get(productId) || {
      productId,
      qty: 0,
      name: String(item?.name || "").trim() || "This product",
    };

    existing.qty += Math.trunc(qty);
    grouped.set(productId, existing);
  }

  return Array.from(grouped.values());
};

export const applySalesCountForItems = async (items = [], multiplier = 1) => {
  const safeMultiplier = Number.isFinite(Number(multiplier)) ? Number(multiplier) : 1;

  for (const adjustment of groupOrderItemAdjustments(items)) {
    const delta = Math.trunc(adjustment.qty * safeMultiplier);

    if (delta === 0) {
      continue;
    }

    if (delta > 0) {
      await Shop.updateOne(
        { _id: adjustment.productId },
        {
          $inc: {
            salesCount: delta,
          },
        }
      );
      continue;
    }

    await Shop.updateOne(
      { _id: adjustment.productId },
      [
        {
          $set: {
            salesCount: {
              $max: [0, { $add: [{ $ifNull: ["$salesCount", 0] }, delta] }],
            },
          },
        },
      ]
    );
  }
};

export const applySalesCountForOrder = async (orderDoc) => {
  if (!orderDoc || orderDoc.salesCountApplied) {
    return false;
  }

  await applySalesCountForItems(orderDoc.items, 1);
  orderDoc.salesCountApplied = true;
  return true;
};

export const revertSalesCountForOrder = async (orderDoc) => {
  if (!orderDoc || !orderDoc.salesCountApplied) {
    return false;
  }

  await applySalesCountForItems(orderDoc.items, -1);
  orderDoc.salesCountApplied = false;
  return true;
};

export const scopeOrderToAdmin = (orderDoc, admin, ownershipMap = new Map()) => {
  if (!orderDoc || !admin) {
    return null;
  }

  const order =
    typeof orderDoc?.toObject === "function" ? orderDoc.toObject() : orderDoc;
  const allItems = Array.isArray(order?.items) ? order.items : [];

  if (isSuperAdminAccount(admin)) {
    return {
      ...order,
      canManage: true,
      visibleItemsCount: allItems.length,
      totalItemsCount: allItems.length,
    };
  }

  const visibleItems = allItems.filter((item) =>
    doesOrderItemBelongToAdmin(item, admin, ownershipMap)
  );

  if (visibleItems.length === 0) {
    return null;
  }

  const scopedSubtotal = visibleItems.reduce(
    (sum, item) => sum + Number(item?.lineTotal || 0),
    0
  );
  const isFullyOwned = visibleItems.length === allItems.length;

  return {
    ...order,
    items: visibleItems,
    subtotal: scopedSubtotal,
    shipping: isFullyOwned ? Number(order?.shipping || 0) : 0,
    total: isFullyOwned ? Number(order?.total || 0) : scopedSubtotal,
    canManage: isFullyOwned,
    visibleItemsCount: visibleItems.length,
    totalItemsCount: allItems.length,
  };
};

export const scopeOrdersToAdmin = async (orders = [], admin) => {
  if (!admin) {
    return [];
  }

  if (isSuperAdminAccount(admin)) {
    return orders.map((order) => scopeOrderToAdmin(order, admin));
  }

  const productOwnershipMap = await loadProductOwnershipMap(
    orders.flatMap((order) =>
      Array.isArray(order?.items) ? order.items.map((item) => item?.productId) : []
    )
  );

  return orders
    .map((order) => scopeOrderToAdmin(order, admin, productOwnershipMap))
    .filter(Boolean);
};
