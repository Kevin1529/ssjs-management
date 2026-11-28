/**
 * Creates the first admin account.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-strong-password' \
 *   [ADMIN_NAME="System Admin"] npx ts-node src/scripts/createAdmin.ts
 *
 * Credentials are read from the environment so no password lives in source control.
 */
import dotenv from "dotenv";
dotenv.config();

import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Admin from "../models/Admin";
import { ADMIN_ROLE } from "../constants/auth";
import { isValidEmail } from "../validators/common";

const MIN_PASSWORD_LENGTH = 10;

function readCredentials() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;

  if (!isValidEmail(ADMIN_EMAIL)) {
    throw new Error("Set ADMIN_EMAIL to a valid email address.");
  }
  if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Set ADMIN_PASSWORD to at least ${MIN_PASSWORD_LENGTH} characters.`);
  }

  return {
    email: ADMIN_EMAIL.trim().toLowerCase(),
    password: ADMIN_PASSWORD,
    name: ADMIN_NAME?.trim() || "System Admin",
  };
}

async function createAdmin(): Promise<void> {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not configured.");

  const { email, password, name } = readCredentials();

  await mongoose.connect(process.env.MONGO_URI);

  try {
    if (await Admin.exists({ email })) {
      console.log("Admin already exists");
      return;
    }

    await Admin.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role: ADMIN_ROLE,
    });

    console.log(`Admin created successfully: ${email}`);
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
