const express = require("express");
const db = require("../config/db");
const { authenticate, requireAdmin } = require("../middleware/auth");
const { HttpError, handleError } = require("../utils/httpError");
const { isDateString } = require("../utils/dates");
const router = express.Router();

function parseDrive(body) {
  const title = String(body.title || "").trim();
  if (!title) throw new HttpError(400, "Drive title is required");
  if (!isDateString(body.start_date) || !isDateString(body.end_date)) {
    throw new HttpError(400, "Start and end dates are required");
  }
  if (body.end_date < body.start_date) throw new HttpError(400, "End date cannot be before the start date");
  return {
    title,
    description: String(body.description || "").trim() || null,
    start_date: body.start_date,
    end_date: body.end_date,
    status: ["Planned", "Active", "Closed"].includes(body.status) ? body.status : "Planned",
  };
}

// GET /api/drives
router.get("/", async (req, res) => {
  try {
    const [drives] = await db.execute(`
      SELECT d.*, (SELECT COUNT(*) FROM needs n WHERE n.drive_id = d.id AND n.is_active = 1) AS need_count
      FROM donation_drives d
      ORDER BY FIELD(d.status, 'Active', 'Planned', 'Closed'), d.start_date DESC
    `);
    res.json(drives);
  } catch (error) {
    handleError(res, error, "Unable to retrieve donation drives");
  }
});

// POST /api/drives (admin)
router.post("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const d = parseDrive(req.body);
    const [result] = await db.execute(
      "INSERT INTO donation_drives (title, description, start_date, end_date, status) VALUES (?, ?, ?, ?, ?)",
      [d.title, d.description, d.start_date, d.end_date, d.status]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    handleError(res, error, "Unable to create donation drive");
  }
});

// PUT /api/drives/:id (admin)
router.put("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const d = parseDrive(req.body);
    const [result] = await db.execute(
      "UPDATE donation_drives SET title = ?, description = ?, start_date = ?, end_date = ?, status = ? WHERE id = ?",
      [d.title, d.description, d.start_date, d.end_date, d.status, req.params.id]
    );
    if (!result.affectedRows) throw new HttpError(404, "Donation drive not found");
    res.json({ message: "Donation drive updated" });
  } catch (error) {
    handleError(res, error, "Unable to update donation drive");
  }
});

module.exports = router;
