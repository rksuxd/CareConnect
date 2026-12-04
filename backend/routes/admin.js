const express = require("express");
const db = require("../config/db");
const { authenticate, requireAdmin } = require("../middleware/auth");
const { HttpError, handleError } = require("../utils/httpError");
const { NEED_SELECT, normalizeNeed } = require("../utils/needs");
const { sendCsv } = require("../utils/csv");
const { isDateString } = require("../utils/dates");
const { withTransaction } = require("../utils/tx");
const router = express.Router();

router.use(authenticate, requireAdmin);

const LOW_STOCK_LIMIT = 10;

// GET /api/admin/dashboard
router.get("/dashboard", async (req, res) => {
  try {
    const [
      [pledgeRows],
      [[volunteers]],
      [[inventory]],
      [[shifts]],
      [[hours]],
      [needRows],
      [recentPledges],
      [upcomingShifts],
    ] = await Promise.all([
      db.execute("SELECT status, COUNT(*) AS count FROM pledges GROUP BY status"),
      db.execute(`SELECT COALESCE(SUM(status = 'Approved'), 0) AS active, COALESCE(SUM(status = 'Pending'), 0) AS pending
                  FROM volunteer_applications`),
      db.execute(`SELECT COUNT(*) AS items, COALESCE(SUM(quantity_on_hand), 0) AS units,
                         COALESCE(SUM(quantity_on_hand <= ${LOW_STOCK_LIMIT}), 0) AS low
                  FROM inventory_items`),
      db.execute(`SELECT COUNT(*) AS upcoming,
                         COALESCE(SUM(s.capacity - (SELECT COUNT(*) FROM shift_signups ss
                                                    WHERE ss.shift_id = s.id AND ss.status IN ('Signed Up','Attended'))), 0) AS open_slots
                  FROM shifts s WHERE s.status = 'Scheduled' AND s.shift_date >= CURDATE()`),
      db.execute("SELECT COALESCE(SUM(hours), 0) AS total FROM shift_signups WHERE status = 'Attended'"),
      db.execute(`${NEED_SELECT}
                  WHERE n.is_active = 1 AND (n.drive_id IS NULL OR d.status = 'Active')
                  ORDER BY FIELD(n.priority, 'Urgent', 'High', 'Medium', 'Low'), (n.quantity_needed - quantity_pledged) DESC
                  LIMIT 5`),
      db.execute(`SELECT p.id, p.status, p.created_at, u.full_name AS donor_name,
                         (SELECT COUNT(*) FROM pledge_items pi WHERE pi.pledge_id = p.id) AS item_count
                  FROM pledges p JOIN users u ON u.id = p.user_id
                  ORDER BY p.created_at DESC, p.id DESC LIMIT 5`),
      db.execute(`SELECT s.id, s.title, s.shift_date, s.start_time, s.end_time, s.capacity,
                         (SELECT COUNT(*) FROM shift_signups ss WHERE ss.shift_id = s.id AND ss.status IN ('Signed Up','Attended')) AS filled
                  FROM shifts s WHERE s.status = 'Scheduled' AND s.shift_date >= CURDATE()
                  ORDER BY s.shift_date, s.start_time LIMIT 5`),
    ]);

    const pledgesByStatus = Object.fromEntries(
      ["Pending", "Approved", "Received", "Distributed", "Declined", "Cancelled"].map((s) => [s, 0])
    );
    pledgeRows.forEach((row) => (pledgesByStatus[row.status] = row.count));

    res.json({
      pledgesByStatus,
      pendingPledges: pledgesByStatus.Pending,
      awaitingReceipt: pledgesByStatus.Approved,
      inStorage: pledgesByStatus.Received,
      activeVolunteers: Number(volunteers.active),
      pendingApplications: Number(volunteers.pending),
      inventory: { items: inventory.items, units: Number(inventory.units), lowStock: Number(inventory.low), lowStockLimit: LOW_STOCK_LIMIT },
      upcomingShifts: shifts.upcoming,
      openSlots: Number(shifts.open_slots),
      volunteerHours: Number(hours.total),
      topNeeds: needRows.map(normalizeNeed),
      recentPledges,
      nextShifts: upcomingShifts,
    });
  } catch (error) {
    handleError(res, error, "Unable to load dashboard");
  }
});

// Optional ?from=YYYY-MM-DD&to=YYYY-MM-DD filter shared by both exports
function dateRange(query) {
  const { from, to } = query;
  if (from && !isDateString(from)) throw new HttpError(400, "Invalid from date");
  if (to && !isDateString(to)) throw new HttpError(400, "Invalid to date");
  if (from && to && to < from) throw new HttpError(400, "The end date cannot be before the start date");
  return { from, to };
}

