const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { HttpError, handleError } = require("../utils/httpError");
const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role, name: user.full_name }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

function publicUser(user) {
  return { id: user.id, full_name: user.full_name, email: user.email, role: user.role, phone: user.phone };
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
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
router.post("/login", async (req, res) => {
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
