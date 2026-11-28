import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { corsOptions } from "./config/cors";
import { env } from "./config/env";
import { UPLOAD_DIR } from "./config/paths";
import csrfMiddleware from "./middleware/csrf.middleware";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
import apiRoutes from "./routes";

const app = express();

if (env.isProduction) {
  app.set("trust proxy", 1);
}

// Middleware MUST come before routes
app.use(helmet());
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Enforce CSRF validation on all state-changing API requests.
app.use(csrfMiddleware);

// Uploaded files are displayed by the frontend on a different origin.
app.use(
  "/uploads",
  (_req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  },
  express.static(UPLOAD_DIR),
);

app.use("/api", apiRoutes);

// Must be last: unknown routes, then all errors, as JSON.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
