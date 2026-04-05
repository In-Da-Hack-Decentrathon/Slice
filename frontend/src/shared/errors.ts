import type { ApiError } from "./types";

export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 500
  ) {
    super(message);
    this.name = "AppError";
  }

  static fromApiError(error: ApiError): AppError {
    return new AppError(error.message, error.code, error.statusCode);
  }
}
