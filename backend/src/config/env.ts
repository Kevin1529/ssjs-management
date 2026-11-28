import dotenv from "dotenv";

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function parseOrigins(): string[] {
  return (
    process.env.FRONTEND_ORIGINS ||
    process.env.FRONTEND_ORIGIN ||
    "http://localhost:3000"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const nodeEnv = process.env.NODE_ENV || "development";
const jwtSecret = required("JWT_SECRET");

/**
 * Validated once at startup so a missing secret stops the server immediately
 * instead of failing on the first login request.
 */
export const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  isDevelopment: nodeEnv === "development",
  port: Number(process.env.PORT) || 5000,
  mongoUri: required("MONGO_URI"),
  jwtSecret,
  /** Optional dedicated CSRF secret; falls back to JWT_SECRET for compatibility. */
  csrfSecret: process.env.CSRF_SECRET || jwtSecret,
  frontendOrigins: parseOrigins(),
  /** Optional absolute base URL used to build upload links (e.g. https://api.example.com). */
  publicBaseUrl: process.env.PUBLIC_BASE_URL?.replace(/\/+$/, ""),
} as const;
