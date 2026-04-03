import mongoose from "mongoose";
import Review from "../models/ReviewModel.js";
import Shop from "../models/ShopModel.js";
import Order from "../models/OrderModel.js";
import User from "../models/SignUpModel.js";
import { verifySignedToken } from "../utils/jwt.js";

const MAX_WORDS = 500;

const countWords = (text = "") => {
  const trimmed = String(text).trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
};

const normalizeId = (value) => {
  if (!value) return "";
  if (typeof value === "object") {
    return String(value._id || value.id || "");
  }
  return String(value);
};

const getUserName = (user) => {
  const fullName = `${String(user?.firstName || "").trim()} ${String(
    user?.lastName || ""
  ).trim()}`.trim();

  return (
    fullName ||
    user?.name ||
    user?.fullName ||
    user?.username ||
    user?.email ||
    "User"
  );
};

const isCompletedStatus = (status = "") => {
  const value = String(status).trim().toLowerCase();
  return ["completed", "delivered", "order completed", "order delivered"].includes(value);
};

const protect = async (request, reply) => {
  try {
    const authHeader = request.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return reply.code(401).send({ message: "Not authorized, token missing" });
    }

    const token = authHeader.split(" ")[1]?.trim();

    if (!token) {
      return reply.code(401).send({ message: "Not authorized, invalid token format" });
    }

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

const calculateStats = async (productId) => {
  const reviews = await Review.find({ productId }).sort({ createdAt: -1 }).lean();

  const numReviews = reviews.length;
  const totalRating = reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0);
  const rating = numReviews > 0 ? Number((totalRating / numReviews).toFixed(1)) : 0;

  return { reviews, numReviews, rating };
};

const getPrimaryProductImagePath = (product) => {
  const imageId = String(
    product?.images?.[0] ||
      product?.typeImages?.[0] ||
      product?.colorImageMap?.[0]?.images?.[0] ||
      ""
  ).trim();

  return imageId ? `/api/products/image/${imageId}` : "";
};

async function reviewRoutes(fastify) {
  fastify.get("/reviews/top", async (request, reply) => {
    try {
      const limitRaw = Number(request.query?.limit);
      const limit = Number.isFinite(limitRaw)
        ? Math.min(Math.max(Math.trunc(limitRaw), 1), 20)
        : 5;

      const reviews = await Review.find({
        review: { $exists: true, $ne: "" },
      })
        .sort({ rating: -1, createdAt: -1 })
        .limit(limit)
        .lean();

      const productIds = Array.from(
        new Set(reviews.map((item) => String(item.productId || "")).filter(Boolean))
      );

      const products = await Shop.find({ _id: { $in: productIds } }).lean();
      const productMap = new Map(
        products.map((product) => [String(product._id), product])
      );

      const payload = reviews.map((item) => {
        const product = productMap.get(String(item.productId || ""));

        return {
          _id: item._id,
          productId: String(item.productId || ""),
          productName: product?.name || "Product",
          productImage: getPrimaryProductImagePath(product),
          userName: item.userName,
          rating: Number(item.rating || 0),
          review: item.review || "",
          createdAt: item.createdAt,
        };
      });

      return reply.code(200).send({ reviews: payload });
    } catch (error) {
      return reply.code(500).send({
        message: "Failed to fetch top reviews",
        error: error.message,
      });
    }
  });

  fastify.post(
    "/:productId/reviews",
    { preHandler: protect },
    async (request, reply) => {
      try {
        const { productId } = request.params;
        const body = request.body || {};

        if (!mongoose.Types.ObjectId.isValid(productId)) {
          return reply.code(400).send({ message: "Invalid product id" });
        }

        const product = await Shop.findById(productId);

        if (!product) {
          return reply.code(404).send({ message: "Product not found" });
        }

        const rating = Number(body.rating);
        const reviewText = String(body.comment ?? body.review ?? "").trim();

        if (!rating || rating < 1 || rating > 5) {
          return reply.code(400).send({
            message: "Rating must be between 1 and 5",
          });
        }

        if (countWords(reviewText) > MAX_WORDS) {
          return reply.code(400).send({
            message: `Review exceeds the ${MAX_WORDS} word limit.`,
          });
        }

        const orders = await Order.find({
          $or: [{ user: request.user._id }, { userId: request.user._id }],
        }).lean();

        const hasCompletedPurchase = orders.some((order) => {
          const status =
            order.trackingStatus || order.status || order.orderStatus || "";

          if (!isCompletedStatus(status)) return false;

          const items = order.items || order.orderItems || [];

          return items.some((item) => {
            const itemProductId =
              item.productId || item.product || item.shopId || item.itemId;

            return normalizeId(itemProductId) === String(productId);
          });
        });

        if (!hasCompletedPurchase) {
          return reply.code(403).send({
            message: "You can review only products from completed orders.",
          });
        }

        let existingReview = await Review.findOne({
          productId,
          userId: request.user._id,
        });

        let message = "Review added successfully";

        if (existingReview) {
          existingReview.rating = rating;
          existingReview.review = reviewText;
          existingReview.userName = getUserName(request.user);
          await existingReview.save();
          message = "Review updated successfully";
        } else {
          existingReview = await Review.create({
            productId,
            userId: request.user._id,
            userName: getUserName(request.user),
            rating,
            review: reviewText,
          });
        }

        const { numReviews, rating: avgRating } = await calculateStats(productId);

        if (Shop.schema.path("rating")) {
          product.rating = avgRating;
        }

        if (Shop.schema.path("numReviews")) {
          product.numReviews = numReviews;
        }

        if (Shop.schema.path("rating") || Shop.schema.path("numReviews")) {
          await product.save();
        }

        return reply.code(200).send({
          message,
          review: {
            _id: existingReview._id,
            productId: existingReview.productId,
            userId: existingReview.userId,
            userName: existingReview.userName,
            rating: existingReview.rating,
            review: existingReview.review,
          },
          numReviews,
          rating: avgRating,
        });
      } catch (error) {
        return reply.code(500).send({
          message: "Failed to save review",
          error: error.message,
        });
      }
    }
  );

  fastify.get("/:productId/reviews", async (request, reply) => {
    try {
      const { productId } = request.params;
      const { reviews, numReviews, rating } = await calculateStats(productId);
      return reply.code(200).send({ reviews, numReviews, rating });
    } catch (error) {
      return reply.code(500).send({
        message: "Failed to fetch reviews",
        error: error.message,
      });
    }
  });
}

export default reviewRoutes;
