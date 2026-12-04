const mysql = require("mysql2/promise");
const createMockDb = require("./mockDb");

let pool;
if (process.env.DB_HOST) {
  try {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      // Return DATE, TIME and DATETIME values as plain strings so the browser never shifts them by time zone
      dateStrings: true,
    });
  } catch (err) {
    console.warn(`[AI Studio] MySQL pool creation failed (${err.message}) — using in-memory mock DB`);
    pool = createMockDb();
  }
} else {
  console.warn("[AI Studio] DB_HOST not configured — using in-memory mock DB with demo data");
  pool = createMockDb();
}

module.exports = pool;
