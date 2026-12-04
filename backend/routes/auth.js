const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { deleteAccountLimiter, loginLimiter, registerLimiter } = require("../middleware/rateLimit");
const { withTransaction } = require("../utils/tx");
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
      "INSERT INTO users (full_name, email, password_hash, phone, email_verified_at) VALUES (?, ?, ?, ?, NOW())",
      [full_name, email, password_hash, phone]
    );

    const user = { id: result.insertId, full_name, email, role: "member", phone };
    res.status(201).json({
      token: signToken(user),
      user: publicUser(user),
      message: "Account created.",
    });
  } catch (error) {
    handleError(res, error, "Unable to create account");
  }
});

// POST /api/auth/login
router.post("/login", loginLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    const [rows] = await db.execute("SELECT * FROM users WHERE email = ? AND deleted_at IS NULL", [email]);
    const user = rows[0];
    const valid = user && (await bcrypt.compare(password, user.password_hash));
    if (!valid) throw new HttpError(401, "Invalid email or password");

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    handleError(res, error, "Unable to log in");
  }
});

// POST /api/auth/delete-account
// Removes the person's details but keeps the charity's records (pledges, stock movements and
// volunteer hours) so the books still add up. Those records then show "Deleted user".
router.post("/delete-account", authenticate, deleteAccountLimiter, async (req, res) => {
  try {
    const password = String(req.body.password || "");
    await withTransaction(async (conn) => {
      const [rows] = await conn.execute("SELECT * FROM users WHERE id = ? AND deleted_at IS NULL FOR UPDATE", [req.user.id]);
      const user = rows[0];
      if (!user) throw new HttpError(401, "This account no longer exists. Please log in again.");
      if (user.role === "admin") {
        throw new HttpError(403, "Administrator accounts cannot be deleted here. Ask another administrator to change your role first.");
      }
      if (!password || !(await bcrypt.compare(password, user.password_hash))) {
        throw new HttpError(401, "That password is not correct");
      }

      // Pledges that are still open are cancelled, so nobody expects the items
      const [open] = await conn.execute("SELECT id FROM pledges WHERE user_id = ? AND status IN ('Pending', 'Approved') FOR UPDATE", [user.id]);
      for (const pledge of open) {
        await conn.execute("UPDATE pledges SET status = 'Cancelled' WHERE id = ?", [pledge.id]);
        await conn.execute(
          "INSERT INTO pledge_events (pledge_id, status, note, actor_id) VALUES (?, 'Cancelled', 'Account deleted by donor', ?)",
          [pledge.id, user.id]
        );
      }
      // Shifts that have not happened yet get the spot back
      await conn.execute(
        `UPDATE shift_signups ss JOIN shifts s ON s.id = ss.shift_id
         SET ss.status = 'Cancelled'
         WHERE ss.user_id = ? AND ss.status = 'Signed Up' AND s.status = 'Scheduled'`,
        [user.id]
      );
      // Personal details that are no longer needed
      await conn.execute("UPDATE pledges SET pickup_address = NULL, notes = NULL WHERE user_id = ?", [user.id]);
      await conn.execute("DELETE FROM volunteer_applications WHERE user_id = ?", [user.id]);

      const anonymizedEmail = `deleted-${user.id}@deleted.invalid`;
      const unusablePassword = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
      await conn.execute(
        `UPDATE users
         SET full_name = 'Deleted user', email = ?, phone = NULL, password_hash = ?, deleted_at = NOW()
         WHERE id = ?`,
        [anonymizedEmail, unusablePassword, user.id]
      );
    });

    res.json({ message: "Your account was deleted." });
  } catch (error) {
    handleError(res, error, "Unable to delete the account");
  }
});

// GET /api/auth/me
router.get("/me", authenticate, async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, full_name, email, role, phone FROM users WHERE id = ? AND deleted_at IS NULL",
      [req.user.id]
    );
    if (!rows.length) throw new HttpError(401, "Account no longer exists");
    res.json({ user: rows[0] });
  } catch (error) {
    handleError(res, error, "Unable to load account");
  }
});

// PATCH /api/auth/me
router.patch("/me", authenticate, async (req, res) => {
  try {
    const full_name = String(req.body.full_name || "").trim();
    const phone = String(req.body.phone || "").trim().slice(0, 40) || null;
    if (full_name.length < 2) throw new HttpError(400, "Please enter your full name");

    await db.execute(
      "UPDATE users SET full_name = ?, phone = ? WHERE id = ? AND deleted_at IS NULL",
      [full_name.slice(0, 120), phone, req.user.id]
    );
    const [rows] = await db.execute(
      "SELECT id, full_name, email, role, phone FROM users WHERE id = ? AND deleted_at IS NULL",
      [req.user.id]
    );
    if (!rows.length) throw new HttpError(401, "Account no longer exists");
    res.json({ user: rows[0], message: "Profile updated." });
  } catch (error) {
    handleError(res, error, "Unable to update profile");
  }
});

// POST /api/auth/change-password
router.post("/change-password", authenticate, async (req, res) => {
  try {
    const currentPassword = String(req.body.current_password || "");
    const newPassword = String(req.body.new_password || "");
    if (!currentPassword) throw new HttpError(400, "Please enter your current password");
    if (newPassword.length < 8) throw new HttpError(400, "New password must be at least 8 characters");

    const [rows] = await db.execute("SELECT * FROM users WHERE id = ? AND deleted_at IS NULL", [req.user.id]);
    const user = rows[0];
    if (!user) throw new HttpError(401, "Account no longer exists");
    if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
      throw new HttpError(401, "Current password is not correct");
    }

    const password_hash = await bcrypt.hash(newPassword, 10);
    await db.execute("UPDATE users SET password_hash = ? WHERE id = ?", [password_hash, user.id]);
    res.json({ message: "Your password was changed." });
  } catch (error) {
    handleError(res, error, "Unable to change password");
  }
});

module.exports = router;