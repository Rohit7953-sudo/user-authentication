import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { config } from "./config.js";
import authRouter from "./routes/auth.js";
import adminRouter from "./routes/admin.js";

const app = express();

app.set("trust proxy", 1);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.clientOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin is not allowed by CORS."));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

app.get("/", (_req, res) => {
  res.json({
    message: "User Authentication API",
    status: "ok",
    health: "/api/health",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found." });
});

app.use((error, _req, res, _next) => {
  if (error?.code === 11000) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }
  if (error?.name === "ValidationError" || error instanceof SyntaxError) {
    return res.status(400).json({ message: "The request could not be processed." });
  }
  if (error?.message === "Origin is not allowed by CORS.") {
    return res.status(403).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "An unexpected server error occurred." });
});

export default app;
