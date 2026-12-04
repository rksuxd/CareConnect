// Slows down password guessing and repeated account creation. Limits are counted per visitor address.
const { rateLimit } = require("express-rate-limit");

function limiter({ windowMinutes, max, message, skipSuccessfulRequests = false }) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests,
    handler: (req, res) => res.status(429).json({ message }),
  });
}

// Wrong passwords only: a successful login does not count against the visitor
const loginLimiter = limiter({
  windowMinutes: 15,
  max: 10,
  skipSuccessfulRequests: true,
  message: "Too many failed log in attempts. Please wait 15 minutes and try again.",
});

const registerLimiter = limiter({
  windowMinutes: 60,
  max: 10,
  message: "Too many accounts created from this connection. Please try again later.",
});

// Every try needs the password, so guessing it here is slowed down too
const deleteAccountLimiter = limiter({
  windowMinutes: 15,
  max: 5,
  message: "Too many attempts. Please wait 15 minutes and try again.",
});

module.exports = {
  deleteAccountLimiter,
  loginLimiter,
  registerLimiter,
};