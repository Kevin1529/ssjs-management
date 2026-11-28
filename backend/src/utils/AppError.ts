/**
 * An error that is safe to show to API clients.
 * `extra` is merged into the JSON body (e.g. `attemptsRemaining`, `code`).
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly extra?: Record<string, unknown>;
  /** The underlying error for 5xx responses; logged, never sent to clients. */
  readonly originalError?: unknown;

  constructor(
    statusCode: number,
    message: string,
    extra?: Record<string, unknown>,
    originalError?: unknown,
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.extra = extra;
    this.originalError = originalError;
  }

  static badRequest(message: string, extra?: Record<string, unknown>) {
    return new AppError(400, message, extra);
  }

  static unauthorized(message: string) {
    return new AppError(401, message);
  }

  static forbidden(message: string, extra?: Record<string, unknown>) {
    return new AppError(403, message, extra);
  }

  static notFound(message: string) {
    return new AppError(404, message);
  }

  static conflict(message: string) {
    return new AppError(409, message);
  }

  static tooManyRequests(message: string) {
    return new AppError(429, message);
  }
}
