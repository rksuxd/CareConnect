const jwt = require("jsonwebtoken");

function readUser(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

// Requires a valid login
function authenticate(req, res, next) {
  const user = readUser(req);
  if (!user) return res.status(401).json({ message: "Please log in to continue" });
  req.user = user;
  next();
}

// Attaches the user when logged in but lets anonymous visitors through
function optionalAuth(req, res, next) {
  req.user = readUser(req);
  next();
}

// Use after authenticate
function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "Administrator access required" });
  }
  next();
}

module.exports = { authenticate, optionalAuth, requireAdmin };
