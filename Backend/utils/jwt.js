import crypto from "node:crypto";
import jwt from "jsonwebtoken";
const DEFAULT_EXPIRES_IN = "7d";
const DEFAULT_SECRET = "easy-shop-dev-secret-change-me";
export const JWT_SECRET = process.env.JWT_SECRET || DEFAULT_SECRET;

const base64UrlEncode = (value) =>
  Buffer.from(value)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

const parseExpiresIn = (value = DEFAULT_EXPIRES_IN) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value !== "string") {
    throw new Error("Invalid expiresIn value");
  }

  const match = value.trim().match(/^(\d+)([smhd])$/i);

  if (!match) {
    throw new Error("expiresIn must use s, m, h, or d");
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60,
  };

  return amount * multipliers[unit];
};

export const createSignedToken = (payload, options = {}) => {
  const header = { alg: "HS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const exp = now + parseExpiresIn(options.expiresIn);
  const secret = JWT_SECRET;

  const fullPayload = {
    ...payload,
    iat: now,
    exp,
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
  const unsignedToken = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto
    .createHmac("sha256", secret)
    .update(unsignedToken)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  return `${unsignedToken}.${signature}`;
};

export const verifySignedToken = (token) => jwt.verify(token, JWT_SECRET);
