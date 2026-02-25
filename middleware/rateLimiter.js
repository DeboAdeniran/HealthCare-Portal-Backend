const rateLimit = require("express-rate-limit");

// Shared handler: logs the excess traffic but never blocks the request
const passThrough = (req, res, next, options) => {
  console.warn(
    `[RateLimit] IP ${req.ip} exceeded limit on ${req.path} ` +
      `(limit: ${options.max} / ${options.windowMs}ms)`,
  );
  next(); // allow the request to continue
};

// General API rate limiter
exports.rateLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: passThrough,
});

// Stricter rate limiter for authentication routes
exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  skipSuccessfulRequests: true,
  handler: passThrough,
});

// Rate limiter for file uploads
exports.uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  handler: passThrough,
});

// Rate limiter for sending messages
exports.messageLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  handler: passThrough,
});
