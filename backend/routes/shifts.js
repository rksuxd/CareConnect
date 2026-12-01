const express = require("express");
const db = require("../config/db");
const { authenticate, optionalAuth, requireAdmin } = require("../middleware/auth");
const { HttpError, handleError } = require("../utils/httpError");
const { withTransaction } = require("../utils/tx");
const { isDateString, isTimeString } = require("../utils/dates");
const notify = require("../utils/notify");
const router = express.Router();

const FILLED = `(SELECT COUNT(*) FROM shift_signups ss WHERE ss.shift_id = s.id AND ss.status IN ('Signed Up','Attended'))`;

function parseShift(body) {
  const title = String(body.title || "").trim();
  const location = String(body.location || "").trim();
  const capacity = Number(body.capacity);
  if (!title) throw new HttpError(400, "Shift title is required");
  if (!location) throw new HttpError(400, "Location is required");
  if (!isDateString(body.shift_date)) throw new HttpError(400, "A valid date is required");
  if (!isTimeString(body.start_time) || !isTimeString(body.end_time)) throw new HttpError(400, "Start and end times are required");
  if (body.end_time.slice(0, 5) <= body.start_time.slice(0, 5)) throw new HttpError(400, "End time must be after the start time");
  if (!Number.isInteger(capacity) || capacity < 1) throw new HttpError(400, "Capacity must be at least 1");
  return {
    title,
    location,
    capacity,
    description: String(body.description || "").trim() || null,
    drive_id: body.drive_id ? Number(body.drive_id) : null,
    shift_date: body.shift_date,
    start_time: body.start_time.slice(0, 5),
    end_time: body.end_time.slice(0, 5),
  };
}

// GET /api/shifts  (upcoming scheduled shifts; includes my signup status when logged in)
router.get("/", optionalAuth, async (req, res) => {
  try {
    const [shifts] = await db.execute(
      `SELECT s.*, d.title AS drive_title, ${FILLED} AS filled,
              (SELECT ss.status FROM shift_signups ss WHERE ss.shift_id = s.id AND ss.user_id = ?) AS my_status
       FROM shifts s LEFT JOIN donation_drives d ON d.id = s.drive_id
       WHERE s.status = 'Scheduled' AND s.shift_date >= CURDATE()
       ORDER BY s.shift_date, s.start_time`,
      [req.user?.id ?? 0]
    );
    res.json(shifts);
  } catch (error) {
    handleError(res, error, "Unable to retrieve shifts");
  }
});

// GET /api/shifts/mine
router.get("/mine", authenticate, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT ss.id AS signup_id, ss.status AS signup_status, ss.hours, ss.checked_in_at,
              s.id AS shift_id, s.title, s.location, s.shift_date, s.start_time, s.end_time, s.status AS shift_status
       FROM shift_signups ss JOIN shifts s ON s.id = ss.shift_id
       WHERE ss.user_id = ?
       ORDER BY s.shift_date DESC, s.start_time DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (error) {
    handleError(res, error, "Unable to retrieve your shifts");
  }
});

// GET /api/shifts/admin/all (admin)
router.get("/admin/all", authenticate, requireAdmin, async (req, res) => {
  try {
    const [shifts] = await db.execute(
      `SELECT s.*, d.title AS drive_title, ${FILLED} AS filled,
              (SELECT COUNT(*) FROM shift_signups ss WHERE ss.shift_id = s.id AND ss.status = 'Attended') AS attended
       FROM shifts s LEFT JOIN donation_drives d ON d.id = s.drive_id
       ORDER BY s.shift_date, s.start_time`
    );
    res.json(shifts);
  } catch (error) {
    handleError(res, error, "Unable to retrieve shifts");
  }
});

