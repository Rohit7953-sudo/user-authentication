import { setServers } from "node:dns";
import mongoose from "mongoose";
import app from "./app.js";
import { config } from "./config.js";

if (config.dnsServers.length > 0) {
  setServers(config.dnsServers);
}

try {
  await mongoose.connect(config.mongoUri);
  app.listen(config.port, () => {
    console.log(`Authentication API listening on port ${config.port}`);
  });
} catch (error) {
  console.error("Failed to connect to MongoDB:", error);
  process.exitCode = 1;
}
