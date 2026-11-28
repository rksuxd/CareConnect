const express = require("express");
const db = require("../config/db");
const { authenticate, requireAdmin } = require("../middleware/auth");
const { HttpError, handleError } = require("../utils/httpError");
const { withTransaction } = require("../utils/tx");
const { adjustStock } = require("../utils/inventory");
const router = express.Router();

router.use(authenticate, requireAdmin);

// GET /api/inventory
router.get("/", async (req, res) => {
  try {
    const [items] = await db.execute(`
      SELECT i.*, c.name AS category_name
      FROM inventory_items i LEFT JOIN categories c ON c.id = i.category_id
      ORDER BY i.name
    `);
    res.json(items);
  } catch (error) {
    handleError(res, error, "Unable to retrieve inventory");
  }
});

// GET /api/inventory/movements
router.get("/movements", async (req, res) => {
  try {
    const [movements] = await db.execute(`
      SELECT m.*, i.name AS item_name, i.unit, u.full_name AS actor_name
      FROM inventory_movements m
      JOIN inventory_items i ON i.id = m.inventory_item_id
      LEFT JOIN users u ON u.id = m.created_by
      ORDER BY m.id DESC
      LIMIT 100
    `);
    res.json(movements);
  } catch (error) {
    handleError(res, error, "Unable to retrieve stock movements");
  }
});

// POST /api/inventory  (add an item that is not linked to a need, for example a walk-in donation)
router.post("/", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const unit = String(req.body.unit || "").trim() || "pcs";
    const quantity = Number(req.body.initial_quantity || 0);
    if (!name) throw new HttpError(400, "Item name is required");
    if (!Number.isInteger(quantity) || quantity < 0) throw new HttpError(400, "Starting quantity must be 0 or more");

    const id = await withTransaction(async (conn) => {
      const [result] = await conn.execute(
        "INSERT INTO inventory_items (name, category_id, unit) VALUES (?, ?, ?)",
        [name, req.body.category_id ? Number(req.body.category_id) : null, unit]
      );
      if (quantity > 0) {
        await adjustStock(conn, result.insertId, "IN", quantity, { userId: req.user.id, note: "Opening stock" });
      }
      return result.insertId;
    });
    res.status(201).json({ id });
  } catch (error) {
    handleError(res, error, "Unable to add inventory item");
  }
});

// POST /api/inventory/:id/adjust  { type: "IN" | "OUT", quantity, note }
router.post("/:id/adjust", async (req, res) => {
  try {
    const { type } = req.body;
    const quantity = Number(req.body.quantity);
    const note = String(req.body.note || "").trim().slice(0, 255);
    if (!["IN", "OUT"].includes(type)) throw new HttpError(400, "Choose stock in or stock out");
    if (!Number.isInteger(quantity) || quantity < 1) throw new HttpError(400, "Quantity must be a whole number of at least 1");
    if (!note) throw new HttpError(400, "Please add a short reason so the movement can be traced");

    await withTransaction((conn) =>
      adjustStock(conn, Number(req.params.id), type, quantity, { userId: req.user.id, note })
    );
    res.json({ message: "Stock updated" });
  } catch (error) {
    handleError(res, error, "Unable to update stock");
  }
});

module.exports = router;
