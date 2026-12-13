import { config } from "../config/env.config.js";
import logger from "../utils/logger.js";

export const notFound = (req, res) => {
  return res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "Route not found",
    },
  });
};

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  const candidateStatus = error.statusCode ?? error.status;
  const statusCode =
    Number.isInteger(candidateStatus) && candidateStatus >= 400 && candidateStatus <= 599
      ? candidateStatus
      : 500;

  if (statusCode >= 500) {
    logger.error(error);
  }

  const isKnownError = Boolean(error.code);
  const code = isKnownError ? error.code : "INTERNAL_ERROR";
  const message =
    statusCode === 500
      ? "Internal server error"
      : config.NODE_ENV === "production" && !error.code
        ? "Request failed"
        : error.message || "Request failed";

  return res.status(statusCode).json({
    success: false,
    error: {
      code: code || "INTERNAL_ERROR",
      message,
    },
  });
};

export default errorHandler;