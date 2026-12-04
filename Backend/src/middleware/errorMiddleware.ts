import { NextFunction, Request, Response } from "express";

export const errorMiddleware = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  console.error(err);

  const statusCode = err.statusCode || err.status || 500;

  let message = err.message || "Internal Server Error";

  // Upstream rate limit (e.g. the search API)
  if (statusCode === 429 || message.toLowerCase().includes("quota")) {
    message = "Upstream rate limit reached. Please try again later.";
  }

  // Mongo validation errors
  if (err.name === "ValidationError") {
    message = "Validation failed.";
  }

  // Classifier failures
  if (message.includes("unrecognized hypothesis")) {
    message = "Unable to classify the query. Please try again.";
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

