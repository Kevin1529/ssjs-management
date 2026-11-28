import mongoose from "mongoose";
import { env } from "./env";

export async function connectDB(): Promise<void> {
  console.log("Connecting to MongoDB...");

  await mongoose.connect(env.mongoUri);

  console.log("MongoDB connected successfully!");
  console.log("Database:", mongoose.connection.name);
  console.log("Host:", mongoose.connection.host);
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}

export default connectDB;