// GET /api/admin/export/donations?from=&to=&status=
router.get("/export/donations", async (req, res) => {
  try {
    const { from, to } = dateRange(req.query);
    const params = [];
    let where = "WHERE 1 = 1";
    if (from) {
      where += " AND DATE(p.created_at) >= ?";
      params.push(from);
    }
    if (to) {
      where += " AND DATE(p.created_at) <= ?";
      params.push(to);
    }
    if (req.query.status) {
      where += " AND p.status = ?";
      params.push(req.query.status);
    }

    const [rows] = await db.execute(
      `SELECT p.id, p.created_at, u.full_name, u.email, c.name AS category, n.item_name, n.unit,
              pi.quantity, pi.quantity_received, pi.quantity_distributed, p.status, p.delivery_method, p.scheduled_date
       FROM pledge_items pi
       JOIN pledges p ON p.id = pi.pledge_id
       JOIN users u ON u.id = p.user_id
       JOIN needs n ON n.id = pi.need_id
       LEFT JOIN categories c ON c.id = n.category_id
       ${where}
       ORDER BY p.created_at DESC, p.id DESC, pi.id`,
      params
    );

    sendCsv(
      res,
      "donation-log.csv",
      ["Pledge ID", "Submitted", "Donor", "Email", "Category", "Item", "Unit", "Qty pledged", "Qty received", "Qty distributed", "Status", "Delivery", "Scheduled date"],
      rows.map((r) => [r.id, r.created_at, r.full_name, r.email, r.category, r.item_name, r.unit, r.quantity, r.quantity_received, r.quantity_distributed, r.status, r.delivery_method, r.scheduled_date])
    );
  } catch (error) {
    handleError(res, error, "Unable to export donation log");
  }
});

// GET /api/admin/export/attendance?from=&to=
router.get("/export/attendance", async (req, res) => {
  try {
    const { from, to } = dateRange(req.query);
    const params = [];
    let where = "WHERE 1 = 1";
    if (from) {
      where += " AND s.shift_date >= ?";
      params.push(from);
    }
    if (to) {
      where += " AND s.shift_date <= ?";
      params.push(to);
    }

    const [rows] = await db.execute(
      `SELECT s.id, s.title, s.shift_date, s.start_time, s.end_time, s.location, s.status AS shift_status,
              u.full_name, u.email, ss.status, ss.hours, ss.checked_in_at
       FROM shift_signups ss
       JOIN shifts s ON s.id = ss.shift_id
       JOIN users u ON u.id = ss.user_id
       ${where}
       ORDER BY s.shift_date DESC, s.start_time, u.full_name`,
      params
    );

    sendCsv(
      res,
      "attendance-records.csv",
      ["Shift ID", "Shift", "Date", "Start", "End", "Location", "Shift status", "Volunteer", "Email", "Attendance", "Hours", "Checked in"],
      rows.map((r) => [r.id, r.title, r.shift_date, r.start_time, r.end_time, r.location, r.shift_status, r.full_name, r.email, r.status, r.hours, r.checked_in_at])
    );
  } catch (error) {
    handleError(res, error, "Unable to export attendance records");
  }
});

// GET /api/admin/users?search=&role=
router.get("/users", async (req, res) => {
  try {
    const { search, role } = req.query;
    let sql = `
      SELECT id, full_name, email, role, phone, email_verified_at, created_at
      FROM users
      WHERE deleted_at IS NULL
    `;
    const params = [];
    if (role && ["admin", "member"].includes(role)) {
      sql += " AND role = ?";
      params.push(role);
    }
    if (search) {
      sql += " AND (full_name LIKE ? OR email LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }
    sql += " ORDER BY FIELD(role, 'admin', 'member'), full_name ASC";
    const [rows] = await db.execute(sql, params);
    res.json(rows);
  } catch (error) {
    handleError(res, error, "Unable to retrieve users");
  }
});

// PATCH /api/admin/users/:id/role  { role: "member" | "admin" }
router.patch("/users/:id/role", async (req, res) => {
  try {
    const role = req.body.role;
    const targetId = Number(req.params.id);
    if (!["member", "admin"].includes(role)) throw new HttpError(400, "Choose member or admin");
    if (targetId === req.user.id && role !== "admin") {
      throw new HttpError(400, "You cannot remove your own administrator role");
    }

    await withTransaction(async (conn) => {
      const [rows] = await conn.execute("SELECT id, role FROM users WHERE id = ? AND deleted_at IS NULL FOR UPDATE", [targetId]);
      if (!rows.length) throw new HttpError(404, "User not found");

      if (rows[0].role === "admin" && role !== "admin") {
        const [[{ admins }]] = await conn.execute("SELECT COUNT(*) AS admins FROM users WHERE role = 'admin' AND deleted_at IS NULL");
        if (Number(admins) <= 1) {
          throw new HttpError(400, "There must be at least one administrator");
        }
      }
      await conn.execute("UPDATE users SET role = ? WHERE id = ?", [role, targetId]);
    });
    res.json({ message: `User role updated to ${role}` });
  } catch (error) {
    handleError(res, error, "Unable to update user role");
  }
});

// PATCH /api/admin/users/:id/verify
router.patch("/users/:id/verify", async (req, res) => {
  try {
    const [result] = await db.execute(
      "UPDATE users SET email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = ? AND deleted_at IS NULL",
      [req.params.id]
    );
    if (!result.affectedRows) throw new HttpError(404, "User not found");
    res.json({ message: "Email address verified" });
  } catch (error) {
    handleError(res, error, "Unable to verify user email");
  }
});

// GET /api/admin/emails
router.get("/emails", async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, to_email, subject, kind, status, error, created_at FROM email_log ORDER BY id DESC LIMIT 100"
    );
    res.json(rows);
  } catch (error) {
    handleError(res, error, "Unable to retrieve email log");
  }
});

module.exports = router;