// PATCH /api/shifts/signups/:signupId  { status: "Attended" | "No Show" | "Signed Up", hours } (admin)
router.patch("/signups/:signupId", authenticate, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Attended", "No Show", "Signed Up"].includes(status)) throw new HttpError(400, "Invalid attendance status");

    const [rows] = await db.execute(
      `SELECT ss.id, ss.status, s.status AS shift_status, s.shift_date > CURDATE() AS is_future,
              ROUND(TIME_TO_SEC(TIMEDIFF(s.end_time, s.start_time)) / 3600, 2) AS default_hours
       FROM shift_signups ss JOIN shifts s ON s.id = ss.shift_id WHERE ss.id = ?`,
      [req.params.signupId]
    );
    if (!rows.length) throw new HttpError(404, "Signup not found");
    const signup = rows[0];
    if (signup.status === "Cancelled" || signup.shift_status === "Cancelled") {
      throw new HttpError(400, "This signup was cancelled");
    }
    if (status !== "Signed Up" && signup.is_future) {
      throw new HttpError(400, "Attendance cannot be recorded before the shift date");
    }

    if (status === "Attended") {
      const hours = req.body.hours === undefined || req.body.hours === "" ? Number(signup.default_hours) : Number(req.body.hours);
      if (!(hours > 0 && hours <= 24)) throw new HttpError(400, "Hours must be between 0 and 24");
      await db.execute(
        "UPDATE shift_signups SET status = 'Attended', hours = ?, checked_in_at = COALESCE(checked_in_at, NOW()) WHERE id = ?",
        [hours, signup.id]
      );
    } else {
      await db.execute("UPDATE shift_signups SET status = ?, hours = NULL, checked_in_at = NULL WHERE id = ?", [
        status, signup.id,
      ]);
    }
    res.json({ message: "Attendance updated" });
  } catch (error) {
    handleError(res, error, "Unable to update attendance");
  }
});

// POST /api/shifts (admin)
router.post("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const s = parseShift(req.body);
    const [result] = await db.execute(
      `INSERT INTO shifts (drive_id, title, description, location, shift_date, start_time, end_time, capacity)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [s.drive_id, s.title, s.description, s.location, s.shift_date, s.start_time, s.end_time, s.capacity]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    handleError(res, error, "Unable to create shift");
  }
});

// PUT /api/shifts/:id (admin)
router.put("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const s = parseShift(req.body);
    let notifyIds = [];
    await withTransaction(async (conn) => {
      const [rows] = await conn.execute(`SELECT s.*, ${FILLED} AS filled FROM shifts s WHERE s.id = ? FOR UPDATE`, [req.params.id]);
      if (!rows.length) throw new HttpError(404, "Shift not found");
      if (rows[0].status !== "Scheduled") throw new HttpError(400, "Only scheduled shifts can be edited");
      if (s.capacity < rows[0].filled) {
        throw new HttpError(400, `${rows[0].filled} volunteers are already signed up, so capacity cannot be lower`);
      }
      await conn.execute(
        `UPDATE shifts SET drive_id = ?, title = ?, description = ?, location = ?, shift_date = ?,
                start_time = ?, end_time = ?, capacity = ? WHERE id = ?`,
        [s.drive_id, s.title, s.description, s.location, s.shift_date, s.start_time, s.end_time, s.capacity, req.params.id]
      );

      // Tell signed-up volunteers when the date, time or place changed
      const old = rows[0];
      const dateChanged = String(old.shift_date).slice(0, 10) !== s.shift_date;
      const changed =
        dateChanged ||
        String(old.start_time).slice(0, 5) !== s.start_time ||
        String(old.end_time).slice(0, 5) !== s.end_time ||
        old.location !== s.location;
      if (changed) {
        if (dateChanged) await conn.execute("UPDATE shift_signups SET reminder_sent_at = NULL WHERE shift_id = ?", [req.params.id]);
        const [signed] = await conn.execute("SELECT user_id FROM shift_signups WHERE shift_id = ? AND status = 'Signed Up'", [req.params.id]);
        notifyIds = signed.map((row) => row.user_id);
      }
    });
    if (notifyIds.length) notify.shiftUpdated(req.params.id, notifyIds);
    res.json({ message: "Shift updated" });
  } catch (error) {
    handleError(res, error, "Unable to update shift");
  }
});

// PATCH /api/shifts/:id/status  { status: "Completed" | "Cancelled" } (admin)
router.patch("/:id/status", authenticate, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Completed", "Cancelled"].includes(status)) throw new HttpError(400, "Invalid shift status");

    let cancelledUserIds = [];
    await withTransaction(async (conn) => {
      const [rows] = await conn.execute(
        "SELECT status, shift_date > CURDATE() AS is_future FROM shifts WHERE id = ? FOR UPDATE",
        [req.params.id]
      );
      if (!rows.length) throw new HttpError(404, "Shift not found");
      if (rows[0].status !== "Scheduled") throw new HttpError(400, `This shift is already ${rows[0].status.toLowerCase()}`);

      if (status === "Completed") {
        if (rows[0].is_future) throw new HttpError(400, "A future shift cannot be completed yet");
        // Anyone not marked present is recorded as a no-show so every signup is accounted for
        await conn.execute("UPDATE shift_signups SET status = 'No Show' WHERE shift_id = ? AND status = 'Signed Up'", [req.params.id]);
      } else {
        const [signed] = await conn.execute("SELECT user_id FROM shift_signups WHERE shift_id = ? AND status = 'Signed Up'", [req.params.id]);
        cancelledUserIds = signed.map((row) => row.user_id);
        await conn.execute("UPDATE shift_signups SET status = 'Cancelled' WHERE shift_id = ? AND status = 'Signed Up'", [req.params.id]);
      }
      await conn.execute("UPDATE shifts SET status = ? WHERE id = ?", [status, req.params.id]);
    });
    if (cancelledUserIds.length) notify.shiftCancelled(req.params.id, cancelledUserIds);
    res.json({ message: `Shift ${status.toLowerCase()}` });
  } catch (error) {
    handleError(res, error, "Unable to update shift");
  }
});

// GET /api/shifts/:id/roster (admin)
router.get("/:id/roster", authenticate, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT ss.id, ss.status, ss.hours, ss.checked_in_at, u.full_name, u.email
       FROM shift_signups ss JOIN users u ON u.id = ss.user_id
       WHERE ss.shift_id = ?
       ORDER BY FIELD(ss.status, 'Signed Up', 'Attended', 'No Show', 'Cancelled'), u.full_name`,
      [req.params.id]
    );
    res.json(rows);
  } catch (error) {
    handleError(res, error, "Unable to retrieve roster");
  }
});

