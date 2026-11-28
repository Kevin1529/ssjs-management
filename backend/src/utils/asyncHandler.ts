import type { NextFunction, Request, RequestHandler, Response } from "express";
import { AppError } from "./AppError";

/**
 * Wraps an async controller so rejected promises reach the error middleware.
 * Unexpected errors become a 500 with `fallbackMessage`; the real error is
 * logged by the error handler and never sent to the client.
 */
export function asyncHandler<Req extends Request = Request>(
  handler: (req: Req, res: Response, next: NextFunction) => Promise<unknown>,
  fallbackMessage = "Unexpected server error",
): RequestHandler {
  return (req, res, next) => {
    handler(req as Req, res, next).catch((error: unknown) => {
      next(
        error instanceof AppError
          ? error
          : new AppError(500, fallbackMessage, undefined, error),
      );
    });
  };
}
