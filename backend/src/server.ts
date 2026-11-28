import type { Server } from "http";
import app from "./app";
import { connectDB, disconnectDB } from "./config/db";
import { env } from "./config/env";

const SHUTDOWN_TIMEOUT_MS = 10_000;

let server: Server | undefined;

async function startServer(): Promise<void> {
  await connectDB();

  server = app.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
  });
}

/** Stops accepting requests, lets in-flight ones finish, then closes the database. */
function shutdown(signal: string): void {
  console.log(`${signal} received. Shutting down...`);

  const forceExit = setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  const closeServer = new Promise<void>((resolve) => {
    if (server) server.close(() => resolve());
    else resolve();
  });

  closeServer
    .then(disconnectDB)
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("Error during shutdown:", error);
      process.exit(1);
    });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
});

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
