const express = require("express");
const db = require("../config/db");
const { authenticate, requireAdmin } = require("../middleware/auth");
const { HttpError, handleError } = require("../utils/httpError");
const { NEED_SELECT, normalizeNeed } = require("../utils/needs");
const router = express.Router();

// Donors only see needs that are active and belong to no drive or to an Active drive
const PUBLIC_FILTER = " WHERE n.is_active = 1 AND (n.drive_id IS NULL OR d.status = 'Active')";

const SORTS = {
  priority: "FIELD(n.priority, 'Urgent', 'High', 'Medium', 'Low'), n.created_at DESC",
  newest: "n.created_at DESC",
  name: "n.item_name ASC",
};

function parseNeed(body) {
  const item_name = String(body.item_name || "").trim();
  const quantity_needed = Number(body.quantity_needed);
  const rawImageUrl = String(body.image_url || "").trim();
  if (!item_name) throw new HttpError(400, "Item name is required");
  if (!Number.isInteger(quantity_needed) || quantity_needed < 1) {
    throw new HttpError(400, "Quantity needed must be a whole number of at least 1");
  }
  if (rawImageUrl && !/^https?:\/\//i.test(rawImageUrl)) {
    throw new HttpError(400, "Image URL must start with http:// or https://");
  }
  return {
    item_name,
    description: String(body.description || "").trim() || null,
    unit: String(body.unit || "").trim() || "pcs",
    quantity_needed,
    priority: ["Low", "Medium", "High", "Urgent"].includes(body.priority) ? body.priority : "Medium",
    category_id: body.category_id ? Number(body.category_id) : null,
    drive_id: body.drive_id ? Number(body.drive_id) : null,
    image_url: rawImageUrl ? rawImageUrl.slice(0, 500) : null,
    is_active: body.is_active === false || body.is_active === 0 ? 0 : 1,
  };
}

// GET /api/needs
router.get("/", async (req, res) => {
  try {
    const { category, search, priority, drive, available, sort = "priority" } = req.query;

    let sql = NEED_SELECT + PUBLIC_FILTER;
    const params = [];

    if (category) {
      sql += " AND c.slug = ?";
      params.push(category);
    }
    if (priority) {
      sql += " AND n.priority = ?";
      params.push(priority);
    }
    if (drive) {
      sql += " AND n.drive_id = ?";
      params.push(drive);
    }
    if (search) {
      sql += " AND (n.item_name LIKE ? OR n.description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += ` ORDER BY ${SORTS[sort] || SORTS.priority}`;
    const [rows] = await db.execute(sql, params);

    let needs = rows.map(normalizeNeed);
    if (available === "1") needs = needs.filter((need) => need.remaining > 0);
    res.json(needs);
  } catch (error) {
    handleError(res, error, "Unable to retrieve needs");
  }
});

// GET /api/needs/admin/all (admin, includes inactive and planned)
router.get("/admin/all", authenticate, requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `${NEED_SELECT} ORDER BY n.is_active DESC, FIELD(n.priority, 'Urgent', 'High', 'Medium', 'Low'), n.item_name`
    );
    res.json(rows.map(normalizeNeed));
  } catch (error) {
    handleError(res, error, "Unable to retrieve needs");
  }
});

// GET /api/needs/:id
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await db.execute(`${NEED_SELECT}${PUBLIC_FILTER} AND n.id = ?`, [req.params.id]);
    if (!rows.length) throw new HttpError(404, "Need not found");
    res.json(normalizeNeed(rows[0]));
  } catch (error) {
    handleError(res, error, "Unable to retrieve need");
  }
});

// POST /api/needs (admin)
router.post("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const n = parseNeed(req.body);
    const [result] = await db.execute(
      `INSERT INTO needs (drive_id, category_id, item_name, description, unit, quantity_needed, priority, image_url, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [n.drive_id, n.category_id, n.item_name, n.description, n.unit, n.quantity_needed, n.priority, n.image_url, n.is_active]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    handleError(res, error, "Unable to create need");
  }
});

// PUT /api/needs/:id (admin)
router.put("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const n = parseNeed(req.body);
    const [result] = await db.execute(
      `UPDATE needs SET drive_id = ?, category_id = ?, item_name = ?, description = ?, unit = ?,
              quantity_needed = ?, priority = ?, image_url = ?, is_active = ?
       WHERE id = ?`,
      [n.drive_id, n.category_id, n.item_name, n.description, n.unit, n.quantity_needed, n.priority, n.image_url, n.is_active, req.params.id]
    );
    if (!result.affectedRows) throw new HttpError(404, "Need not found");
    res.json({ message: "Need updated" });
  } catch (error) {
    handleError(res, error, "Unable to update need");
  }
});

module.exports = router;
