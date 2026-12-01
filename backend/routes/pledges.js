const express = require("express");
const db = require("../config/db");
const { authenticate, requireAdmin } = require("../middleware/auth");
const { HttpError, handleError } = require("../utils/httpError");
const { withTransaction } = require("../utils/tx");
const { adjustStock, inventoryIdForNeed } = require("../utils/inventory");
const { todayStr, isDateString } = require("../utils/dates");
const notify = require("../utils/notify");
const router = express.Router();

const COUNTED = "('Pending','Approved','Received','Distributed')";

// Lifecycle: which status a pledge may move to next
const TRANSITIONS = {
  Pending: ["Approved", "Declined"],
  Approved: ["Received", "Cancelled"],
  Received: ["Distributed"],
};

// Adds an items[] array to each pledge row
async function attachItems(pledges) {
  if (!pledges.length) return pledges;
  const [items] = await db.query(
    `SELECT pi.*, n.item_name, n.unit, c.name AS category_name
     FROM pledge_items pi
     JOIN needs n ON n.id = pi.need_id
     LEFT JOIN categories c ON c.id = n.category_id
     WHERE pi.pledge_id IN (?)
     ORDER BY pi.id`,
    [pledges.map((p) => p.id)]
  );
  const byId = new Map(pledges.map((p) => [p.id, { ...p, items: [] }]));
  items.forEach((item) => byId.get(item.pledge_id).items.push(item));
  return [...byId.values()];
}

// POST /api/pledges  (donor submits a pledge)
router.post("/", authenticate, async (req, res) => {
  try {
    const { items, delivery_method = "Drop-off", scheduled_date = null, pickup_address = null, notes = null } = req.body;

    if (!Array.isArray(items) || !items.length) throw new HttpError(400, "Add at least one item to your pledge");
    if (!["Drop-off", "Pickup"].includes(delivery_method)) throw new HttpError(400, "Choose drop-off or pickup");
    if (delivery_method === "Pickup" && !String(pickup_address || "").trim()) {
      throw new HttpError(400, "Please enter a pickup address");
    }
    if (scheduled_date) {
      if (!isDateString(scheduled_date)) throw new HttpError(400, "Invalid date");
      if (scheduled_date < todayStr()) throw new HttpError(400, "The date cannot be in the past");
    }

    // Merge duplicate lines and validate quantities
    const wanted = new Map();
    for (const item of items) {
      const needId = Number(item.need_id);
      const quantity = Number(item.quantity);
      if (!Number.isInteger(needId) || !Number.isInteger(quantity) || quantity < 1) {
        throw new HttpError(400, "Each item needs a whole quantity of at least 1");
      }
      wanted.set(needId, (wanted.get(needId) || 0) + quantity);
    }
    const lines = [...wanted.entries()].sort((a, b) => a[0] - b[0]);

    const pledgeId = await withTransaction(async (conn) => {
      // Lock each need row so two donors cannot pledge the same remaining quantity
      for (const [needId, quantity] of lines) {
        const [rows] = await conn.execute(
          `SELECT n.item_name, n.is_active, n.quantity_needed,
                  (SELECT d.status FROM donation_drives d WHERE d.id = n.drive_id) AS drive_status,
                  COALESCE((SELECT SUM(pi.quantity) FROM pledge_items pi JOIN pledges p ON p.id = pi.pledge_id
                            WHERE pi.need_id = n.id AND p.status IN ${COUNTED}), 0) AS pledged
           FROM needs n WHERE n.id = ? FOR UPDATE`,
          [needId]
        );
        const need = rows[0];
        if (!need || !need.is_active || (need.drive_status && need.drive_status !== "Active")) {
          throw new HttpError(400, "One of the items is no longer being collected");
        }
        const remaining = need.quantity_needed - Number(need.pledged);
        if (quantity > remaining) {
          throw new HttpError(400, `Only ${Math.max(remaining, 0)} more of "${need.item_name}" is needed`);
        }
      }

      const [pledge] = await conn.execute(
        `INSERT INTO pledges (user_id, delivery_method, scheduled_date, pickup_address, notes)
         VALUES (?, ?, ?, ?, ?)`,
        [
          req.user.id,
          delivery_method,
          scheduled_date || null,
          delivery_method === "Pickup" ? String(pickup_address).trim().slice(0, 255) : null,
          String(notes || "").trim().slice(0, 2000) || null,
        ]
      );
      for (const [needId, quantity] of lines) {
        await conn.execute("INSERT INTO pledge_items (pledge_id, need_id, quantity) VALUES (?, ?, ?)", [
          pledge.insertId, needId, quantity,
        ]);
      }
      await conn.execute("INSERT INTO pledge_events (pledge_id, status, note, actor_id) VALUES (?, 'Pending', ?, ?)", [
        pledge.insertId, "Pledge submitted", req.user.id,
      ]);
      return pledge.insertId;
    });

    notify.pledgeSubmitted(pledgeId);
    res.status(201).json({ id: pledgeId });
  } catch (error) {
    handleError(res, error, "Unable to submit pledge");
  }
});

// GET /api/pledges/mine
router.get("/mine", authenticate, async (req, res) => {
  try {
    const [pledges] = await db.execute("SELECT * FROM pledges WHERE user_id = ? ORDER BY created_at DESC, id DESC", [
      req.user.id,
    ]);
    res.json(await attachItems(pledges));
  } catch (error) {
    handleError(res, error, "Unable to retrieve your pledges");
  }
});

