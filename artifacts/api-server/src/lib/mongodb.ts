import mongoose from "mongoose";
import { logger } from "./logger.js";

let isConnected = false;

export async function connectMongoDB(): Promise<void> {
  if (isConnected) return;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is required");
  }

  mongoose.connection.on("error", (err) => {
    logger.error({ err }, "MongoDB error");
  });

  await mongoose.connect(uri);
  isConnected = true;
  logger.info("MongoDB connected");
}
