// Slows down password guessing and email flooding. Limits are counted per visitor address,
// and the forgot password limit also counts per email so one inbox cannot be flooded.
const { rateLimit } = require("express-rate-limit");

function limiter({ windowMinutes, max, message, keyGenerator, skipSuccessfulRequests = false }) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests,
    ...(keyGenerator ? { keyGenerator } : {}),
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

const forgotLimiter = limiter({
  windowMinutes: 15,
  max: 5,
  message: "Too many reset requests. Please wait 15 minutes and try again.",
});

// One inbox can only be asked about 3 times an hour, whoever is asking
const forgotEmailLimiter = limiter({
  windowMinutes: 60,
  max: 3,
  keyGenerator: (req) => `email:${String(req.body?.email || "").trim().toLowerCase()}`,
  message: "A reset link was already requested for this email. Please check your inbox, or try again in an hour.",
});

const resetLimiter = limiter({
  windowMinutes: 15,
  max: 10,
  message: "Too many attempts. Please wait 15 minutes and try again.",
});

const verifyLimiter = limiter({
  windowMinutes: 15,
  max: 20,
  message: "Too many attempts. Please wait 15 minutes and try again.",
});

const resendLimiter = limiter({
  windowMinutes: 15,
  max: 5,
  message: "Too many requests. Please wait 15 minutes and try again.",
});

// One inbox can only be sent about 3 verification emails an hour, whoever is asking
const resendEmailLimiter = limiter({
  windowMinutes: 60,
  max: 3,
  keyGenerator: (req) => `email:${String(req.body?.email || "").trim().toLowerCase()}`,
  message: "A verification email was already sent to this address. Please check your inbox and spam folder, or try again in an hour.",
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
  forgotLimiter,
  forgotEmailLimiter,
  resetLimiter,
  verifyLimiter,
  resendLimiter,
  resendEmailLimiter,
};