// GET /api/pledges/admin/all?status=&search=
router.get("/admin/all", authenticate, requireAdmin, async (req, res) => {
  try {
    const { status, search } = req.query;
    let sql = `
      SELECT p.*, u.full_name AS donor_name, u.email AS donor_email, u.phone AS donor_phone
      FROM pledges p JOIN users u ON u.id = p.user_id
      WHERE 1 = 1
    `;
    const params = [];
    if (status) {
      sql += " AND p.status = ?";
      params.push(status);
    }
    if (search) {
      sql += " AND (u.full_name LIKE ? OR u.email LIKE ? OR CAST(p.id AS CHAR) = ?)";
      params.push(`%${search}%`, `%${search}%`, String(search).replace("#", ""));
    }
    sql += " ORDER BY FIELD(p.status, 'Pending', 'Approved', 'Received', 'Distributed', 'Declined', 'Cancelled'), p.created_at DESC";
    const [pledges] = await db.execute(sql, params);
    res.json(await attachItems(pledges));
  } catch (error) {
    handleError(res, error, "Unable to retrieve pledges");
  }
});

// PATCH /api/pledges/admin/:id/status  (move a pledge along its lifecycle)
router.patch("/admin/:id/status", authenticate, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const note = String(req.body.note || "").trim().slice(0, 500);
    const received = Array.isArray(req.body.received) ? req.body.received : [];

    await withTransaction(async (conn) => {
      const [rows] = await conn.execute("SELECT * FROM pledges WHERE id = ? FOR UPDATE", [req.params.id]);
      if (!rows.length) throw new HttpError(404, "Pledge not found");
      const pledge = rows[0];

      if (!(TRANSITIONS[pledge.status] || []).includes(status)) {
        throw new HttpError(400, `A ${pledge.status} pledge cannot be moved to ${status}`);
      }

      const [items] = await conn.execute(
        `SELECT pi.*, n.item_name, n.category_id, n.unit
         FROM pledge_items pi JOIN needs n ON n.id = pi.need_id
         WHERE pi.pledge_id = ?`,
        [pledge.id]
      );

      if (status === "Received") {
        // Record what actually arrived and add it to inventory
        const arrived = new Map(received.map((r) => [Number(r.item_id), Number(r.quantity_received)]));
        for (const item of items) {
          const qty = arrived.has(item.id) ? arrived.get(item.id) : item.quantity;
          if (!Number.isInteger(qty) || qty < 0) {
            throw new HttpError(400, `Invalid received quantity for ${item.item_name}`);
          }
          await conn.execute("UPDATE pledge_items SET quantity_received = ? WHERE id = ?", [qty, item.id]);
          if (qty > 0) {
            const inventoryId = await inventoryIdForNeed(conn, item);
            await adjustStock(conn, inventoryId, "IN", qty, {
              pledgeId: pledge.id,
              userId: req.user.id,
              note: `Received from pledge #${pledge.id}`,
            });
          }
        }
      }

      if (status === "Distributed") {
        // Take the received goods out of inventory
        for (const item of items) {
          if (item.quantity_received > 0) {
            const inventoryId = await inventoryIdForNeed(conn, item);
            await adjustStock(conn, inventoryId, "OUT", item.quantity_received, {
              pledgeId: pledge.id,
              userId: req.user.id,
              note: note || `Distributed from pledge #${pledge.id}`,
            });
          }
          await conn.execute("UPDATE pledge_items SET quantity_distributed = quantity_received WHERE id = ?", [item.id]);
        }
      }

      await conn.execute("UPDATE pledges SET status = ? WHERE id = ?", [status, pledge.id]);
      await conn.execute("INSERT INTO pledge_events (pledge_id, status, note, actor_id) VALUES (?, ?, ?, ?)", [
        pledge.id, status, note || null, req.user.id,
      ]);
    });

    notify.pledgeStatus(req.params.id, status, note);
    res.json({ message: `Pledge marked ${status}` });
  } catch (error) {
    handleError(res, error, "Unable to update pledge");
  }
});

// GET /api/pledges/:id (owner or admin)
router.get("/:id", authenticate, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, u.full_name AS donor_name, u.email AS donor_email
       FROM pledges p JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
      [req.params.id]
    );
    if (!rows.length || (rows[0].user_id !== req.user.id && req.user.role !== "admin")) {
      throw new HttpError(404, "Pledge not found");
    }
    const [pledge] = await attachItems([rows[0]]);
    const [events] = await db.execute(
      `SELECT e.status, e.note, e.created_at, u.full_name AS actor_name
       FROM pledge_events e LEFT JOIN users u ON u.id = e.actor_id
       WHERE e.pledge_id = ? ORDER BY e.id`,
      [pledge.id]
    );
    res.json({ ...pledge, events });
  } catch (error) {
    handleError(res, error, "Unable to retrieve pledge");
  }
});

// PATCH /api/pledges/:id/cancel (donor cancels their own pledge before it is received)
router.patch("/:id/cancel", authenticate, async (req, res) => {
  try {
    await withTransaction(async (conn) => {
      const [rows] = await conn.execute("SELECT * FROM pledges WHERE id = ? AND user_id = ? FOR UPDATE", [
        req.params.id, req.user.id,
      ]);
      if (!rows.length) throw new HttpError(404, "Pledge not found");
      if (!["Pending", "Approved"].includes(rows[0].status)) {
        throw new HttpError(400, "This pledge can no longer be cancelled. Please contact the charity.");
      }
      await conn.execute("UPDATE pledges SET status = 'Cancelled' WHERE id = ?", [rows[0].id]);
      await conn.execute(
        "INSERT INTO pledge_events (pledge_id, status, note, actor_id) VALUES (?, 'Cancelled', 'Cancelled by donor', ?)",
        [rows[0].id, req.user.id]
      );
    });
    res.json({ message: "Pledge cancelled" });
  } catch (error) {
    handleError(res, error, "Unable to cancel pledge");
  }
});

module.exports = router;