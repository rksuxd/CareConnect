const mysql = require("mysql2/promise");
const createMockDb = require("./mockDb");

function getDbConfig() {
  const urlString = process.env.DATABASE_URL || process.env.MYSQL_PUBLIC_URL || process.env.MYSQL_URL;
  if (urlString) {
    const parsed = new URL(urlString);
    const sslParam = parsed.searchParams.get("ssl-mode") || parsed.searchParams.get("ssl");
    const useSsl =
      String(process.env.DB_SSL || "").toLowerCase() === "true" ||
      ["true", "required", "verify_ca", "verify_identity"].includes(String(sslParam || "").toLowerCase());

    return {
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, "") || process.env.DB_NAME || "careconnect",
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    };
  }

  if (process.env.DB_HOST) {
    const useSsl = String(process.env.DB_SSL || "").toLowerCase() === "true";
    return {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    };
  }

  return null;
}

let pool;
const dbConfig = getDbConfig();

if (dbConfig) {
  try {
    pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || (process.env.VERCEL ? 5 : 10),
      // Return DATE, TIME and DATETIME values as plain strings so the browser never shifts them by time zone
      dateStrings: true,
    });
  } catch (err) {
    console.warn(`[CareConnect] MySQL pool creation failed (${err.message}) — using in-memory mock DB`);
    pool = createMockDb();
  }
} else {
  console.warn("[CareConnect] No MySQL connection configured — using in-memory mock DB with demo data");
  pool = createMockDb();
}

module.exports = pool;
module.exports.getDbConfig = getDbConfig;
