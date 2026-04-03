import {
  uploadTogridFS,
  deleteFileFromgridFS,
  getFileStream,
  getFileInfoFromgridFS,
} from "../Config/GridFS.js";
import Shop from "../models/ShopModel.js";
import Review from "../models/ReviewModel.js";
import {
  getOrCreateStorefrontSettings,
  normalizeFreeDeliveryThreshold,
  toStorefrontSettingsResponse,
} from "../models/StorefrontSettingsModel.js";
import {
  buildProductOwnershipPayload,
  doesProductBelongToAdmin,
  getOwnedProductsQuery,
} from "../utils/adminProductAccess.js";
import {
  getOptionalAdminFromRequest,
  requireAdmin,
  requireSuperAdmin,
} from "../utils/auth.js";

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const COLOR_IMAGE_FIELD_PREFIX = "colorImages:";

const toNum = (value) => {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  if (text === "") return null;
  const num = Number(text);
  return Number.isFinite(num) ? num : null;
};

const toBoolean = (value, fallback = false) => {
  if (value === undefined || value === null) return fallback;
  if (typeof value === "boolean") return value;

  const normalized = String(value).trim().toLowerCase();

  if (["true", "1", "yes", "on"].includes(normalized)) {
    return true;
  }

  if (["false", "0", "no", "off", ""].includes(normalized)) {
    return false;
  }

  return fallback;
};

const uniqueStrings = (items) => {
  const seen = new Set();
  const values = [];

  for (const item of items) {
    const text = String(item ?? "").trim().replace(/\s+/g, " ");
    if (!text) continue;

    const key = text.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    values.push(text);
  }

  return values;
};

const normalizeColorLabel = (value) =>
  String(value ?? "").trim().replace(/\s+/g, " ");

const getColorKey = (value) => normalizeColorLabel(value).toLowerCase();

const parseJson = (value, fallback) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  if (typeof value !== "string") {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch (_) {
    return fallback;
  }
};

const parseStringArray = (value) => {
  if (Array.isArray(value)) {
    return uniqueStrings(value);
  }

  const text = String(value ?? "").trim();
  if (!text) return [];

  if (text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return uniqueStrings(parsed);
      }
    } catch (_) {
      // fallback below
    }
  }

  return uniqueStrings(text.split(/[\n,]+/));
};

const parseColors = (value) => {
  if (Array.isArray(value)) {
    return uniqueStrings(value);
  }

  const text = String(value ?? "").trim();
  if (!text) return [];

  if (text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return uniqueStrings(parsed);
      }
    } catch (_) {
      // fallback below
    }
  }

  return uniqueStrings(text.split(/[\n,]+/));
};

const parseSizes = (value) => parseStringArray(value);

const normalizeColorImageEntries = (value) => {
  const source = parseJson(value, value);

  const entries = Array.isArray(source)
    ? source
    : source && typeof source === "object"
    ? Object.entries(source).map(([color, images]) => ({ color, images }))
    : [];

  const seen = new Set();
  const normalized = [];

  for (const entry of entries) {
    const color = normalizeColorLabel(entry?.color);
    if (!color) continue;

    const key = color.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    normalized.push({
      color,
      images: parseStringArray(entry?.images),
    });
  }

  return normalized;
};

const mergeImageIds = (product) =>
  uniqueStrings([
    ...(Array.isArray(product?.images) ? product.images : []),
    ...(Array.isArray(product?.typeImages) ? product.typeImages : []),
  ]);

const getColorImageEntries = (product) =>
  normalizeColorImageEntries(product?.colorImageMap);

const collectAllImageIds = (product) =>
  uniqueStrings([
    ...mergeImageIds(product),
    ...getColorImageEntries(product).flatMap((entry) => entry.images),
  ]);

