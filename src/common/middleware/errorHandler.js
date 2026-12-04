const ApiError = require("../utils/apiError");
const { ZodError } = require("zod");

function notFoundHandler(_req, _res, next) {
  const err = new Error("Route not found");
  err.statusCode = 404;
  next(err);
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: err.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: Object.values(err.errors).map((value) => ({
        path: value.path,
        message: value.message,
      })),
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid identifier",
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Duplicate field value",
      errors: err.keyValue,
    });
  }

  if (
    err.name === "MongooseError" ||
    err.name === "MongoNetworkError" ||
    (typeof err.message === "string" && err.message.includes("buffering timed out"))
  ) {
    return res.status(503).json({
      success: false,
      message: "Service temporarily unavailable (database offline)",
    });
  }

  const statusCode = err.statusCode || 500;
  const isOperational = err instanceof ApiError;
  const message =
    statusCode >= 500 && !isOperational
      ? "Internal server error"
      : err.message || "Request failed";

  return res.status(statusCode).json({
    success: false,
    message,
    details: statusCode >= 500 ? null : err.details || null,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
