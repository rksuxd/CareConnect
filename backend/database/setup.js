// Creates the database, the tables and (on an empty database) demo data.
// Usage: npm run db:setup
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const { getDbConfig } = require("../config/db");

const pad = (n) => String(n).padStart(2, "0");
function day(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function main() {
  const cfg = getDbConfig() || {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "careconnect",
  };
  const dbName = cfg.database || "careconnect";
  const { database: _ignored, ...connConfig } = cfg;
  const conn = await mysql.createConnection({
    ...connConfig,
    multipleStatements: true,
  });

  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${dbName}\``);
  await conn.query(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));
  console.log("Tables are ready.");

  const [[{ total }]] = await conn.query("SELECT COUNT(*) AS total FROM users");
  if (total > 0) {
    console.log("Database already has users, so demo data was skipped.");
    await conn.end();
    return;
  }

  const insert = async (sql, params = []) => (await conn.execute(sql, params))[0].insertId;
  const hash = (pw) => bcrypt.hash(pw, 10);

  // Users
  const makeUser = async (name, email, password, role = "member", phone = null) =>
            insert("INSERT INTO users (full_name, email, password_hash, role, phone, email_verified_at) VALUES (?,?,?,?,?,NOW())", [
      name, email, await hash(password), role, phone,
    ]);
  const admin = await makeUser("Care Admin", "careconnect.adminuser@gmail.com", "newPasswordAdmin123!", "admin");
  const maria = await makeUser("Maria Santos", "donor@careconnect.test", "Password123!", "member", "0917 000 1111");
  const juan = await makeUser("Juan Dela Cruz", "juan@careconnect.test", "Password123!");
  const ana = await makeUser("Ana Reyes", "volunteer@careconnect.test", "Password123!", "member", "0917 000 2222");
  const pedro = await makeUser("Pedro Lim", "applicant@careconnect.test", "Password123!", "member", "0917 000 3333");

  // Categories
  const cat = {};
  for (const [name, slug] of [
    ["Food and Water", "food"],
    ["Clothing and Bedding", "clothing"],
    ["Hygiene and Health", "hygiene"],
    ["School Supplies", "school-supplies"],
    ["Household", "household"],
  ]) {
    cat[slug] = await insert("INSERT INTO categories (name, slug) VALUES (?,?)", [name, slug]);
  }

  // Drives
  const school = await insert(
    "INSERT INTO donation_drives (title, description, start_date, end_date, status) VALUES (?,?,?,?,?)",
    ["Back to School Drive", "Bags, notebooks and supplies so every child can start the school year ready.", day(-10), day(30), "Active"]
  );
  const relief = await insert(
    "INSERT INTO donation_drives (title, description, start_date, end_date, status) VALUES (?,?,?,?,?)",
    ["Relief Packs for Flood Families", "Food, water and basics for families displaced by recent flooding.", day(-3), day(21), "Active"]
  );
  const holiday = await insert(
    "INSERT INTO donation_drives (title, description, start_date, end_date, status) VALUES (?,?,?,?,?)",
    ["Holiday Giving Drive", "Gifts for children in partner shelters. Opens soon.", day(30), day(60), "Planned"]
  );

  // Needs
  const need = {};
  const makeNeed = async (key, drive, category, name, description, unit, qty, priority) => {
    need[key] = await insert(
      `INSERT INTO needs (drive_id, category_id, item_name, description, unit, quantity_needed, priority)
       VALUES (?,?,?,?,?,?,?)`,
      [drive, cat[category], name, description, unit, qty, priority]
    );
  };
  await makeNeed("rice", relief, "food", "Rice (25 kg sacks)", "Sealed 25 kg sacks of rice for relief packs.", "sack", 60, "Urgent");
  await makeNeed("sardines", relief, "food", "Canned sardines", "Sealed cans, 155 g or similar, with at least 6 months before expiry.", "can", 400, "High");
  await makeNeed("water", relief, "food", "Bottled drinking water (1 L)", "Sealed 1 liter bottles of drinking water.", "bottle", 500, "Urgent");
  await makeNeed("blankets", relief, "clothing", "Blankets", "Clean, new or lightly used blankets.", "pcs", 120, "High");
  await makeNeed("shirts", relief, "clothing", "Adult t-shirts", "Clean t-shirts in sizes M to XL.", "pcs", 200, "Medium");
  await makeNeed("hygiene", relief, "hygiene", "Hygiene kits", "One bar of soap, toothpaste and a toothbrush per kit.", "kit", 150, "High");
  await makeNeed("mats", relief, "household", "Sleeping mats", "Foldable sleeping mats for evacuation centers.", "pcs", 90, "Medium");
  await makeNeed("notebooks", school, "school-supplies", "Notebooks", "Ruled notebooks, 80 leaves.", "pcs", 500, "Medium");
  await makeNeed("pens", school, "school-supplies", "Pens and pencils", "Boxes of ballpens or pencils.", "box", 100, "Low");
  await makeNeed("bags", school, "school-supplies", "School bags", "New or sturdy used school bags.", "pcs", 80, "High");
  await makeNeed("toys", holiday, "household", "New toys", "Unwrapped new toys for ages 3 to 12.", "pcs", 150, "Low");

  // Pledges at different points of the lifecycle
  const makePledge = async (userId, status, method, scheduled, items) => {
    const id = await insert(
      "INSERT INTO pledges (user_id, status, delivery_method, scheduled_date, notes) VALUES (?,?,?,?,?)",
      [userId, status, method, scheduled, null]
    );
    for (const [key, quantity, received = 0, distributed = 0] of items) {
      await insert(
        "INSERT INTO pledge_items (pledge_id, need_id, quantity, quantity_received, quantity_distributed) VALUES (?,?,?,?,?)",
        [id, need[key], quantity, received, distributed]
      );
    }
    return id;
  };
  const event = (pledgeId, status, note, actor) =>
    insert("INSERT INTO pledge_events (pledge_id, status, note, actor_id) VALUES (?,?,?,?)", [pledgeId, status, note, actor]);
  const invItem = async (key, name, category, unit) =>
    insert("INSERT INTO inventory_items (need_id, name, category_id, unit) VALUES (?,?,?,?)", [need[key], name, cat[category], unit]);
  const move = (inv, pledgeId, type, qty, note) =>
    conn.execute(
      `INSERT INTO inventory_movements (inventory_item_id, pledge_id, type, quantity, note, created_by) VALUES (?,?,?,?,?,?)`,
      [inv, pledgeId, type, qty, note, admin]
    );

  const p1 = await makePledge(maria, "Pending", "Drop-off", day(3), [["rice", 5], ["water", 50]]);
  await event(p1, "Pending", "Pledge submitted", maria);

  const p2 = await makePledge(juan, "Approved", "Pickup", day(2), [["blankets", 20]]);
  await event(p2, "Pending", "Pledge submitted", juan);
  await event(p2, "Approved", "Pickup arranged with donor", admin);

  const p3 = await makePledge(maria, "Received", "Drop-off", day(-2), [["sardines", 100, 100], ["notebooks", 60, 58]]);
  await event(p3, "Pending", "Pledge submitted", maria);
  await event(p3, "Approved", null, admin);
  await event(p3, "Received", "Counted at the warehouse", admin);
  const invSardines = await invItem("sardines", "Canned sardines", "food", "can");
  const invNotebooks = await invItem("notebooks", "Notebooks", "school-supplies", "pcs");
  await conn.execute("UPDATE inventory_items SET quantity_on_hand = 100 WHERE id = ?", [invSardines]);
  await conn.execute("UPDATE inventory_items SET quantity_on_hand = 58 WHERE id = ?", [invNotebooks]);
  await move(invSardines, p3, "IN", 100, "Received from pledge");
  await move(invNotebooks, p3, "IN", 58, "Received from pledge");

  const p4 = await makePledge(juan, "Distributed", "Drop-off", day(-8), [["hygiene", 30, 30, 30]]);
  await event(p4, "Pending", "Pledge submitted", juan);
  await event(p4, "Approved", null, admin);
  await event(p4, "Received", null, admin);
  await event(p4, "Distributed", "Given to Barangay evacuation center", admin);
  const invHygiene = await invItem("hygiene", "Hygiene kits", "hygiene", "kit");
  await move(invHygiene, p4, "IN", 30, "Received from pledge");
  await move(invHygiene, p4, "OUT", 30, "Given to Barangay evacuation center");

  // Volunteers
  const availability = JSON.stringify({ Sat: ["Morning", "Afternoon"], Sun: ["Morning"], Wed: ["Evening"] });
  await insert(
    `INSERT INTO volunteer_applications
       (user_id, phone, availability, skills, motivation, agreed_code_of_conduct, code_version, agreed_at, status, reviewed_by, reviewed_at)
     VALUES (?,?,?,?,?,1,'1.0',NOW(),'Approved',?,NOW())`,
    [ana, "0917 000 2222", availability, "First aid, sorting", "I want to help families in my community.", admin]
  );
  await insert(
    `INSERT INTO volunteer_applications
       (user_id, phone, availability, skills, motivation, agreed_code_of_conduct, code_version, agreed_at, status)
     VALUES (?,?,?,?,?,1,'1.0',NOW(),'Pending')`,
    [pedro, "0917 000 3333", JSON.stringify({ Sat: ["Morning"], Sun: ["Afternoon"] }), "Driving, lifting", "I have free weekends and a pickup truck."]
  );

  // Shifts
  const makeShift = (drive, title, description, location, date, start, end, capacity, status = "Scheduled") =>
    insert(
      `INSERT INTO shifts (drive_id, title, description, location, shift_date, start_time, end_time, capacity, status)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [drive, title, description, location, date, start, end, capacity, status]
    );
  const past = await makeShift(null, "Warehouse sorting", "Sort and shelve donated goods.", "CareConnect Warehouse", day(-5), "09:00", "13:00", 10, "Completed");
  await conn.execute(
    "INSERT INTO shift_signups (shift_id, user_id, status, checked_in_at, hours) VALUES (?,?,?,?,?)",
    [past, ana, "Attended", `${day(-5)} 09:05:00`, 4]
  );
  const s1 = await makeShift(relief, "Pack relief goods (morning)", "Pack rice, canned goods and water into family relief packs.", "CareConnect Warehouse", day(2), "09:00", "12:00", 12);
  await makeShift(relief, "Pack relief goods (afternoon)", "Pack rice, canned goods and water into family relief packs.", "CareConnect Warehouse", day(2), "13:00", "16:00", 12);
  await makeShift(null, "Sort incoming donations", "Check, count and shelve newly received donations.", "CareConnect Warehouse", day(4), "09:00", "13:00", 8);
  await makeShift(school, "School supplies distribution", "Hand out school bags and notebooks to students and families.", "Barangay covered court", day(9), "08:00", "12:00", 15);
  await conn.execute("INSERT INTO shift_signups (shift_id, user_id) VALUES (?,?)", [s1, ana]);

  console.log("\nDemo data created. Sign in with:");
  console.log("  Admin      admin@careconnect.test      Admin123!");
  console.log("  Donor      donor@careconnect.test      Password123!");
  console.log("  Volunteer  volunteer@careconnect.test  Password123!");
  console.log("  Applicant  applicant@careconnect.test  Password123!  (application pending review)");
  await conn.end();
}

main().catch((error) => {
  console.error("Setup failed:", error.message);
  process.exit(1);
});