// POST /api/shifts/:id/signup (approved volunteers only)
router.post("/:id/signup", authenticate, async (req, res) => {
  try {
    await withTransaction(async (conn) => {
      const [apps] = await conn.execute("SELECT status FROM volunteer_applications WHERE user_id = ?", [req.user.id]);
      if (!apps.length || apps[0].status !== "Approved") {
        throw new HttpError(403, "Only approved volunteers can sign up for shifts");
      }

      const [shifts] = await conn.execute(
        "SELECT *, shift_date < CURDATE() AS is_past FROM shifts WHERE id = ? FOR UPDATE",
        [req.params.id]
      );
      if (!shifts.length) throw new HttpError(404, "Shift not found");
      const shift = shifts[0];
      if (shift.status !== "Scheduled" || shift.is_past) throw new HttpError(400, "This shift is not open for signup");

      const [existing] = await conn.execute("SELECT id, status FROM shift_signups WHERE shift_id = ? AND user_id = ?", [
        shift.id, req.user.id,
      ]);
      if (existing.length && existing[0].status !== "Cancelled") {
        throw new HttpError(409, "You are already signed up for this shift");
      }

      const [[{ filled }]] = await conn.execute(
        "SELECT COUNT(*) AS filled FROM shift_signups WHERE shift_id = ? AND status IN ('Signed Up','Attended')",
        [shift.id]
      );
      if (filled >= shift.capacity) throw new HttpError(400, "This shift is full");

      if (existing.length) {
        await conn.execute("UPDATE shift_signups SET status = 'Signed Up', hours = NULL, checked_in_at = NULL, reminder_sent_at = NULL WHERE id = ?", [existing[0].id]);
      } else {
        await conn.execute("INSERT INTO shift_signups (shift_id, user_id) VALUES (?, ?)", [shift.id, req.user.id]);
      }
    });
    notify.shiftSignup(req.params.id, req.user.id);
    res.status(201).json({ message: "You are signed up" });
  } catch (error) {
    handleError(res, error, "Unable to sign up for shift");
  }
});

// DELETE /api/shifts/:id/signup (volunteer cancels their own upcoming signup)
router.delete("/:id/signup", authenticate, async (req, res) => {
  try {
    const [result] = await db.execute(
      `UPDATE shift_signups ss JOIN shifts s ON s.id = ss.shift_id
       SET ss.status = 'Cancelled'
       WHERE ss.shift_id = ? AND ss.user_id = ? AND ss.status = 'Signed Up' AND s.shift_date >= CURDATE()`,
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows) throw new HttpError(400, "There is no active signup to cancel");
    notify.signupCancelled(req.params.id, req.user.id);
    res.json({ message: "Signup cancelled" });
  } catch (error) {
    handleError(res, error, "Unable to cancel signup");
  }
});

module.exports = router;