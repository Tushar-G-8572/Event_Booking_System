import mongoose from "mongoose";
import { config } from "./env.config.js";
import logger from "../utils/logger.js";

export default async function connectDB() {
  if (!config.MONGO_URI) {
    throw new Error("MONGO_URI is required");
  }

  await mongoose.connect(config.MONGO_URI);
  logger.info("MongoDB connected");
}
