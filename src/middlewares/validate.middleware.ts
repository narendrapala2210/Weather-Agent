import { Request, Response, NextFunction } from "express";

/**
 * Validates chat request body
 */
export const validateChatPayload = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { message } = req.body;

  if (!message || typeof message !== "string" || message.trim().length === 0) {
    res.status(400).json({
      success: false,
      error: {
        message: "Field 'message' is required and must be a non-empty string.",
        status: 400,
      },
    });
    return;
  }

  if (message.length > 2000) {
    res.status(400).json({
      success: false,
      error: {
        message: "Field 'message' exceeds maximum allowed length of 2000 characters.",
        status: 400,
      },
    });
    return;
  }

  next();
};
