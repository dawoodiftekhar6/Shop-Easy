import "dotenv/config";
import Fastify from "fastify";
import mongoose from "mongoose";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import adminRoutes from "./routes/adminRoutes.js";
import adminPanelRoutes from "./routes/adminPanelRoutes.js";
import shopRoutes from "./routes/shopRoutes.js";
import signUpRoutes from "./routes/signUpRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import reviewRoutes from "./routes/reviewRoute.js";
import userRoutes from "./routes/userRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";

const start = async () => {
  try {
    const fastify = Fastify({ logger: false });
    const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/shop";
    const port = Number(process.env.PORT || 5000);

    await fastify.register(cors, {
      origin: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    });
    await fastify.register(multipart);
    await fastify.register(shopRoutes, {
      prefix: "/api/products",
    });
    await fastify.register(signUpRoutes, {
      prefix: "/api/auth",
    });
    await fastify.register(adminRoutes, {
      prefix: "/api/admin/auth",
    });
    await fastify.register(adminPanelRoutes, {
      prefix: "/api/admin",
    });
    await fastify.register(userRoutes, {
      prefix: "/api/users",
    });
    await fastify.register(orderRoutes, {
      prefix: "/api/orders",
    });
    await fastify.register(paymentRoutes, {
      prefix: "/api/payments",
    });
    await fastify.register(reviewRoutes, {
      prefix: "/api/products",
    });

    await mongoose.connect(mongoUri);
    console.log("MongoDB Connected");
    await fastify.listen({ port, host: "0.0.0.0" });
    console.log(`Server running on http://localhost:${port}`);
  } catch (err) {
    console.error("Server Error:", err);
    process.exit(1);
  }
};

start();
