const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/db");
const { authenticate } = require("../middleware/auth");
const {
  deleteAccountLimiter,
  loginLimiter,
  registerLimiter,
  forgotLimiter,
  forgotEmailLimiter,
  resetLimiter,
  verifyLimiter,
  resendLimiter,
  resendEmailLimiter,
} = require("../middleware/rateLimit");
const { withTransaction } = require("../utils/tx");
const notify = require("../utils/notify");
const { HttpError, handleError } = require("../utils/httpError");
const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_MINUTES = 60;
const VERIFY_HOURS = 24;
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// Makes a fresh verification link for the user. Only the newest link works.
async function createVerification(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  await db.execute("UPDATE email_verifications SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL", [userId]);
  await db.execute(
    "INSERT INTO email_verifications (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? HOUR))",
    [userId, hashToken(token), VERIFY_HOURS]
  );
  return token;
}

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

    // The account cannot log in until the email address is confirmed
    const token = await createVerification(result.insertId);
    notify.verifyEmail(result.insertId, token, VERIFY_HOURS);

    res.status(201).json({
      email,
      message: "Account created. We sent a link to your email. Open it to confirm your address, then log in.",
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

    const [rows] = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
    const user = rows[0];
    const valid = user && (await bcrypt.compare(password, user.password_hash));
    if (!valid) throw new HttpError(401, "Invalid email or password");

    // Only someone who knows the password is told the account is waiting for verification.
    // (null means not verified yet. A missing column means the upgrade has not run, so let people in.)
    if (user.email_verified_at === null) {
      throw new HttpError(
        403,
        "Please confirm your email address before logging in. Open the link we sent you, or ask for a new one.",
        "EMAIL_NOT_VERIFIED"
      );
    }

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    handleError(res, error, "Unable to log in");
  }
});

// POST /api/auth/verify-email
router.post("/verify-email", verifyLimiter, async (req, res) => {
  try {
    const token = String(req.body.token || "");
    if (!token) throw new HttpError(400, "This confirmation link is not valid");

    const [rows] = await db.execute(
      `SELECT v.id, v.user_id, v.used_at, (v.expires_at > NOW()) AS still_valid, u.email_verified_at
       FROM email_verifications v JOIN users u ON u.id = v.user_id WHERE v.token_hash = ?`,
      [hashToken(token)]
    );
    const row = rows[0];
    if (!row) throw new HttpError(400, "This confirmation link is not valid. Please request a new one.");

    // Opening the same link twice (or a browser loading it twice) is fine
    if (row.email_verified_at) return res.json({ message: "Your email address is confirmed. You can log in now." });

    if (row.used_at || !row.still_valid) {
      throw new HttpError(400, "This confirmation link has expired or was replaced. Please request a new one.");
    }

    await withTransaction(async (conn) => {
      await conn.execute("UPDATE users SET email_verified_at = NOW() WHERE id = ? AND email_verified_at IS NULL", [row.user_id]);
      await conn.execute("UPDATE email_verifications SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL", [row.user_id]);
    });

    res.json({ message: "Your email address is confirmed. You can log in now." });
  } catch (error) {
    handleError(res, error, "Unable to confirm the email address");
  }
});

// POST /api/auth/resend-verification
// Always answers the same way, so nobody can use it to find out which emails have accounts
router.post("/resend-verification", resendLimiter, resendEmailLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new HttpError(400, "Please enter a valid email address");

    const [rows] = await db.execute("SELECT id, email_verified_at FROM users WHERE email = ?", [email]);
    if (rows.length && rows[0].email_verified_at === null) {
      const token = await createVerification(rows[0].id);
      notify.verifyEmail(rows[0].id, token, VERIFY_HOURS);
    }

    res.json({ message: "If this account is waiting for confirmation, we sent a new link to the email address." });
  } catch (error) {
    handleError(res, error, "Unable to send the confirmation link");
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

      // Receiving the reset email also proves the address belongs to this person
      await conn.execute(
        "UPDATE users SET password_hash = ?, email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = ?",
        [password_hash, rows[0].user_id]
      );
      await conn.execute("UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL", [rows[0].user_id]);
      return rows[0].user_id;
    });

    notify.passwordChanged(userId);
    res.json({ message: "Your password was changed. You can log in now." });
  } catch (error) {
    handleError(res, error, "Unable to reset the password");
  }
});

// POST /api/auth/delete-account
// Removes the person's details but keeps the charity's records (pledges, stock movements and
// volunteer hours) so the books still add up. Those records then show "Deleted user".
router.post("/delete-account", authenticate, deleteAccountLimiter, async (req, res) => {
  try {
    const password = String(req.body.password || "");
    const result = await withTransaction(async (conn) => {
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
      await conn.execute("DELETE FROM password_resets WHERE user_id = ?", [user.id]);
      await conn.execute("DELETE FROM email_verifications WHERE user_id = ?", [user.id]);

      const original = { email: user.email, name: user.full_name };
      const anonymizedEmail = `deleted-${user.id}@deleted.invalid`;
      const unusablePassword = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
      await conn.execute(
        `UPDATE users
         SET full_name = 'Deleted user', email = ?, phone = NULL, password_hash = ?, deleted_at = NOW()
         WHERE id = ?`,
        [anonymizedEmail, unusablePassword, user.id]
      );
      return { ...original, anonymizedEmail };
    });

    notify.accountDeleted(result.email, result.name, result.anonymizedEmail);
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
    notify.passwordChanged(user.id);
    res.json({ message: "Your password was changed." });
  } catch (error) {
    handleError(res, error, "Unable to change password");
  }
});

module.exports = router;