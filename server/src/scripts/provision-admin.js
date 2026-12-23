import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { config } from "../config.js";
import { User } from "../models/User.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME?.trim() || "Administrator";

if (!email || !emailPattern.test(email) || email.length > 254) {
  throw new Error("Set ADMIN_EMAIL to a valid email address.");
}
if (
  typeof password !== "string" ||
  password.length < 12 ||
  Buffer.byteLength(password, "utf8") > 72
) {
  throw new Error("Set ADMIN_PASSWORD to at least 12 characters and no more than 72 UTF-8 bytes.");
}
if (name.length < 2 || name.length > 80) {
  throw new Error("ADMIN_NAME must be between 2 and 80 characters.");
}

try {
  await mongoose.connect(config.mongoUri);
  const existingUser = await User.findOne({ email }).select("+password");

  if (existingUser?.role === "admin") {
    console.log("The configured account is already an administrator; no changes were made.");
  } else {
    const hashedPassword = await bcrypt.hash(password, 12);

    if (existingUser) {
      existingUser.role = "admin";
      existingUser.password = hashedPassword;
      await existingUser.save();
      console.log("Existing account promoted to administrator.");
    } else {
      await User.create({ name, email, password: hashedPassword, role: "admin" });
      console.log("Administrator account created.");
    }
  }
} catch (error) {
  console.error("Failed to provision administrator:", error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
