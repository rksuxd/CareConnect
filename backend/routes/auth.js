const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { loginLimiter, registerLimiter, forgotLimiter, forgotEmailLimiter, resetLimiter } = require("../middleware/rateLimit");
const { withTransaction } = require("../utils/tx");
const notify = require("../utils/notify");
const { HttpError, handleError } = require("../utils/httpError");
const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_MINUTES = 60;
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role, name: user.full_name }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

function publicUser(user) {
  return { id: user.id, full_name: user.full_name, email: user.email, role: user.role, phone: user.phone };
}

// POST /api/auth/register
router.post("/register", registerLimiter, async (req, res) => {
  try {
    const full_name = String(req.body.full_name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const phone = String(req.body.phone || "").trim() || null;

    if (full_name.length < 2) throw new HttpError(400, "Please enter your full name");
    if (!EMAIL_RE.test(email)) throw new HttpError(400, "Please enter a valid email address");
    if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters");

    const [existing] = await db.execute("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length) throw new HttpError(409, "An account with this email already exists");

    const password_hash = await bcrypt.hash(password, 10);
    const [result] = await db.execute(
      "INSERT INTO users (full_name, email, password_hash, phone) VALUES (?, ?, ?, ?)",
      [full_name, email, password_hash, phone]
    );

    const user = { id: result.insertId, full_name, email, role: "member", phone };
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    handleError(res, error, "Unable to create account");
  }
});

// POST /api/auth/login
router.post("/login", loginLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    const [rows] = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
    const user = rows[0];
    const valid = user && (await bcrypt.compare(password, user.password_hash));
    if (!valid) throw new HttpError(401, "Invalid email or password");

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    handleError(res, error, "Unable to log in");
  }
});

// POST /api/auth/forgot-password
// Always answers the same way, so nobody can use it to find out which emails have accounts
router.post("/forgot-password", forgotLimiter, forgotEmailLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new HttpError(400, "Please enter a valid email address");

    const [rows] = await db.execute("SELECT id FROM users WHERE email = ?", [email]);
    if (rows.length) {
      const userId = rows[0].id;
      const token = crypto.randomBytes(32).toString("hex");
      // Only the newest link works
      await db.execute("UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL", [userId]);
      await db.execute(
        "INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))",
        [userId, hashToken(token), RESET_MINUTES]
      );
      notify.passwordReset(userId, token, RESET_MINUTES);
    }

    res.json({ message: "If an account exists for that email, we sent a link to reset the password." });
  } catch (error) {
    handleError(res, error, "Unable to send the reset link");
  }
});

// POST /api/auth/reset-password
router.post("/reset-password", resetLimiter, async (req, res) => {
  try {
    const token = String(req.body.token || "");
    const password = String(req.body.password || "");
    if (!token) throw new HttpError(400, "This reset link is not valid");
    if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters");

    const password_hash = await bcrypt.hash(password, 10);
    const userId = await withTransaction(async (conn) => {
      const [rows] = await conn.execute(
        `SELECT id, user_id FROM password_resets
         WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() FOR UPDATE`,
        [hashToken(token)]
      );
      if (!rows.length) throw new HttpError(400, "This reset link is invalid or has expired. Please request a new one.");

      await conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", [password_hash, rows[0].user_id]);
      await conn.execute("UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL", [rows[0].user_id]);
      return rows[0].user_id;
    });

    notify.passwordChanged(userId);
    res.json({ message: "Your password was changed. You can log in now." });
  } catch (error) {
    handleError(res, error, "Unable to reset the password");
  }
});

// GET /api/auth/me
router.get("/me", authenticate, async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, full_name, email, role, phone FROM users WHERE id = ?",
      [req.user.id]
    );
    if (!rows.length) throw new HttpError(401, "Account no longer exists");
    res.json({ user: rows[0] });
  } catch (error) {
    handleError(res, error, "Unable to load account");
  }
});

module.exports = router;