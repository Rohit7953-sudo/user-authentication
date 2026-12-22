import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { User } from "../models/User.js";

const router = Router();
const pageSize = 20;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.use(requireAuth, requireRole("admin"));

router.get("/users", async (req, res) => {
  const query = req.query.q ?? "";
  const page = Number(req.query.page ?? 1);

  if (
    typeof query !== "string" ||
    query.length > 100 ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 1_000_000
  ) {
    return res.status(400).json({ message: "Invalid user search or page." });
  }

  const filter = query
    ? {
        $or: [
          { name: { $regex: escapeRegex(query), $options: "i" } },
          { email: { $regex: escapeRegex(query), $options: "i" } },
        ],
      }
    : {};
  const [users, total] = await Promise.all([
    User.find(filter)
      .select("name email role createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    User.countDocuments(filter),
  ]);

  return res.json({
    users: users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    })),
    page,
    pageSize,
    total,
    pages: Math.ceil(total / pageSize),
  });
});

router.patch("/users/:userId/role", async (req, res) => {
  const { userId } = req.params;
  const role = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body.role
    : undefined;

  if (!mongoose.isValidObjectId(userId)) {
    return res.status(400).json({ message: "Invalid user ID." });
  }
  if (role !== "user" && role !== "admin") {
    return res.status(400).json({ message: "Role must be user or admin." });
  }

  const user = await User.findById(userId).select("name email role createdAt");
  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }

  if (user.id === req.user.id && role !== "admin") {
    return res.status(409).json({ message: "You cannot remove your own admin access." });
  }

  if (user.role === "admin" && role === "user") {
    const adminCount = await User.countDocuments({ role: "admin" });
    if (adminCount <= 1) {
      return res.status(409).json({ message: "The last admin cannot be demoted." });
    }
  }

  user.role = role;
  await user.save();

  return res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
  });
});

export default router;
