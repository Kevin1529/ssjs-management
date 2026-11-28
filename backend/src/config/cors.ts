import type { CorsOptions } from "cors";
import { env } from "./env";
import { AppError } from "../utils/AppError";

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Requests without Origin (e.g. server-to-server health checks) are allowed.
    if (!origin || env.frontendOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(AppError.forbidden("Origin is not allowed by CORS"));
  },
  credentials: true,
};
