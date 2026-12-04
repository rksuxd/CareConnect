const jwt = require("jsonwebtoken");
const db = require("../config/db");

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

// A login token stays valid for days, so check that the account still exists and was not deleted
async function accountIsActive(userId) {
  const [rows] = await db.execute("SELECT id FROM users WHERE id = ? AND deleted_at IS NULL", [userId]);
  return rows.length > 0;
}

// Requires a valid login
async function authenticate(req, res, next) {
  const user = readUser(req);
  if (!user) return res.status(401).json({ message: "Please log in to continue" });
  try {
    if (!(await accountIsActive(user.id))) {
      return res.status(401).json({ message: "This account no longer exists. Please log in again." });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong" });
  }
  req.user = user;
  next();
}

// Attaches the user when logged in but lets anonymous visitors through
async function optionalAuth(req, res, next) {
  const user = readUser(req);
  try {
    req.user = user && (await accountIsActive(user.id)) ? user : null;
  } catch (error) {
    console.error(error);
    req.user = null;
  }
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