const serializeProduct = (product) => {
  if (!product) return product;

  const raw = typeof product.toObject === "function" ? product.toObject() : product;
  const colorImageMap = getColorImageEntries(raw);
  const colors = uniqueStrings([
    ...parseColors(raw.colors),
    ...colorImageMap.map((entry) => entry.color),
  ]);
  const sizes = parseSizes(raw.sizes);

  const payload = {
    ...raw,
    images: mergeImageIds(raw),
    colors,
    sizes,
    colorImageMap,
  };

  delete payload.typeImages;
  return payload;
};

const getReviewStatsByProductIds = async (productIds) => {
  const ids = productIds.filter(Boolean);
  if (ids.length === 0) {
    return new Map();
  }

  const stats = await Review.aggregate([
    {
      $match: {
        productId: {
          $in: ids,
        },
      },
    },
    {
      $group: {
        _id: "$productId",
        numReviews: { $sum: 1 },
        rating: { $avg: "$rating" },
      },
    },
  ]);

  return new Map(
    stats.map((item) => [
      String(item._id),
      {
        numReviews: Number(item.numReviews || 0),
        rating: Number(Number(item.rating || 0).toFixed(1)),
      },
    ])
  );
};

const withReviewSummary = (product, statsMap) => {
  const payload = serializeProduct(product);
  const stats = statsMap.get(String(payload?._id || ""));

  if (!stats) {
    return {
      ...payload,
      numReviews: 0,
      rating: 0,
    };
  }

  return {
    ...payload,
    numReviews: stats.numReviews,
    rating: stats.rating,
  };
};

const drainStream = (stream) => {
  try {
    if (stream && typeof stream.resume === "function") {
      stream.resume();
    }
  } catch (_) {
    // ignore
  }
};

const uploadImagePart = async (part) => {
  if (!part.mimetype?.startsWith("image/")) {
    drainStream(part.file);
    throw new Error("Only image files are allowed");
  }

  return uploadTogridFS({
    stream: part.file,
    originalname: part.filename,
    mimetype: part.mimetype,
  });
};

const createColorEntryMap = (entries) => {
  const map = new Map();

  for (const entry of normalizeColorImageEntries(entries)) {
    map.set(getColorKey(entry.color), {
      color: entry.color,
      images: parseStringArray(entry.images),
    });
  }

  return map;
};

const createUploadedColorEntryMap = (uploads) => {
  const map = new Map();

  for (const [colorKey, entry] of uploads.entries()) {
    map.set(colorKey, {
      color: entry.color,
      images: parseStringArray(entry.images),
    });
  }

  return map;
};

const mergeColorImageEntries = ({ keptEntries, uploadedEntries }) => {
  const finalEntries = [];
  const entryKeys = new Set([...keptEntries.keys(), ...uploadedEntries.keys()]);

  for (const key of entryKeys) {
    const kept = keptEntries.get(key);
    const uploaded = uploadedEntries.get(key);

    const color = kept?.color ?? uploaded?.color ?? "";
    const images = uniqueStrings([
      ...(kept?.images ?? []),
      ...(uploaded?.images ?? []),
    ]);

    if (!color || images.length === 0) continue;
    finalEntries.push({ color, images });
  }

  return finalEntries;
};

const cleanupUploadedFiles = async (ids) => {
  for (const id of ids) {
    try {
      await deleteFileFromgridFS(id);
    } catch (_) {
      // ignore cleanup failure
    }
  }
};

const parseLimit = (value, fallback = 6) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return clamp(Math.trunc(parsed), 1, 24);
};

const toTimestamp = (value) => {
  const timestamp = new Date(value ?? 0).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
};

const getNumericValue = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

const getProductDiscountValue = (product) => {
  const discount = getNumericValue(product?.discount);
  if (discount > 0) return clamp(Math.round(discount), 0, 100);

  const mrp = getNumericValue(product?.price);
  const selling = getNumericValue(product?.actualPrice ?? mrp);

  if (mrp > 0 && selling <= mrp) {
    return clamp(Math.round(((mrp - selling) / mrp) * 100), 0, 100);
  }

  return 0;
};

