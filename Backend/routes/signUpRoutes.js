import User from "../models/SignUpModel.js";
import { createSignedToken } from "../utils/jwt.js";
import { hashPassword, verifyPassword } from "../utils/passwords.js";

const PINCODE_PATTERN = /^\d{4,10}$/;

const normalizePincode = (value) => String(value || "").trim();
const isValidPincode = (value) => PINCODE_PATTERN.test(normalizePincode(value));

const toAuthUser = (user) => ({
  id: user._id.toString(),
  firstName: user.firstName,
  lastName: user.lastName,
  contact: user.contact,
  address: user.address,
  pincode: user.pincode || "",
  addresses: Array.isArray(user.addresses)
    ? user.addresses.map((item, index) => ({
        _id: String(item?._id || `address-${index}`),
        label: item?.label || `Saved Address ${index + 1}`,
        address: item?.address || "",
        contactNumber: item?.contactNumber || "",
        alternateContactNumber: item?.alternateContactNumber || "",
      }))
    : [],
  email: user.email,
  role: "customer",
});

const createCustomerToken = (user) =>
  createSignedToken(
    {
      id: user._id.toString(),
      scope: "customer",
      role: "customer",
    },
    { expiresIn: "7d" }
  );

export default async function (fastify) {
  // SIGNUP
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

      // Validate fields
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
        return reply.code(400).send({ message: "Please enter a valid pincode" });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const normalizedContact = contact.trim();

      // Check existing user by email or contact
      const existingUser = await User.findOne({
        $or: [{ email: normalizedEmail }, { contact: normalizedContact }],
      });

      if (existingUser) {
        if (existingUser.email === normalizedEmail) {
          return reply.code(409).send({ message: "Email already exists" });
        }
        return reply.code(409).send({ message: "Contact already exists" });
      }

      // Use plain password as provided
      const passwordValue = hashPassword(password);

      // Create user
      const user = await User.create({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        contact: contact.trim(),
        address: address.trim(),
        pincode: normalizePincode(pincode),
        email: normalizedEmail,
        role: "customer",
        password: passwordValue,
      });

      return reply.code(201).send({
        message: "Signup successful",
        token: createCustomerToken(user),
        user: toAuthUser(user),
      });
    } catch (error) {
      console.error("Signup Error:", error);

      if (error?.code === 11000) {
        const field = error?.keyValue?.email
          ? "Email"
          : error?.keyValue?.contact
          ? "Contact"
          : "Email";
        return reply.code(409).send({ message: `${field} already exists` });
      }

      return reply.code(500).send({
        message: "Server error",
      });
    }
  });

  // LOGIN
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

      const user = await User.findOne({ email }).select("+password");

      if (!user) {
        return reply.code(401).send({
          message: "Invalid email or password",
        });
      }

      if (user.role === "admin") {
        return reply.code(403).send({
          message: "This account belongs to the admin panel. Please use admin login.",
        });
      }

      const passwordCheck = await verifyPassword(password, user.password);

      if (!passwordCheck.isMatch) {
        return reply.code(401).send({
          message: "Invalid email or password",
        });
      }

      return reply.code(200).send({
        message: "Login successful",
        token: createCustomerToken(user),
        user: toAuthUser(user),
      });
    } catch (error) {
      console.error("Login Error:", error);

      return reply.code(500).send({
        message: "Server error",
      });
    }
  });
}

