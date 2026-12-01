const express = require("express");
const db = require("../config/db");
const { authenticate, requireAdmin } = require("../middleware/auth");
const { HttpError, handleError } = require("../utils/httpError");
const { withTransaction } = require("../utils/tx");
const notify = require("../utils/notify");
const router = express.Router();

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const BLOCKS = ["Morning", "Afternoon", "Evening"];

// Keeps only known days and time blocks
function cleanAvailability(input) {
  const result = {};
  if (!input || typeof input !== "object") return result;
  for (const day of DAYS) {
    const blocks = Array.isArray(input[day]) ? input[day].filter((b) => BLOCKS.includes(b)) : [];
    if (blocks.length) result[day] = blocks;
  }
  return result;
}

function serialize(row) {
  if (!row) return null;
  let availability = {};
  try {
    availability = JSON.parse(row.availability);
  } catch {
    availability = {};
  }
  return { ...row, availability };
}

// POST /api/volunteers/apply
router.post("/apply", authenticate, async (req, res) => {
  try {
    const availability = cleanAvailability(req.body.availability);
    const phone = String(req.body.phone || "").trim().slice(0, 40);
    const motivation = String(req.body.motivation || "").trim();
    const skills = String(req.body.skills || "").trim().slice(0, 255) || null;
    const codeVersion = String(req.body.code_version || "1.0").slice(0, 20);

    if (phone.length < 7) throw new HttpError(400, "Please enter a contact number");
    if (!Object.keys(availability).length) throw new HttpError(400, "Select at least one day and time you are available");
    if (motivation.length < 10) throw new HttpError(400, "Please tell us a little about why you want to volunteer");
    if (req.body.agreed_code_of_conduct !== true) {
      throw new HttpError(400, "You must agree to the code of conduct to apply");
    }

    const [existing] = await db.execute("SELECT id, status FROM volunteer_applications WHERE user_id = ?", [req.user.id]);
    if (existing.length && existing[0].status !== "Rejected") {
      throw new HttpError(
        409,
        existing[0].status === "Approved" ? "You are already an approved volunteer" : "Your application is already under review"
      );
    }

    if (existing.length) {
      // A rejected applicant may re-apply
      await db.execute(
        `UPDATE volunteer_applications
         SET phone = ?, availability = ?, skills = ?, motivation = ?, agreed_code_of_conduct = 1, code_version = ?,
             agreed_at = NOW(), status = 'Pending', admin_note = NULL, reviewed_by = NULL, reviewed_at = NULL
         WHERE user_id = ?`,
        [phone, JSON.stringify(availability), skills, motivation, codeVersion, req.user.id]
      );
    } else {
      await db.execute(
        `INSERT INTO volunteer_applications
           (user_id, phone, availability, skills, motivation, agreed_code_of_conduct, code_version, agreed_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, NOW())`,
        [req.user.id, phone, JSON.stringify(availability), skills, motivation, codeVersion]
      );
    }
    notify.applicationSubmitted(req.user.id);
    res.status(201).json({ message: "Application submitted" });
  } catch (error) {
    handleError(res, error, "Unable to submit application");
  }
});

// GET /api/volunteers/me
router.get("/me", authenticate, async (req, res) => {
  try {
    const [rows] = await db.execute("SELECT * FROM volunteer_applications WHERE user_id = ?", [req.user.id]);
    res.json({ application: serialize(rows[0]) });
  } catch (error) {
    handleError(res, error, "Unable to retrieve your application");
  }
});

// GET /api/volunteers/applications?status= (admin)
router.get("/applications", authenticate, requireAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    let sql = `
      SELECT a.*, u.full_name, u.email
      FROM volunteer_applications a JOIN users u ON u.id = a.user_id
      WHERE 1 = 1
    `;
    const params = [];
    if (status) {
      sql += " AND a.status = ?";
      params.push(status);
    }
    sql += " ORDER BY FIELD(a.status, 'Pending', 'Approved', 'Rejected'), a.created_at DESC";
    const [rows] = await db.execute(sql, params);
    res.json(rows.map(serialize));
  } catch (error) {
    handleError(res, error, "Unable to retrieve applications");
  }
});

// PATCH /api/volunteers/applications/:id  { status: "Approved" | "Rejected", admin_note } (admin)
router.patch("/applications/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const adminNote = String(req.body.admin_note || "").trim().slice(0, 500) || null;
    if (!["Approved", "Rejected"].includes(status)) throw new HttpError(400, "Choose approve or reject");

    let applicantId = null;
    let previousStatus = null;
    let cancelledShifts = [];

    await withTransaction(async (conn) => {
      const [rows] = await conn.execute("SELECT * FROM volunteer_applications WHERE id = ? FOR UPDATE", [req.params.id]);
      if (!rows.length) throw new HttpError(404, "Application not found");
      if (rows[0].status === status) throw new HttpError(400, `Application is already ${status.toLowerCase()}`);
      applicantId = rows[0].user_id;
      previousStatus = rows[0].status;

      await conn.execute(
        "UPDATE volunteer_applications SET status = ?, admin_note = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?",
        [status, adminNote, req.user.id, rows[0].id]
      );

      if (status === "Rejected") {
        // Remember which shifts are released so the volunteer can be told
        [cancelledShifts] = await conn.execute(
          `SELECT s.title, s.shift_date FROM shift_signups ss JOIN shifts s ON s.id = ss.shift_id
           WHERE ss.user_id = ? AND ss.status = 'Signed Up' AND s.status = 'Scheduled' AND s.shift_date >= CURDATE()`,
          [rows[0].user_id]
        );
        // A volunteer who is no longer approved loses their upcoming signups
        await conn.execute(
          `UPDATE shift_signups SET status = 'Cancelled'
           WHERE user_id = ? AND status = 'Signed Up'
             AND shift_id IN (SELECT id FROM shifts WHERE status = 'Scheduled' AND shift_date >= CURDATE())`,
          [rows[0].user_id]
        );
      }
    });
    notify.applicationDecision(applicantId, status, adminNote, { previousStatus, cancelledShifts });
    res.json({ message: `Application ${status.toLowerCase()}` });
  } catch (error) {
    handleError(res, error, "Unable to update application");
  }
});

// GET /api/volunteers/active (admin: approved volunteers with their attendance record)
router.get("/active", authenticate, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT u.id, u.full_name, u.email, a.phone, a.skills, a.availability, a.reviewed_at,
             COALESCE(SUM(CASE WHEN ss.status = 'Attended' THEN ss.hours END), 0) AS total_hours,
             COALESCE(SUM(ss.status = 'Attended'), 0) AS shifts_attended,
             COALESCE(SUM(ss.status = 'No Show'), 0) AS no_shows
      FROM volunteer_applications a
      JOIN users u ON u.id = a.user_id
      LEFT JOIN shift_signups ss ON ss.user_id = u.id
      WHERE a.status = 'Approved'
      GROUP BY u.id, a.id
      ORDER BY u.full_name
    `);
    res.json(
      rows.map((row) => ({
        ...serialize(row),
        total_hours: Number(row.total_hours),
        shifts_attended: Number(row.shifts_attended),
        no_shows: Number(row.no_shows),
      }))
    );
  } catch (error) {
    handleError(res, error, "Unable to retrieve volunteers");
  }
});

module.exports = router;