import { Request, Response, NextFunction } from "express";

export interface AppError extends Error {
  statusCode?: number;
  details?: unknown;
}

/**
 * 404 Not Found Middleware
 */
export const notFoundHandler = (req: Request, res: Response, _next: NextFunction): void => {
  res.status(404).json({
    success: false,
    error: {
      message: `Endpoint '${req.method} ${req.originalUrl}' not found.`,
      status: 404,
    },
  });
};

/**
 * Global Error Handler Middleware
 */
export const errorHandler = (
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  if (statusCode >= 500) {
    console.error(`[Error 500]`, err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      status: statusCode,
      details: err.details ?? undefined,
    },
  });
};
