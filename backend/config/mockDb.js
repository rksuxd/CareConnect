const bcrypt = require("bcryptjs");

const pad = (n) => String(n).padStart(2, "0");

function formatDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatDateTime(d) {
  return `${formatDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function dayOffset(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return formatDate(d);
}

function nowStr() {
  return formatDateTime(new Date());
}

function addHoursStr(hours) {
  const d = new Date(Date.now() + Number(hours) * 3600 * 1000);
  return formatDateTime(d);
}

function addMinutesStr(minutes) {
  const d = new Date(Date.now() + Number(minutes) * 60 * 1000);
  return formatDateTime(d);
}

function timeHoursDiff(start, end) {
  const [sh, sm] = String(start).split(":").map(Number);
  const [eh, em] = String(end).split(":").map(Number);
  return Math.round(((eh * 60 + em - (sh * 60 + sm)) / 60) * 100) / 100;
}

function likeMatch(value, pattern) {
  if (value === null || value === undefined) return false;
  const term = String(pattern).replace(/^%|%$/g, "").toLowerCase();
  return String(value).toLowerCase().includes(term);
}

function createSeedState() {
  const now = nowStr();
  const hash = (pw) => bcrypt.hashSync(pw, 8);

  const users = [
    { id: 1, full_name: "Care Admin", email: "careconnect.adminuser@gmail.com", password_hash: hash("newPasswordAdmin123!"), role: "admin", phone: null, email_verified_at: now, deleted_at: null, created_at: now },
    { id: 2, full_name: "Maria Santos", email: "donor@careconnect.test", password_hash: hash("Password123!"), role: "member", phone: "0917 000 1111", email_verified_at: now, deleted_at: null, created_at: now },
    { id: 3, full_name: "Juan Dela Cruz", email: "juan@careconnect.test", password_hash: hash("Password123!"), role: "member", phone: null, email_verified_at: now, deleted_at: null, created_at: now },
    { id: 4, full_name: "Ana Reyes", email: "volunteer@careconnect.test", password_hash: hash("Password123!"), role: "member", phone: "0917 000 2222", email_verified_at: now, deleted_at: null, created_at: now },
    { id: 5, full_name: "Pedro Lim", email: "applicant@careconnect.test", password_hash: hash("Password123!"), role: "member", phone: "0917 000 3333", email_verified_at: now, deleted_at: null, created_at: now },
    { id: 6, full_name: "Care Admin", email: "admin@careconnect.test", password_hash: hash("Admin123!"), role: "admin", phone: null, email_verified_at: now, deleted_at: null, created_at: now },
  ];

  const categories = [
    { id: 1, name: "Food and Water", slug: "food" },
    { id: 2, name: "Clothing and Bedding", slug: "clothing" },
    { id: 3, name: "Hygiene and Health", slug: "hygiene" },
    { id: 4, name: "School Supplies", slug: "school-supplies" },
    { id: 5, name: "Household", slug: "household" },
  ];

  const donation_drives = [
    { id: 1, title: "Back to School Drive", description: "Bags, notebooks and supplies so every child can start the school year ready.", start_date: dayOffset(-10), end_date: dayOffset(30), status: "Active", created_at: now },
    { id: 2, title: "Relief Packs for Flood Families", description: "Food, water and basics for families displaced by recent flooding.", start_date: dayOffset(-3), end_date: dayOffset(21), status: "Active", created_at: now },
    { id: 3, title: "Holiday Giving Drive", description: "Gifts for children in partner shelters. Opens soon.", start_date: dayOffset(30), end_date: dayOffset(60), status: "Planned", created_at: now },
  ];

  const needs = [
    { id: 1, drive_id: 2, category_id: 1, item_name: "Rice (25 kg sacks)", description: "Sealed 25 kg sacks of rice for relief packs.", unit: "sack", quantity_needed: 60, priority: "Urgent", image_url: null, is_active: 1, created_at: now },
    { id: 2, drive_id: 2, category_id: 1, item_name: "Canned sardines", description: "Sealed cans, 155 g or similar, with at least 6 months before expiry.", unit: "can", quantity_needed: 400, priority: "High", image_url: null, is_active: 1, created_at: now },
    { id: 3, drive_id: 2, category_id: 1, item_name: "Bottled drinking water (1 L)", description: "Sealed 1 liter bottles of drinking water.", unit: "bottle", quantity_needed: 500, priority: "Urgent", image_url: null, is_active: 1, created_at: now },
    { id: 4, drive_id: 2, category_id: 2, item_name: "Blankets", description: "Clean, new or lightly used blankets.", unit: "pcs", quantity_needed: 120, priority: "High", image_url: null, is_active: 1, created_at: now },
    { id: 5, drive_id: 2, category_id: 2, item_name: "Adult t-shirts", description: "Clean t-shirts in sizes M to XL.", unit: "pcs", quantity_needed: 200, priority: "Medium", image_url: null, is_active: 1, created_at: now },
    { id: 6, drive_id: 2, category_id: 3, item_name: "Hygiene kits", description: "One bar of soap, toothpaste and a toothbrush per kit.", unit: "kit", quantity_needed: 150, priority: "High", image_url: null, is_active: 1, created_at: now },
    { id: 7, drive_id: 2, category_id: 5, item_name: "Sleeping mats", description: "Foldable sleeping mats for evacuation centers.", unit: "pcs", quantity_needed: 90, priority: "Medium", image_url: null, is_active: 1, created_at: now },
    { id: 8, drive_id: 1, category_id: 4, item_name: "Notebooks", description: "Ruled notebooks, 80 leaves.", unit: "pcs", quantity_needed: 500, priority: "Medium", image_url: null, is_active: 1, created_at: now },
    { id: 9, drive_id: 1, category_id: 4, item_name: "Pens and pencils", description: "Boxes of ballpens or pencils.", unit: "box", quantity_needed: 100, priority: "Low", image_url: null, is_active: 1, created_at: now },
    { id: 10, drive_id: 1, category_id: 4, item_name: "School bags", description: "New or sturdy used school bags.", unit: "pcs", quantity_needed: 80, priority: "High", image_url: null, is_active: 1, created_at: now },
    { id: 11, drive_id: 3, category_id: 5, item_name: "New toys", description: "Unwrapped new toys for ages 3 to 12.", unit: "pcs", quantity_needed: 150, priority: "Low", image_url: null, is_active: 1, created_at: now },
  ];

  const pledges = [
    { id: 1, user_id: 2, status: "Pending", delivery_method: "Drop-off", scheduled_date: dayOffset(3), pickup_address: null, notes: null, created_at: now, updated_at: now },
    { id: 2, user_id: 3, status: "Approved", delivery_method: "Pickup", scheduled_date: dayOffset(2), pickup_address: "123 Mabini St, Quezon City", notes: null, created_at: now, updated_at: now },
    { id: 3, user_id: 2, status: "Received", delivery_method: "Drop-off", scheduled_date: dayOffset(-2), pickup_address: null, notes: null, created_at: now, updated_at: now },
    { id: 4, user_id: 3, status: "Distributed", delivery_method: "Drop-off", scheduled_date: dayOffset(-8), pickup_address: null, notes: null, created_at: now, updated_at: now },
  ];

  const pledge_items = [
    { id: 1, pledge_id: 1, need_id: 1, quantity: 5, quantity_received: 0, quantity_distributed: 0 },
    { id: 2, pledge_id: 1, need_id: 3, quantity: 50, quantity_received: 0, quantity_distributed: 0 },
    { id: 3, pledge_id: 2, need_id: 4, quantity: 20, quantity_received: 0, quantity_distributed: 0 },
    { id: 4, pledge_id: 3, need_id: 2, quantity: 100, quantity_received: 100, quantity_distributed: 0 },
    { id: 5, pledge_id: 3, need_id: 8, quantity: 60, quantity_received: 58, quantity_distributed: 0 },
    { id: 6, pledge_id: 4, need_id: 6, quantity: 30, quantity_received: 30, quantity_distributed: 30 },
  ];

  const pledge_events = [
    { id: 1, pledge_id: 1, status: "Pending", note: "Pledge submitted", actor_id: 2, created_at: now },
    { id: 2, pledge_id: 2, status: "Pending", note: "Pledge submitted", actor_id: 3, created_at: now },
    { id: 3, pledge_id: 2, status: "Approved", note: "Pickup arranged with donor", actor_id: 1, created_at: now },
    { id: 4, pledge_id: 3, status: "Pending", note: "Pledge submitted", actor_id: 2, created_at: now },
    { id: 5, pledge_id: 3, status: "Approved", note: null, actor_id: 1, created_at: now },
    { id: 6, pledge_id: 3, status: "Received", note: "Counted at the warehouse", actor_id: 1, created_at: now },
    { id: 7, pledge_id: 4, status: "Pending", note: "Pledge submitted", actor_id: 3, created_at: now },
    { id: 8, pledge_id: 4, status: "Approved", note: null, actor_id: 1, created_at: now },
    { id: 9, pledge_id: 4, status: "Received", note: null, actor_id: 1, created_at: now },
    { id: 10, pledge_id: 4, status: "Distributed", note: "Given to Barangay evacuation center", actor_id: 1, created_at: now },
  ];

  const inventory_items = [
    { id: 1, need_id: 2, name: "Canned sardines", category_id: 1, unit: "can", quantity_on_hand: 100, created_at: now },
    { id: 2, need_id: 8, name: "Notebooks", category_id: 4, unit: "pcs", quantity_on_hand: 58, created_at: now },
    { id: 3, need_id: 6, name: "Hygiene kits", category_id: 3, unit: "kit", quantity_on_hand: 0, created_at: now },
  ];

  const inventory_movements = [
    { id: 1, inventory_item_id: 1, pledge_id: 3, type: "IN", quantity: 100, note: "Received from pledge", created_by: 1, created_at: now },
    { id: 2, inventory_item_id: 2, pledge_id: 3, type: "IN", quantity: 58, note: "Received from pledge", created_by: 1, created_at: now },
    { id: 3, inventory_item_id: 3, pledge_id: 4, type: "IN", quantity: 30, note: "Received from pledge", created_by: 1, created_at: now },
    { id: 4, inventory_item_id: 3, pledge_id: 4, type: "OUT", quantity: 30, note: "Given to Barangay evacuation center", created_by: 1, created_at: now },
  ];

  const volunteer_applications = [
    {
      id: 1,
      user_id: 4,
      phone: "0917 000 2222",
      availability: JSON.stringify({ Sat: ["Morning", "Afternoon"], Sun: ["Morning"], Wed: ["Evening"] }),
      skills: "First aid, sorting",
      motivation: "I want to help families in my community.",
      agreed_code_of_conduct: 1,
      code_version: "1.0",
      agreed_at: now,
      status: "Approved",
      admin_note: null,
      reviewed_by: 1,
      reviewed_at: now,
      created_at: now,
      updated_at: now,
    },
    {
      id: 2,
      user_id: 5,
      phone: "0917 000 3333",
      availability: JSON.stringify({ Sat: ["Morning"], Sun: ["Afternoon"] }),
      skills: "Driving, lifting",
      motivation: "I have free weekends and a pickup truck.",
      agreed_code_of_conduct: 1,
      code_version: "1.0",
      agreed_at: now,
      status: "Pending",
      admin_note: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: now,
      updated_at: now,
    },
  ];

  const shifts = [
    { id: 1, drive_id: null, title: "Warehouse sorting", description: "Sort and shelve donated goods.", location: "CareConnect Warehouse", shift_date: dayOffset(-5), start_time: "09:00", end_time: "13:00", capacity: 10, status: "Completed", created_at: now },
    { id: 2, drive_id: 2, title: "Pack relief goods (morning)", description: "Pack rice, canned goods and water into family relief packs.", location: "CareConnect Warehouse", shift_date: dayOffset(2), start_time: "09:00", end_time: "12:00", capacity: 12, status: "Scheduled", created_at: now },
    { id: 3, drive_id: 2, title: "Pack relief goods (afternoon)", description: "Pack rice, canned goods and water into family relief packs.", location: "CareConnect Warehouse", shift_date: dayOffset(2), start_time: "13:00", end_time: "16:00", capacity: 12, status: "Scheduled", created_at: now },
    { id: 4, drive_id: null, title: "Sort incoming donations", description: "Check, count and shelve newly received donations.", location: "CareConnect Warehouse", shift_date: dayOffset(4), start_time: "09:00", end_time: "13:00", capacity: 8, status: "Scheduled", created_at: now },
    { id: 5, drive_id: 1, title: "School supplies distribution", description: "Hand out school bags and notebooks to students and families.", location: "Barangay covered court", shift_date: dayOffset(9), start_time: "08:00", end_time: "12:00", capacity: 15, status: "Scheduled", created_at: now },
  ];

  const shift_signups = [
    { id: 1, shift_id: 1, user_id: 4, status: "Attended", checked_in_at: `${dayOffset(-5)} 09:05:00`, hours: 4, reminder_sent_at: null, created_at: now },
    { id: 2, shift_id: 2, user_id: 4, status: "Signed Up", checked_in_at: null, hours: null, reminder_sent_at: null, created_at: now },
  ];

  return {
    tables: {
      users,
      categories,
      donation_drives,
      needs,
      pledges,
      pledge_items,
      pledge_events,
      inventory_items,
      inventory_movements,
      volunteer_applications,
      shifts,
      shift_signups,
      email_log: [
        { id: 1, to_email: "donor@careconnect.test", subject: "We received your pledge #1", kind: "pledge_submitted", status: "Logged", error: null, created_at: now },
        { id: 2, to_email: "juan@careconnect.test", subject: "Your pledge #2 was approved", kind: "pledge_approved", status: "Logged", error: null, created_at: now },
      ],
      password_resets: [],
      email_verifications: [],
    },
    nextId: {
      users: 7,
      categories: 6,
      donation_drives: 4,
      needs: 12,
      pledges: 5,
      pledge_items: 7,
      pledge_events: 11,
      inventory_items: 4,
      inventory_movements: 5,
      volunteer_applications: 3,
      shifts: 6,
      shift_signups: 3,
      email_log: 3,
      password_resets: 1,
      email_verifications: 1,
    },
  };
}

function createMockDb() {
  let state = createSeedState();

  function insertRow(table, row) {
    const id = state.nextId[table]++;
    state.tables[table].push({ id, ...row });
    return { insertId: id, affectedRows: 1 };
  }

  function enrichNeed(n) {
    const cat = state.tables.categories.find((c) => c.id === n.category_id);
    const drive = state.tables.donation_drives.find((d) => d.id === n.drive_id);
    const pledged = state.tables.pledge_items
      .filter((pi) => {
        if (pi.need_id !== n.id) return false;
        const p = state.tables.pledges.find((pl) => pl.id === pi.pledge_id);
        return p && ["Pending", "Approved", "Received", "Distributed"].includes(p.status);
      })
      .reduce((sum, pi) => sum + Number(pi.quantity), 0);
    const received = state.tables.pledge_items
      .filter((pi) => {
        if (pi.need_id !== n.id) return false;
        const p = state.tables.pledges.find((pl) => pl.id === pi.pledge_id);
        return p && ["Received", "Distributed"].includes(p.status);
      })
      .reduce((sum, pi) => sum + Number(pi.quantity_received), 0);
    return {
      ...n,
      category_name: cat ? cat.name : null,
      category_slug: cat ? cat.slug : null,
      drive_title: drive ? drive.title : null,
      drive_status: drive ? drive.status : null,
      quantity_pledged: pledged,
      quantity_received: received,
    };
  }

  const PRIO_RANK = { Urgent: 1, High: 2, Medium: 3, Low: 4 };

  async function runQuery(sql, params = []) {
    const q = sql.replace(/\s+/g, " ").trim();
    const today = dayOffset(0);
    const now = nowStr();
    const t = state.tables;

    // 1. Schema / DDL / Metadata
    if (/^(CREATE TABLE|ALTER TABLE)/i.test(q)) {
      return [[], []];
    }
    if (/FROM information_schema\.COLUMNS/i.test(q)) {
      return [[{ COLUMN_NAME: "ok" }], []];
    }

    // 2. Auth & Users
    if (q === "SELECT id FROM users WHERE id = ? AND deleted_at IS NULL") {
      return [t.users.filter((u) => u.id == params[0] && u.deleted_at === null).map((u) => ({ id: u.id })), []];
    }
    if (q === "SELECT id FROM users WHERE email = ?") {
      return [t.users.filter((u) => u.email === params[0]).map((u) => ({ id: u.id })), []];
    }
    if (q.startsWith("INSERT INTO users (full_name, email, password_hash, phone")) {
      return [
        insertRow("users", {
          full_name: params[0],
          email: params[1],
          password_hash: params[2],
          role: "member",
          phone: params[3],
          email_verified_at: now,
          deleted_at: null,
          created_at: now,
        }),
        [],
      ];
    }
    if (q === "UPDATE email_verifications SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL") {
      let affected = 0;
      t.email_verifications.forEach((v) => {
        if (v.user_id == params[0] && v.used_at === null) {
          v.used_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q.startsWith("INSERT INTO email_verifications")) {
      return [
        insertRow("email_verifications", {
          user_id: params[0],
          token_hash: params[1],
          expires_at: addHoursStr(params[2]),
          used_at: null,
          created_at: now,
        }),
        [],
      ];
    }
    if (q === "SELECT * FROM users WHERE email = ?" || q === "SELECT * FROM users WHERE email = ? AND deleted_at IS NULL") {
      return [t.users.filter((u) => u.email === params[0] && u.deleted_at === null).map((u) => ({ ...u })), []];
    }
    if (q.includes("FROM email_verifications v JOIN users u ON u.id = v.user_id WHERE v.token_hash = ?")) {
      const rows = t.email_verifications
        .filter((v) => v.token_hash === params[0])
        .map((v) => {
          const u = t.users.find((usr) => usr.id === v.user_id);
          return {
            id: v.id,
            user_id: v.user_id,
            used_at: v.used_at,
            still_valid: v.expires_at > now ? 1 : 0,
            email_verified_at: u ? u.email_verified_at : null,
          };
        });
      return [rows, []];
    }
    if (q === "UPDATE users SET email_verified_at = NOW() WHERE id = ? AND email_verified_at IS NULL") {
      let affected = 0;
      t.users.forEach((u) => {
        if (u.id == params[0] && u.email_verified_at === null) {
          u.email_verified_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "SELECT id, email_verified_at FROM users WHERE email = ?") {
      return [
        t.users.filter((u) => u.email === params[0]).map((u) => ({ id: u.id, email_verified_at: u.email_verified_at })),
        [],
      ];
    }
    if (q === "UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL") {
      let affected = 0;
      t.password_resets.forEach((r) => {
        if (r.user_id == params[0] && r.used_at === null) {
          r.used_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q.startsWith("INSERT INTO password_resets")) {
      return [
        insertRow("password_resets", {
          user_id: params[0],
          token_hash: params[1],
          expires_at: addMinutesStr(params[2]),
          used_at: null,
          created_at: now,
        }),
        [],
      ];
    }
    if (q.includes("FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()")) {
      return [
        t.password_resets
          .filter((r) => r.token_hash === params[0] && r.used_at === null && r.expires_at > now)
          .map((r) => ({ id: r.id, user_id: r.user_id })),
        [],
      ];
    }
    if (q.startsWith("UPDATE users SET password_hash = ?, email_verified_at = COALESCE(email_verified_at, NOW())")) {
      let affected = 0;
      t.users.forEach((u) => {
        if (u.id == params[1]) {
          u.password_hash = params[0];
          if (!u.email_verified_at) u.email_verified_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "SELECT * FROM users WHERE id = ? AND deleted_at IS NULL") {
      return [t.users.filter((u) => u.id == params[0] && u.deleted_at === null).map((u) => ({ ...u })), []];
    }
    if (q === "SELECT * FROM users WHERE id = ? AND deleted_at IS NULL FOR UPDATE") {
      return [t.users.filter((u) => u.id == params[0] && u.deleted_at === null).map((u) => ({ ...u })), []];
    }
    if (q === "SELECT id, role FROM users WHERE id = ? AND deleted_at IS NULL FOR UPDATE") {
      return [t.users.filter((u) => u.id == params[0] && u.deleted_at === null).map((u) => ({ id: u.id, role: u.role })), []];
    }
    if (q === "SELECT COUNT(*) AS admins FROM users WHERE role = 'admin' AND deleted_at IS NULL") {
      return [[{ admins: t.users.filter((u) => u.role === "admin" && u.deleted_at === null).length }], []];
    }
    if (q === "SELECT id, full_name, email, role, phone FROM users WHERE id = ? AND deleted_at IS NULL") {
      return [
        t.users
          .filter((u) => u.id == params[0] && u.deleted_at === null)
          .map(({ id, full_name, email, role, phone }) => ({ id, full_name, email, role, phone })),
        [],
      ];
    }
    if (q === "SELECT id, full_name, email, role, phone FROM users WHERE id = ?") {
      return [
        t.users
          .filter((u) => u.id == params[0])
          .map(({ id, full_name, email, role, phone }) => ({ id, full_name, email, role, phone })),
        [],
      ];
    }
    if (q === "UPDATE users SET full_name = ?, phone = ? WHERE id = ? AND deleted_at IS NULL") {
      let affected = 0;
      t.users.forEach((u) => {
        if (u.id == params[2] && u.deleted_at === null) {
          u.full_name = params[0];
          u.phone = params[1];
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "UPDATE users SET password_hash = ? WHERE id = ?") {
      let affected = 0;
      t.users.forEach((u) => {
        if (u.id == params[1]) {
          u.password_hash = params[0];
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "UPDATE users SET role = ? WHERE id = ?") {
      let affected = 0;
      t.users.forEach((u) => {
        if (u.id == params[1]) {
          u.role = params[0];
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "UPDATE users SET email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = ? AND deleted_at IS NULL") {
      let affected = 0;
      t.users.forEach((u) => {
        if (u.id == params[0] && u.deleted_at === null) {
          if (!u.email_verified_at) u.email_verified_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q.includes("SELECT id, full_name, email, role, phone, created_at FROM users WHERE deleted_at IS NULL")) {
      let idx = 0;
      let rows = t.users
        .filter((u) => u.deleted_at === null)
        .map(({ id, full_name, email, role, phone, created_at }) => ({
          id,
          full_name,
          email,
          role,
          phone,
          created_at,
        }));
      if (q.includes("AND role = ?")) {
        const val = params[idx++];
        rows = rows.filter((r) => r.role === val);
      }
      if (q.includes("AND (full_name LIKE ? OR email LIKE ?)")) {
        const p1 = params[idx++];
        const p2 = params[idx++];
        rows = rows.filter((r) => likeMatch(r.full_name, p1) || likeMatch(r.email, p2));
      }
      const order = { admin: 1, member: 2 };
      rows.sort((a, b) => (order[a.role] - order[b.role]) || a.full_name.localeCompare(b.full_name));
      return [rows, []];
    }
    if (q === "SELECT id, full_name, email FROM users WHERE id = ?") {
      return [
        t.users.filter((u) => u.id == params[0]).map(({ id, full_name, email }) => ({ id, full_name, email })),
        [],
      ];
    }
    if (q.startsWith("UPDATE users SET full_name = 'Deleted user'")) {
      let affected = 0;
      t.users.forEach((u) => {
        if (u.id == params[2]) {
          u.full_name = "Deleted user";
          u.email = params[0];
          u.phone = null;
          u.password_hash = params[1];
          u.deleted_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "DELETE FROM volunteer_applications WHERE user_id = ?") {
      const before = t.volunteer_applications.length;
      t.volunteer_applications = t.volunteer_applications.filter((a) => a.user_id != params[0]);
      return [{ affectedRows: before - t.volunteer_applications.length }, []];
    }
    if (q === "DELETE FROM password_resets WHERE user_id = ?") {
      const before = t.password_resets.length;
      t.password_resets = t.password_resets.filter((r) => r.user_id != params[0]);
      return [{ affectedRows: before - t.password_resets.length }, []];
    }
    if (q === "DELETE FROM email_verifications WHERE user_id = ?") {
      const before = t.email_verifications.length;
      t.email_verifications = t.email_verifications.filter((v) => v.user_id != params[0]);
      return [{ affectedRows: before - t.email_verifications.length }, []];
    }

    // 3. Categories
    if (q === "SELECT id, name, slug FROM categories ORDER BY name") {
      return [[...t.categories].sort((a, b) => a.name.localeCompare(b.name)), []];
    }
    if (q === "SELECT id FROM categories WHERE slug = ?") {
      return [t.categories.filter((c) => c.slug === params[0]).map((c) => ({ id: c.id })), []];
    }
    if (q === "SELECT id FROM categories WHERE slug = ? AND id != ?") {
      return [t.categories.filter((c) => c.slug === params[0] && c.id != params[1]).map((c) => ({ id: c.id })), []];
    }
    if (q === "INSERT INTO categories (name, slug) VALUES (?, ?)") {
      return [insertRow("categories", { name: params[0], slug: params[1] }), []];
    }
    if (q === "UPDATE categories SET name = ?, slug = ? WHERE id = ?") {
      let affected = 0;
      t.categories.forEach((c) => {
        if (c.id == params[2]) {
          c.name = params[0];
          c.slug = params[1];
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "DELETE FROM categories WHERE id = ?") {
      const before = t.categories.length;
      t.categories = t.categories.filter((c) => c.id != params[0]);
      t.needs.forEach((n) => {
        if (n.category_id == params[0]) n.category_id = null;
      });
      t.inventory_items.forEach((i) => {
        if (i.category_id == params[0]) i.category_id = null;
      });
      return [{ affectedRows: before - t.categories.length }, []];
    }

    // 4. Drives
    if (q.startsWith("SELECT d.*,") && q.includes("FROM donation_drives d")) {
      const order = { Active: 1, Planned: 2, Closed: 3 };
      const rows = t.donation_drives
        .map((d) => ({
          ...d,
          need_count: t.needs.filter((n) => n.drive_id === d.id && n.is_active === 1).length,
        }))
        .sort((a, b) => (order[a.status] - order[b.status]) || b.start_date.localeCompare(a.start_date));
      return [rows, []];
    }
    if (q.startsWith("INSERT INTO donation_drives")) {
      return [
        insertRow("donation_drives", {
          title: params[0],
          description: params[1],
          start_date: params[2],
          end_date: params[3],
          status: params[4],
          created_at: now,
        }),
        [],
      ];
    }
    if (q.startsWith("UPDATE donation_drives SET title = ?")) {
      let affected = 0;
      t.donation_drives.forEach((d) => {
        if (d.id == params[5]) {
          d.title = params[0];
          d.description = params[1];
          d.start_date = params[2];
          d.end_date = params[3];
          d.status = params[4];
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }

    // 5. Needs
    if (q.includes("FROM needs n LEFT JOIN categories c")) {
      let rows = t.needs.map(enrichNeed);
      let idx = 0;
      if (q.includes("n.is_active = 1 AND (n.drive_id IS NULL OR d.status = 'Active')")) {
        rows = rows.filter((r) => r.is_active === 1 && (r.drive_id === null || r.drive_status === "Active"));
      }
      if (q.includes("AND c.slug = ?")) {
        const val = params[idx++];
        rows = rows.filter((r) => r.category_slug === val);
      }
      if (q.includes("AND n.priority = ?")) {
        const val = params[idx++];
        rows = rows.filter((r) => r.priority === val);
      }
      if (q.includes("AND n.drive_id = ?")) {
        const val = params[idx++];
        rows = rows.filter((r) => r.drive_id == val);
      }
      if (q.includes("AND (n.item_name LIKE ? OR n.description LIKE ?)")) {
        const p1 = params[idx++];
        const p2 = params[idx++];
        rows = rows.filter((r) => likeMatch(r.item_name, p1) || likeMatch(r.description, p2));
      }
      if (q.includes("AND n.id = ?")) {
        const val = params[idx++];
        rows = rows.filter((r) => r.id == val);
      }

      if (q.includes("(n.quantity_needed - quantity_pledged) DESC")) {
        rows.sort(
          (a, b) =>
            PRIO_RANK[a.priority] - PRIO_RANK[b.priority] ||
            (b.quantity_needed - b.quantity_pledged) - (a.quantity_needed - a.quantity_pledged)
        );
      } else if (q.includes("ORDER BY n.is_active DESC")) {
        rows.sort(
          (a, b) =>
            b.is_active - a.is_active ||
            PRIO_RANK[a.priority] - PRIO_RANK[b.priority] ||
            a.item_name.localeCompare(b.item_name)
        );
      } else if (q.includes("ORDER BY n.created_at DESC")) {
        rows.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
      } else if (q.includes("ORDER BY n.item_name ASC")) {
        rows.sort((a, b) => a.item_name.localeCompare(b.item_name));
      } else {
        rows.sort(
          (a, b) =>
            PRIO_RANK[a.priority] - PRIO_RANK[b.priority] ||
            b.created_at.localeCompare(a.created_at) ||
            b.id - a.id
        );
      }
      if (q.includes("LIMIT 5")) rows = rows.slice(0, 5);
      return [rows, []];
    }
    if (q.includes("FROM needs n WHERE n.id = ? FOR UPDATE")) {
      const n = t.needs.find((item) => item.id == params[0]);
      if (!n) return [[], []];
      const enriched = enrichNeed(n);
      return [
        [
          {
            item_name: enriched.item_name,
            is_active: enriched.is_active,
            quantity_needed: enriched.quantity_needed,
            drive_status: enriched.drive_status,
            pledged: enriched.quantity_pledged,
          },
        ],
        [],
      ];
    }
    if (q.startsWith("INSERT INTO needs")) {
      return [
        insertRow("needs", {
          drive_id: params[0],
          category_id: params[1],
          item_name: params[2],
          description: params[3],
          unit: params[4],
          quantity_needed: params[5],
          priority: params[6],
          image_url: params[7],
          is_active: params[8],
          created_at: now,
        }),
        [],
      ];
    }
    if (q.startsWith("UPDATE needs SET drive_id = ?")) {
      let affected = 0;
      t.needs.forEach((n) => {
        if (n.id == params[9]) {
          n.drive_id = params[0];
          n.category_id = params[1];
          n.item_name = params[2];
          n.description = params[3];
          n.unit = params[4];
          n.quantity_needed = params[5];
          n.priority = params[6];
          n.image_url = params[7];
          n.is_active = params[8];
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }

    // 6. Pledges & Pledge Items & Events
    if (q.includes("FROM pledge_items pi JOIN needs n ON n.id = pi.need_id LEFT JOIN categories c")) {
      const ids = Array.isArray(params[0]) ? params[0].map(Number) : [Number(params[0])];
      const rows = t.pledge_items
        .filter((pi) => ids.includes(pi.pledge_id))
        .map((pi) => {
          const n = t.needs.find((item) => item.id === pi.need_id);
          const c = n ? t.categories.find((cat) => cat.id === n.category_id) : null;
          return {
            ...pi,
            item_name: n ? n.item_name : "",
            unit: n ? n.unit : "pcs",
            category_name: c ? c.name : null,
          };
        })
        .sort((a, b) => a.id - b.id);
      return [rows, []];
    }
    if (q.startsWith("INSERT INTO pledges")) {
      return [
        insertRow("pledges", {
          user_id: params[0],
          status: "Pending",
          delivery_method: params[1],
          scheduled_date: params[2],
          pickup_address: params[3],
          notes: params[4],
          created_at: now,
          updated_at: now,
        }),
        [],
      ];
    }
    if (q.startsWith("INSERT INTO pledge_items")) {
      return [
        insertRow("pledge_items", {
          pledge_id: params[0],
          need_id: params[1],
          quantity: params[2],
          quantity_received: 0,
          quantity_distributed: 0,
        }),
        [],
      ];
    }
    if (q.startsWith("INSERT INTO pledge_events")) {
      if (q.includes("'Pending'")) {
        return [insertRow("pledge_events", { pledge_id: params[0], status: "Pending", note: params[1], actor_id: params[2], created_at: now }), []];
      }
      if (q.includes("'Cancelled', 'Account deleted by donor'")) {
        return [insertRow("pledge_events", { pledge_id: params[0], status: "Cancelled", note: "Account deleted by donor", actor_id: params[1], created_at: now }), []];
      }
      if (q.includes("'Cancelled', 'Cancelled by donor'")) {
        return [insertRow("pledge_events", { pledge_id: params[0], status: "Cancelled", note: "Cancelled by donor", actor_id: params[1], created_at: now }), []];
      }
      return [insertRow("pledge_events", { pledge_id: params[0], status: params[1], note: params[2], actor_id: params[3], created_at: now }), []];
    }
    if (q === "SELECT * FROM pledges WHERE user_id = ? ORDER BY created_at DESC, id DESC") {
      return [
        t.pledges
          .filter((p) => p.user_id == params[0])
          .map((p) => ({ ...p }))
          .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id),
        [],
      ];
    }
    if (q.includes("FROM pledges p JOIN users u ON u.id = p.user_id WHERE 1 = 1")) {
      let idx = 0;
      let rows = t.pledges.map((p) => {
        const u = t.users.find((usr) => usr.id === p.user_id);
        return {
          ...p,
          donor_name: u ? u.full_name : "Deleted user",
          donor_email: u ? u.email : "",
          donor_phone: u ? u.phone : null,
        };
      });
      if (q.includes("AND p.status = ?")) {
        const val = params[idx++];
        rows = rows.filter((r) => r.status === val);
      }
      if (q.includes("AND (u.full_name LIKE ?")) {
        const p1 = params[idx++];
        const p2 = params[idx++];
        const p3 = params[idx++];
        rows = rows.filter((r) => likeMatch(r.donor_name, p1) || likeMatch(r.donor_email, p2) || String(r.id) === String(p3));
      }
      const order = { Pending: 1, Approved: 2, Received: 3, Distributed: 4, Declined: 5, Cancelled: 6 };
      rows.sort((a, b) => (order[a.status] - order[b.status]) || b.created_at.localeCompare(a.created_at));
      return [rows, []];
    }
    if (q === "SELECT id FROM pledges WHERE user_id = ? AND status IN ('Pending', 'Approved') FOR UPDATE") {
      return [
        t.pledges.filter((p) => p.user_id == params[0] && ["Pending", "Approved"].includes(p.status)).map((p) => ({ id: p.id })),
        [],
      ];
    }
    if (q === "SELECT * FROM pledges WHERE id = ? FOR UPDATE") {
      return [t.pledges.filter((p) => p.id == params[0]).map((p) => ({ ...p })), []];
    }
    if (q === "SELECT * FROM pledges WHERE id = ? AND user_id = ? FOR UPDATE") {
      return [t.pledges.filter((p) => p.id == params[0] && p.user_id == params[1]).map((p) => ({ ...p })), []];
    }
    if (q.includes("SELECT pi.*, n.item_name, n.category_id, n.unit FROM pledge_items pi JOIN needs n")) {
      const rows = t.pledge_items
        .filter((pi) => pi.pledge_id == params[0])
        .map((pi) => {
          const n = t.needs.find((item) => item.id === pi.need_id);
          return { ...pi, item_name: n ? n.item_name : "", category_id: n ? n.category_id : null, unit: n ? n.unit : "pcs" };
        });
      return [rows, []];
    }
    if (q === "UPDATE pledge_items SET quantity_received = ? WHERE id = ?") {
      let affected = 0;
      t.pledge_items.forEach((pi) => {
        if (pi.id == params[1]) {
          pi.quantity_received = params[0];
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "UPDATE pledge_items SET quantity_distributed = quantity_received WHERE id = ?") {
      let affected = 0;
      t.pledge_items.forEach((pi) => {
        if (pi.id == params[0]) {
          pi.quantity_distributed = pi.quantity_received;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "UPDATE pledges SET status = 'Cancelled' WHERE id = ?") {
      let affected = 0;
      t.pledges.forEach((p) => {
        if (p.id == params[0]) {
          p.status = "Cancelled";
          p.updated_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "UPDATE pledges SET status = ? WHERE id = ?") {
      let affected = 0;
      t.pledges.forEach((p) => {
        if (p.id == params[1]) {
          p.status = params[0];
          p.updated_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "UPDATE pledges SET pickup_address = NULL, notes = NULL WHERE user_id = ?") {
      let affected = 0;
      t.pledges.forEach((p) => {
        if (p.user_id == params[0]) {
          p.pickup_address = null;
          p.notes = null;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q.includes("SELECT p.*, u.full_name AS donor_name, u.email AS donor_email FROM pledges p JOIN users u")) {
      const rows = t.pledges
        .filter((p) => p.id == params[0])
        .map((p) => {
          const u = t.users.find((usr) => usr.id === p.user_id);
          return { ...p, donor_name: u ? u.full_name : "Deleted user", donor_email: u ? u.email : "" };
        });
      return [rows, []];
    }
    if (q.includes("SELECT p.*, u.full_name, u.email FROM pledges p JOIN users u")) {
      const rows = t.pledges
        .filter((p) => p.id == params[0])
        .map((p) => {
          const u = t.users.find((usr) => usr.id === p.user_id);
          return { ...p, full_name: u ? u.full_name : "Deleted user", email: u ? u.email : "" };
        });
      return [rows, []];
    }
    if (q.includes("SELECT pi.quantity, pi.quantity_received, pi.quantity_distributed, n.item_name, n.unit FROM pledge_items")) {
      const rows = t.pledge_items
        .filter((pi) => pi.pledge_id == params[0])
        .sort((a, b) => a.id - b.id)
        .map((pi) => {
          const n = t.needs.find((item) => item.id === pi.need_id);
          return {
            quantity: pi.quantity,
            quantity_received: pi.quantity_received,
            quantity_distributed: pi.quantity_distributed,
            item_name: n ? n.item_name : "",
            unit: n ? n.unit : "pcs",
          };
        });
      return [rows, []];
    }
    if (q.includes("FROM pledge_events e LEFT JOIN users u")) {
      const rows = t.pledge_events
        .filter((e) => e.pledge_id == params[0])
        .sort((a, b) => a.id - b.id)
        .map((e) => {
          const u = t.users.find((usr) => usr.id === e.actor_id);
          return { status: e.status, note: e.note, created_at: e.created_at, actor_name: u ? u.full_name : null };
        });
      return [rows, []];
    }

    // 7. Inventory
    if (q.includes("FROM inventory_items i LEFT JOIN categories c")) {
      const rows = t.inventory_items
        .map((i) => {
          const c = t.categories.find((cat) => cat.id === i.category_id);
          return { ...i, category_name: c ? c.name : null };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
      return [rows, []];
    }
    if (q.includes("FROM inventory_movements m JOIN inventory_items i")) {
      const rows = t.inventory_movements
        .map((m) => {
          const i = t.inventory_items.find((it) => it.id === m.inventory_item_id);
          const u = t.users.find((usr) => usr.id === m.created_by);
          return {
            ...m,
            item_name: i ? i.name : "",
            unit: i ? i.unit : "pcs",
            actor_name: u ? u.full_name : null,
          };
        })
        .sort((a, b) => b.id - a.id)
        .slice(0, 100);
      return [rows, []];
    }
    if (q === "INSERT INTO inventory_items (name, category_id, unit) VALUES (?, ?, ?)") {
      return [
        insertRow("inventory_items", {
          need_id: null,
          name: params[0],
          category_id: params[1],
          unit: params[2],
          quantity_on_hand: 0,
          created_at: now,
        }),
        [],
      ];
    }
    if (q === "SELECT id FROM inventory_items WHERE need_id = ?") {
      return [t.inventory_items.filter((i) => i.need_id == params[0]).map((i) => ({ id: i.id })), []];
    }
    if (q === "INSERT INTO inventory_items (need_id, name, category_id, unit) VALUES (?, ?, ?, ?)") {
      return [
        insertRow("inventory_items", {
          need_id: params[0],
          name: params[1],
          category_id: params[2],
          unit: params[3],
          quantity_on_hand: 0,
          created_at: now,
        }),
        [],
      ];
    }
    if (q === "SELECT name, quantity_on_hand FROM inventory_items WHERE id = ? FOR UPDATE") {
      return [
        t.inventory_items
          .filter((i) => i.id == params[0])
          .map((i) => ({ name: i.name, quantity_on_hand: i.quantity_on_hand })),
        [],
      ];
    }
    if (q === "UPDATE inventory_items SET quantity_on_hand = quantity_on_hand + ? WHERE id = ?") {
      let affected = 0;
      t.inventory_items.forEach((i) => {
        if (i.id == params[1]) {
          i.quantity_on_hand += Number(params[0]);
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q.startsWith("INSERT INTO inventory_movements")) {
      return [
        insertRow("inventory_movements", {
          inventory_item_id: params[0],
          pledge_id: params[1],
          type: params[2],
          quantity: params[3],
          note: params[4],
          created_by: params[5],
          created_at: now,
        }),
        [],
      ];
    }

    // 8. Volunteers
    if (q === "SELECT id, status FROM volunteer_applications WHERE user_id = ?") {
      return [
        t.volunteer_applications.filter((a) => a.user_id == params[0]).map((a) => ({ id: a.id, status: a.status })),
        [],
      ];
    }
    if (q === "SELECT status FROM volunteer_applications WHERE user_id = ?") {
      return [t.volunteer_applications.filter((a) => a.user_id == params[0]).map((a) => ({ status: a.status })), []];
    }
    if (q.startsWith("UPDATE volunteer_applications SET phone = ?")) {
      let affected = 0;
      t.volunteer_applications.forEach((a) => {
        if (a.user_id == params[5]) {
          a.phone = params[0];
          a.availability = params[1];
          a.skills = params[2];
          a.motivation = params[3];
          a.agreed_code_of_conduct = 1;
          a.code_version = params[4];
          a.agreed_at = now;
          a.status = "Pending";
          a.admin_note = null;
          a.reviewed_by = null;
          a.reviewed_at = null;
          a.updated_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q.startsWith("INSERT INTO volunteer_applications")) {
      return [
        insertRow("volunteer_applications", {
          user_id: params[0],
          phone: params[1],
          availability: params[2],
          skills: params[3],
          motivation: params[4],
          agreed_code_of_conduct: 1,
          code_version: params[5],
          agreed_at: now,
          status: "Pending",
          admin_note: null,
          reviewed_by: null,
          reviewed_at: null,
          created_at: now,
          updated_at: now,
        }),
        [],
      ];
    }
    if (q === "SELECT * FROM volunteer_applications WHERE user_id = ?") {
      return [t.volunteer_applications.filter((a) => a.user_id == params[0]).map((a) => ({ ...a })), []];
    }
    if (q.includes("FROM volunteer_applications a JOIN users u ON u.id = a.user_id WHERE 1 = 1")) {
      let rows = t.volunteer_applications.map((a) => {
        const u = t.users.find((usr) => usr.id === a.user_id);
        return { ...a, full_name: u ? u.full_name : "", email: u ? u.email : "" };
      });
      if (q.includes("AND a.status = ?")) rows = rows.filter((r) => r.status === params[0]);
      const order = { Pending: 1, Approved: 2, Rejected: 3 };
      rows.sort((a, b) => (order[a.status] - order[b.status]) || b.created_at.localeCompare(a.created_at));
      return [rows, []];
    }
    if (q === "SELECT * FROM volunteer_applications WHERE id = ? FOR UPDATE") {
      return [t.volunteer_applications.filter((a) => a.id == params[0]).map((a) => ({ ...a })), []];
    }
    if (q.startsWith("UPDATE volunteer_applications SET status = ?")) {
      let affected = 0;
      t.volunteer_applications.forEach((a) => {
        if (a.id == params[3]) {
          a.status = params[0];
          a.admin_note = params[1];
          a.reviewed_by = params[2];
          a.reviewed_at = now;
          a.updated_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q.includes("SELECT s.title, s.shift_date FROM shift_signups ss JOIN shifts s")) {
      const rows = t.shift_signups
        .filter((ss) => ss.user_id == params[0] && ss.status === "Signed Up")
        .map((ss) => t.shifts.find((s) => s.id === ss.shift_id && s.status === "Scheduled" && s.shift_date >= today))
        .filter(Boolean)
        .map((s) => ({ title: s.title, shift_date: s.shift_date }));
      return [rows, []];
    }
    if (q.includes("UPDATE shift_signups SET status = 'Cancelled' WHERE user_id = ?")) {
      let affected = 0;
      const validShiftIds = new Set(t.shifts.filter((s) => s.status === "Scheduled" && s.shift_date >= today).map((s) => s.id));
      t.shift_signups.forEach((ss) => {
        if (ss.user_id == params[0] && ss.status === "Signed Up" && validShiftIds.has(ss.shift_id)) {
          ss.status = "Cancelled";
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q.includes("FROM volunteer_applications a JOIN users u ON u.id = a.user_id LEFT JOIN shift_signups ss")) {
      const rows = t.volunteer_applications
        .filter((a) => a.status === "Approved")
        .map((a) => {
          const u = t.users.find((usr) => usr.id === a.user_id);
          const signups = t.shift_signups.filter((ss) => ss.user_id === a.user_id);
          return {
            id: u ? u.id : a.user_id,
            full_name: u ? u.full_name : "",
            email: u ? u.email : "",
            phone: a.phone,
            skills: a.skills,
            availability: a.availability,
            reviewed_at: a.reviewed_at,
            total_hours: signups.filter((s) => s.status === "Attended").reduce((sum, s) => sum + Number(s.hours || 0), 0),
            shifts_attended: signups.filter((s) => s.status === "Attended").length,
            no_shows: signups.filter((s) => s.status === "No Show").length,
          };
        })
        .sort((a, b) => a.full_name.localeCompare(b.full_name));
      return [rows, []];
    }

    // 9. Shifts & Signups
    if (q.includes("AS my_status FROM shifts s LEFT JOIN donation_drives d")) {
      const uid = params[0];
      const rows = t.shifts
        .filter((s) => s.status === "Scheduled" && s.shift_date >= today)
        .map((s) => {
          const d = t.donation_drives.find((dr) => dr.id === s.drive_id);
          const filled = t.shift_signups.filter((ss) => ss.shift_id === s.id && ["Signed Up", "Attended"].includes(ss.status)).length;
          const my = t.shift_signups.find((ss) => ss.shift_id === s.id && ss.user_id == uid);
          return {
            ...s,
            drive_title: d ? d.title : null,
            filled,
            my_status: my ? my.status : null,
          };
        })
        .sort((a, b) => a.shift_date.localeCompare(b.shift_date) || a.start_time.localeCompare(b.start_time));
      return [rows, []];
    }
    if (q.includes("SELECT ss.id AS signup_id, ss.status AS signup_status")) {
      const rows = t.shift_signups
        .filter((ss) => ss.user_id == params[0])
        .map((ss) => {
          const s = t.shifts.find((sh) => sh.id === ss.shift_id);
          return {
            signup_id: ss.id,
            signup_status: ss.status,
            hours: ss.hours,
            checked_in_at: ss.checked_in_at,
            shift_id: s ? s.id : ss.shift_id,
            title: s ? s.title : "",
            location: s ? s.location : "",
            shift_date: s ? s.shift_date : "",
            start_time: s ? s.start_time : "",
            end_time: s ? s.end_time : "",
            shift_status: s ? s.status : "",
          };
        })
        .sort((a, b) => b.shift_date.localeCompare(a.shift_date) || b.start_time.localeCompare(a.start_time));
      return [rows, []];
    }
    if (q.includes("AS attended FROM shifts s LEFT JOIN donation_drives d")) {
      const rows = t.shifts
        .map((s) => {
          const d = t.donation_drives.find((dr) => dr.id === s.drive_id);
          const filled = t.shift_signups.filter((ss) => ss.shift_id === s.id && ["Signed Up", "Attended"].includes(ss.status)).length;
          const attended = t.shift_signups.filter((ss) => ss.shift_id === s.id && ss.status === "Attended").length;
          return { ...s, drive_title: d ? d.title : null, filled, attended };
        })
        .sort((a, b) => a.shift_date.localeCompare(b.shift_date) || a.start_time.localeCompare(b.start_time));
      return [rows, []];
    }
    if (q.includes("AS default_hours FROM shift_signups ss JOIN shifts s")) {
      const rows = t.shift_signups
        .filter((ss) => ss.id == params[0])
        .map((ss) => {
          const s = t.shifts.find((sh) => sh.id === ss.shift_id);
          return {
            id: ss.id,
            status: ss.status,
            shift_status: s ? s.status : "",
            is_future: s && s.shift_date > today ? 1 : 0,
            default_hours: s ? timeHoursDiff(s.start_time, s.end_time) : 0,
          };
        });
      return [rows, []];
    }
    if (q.startsWith("UPDATE shift_signups SET status = 'Attended'")) {
      let affected = 0;
      t.shift_signups.forEach((ss) => {
        if (ss.id == params[1]) {
          ss.status = "Attended";
          ss.hours = params[0];
          if (!ss.checked_in_at) ss.checked_in_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "UPDATE shift_signups SET status = ?, hours = NULL, checked_in_at = NULL WHERE id = ?") {
      let affected = 0;
      t.shift_signups.forEach((ss) => {
        if (ss.id == params[1]) {
          ss.status = params[0];
          ss.hours = null;
          ss.checked_in_at = null;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q.startsWith("INSERT INTO shifts")) {
      return [
        insertRow("shifts", {
          drive_id: params[0],
          title: params[1],
          description: params[2],
          location: params[3],
          shift_date: params[4],
          start_time: params[5],
          end_time: params[6],
          capacity: params[7],
          status: "Scheduled",
          created_at: now,
        }),
        [],
      ];
    }
    if (q.includes("AS filled FROM shifts s WHERE s.id = ? FOR UPDATE")) {
      const rows = t.shifts
        .filter((s) => s.id == params[0])
        .map((s) => ({
          ...s,
          filled: t.shift_signups.filter((ss) => ss.shift_id === s.id && ["Signed Up", "Attended"].includes(ss.status)).length,
        }));
      return [rows, []];
    }
    if (q.startsWith("UPDATE shifts SET drive_id = ?")) {
      let affected = 0;
      t.shifts.forEach((s) => {
        if (s.id == params[8]) {
          s.drive_id = params[0];
          s.title = params[1];
          s.description = params[2];
          s.location = params[3];
          s.shift_date = params[4];
          s.start_time = params[5];
          s.end_time = params[6];
          s.capacity = params[7];
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "UPDATE shift_signups SET reminder_sent_at = NULL WHERE shift_id = ?") {
      let affected = 0;
      t.shift_signups.forEach((ss) => {
        if (ss.shift_id == params[0]) {
          ss.reminder_sent_at = null;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "SELECT user_id FROM shift_signups WHERE shift_id = ? AND status = 'Signed Up'") {
      return [
        t.shift_signups.filter((ss) => ss.shift_id == params[0] && ss.status === "Signed Up").map((ss) => ({ user_id: ss.user_id })),
        [],
      ];
    }
    if (q === "SELECT status, shift_date > CURDATE() AS is_future FROM shifts WHERE id = ? FOR UPDATE") {
      return [
        t.shifts
          .filter((s) => s.id == params[0])
          .map((s) => ({ status: s.status, is_future: s.shift_date > today ? 1 : 0 })),
        [],
      ];
    }
    if (q === "UPDATE shift_signups SET status = 'No Show' WHERE shift_id = ? AND status = 'Signed Up'") {
      let affected = 0;
      t.shift_signups.forEach((ss) => {
        if (ss.shift_id == params[0] && ss.status === "Signed Up") {
          ss.status = "No Show";
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "UPDATE shift_signups SET status = 'Cancelled' WHERE shift_id = ? AND status = 'Signed Up'") {
      let affected = 0;
      t.shift_signups.forEach((ss) => {
        if (ss.shift_id == params[0] && ss.status === "Signed Up") {
          ss.status = "Cancelled";
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "UPDATE shifts SET status = ? WHERE id = ?") {
      let affected = 0;
      t.shifts.forEach((s) => {
        if (s.id == params[1]) {
          s.status = params[0];
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q.includes("FROM shift_signups ss JOIN users u ON u.id = ss.user_id WHERE ss.shift_id = ?")) {
      const order = { "Signed Up": 1, Attended: 2, "No Show": 3, Cancelled: 4 };
      const rows = t.shift_signups
        .filter((ss) => ss.shift_id == params[0])
        .map((ss) => {
          const u = t.users.find((usr) => usr.id === ss.user_id);
          return {
            id: ss.id,
            status: ss.status,
            hours: ss.hours,
            checked_in_at: ss.checked_in_at,
            full_name: u ? u.full_name : "",
            email: u ? u.email : "",
          };
        })
        .sort((a, b) => (order[a.status] - order[b.status]) || a.full_name.localeCompare(b.full_name));
      return [rows, []];
    }
    if (q === "SELECT *, shift_date < CURDATE() AS is_past FROM shifts WHERE id = ? FOR UPDATE") {
      return [
        t.shifts.filter((s) => s.id == params[0]).map((s) => ({ ...s, is_past: s.shift_date < today ? 1 : 0 })),
        [],
      ];
    }
    if (q === "SELECT id, status FROM shift_signups WHERE shift_id = ? AND user_id = ?") {
      return [
        t.shift_signups
          .filter((ss) => ss.shift_id == params[0] && ss.user_id == params[1])
          .map((ss) => ({ id: ss.id, status: ss.status })),
        [],
      ];
    }
    if (q === "SELECT COUNT(*) AS filled FROM shift_signups WHERE shift_id = ? AND status IN ('Signed Up','Attended')") {
      const filled = t.shift_signups.filter((ss) => ss.shift_id == params[0] && ["Signed Up", "Attended"].includes(ss.status)).length;
      return [[{ filled }], []];
    }
    if (q.startsWith("UPDATE shift_signups SET status = 'Signed Up'")) {
      let affected = 0;
      t.shift_signups.forEach((ss) => {
        if (ss.id == params[0]) {
          ss.status = "Signed Up";
          ss.hours = null;
          ss.checked_in_at = null;
          ss.reminder_sent_at = null;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q === "INSERT INTO shift_signups (shift_id, user_id) VALUES (?, ?)") {
      return [
        insertRow("shift_signups", {
          shift_id: Number(params[0]),
          user_id: Number(params[1]),
          status: "Signed Up",
          checked_in_at: null,
          hours: null,
          reminder_sent_at: null,
          created_at: now,
        }),
        [],
      ];
    }
    if (q.includes("UPDATE shift_signups ss JOIN shifts s ON s.id = ss.shift_id SET ss.status = 'Cancelled'")) {
      let affected = 0;
      if (q.includes("WHERE ss.shift_id = ?")) {
        t.shift_signups.forEach((ss) => {
          const s = t.shifts.find((sh) => sh.id === ss.shift_id);
          if (ss.shift_id == params[0] && ss.user_id == params[1] && ss.status === "Signed Up" && s && s.shift_date >= today) {
            ss.status = "Cancelled";
            affected++;
          }
        });
      } else {
        t.shift_signups.forEach((ss) => {
          const s = t.shifts.find((sh) => sh.id === ss.shift_id);
          if (ss.user_id == params[0] && ss.status === "Signed Up" && s && s.status === "Scheduled") {
            ss.status = "Cancelled";
            affected++;
          }
        });
      }
      return [{ affectedRows: affected }, []];
    }
    if (q === "SELECT * FROM shifts WHERE id = ?") {
      return [t.shifts.filter((s) => s.id == params[0]).map((s) => ({ ...s })), []];
    }

    // 10. Admin Dashboard & Exports
    if (q === "SELECT status, COUNT(*) AS count FROM pledges GROUP BY status") {
      const counts = new Map();
      t.pledges.forEach((p) => counts.set(p.status, (counts.get(p.status) || 0) + 1));
      return [[...counts.entries()].map(([status, count]) => ({ status, count })), []];
    }
    if (q.includes("FROM volunteer_applications") && q.includes("AS active")) {
      const active = t.volunteer_applications.filter((a) => a.status === "Approved").length;
      const pending = t.volunteer_applications.filter((a) => a.status === "Pending").length;
      return [[{ active, pending }], []];
    }
    if (q.includes("FROM inventory_items") && q.includes("AS units")) {
      const match = q.match(/quantity_on_hand\s*<=\s*(\d+)/);
      const limit = match ? Number(match[1]) : 10;
      const items = t.inventory_items.length;
      const units = t.inventory_items.reduce((sum, i) => sum + Number(i.quantity_on_hand), 0);
      const low = t.inventory_items.filter((i) => i.quantity_on_hand <= limit).length;
      return [[{ items, units, low }], []];
    }
    if (q.includes("AS upcoming") && q.includes("AS open_slots")) {
      const upcomingShifts = t.shifts.filter((s) => s.status === "Scheduled" && s.shift_date >= today);
      const open_slots = upcomingShifts.reduce((sum, s) => {
        const filled = t.shift_signups.filter((ss) => ss.shift_id === s.id && ["Signed Up", "Attended"].includes(ss.status)).length;
        return sum + Math.max(0, s.capacity - filled);
      }, 0);
      return [[{ upcoming: upcomingShifts.length, open_slots }], []];
    }
    if (q === "SELECT COALESCE(SUM(hours), 0) AS total FROM shift_signups WHERE status = 'Attended'") {
      const total = t.shift_signups
        .filter((ss) => ss.status === "Attended")
        .reduce((sum, ss) => sum + Number(ss.hours || 0), 0);
      return [[{ total }], []];
    }
    if (q.includes("AS item_count FROM pledges p JOIN users u")) {
      const rows = t.pledges
        .map((p) => {
          const u = t.users.find((usr) => usr.id === p.user_id);
          return {
            id: p.id,
            status: p.status,
            created_at: p.created_at,
            donor_name: u ? u.full_name : "Deleted user",
            item_count: t.pledge_items.filter((pi) => pi.pledge_id === p.id).length,
          };
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
        .slice(0, 5);
      return [rows, []];
    }
    if (q.includes("SELECT s.id, s.title, s.shift_date, s.start_time, s.end_time, s.capacity")) {
      const rows = t.shifts
        .filter((s) => s.status === "Scheduled" && s.shift_date >= today)
        .map((s) => ({
          id: s.id,
          title: s.title,
          shift_date: s.shift_date,
          start_time: s.start_time,
          end_time: s.end_time,
          capacity: s.capacity,
          filled: t.shift_signups.filter((ss) => ss.shift_id === s.id && ["Signed Up", "Attended"].includes(ss.status)).length,
        }))
        .sort((a, b) => a.shift_date.localeCompare(b.shift_date) || a.start_time.localeCompare(b.start_time))
        .slice(0, 5);
      return [rows, []];
    }
    if (q.includes("FROM pledge_items pi JOIN pledges p ON p.id = pi.pledge_id")) {
      let idx = 0;
      let rows = t.pledge_items.map((pi) => {
        const p = t.pledges.find((pl) => pl.id === pi.pledge_id);
        const u = p ? t.users.find((usr) => usr.id === p.user_id) : null;
        const n = t.needs.find((nd) => nd.id === pi.need_id);
        const c = n ? t.categories.find((cat) => cat.id === n.category_id) : null;
        return {
          id: p ? p.id : pi.pledge_id,
          pi_id: pi.id,
          created_at: p ? p.created_at : "",
          full_name: u ? u.full_name : "Deleted user",
          email: u ? u.email : "",
          category: c ? c.name : "",
          item_name: n ? n.item_name : "",
          unit: n ? n.unit : "pcs",
          quantity: pi.quantity,
          quantity_received: pi.quantity_received,
          quantity_distributed: pi.quantity_distributed,
          status: p ? p.status : "",
          delivery_method: p ? p.delivery_method : "",
          scheduled_date: p ? p.scheduled_date : null,
        };
      });
      if (q.includes("DATE(p.created_at) >= ?")) {
        const val = params[idx++];
        rows = rows.filter((r) => String(r.created_at).slice(0, 10) >= val);
      }
      if (q.includes("DATE(p.created_at) <= ?")) {
        const val = params[idx++];
        rows = rows.filter((r) => String(r.created_at).slice(0, 10) <= val);
      }
      if (q.includes("AND p.status = ?")) {
        const val = params[idx++];
        rows = rows.filter((r) => r.status === val);
      }
      rows.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id || a.pi_id - b.pi_id);
      return [rows, []];
    }
    if (q.includes("FROM shift_signups ss JOIN shifts s ON s.id = ss.shift_id JOIN users u")) {
      let idx = 0;
      let rows = t.shift_signups.map((ss) => {
        const s = t.shifts.find((sh) => sh.id === ss.shift_id);
        const u = t.users.find((usr) => usr.id === ss.user_id);
        return {
          id: s ? s.id : ss.shift_id,
          title: s ? s.title : "",
          shift_date: s ? s.shift_date : "",
          start_time: s ? s.start_time : "",
          end_time: s ? s.end_time : "",
          location: s ? s.location : "",
          shift_status: s ? s.status : "",
          full_name: u ? u.full_name : "",
          email: u ? u.email : "",
          status: ss.status,
          hours: ss.hours,
          checked_in_at: ss.checked_in_at,
        };
      });
      if (q.includes("s.shift_date >= ?")) {
        const val = params[idx++];
        rows = rows.filter((r) => r.shift_date >= val);
      }
      if (q.includes("s.shift_date <= ?")) {
        const val = params[idx++];
        rows = rows.filter((r) => r.shift_date <= val);
      }
      rows.sort(
        (a, b) =>
          b.shift_date.localeCompare(a.shift_date) ||
          a.start_time.localeCompare(b.start_time) ||
          a.full_name.localeCompare(b.full_name)
      );
      return [rows, []];
    }

    // 11. Email log & Reminders
    if (q === "SELECT id, to_email, subject, kind, status, error, created_at FROM email_log ORDER BY id DESC LIMIT 100") {
      return [[...t.email_log].sort((a, b) => b.id - a.id).slice(0, 100), []];
    }
    if (q.startsWith("INSERT INTO email_log")) {
      return [
        insertRow("email_log", {
          to_email: params[0],
          subject: params[1],
          kind: params[2],
          status: params[3],
          error: params[4],
          created_at: now,
        }),
        [],
      ];
    }
    if (q === "UPDATE email_log SET to_email = ? WHERE to_email = ?") {
      let affected = 0;
      t.email_log.forEach((l) => {
        if (l.to_email === params[1]) {
          l.to_email = params[0];
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }
    if (q.includes("DATE_ADD(CURDATE(), INTERVAL 1 DAY)")) {
      const tomorrow = dayOffset(1);
      const rows = t.shift_signups
        .filter((ss) => {
          if (ss.status !== "Signed Up" || ss.reminder_sent_at !== null) return false;
          const s = t.shifts.find((sh) => sh.id === ss.shift_id);
          return s && s.status === "Scheduled" && s.shift_date === tomorrow;
        })
        .map((ss) => ({ id: ss.id, user_id: ss.user_id, shift_id: ss.shift_id }));
      return [rows, []];
    }
    if (q === "UPDATE shift_signups SET reminder_sent_at = NOW() WHERE id = ?") {
      let affected = 0;
      t.shift_signups.forEach((ss) => {
        if (ss.id == params[0]) {
          ss.reminder_sent_at = now;
          affected++;
        }
      });
      return [{ affectedRows: affected }, []];
    }

    console.warn("[mockDb] Unmatched query:", q);
    return [[], []];
  }

  return {
    execute: (sql, params) => runQuery(sql, params),
    query: (sql, params) => runQuery(sql, params),
    getConnection: async () => {
      let snapshot = null;
      return {
        execute: (sql, params) => runQuery(sql, params),
        query: (sql, params) => runQuery(sql, params),
        beginTransaction: async () => {
          snapshot = JSON.stringify(state);
        },
        commit: async () => {
          snapshot = null;
        },
        rollback: async () => {
          if (snapshot) {
            state = JSON.parse(snapshot);
            snapshot = null;
          }
        },
        release: () => {},
      };
    },
  };
}

module.exports = createMockDb;