const uniqueProductsById = (products) => {
  const seen = new Set();
  return products.filter((product) => {
    const key = String(product?._id ?? "");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const buildTodayDealsProducts = (products, limit) => {
  return [...products]
    .filter((product) => product?.isTodayDeal)
    .sort((a, b) => {
      const discountDiff = getProductDiscountValue(b) - getProductDiscountValue(a);
      if (discountDiff !== 0) return discountDiff;
      return toTimestamp(b?.updatedAt) - toTimestamp(a?.updatedAt);
    })
    .slice(0, limit);
};

const buildNewArrivalsProducts = (products, limit) => {
  return [...products]
    .filter((product) => product?.isNewArrival)
    .sort((a, b) => toTimestamp(b?.createdAt) - toTimestamp(a?.createdAt))
    .slice(0, limit);
};

const buildBestSellersProducts = (products, limit) => {
  const sortBestSellerProducts = (a, b) => {
    const salesDiff = getNumericValue(b?.salesCount) - getNumericValue(a?.salesCount);
    if (salesDiff !== 0) return salesDiff;

    const ratingDiff = getNumericValue(b?.rating) - getNumericValue(a?.rating);
    if (ratingDiff !== 0) return ratingDiff;

    const reviewsDiff = getNumericValue(b?.numReviews) - getNumericValue(a?.numReviews);
    if (reviewsDiff !== 0) return reviewsDiff;

    return toTimestamp(b?.updatedAt) - toTimestamp(a?.updatedAt);
  };

  return [...products]
    .filter((product) => product?.isBestSeller)
    .sort(sortBestSellerProducts)
    .slice(0, limit);
};

const getHomepageSectionCounts = (products) => ({
  todayDealsCount: products.filter((product) => product?.isTodayDeal).length,
  newArrivalsCount: products.filter((product) => product?.isNewArrival).length,
  bestSellersCount: products.filter((product) => product?.isBestSeller).length,
});

const getSectionProducts = async ({ builder, limit }) => {
  const products = await Shop.find().sort({ createdAt: -1 });
  const statsMap = await getReviewStatsByProductIds(
    products.map((product) => product._id)
  );
  const hydratedProducts = products.map((product) =>
    withReviewSummary(product, statsMap)
  );

  return builder(hydratedProducts, limit);
};

const buildProductPayload = ({
  existingProduct,
  body,
  imageIds,
  colorImageMap,
}) => {
  const name =
    body.name !== undefined ? String(body.name).trim() : existingProduct?.name ?? "";

  const category =
    body.category !== undefined
      ? String(body.category).trim()
      : existingProduct?.category ?? "";

  const description =
    body.description !== undefined
      ? String(body.description)
      : existingProduct?.description ?? "";

  const price =
    body.price !== undefined ? toNum(body.price) : existingProduct?.price ?? null;

  const actualPrice =
    body.actualPrice !== undefined
      ? toNum(body.actualPrice)
      : existingProduct?.actualPrice ?? null;

  const stock =
    body.stock !== undefined
      ? toNum(body.stock === "" ? "0" : body.stock)
      : existingProduct?.stock ?? 0;

  const rating =
    body.rating !== undefined
      ? toNum(body.rating === "" ? "0" : body.rating)
      : existingProduct?.rating ?? 0;

  const salesCount =
    body.salesCount !== undefined
      ? toNum(body.salesCount === "" ? "0" : body.salesCount)
      : existingProduct?.salesCount ?? 0;

  if (!name) {
    return { error: "Name is required" };
  }

  if (!category) {
    return { error: "Category is required" };
  }

  if (price === null) {
    return { error: "Price (MRP) is required" };
  }

  if (actualPrice === null) {
    return { error: "Actual price is required" };
  }

  if (price < 0 || actualPrice < 0) {
    return { error: "Price/Actual price cannot be negative" };
  }

  if (actualPrice > price) {
    return { error: "Actual price cannot be greater than price" };
  }

  if (stock === null || !Number.isInteger(stock) || stock < 0) {
    return { error: "Stock must be a non-negative whole number" };
  }

  if (salesCount === null || !Number.isInteger(salesCount) || salesCount < 0) {
    return { error: "Sales count must be a non-negative whole number" };
  }

  const safeRating = clamp(Number(rating ?? 0), 0, 5);
  const discountRaw = body.discount !== undefined ? toNum(body.discount) : null;
  const discountComputed =
    price > 0 ? Math.round(clamp(((price - actualPrice) / price) * 100, 0, 100)) : 0;

  const normalizedColorImageMap = normalizeColorImageEntries(colorImageMap);
  const colors =
    body.colors !== undefined
      ? parseColors(body.colors)
      : parseColors(existingProduct?.colors);
  const sizes =
    body.sizes !== undefined
      ? parseSizes(body.sizes)
      : parseSizes(existingProduct?.sizes);

  return {
    value: {
      name,
      category,
      description,
      price,
      actualPrice,
      stock,
      salesCount,
      rating: safeRating,
      isTodayDeal: toBoolean(body.isTodayDeal, existingProduct?.isTodayDeal ?? false),
      isNewArrival: toBoolean(
        body.isNewArrival,
        existingProduct?.isNewArrival ?? false
      ),
      isBestSeller: toBoolean(
        body.isBestSeller,
        existingProduct?.isBestSeller ?? false
      ),
      discount:
        discountRaw === null
          ? discountComputed
          : Math.round(clamp(discountRaw, 0, 100)),
      colors: uniqueStrings([
        ...colors,
        ...normalizedColorImageMap.map((entry) => entry.color),
      ]),
      sizes,
      images: uniqueStrings(imageIds),
      typeImages: [],
      colorImageMap: normalizedColorImageMap,
    },
  };
};

const ensureAdminCanManageProduct = (product, admin, reply) => {
  if (doesProductBelongToAdmin(product, admin)) {
    return true;
  }

  reply.code(403).send({ error: "You can manage only your own products" });
  return false;
};

export default async function productRoutes(fastify) {
  fastify.post("/", { preHandler: requireAdmin }, async (request, reply) => {
    const uploadedFileIds = [];
    const uploadedGalleryImageIds = [];
    const uploadedColorImages = new Map();

    try {
      const body = {};
      const parts = request.parts();

      for await (const part of parts) {
        if (part.file) {
          const id = await uploadImagePart(part);
          uploadedFileIds.push(id);

          const fieldname = String(part.fieldname ?? "");

          if (fieldname.startsWith(COLOR_IMAGE_FIELD_PREFIX)) {
            const color = normalizeColorLabel(
              decodeURIComponent(fieldname.slice(COLOR_IMAGE_FIELD_PREFIX.length))
            );

            if (!color) {
              throw new Error("Color image upload is missing a color value");
            }

            const colorKey = getColorKey(color);
            const current = uploadedColorImages.get(colorKey) ?? {
              color,
              images: [],
            };

            current.images.push(id);
            uploadedColorImages.set(colorKey, current);
          } else {
            uploadedGalleryImageIds.push(id);
          }
        } else {
          body[part.fieldname] = part.value;
        }
      }

      const payload = buildProductPayload({
        existingProduct: null,
        body,
        imageIds: uploadedGalleryImageIds,
        colorImageMap: mergeColorImageEntries({
          keptEntries: new Map(),
          uploadedEntries: createUploadedColorEntryMap(uploadedColorImages),
        }),
      });

      if (payload.error) {
        await cleanupUploadedFiles(uploadedFileIds);
        return reply.code(400).send({ error: payload.error });
      }

      const product = await Shop.create({
        ...payload.value,
        ...buildProductOwnershipPayload(request.user),
      });
      return reply.code(201).send(serializeProduct(product));
    } catch (error) {
      await cleanupUploadedFiles(uploadedFileIds);

      if (
        error?.code === "FST_REQ_FILE_TOO_LARGE" ||
        error?.message?.includes("File too large")
      ) {
        return reply.code(400).send({
          error: "File size too large. Max allowed size is 100 MB.",
        });
      }

      if (
        error.message === "Only image files are allowed" ||
        error.message === "Color image upload is missing a color value"
      ) {
        return reply.code(400).send({ error: error.message });
      }

      fastify.log.error(error);
      return reply.code(500).send({ error: error.message });
    }
  });

  fastify.put("/:id", { preHandler: requireAdmin }, async (request, reply) => {
    const uploadedFileIds = [];
    const uploadedGalleryImageIds = [];
    const uploadedColorImages = new Map();

    try {
      const product = await Shop.findById(request.params.id);

      if (!product) {
        return reply.code(404).send({ error: "Product not found" });
      }

      if (!ensureAdminCanManageProduct(product, request.user, reply)) {
        await cleanupUploadedFiles(uploadedFileIds);
        return;
      }

      const body = {};
      const parts = request.parts();

      for await (const part of parts) {
        if (part.file) {
          const id = await uploadImagePart(part);
          uploadedFileIds.push(id);

          const fieldname = String(part.fieldname ?? "");

          if (fieldname.startsWith(COLOR_IMAGE_FIELD_PREFIX)) {
            const color = normalizeColorLabel(
              decodeURIComponent(fieldname.slice(COLOR_IMAGE_FIELD_PREFIX.length))
            );

            if (!color) {
              throw new Error("Color image upload is missing a color value");
            }

            const colorKey = getColorKey(color);
            const current = uploadedColorImages.get(colorKey) ?? {
              color,
              images: [],
            };

            current.images.push(id);
            uploadedColorImages.set(colorKey, current);
          } else {
            uploadedGalleryImageIds.push(id);
          }
        } else {
          body[part.fieldname] = part.value;
        }
      }

      const currentImageIds = mergeImageIds(product);
      const requestedImages =
        body.existingImages === undefined
          ? currentImageIds
          : parseStringArray(body.existingImages);

      const keptImageIds = currentImageIds.filter((id) =>
        requestedImages.includes(id)
      );

      const removedImageIds = currentImageIds.filter(
        (id) => !keptImageIds.includes(id)
      );

      const currentColorEntries = getColorImageEntries(product);
      const currentColorEntriesByKey = createColorEntryMap(currentColorEntries);

      const requestedExistingColorEntriesRaw =
        body.existingColorImages === undefined
          ? currentColorEntries
          : normalizeColorImageEntries(body.existingColorImages);

      const keptColorEntries = new Map();

      for (const entry of requestedExistingColorEntriesRaw) {
        const colorKey = getColorKey(entry.color);
        const currentEntry = currentColorEntriesByKey.get(colorKey);
        if (!currentEntry) continue;

        const allowedIds = new Set(currentEntry.images);
        const keptIds = entry.images.filter((id) => allowedIds.has(id));

        if (keptIds.length > 0) {
          keptColorEntries.set(colorKey, {
            color: currentEntry.color,
            images: keptIds,
          });
        }
      }

      const nextColorImageMap = mergeColorImageEntries({
        keptEntries: keptColorEntries,
        uploadedEntries: createUploadedColorEntryMap(uploadedColorImages),
      });

      const nextColorImageIds = new Set(
        nextColorImageMap.flatMap((entry) => entry.images)
      );

      const removedColorImageIds = currentColorEntries
        .flatMap((entry) => entry.images)
        .filter((id) => !nextColorImageIds.has(id));

      const payload = buildProductPayload({
        existingProduct: product,
        body,
        imageIds: [...keptImageIds, ...uploadedGalleryImageIds],
        colorImageMap: nextColorImageMap,
      });

      if (payload.error) {
        await cleanupUploadedFiles(uploadedFileIds);
        return reply.code(400).send({ error: payload.error });
      }

      product.set(payload.value);
      await product.save();

      for (const id of removedImageIds) {
        try {
          await deleteFileFromgridFS(id);
        } catch (_) {
          // ignore orphan cleanup failure
        }
      }

      for (const id of removedColorImageIds) {
        try {
          await deleteFileFromgridFS(id);
        } catch (_) {
          // ignore orphan cleanup failure
        }
      }

      return reply.send(serializeProduct(product));
    } catch (error) {
      await cleanupUploadedFiles(uploadedFileIds);

      if (
        error?.code === "FST_REQ_FILE_TOO_LARGE" ||
        error?.message?.includes("File too large")
      ) {
        return reply.code(400).send({
          error: "File size too large. Max allowed size is 100 MB.",
        });
      }

      if (
        error.message === "Only image files are allowed" ||
        error.message === "Color image upload is missing a color value"
      ) {
        return reply.code(400).send({ error: error.message });
      }

      fastify.log.error(error);
      return reply.code(500).send({ error: error.message });
    }
  });

  fastify.get("/image/:id", async (request, reply) => {
    try {
      const file = await getFileInfoFromgridFS(request.params.id);

      if (!file) {
        return reply.code(404).send({ error: "Image not found" });
      }

      const stream = getFileStream(request.params.id);

      stream.on("error", (error) => {
        fastify.log.error(error);

        if (!reply.sent) {
          reply.code(404).send({ error: "Image not found" });
        } else {
          reply.raw.destroy(error);
        }
      });

      reply.type(file.contentType || "application/octet-stream");
      return reply.send(stream);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(404).send({ error: "Image not found" });
    }
  });

  fastify.get("/", async (_request, reply) => {
    try {
      const requestingAdmin = await getOptionalAdminFromRequest(_request);
      const products = await Shop.find(
        requestingAdmin ? getOwnedProductsQuery(requestingAdmin) : {}
      ).sort({ _id: -1 });
      const statsMap = await getReviewStatsByProductIds(
        products.map((product) => product._id)
      );

      return reply.send(products.map((product) => withReviewSummary(product, statsMap)));
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: error.message });
    }
  });

  fastify.get("/sections/today-deals", async (request, reply) => {
    try {
      const limit = parseLimit(request.query?.limit, 6);
      const products = await getSectionProducts({
        builder: buildTodayDealsProducts,
        limit,
      });

      return reply.send(products);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: error.message });
    }
  });

  fastify.get("/sections/new-arrivals", async (request, reply) => {
    try {
      const limit = parseLimit(request.query?.limit, 8);
      const products = await getSectionProducts({
        builder: buildNewArrivalsProducts,
        limit,
      });

      return reply.send(products);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: error.message });
    }
  });

  fastify.get("/sections/best-sellers", async (request, reply) => {
    try {
      const limit = parseLimit(request.query?.limit, 6);
      const products = await getSectionProducts({
        builder: buildBestSellersProducts,
        limit,
      });

      return reply.send(products);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: error.message });
    }
  });

  fastify.get("/storefront-settings", async (_request, reply) => {
    try {
      const settings = await getOrCreateStorefrontSettings();
      return reply.send(toStorefrontSettingsResponse(settings));
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: error.message });
    }
  });

  fastify.get(
    "/storefront-settings/admin",
    { preHandler: requireSuperAdmin },
    async (_request, reply) => {
      try {
        const settings = await getOrCreateStorefrontSettings();
        return reply.send(toStorefrontSettingsResponse(settings));
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({ error: error.message });
      }
    }
  );

  fastify.put(
    "/storefront-settings/admin",
    { preHandler: requireSuperAdmin },
    async (request, reply) => {
      try {
        const body = request.body ?? {};
        const freeDeliveryThreshold = normalizeFreeDeliveryThreshold(
          body?.freeDeliveryThreshold
        );

        const settings = await getOrCreateStorefrontSettings();
        settings.freeDeliveryThreshold = freeDeliveryThreshold;
        await settings.save();

        return reply.send({
          success: true,
          settings: toStorefrontSettingsResponse(settings),
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({ error: error.message });
      }
    }
  );

  fastify.get(
    "/sections/admin/assignments",
    { preHandler: requireAdmin },
    async (request, reply) => {
      try {
        const products = await Shop.find(
          getOwnedProductsQuery(request.user)
        ).sort({ updatedAt: -1, _id: -1 });
        const statsMap = await getReviewStatsByProductIds(
          products.map((product) => product._id)
        );
        const hydratedProducts = products.map((product) =>
          withReviewSummary(product, statsMap)
        );

        return reply.send({
          products: hydratedProducts,
          counts: getHomepageSectionCounts(hydratedProducts),
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({ error: error.message });
      }
    }
  );

  fastify.put(
    "/sections/admin/assignments",
    { preHandler: requireAdmin },
    async (request, reply) => {
      try {
        const body = request.body ?? {};
        const sourceUpdates = Array.isArray(body?.updates) ? body.updates : [];

        if (sourceUpdates.length === 0) {
          return reply.code(400).send({ error: "At least one section update is required" });
        }

        const updatesMap = new Map();

        for (const item of sourceUpdates) {
          const productId = String(item?.productId ?? "").trim();
          if (!productId) continue;

          updatesMap.set(productId, {
            productId,
            isTodayDeal: toBoolean(item?.isTodayDeal, false),
            isNewArrival: toBoolean(item?.isNewArrival, false),
            isBestSeller: toBoolean(item?.isBestSeller, false),
          });
        }

        const updates = Array.from(updatesMap.values());

        if (updates.length === 0) {
          return reply.code(400).send({ error: "No valid product updates were provided" });
        }

        const requestedIds = updates.map((item) => item.productId);
        const existingProducts = await Shop.find(
          {
            _id: { $in: requestedIds },
            ...getOwnedProductsQuery(request.user),
          }
        ).select("_id");

        if (existingProducts.length !== requestedIds.length) {
          return reply
            .code(403)
            .send({ error: "One or more selected products are not available for this admin" });
        }

        await Shop.bulkWrite(
          updates.map(({ productId, ...flags }) => ({
            updateOne: {
              filter: { _id: productId },
              update: {
                $set: flags,
              },
            },
          }))
        );

        return reply.send({
          success: true,
          updatedCount: updates.length,
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({ error: error.message });
      }
    }
  );

  fastify.get("/:id", async (request, reply) => {
    try {
      const product = await Shop.findById(request.params.id);

      if (!product) {
        return reply.code(404).send({ error: "Product not found" });
      }

      const requestingAdmin = await getOptionalAdminFromRequest(request);

      if (
        requestingAdmin &&
        !doesProductBelongToAdmin(product, requestingAdmin)
      ) {
        return reply.code(404).send({ error: "Product not found" });
      }

      const reviews = await Review.find({ productId: product._id })
        .sort({ createdAt: -1 })
        .lean();

      const totalRating = reviews.reduce(
        (sum, item) => sum + Number(item.rating || 0),
        0
      );
      const numReviews = reviews.length;
      const rating =
        numReviews > 0 ? Number((totalRating / numReviews).toFixed(1)) : 0;

      return reply.send({
        ...serializeProduct(product),
        rating,
        numReviews,
        reviewCount: numReviews,
        reviews: reviews.map((review) => ({
          _id: review._id,
          userId: review.userId,
          userName: review.userName,
          rating: review.rating,
          review: review.review,
          comment: review.review,
          verified: true,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
        })),
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: error.message });
    }
  });

  fastify.delete("/:id", { preHandler: requireAdmin }, async (request, reply) => {
    try {
      const product = await Shop.findById(request.params.id);

      if (!product) {
        return reply.code(404).send({ error: "Product not found" });
      }

      if (!ensureAdminCanManageProduct(product, request.user, reply)) {
        return;
      }

      for (const imageId of collectAllImageIds(product)) {
        try {
          await deleteFileFromgridFS(imageId);
        } catch (_) {
          // ignore cleanup failure
        }
      }

      await Shop.findByIdAndDelete(request.params.id);
      return reply.send({ success: true });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: error.message });
    }
  });
}
