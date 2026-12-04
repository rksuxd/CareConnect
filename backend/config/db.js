const mysql = require("mysql2/promise");
const createMockDb = require("./mockDb");
const { ensureDatabaseReady } = require("../database/bootstrap");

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

let db;
const dbConfig = getDbConfig();

if (dbConfig) {
  try {
    const pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || (process.env.VERCEL ? 5 : 10),
      // Return DATE, TIME and DATETIME values as plain strings so the browser never shifts them by time zone
      dateStrings: true,
    });

    let initPromise = null;
    const ensureReady = () => {
      if (!initPromise) {
        initPromise = ensureDatabaseReady(pool, dbConfig).catch((err) => {
          initPromise = null;
          throw err;
        });
      }
      return initPromise;
    };

    db = {
      execute: async (...args) => {
        await ensureReady();
        return pool.execute(...args);
      },
      query: async (...args) => {
        await ensureReady();
        return pool.query(...args);
      },
      getConnection: async () => {
        await ensureReady();
        return pool.getConnection();
      },
      end: () => pool.end(),
    };
  } catch (err) {
    console.warn(`[CareConnect] MySQL pool creation failed (${err.message}) — using in-memory mock DB`);
    db = createMockDb();
  }
} else {
  console.warn("[CareConnect] No MySQL connection configured — using in-memory mock DB with demo data");
  db = createMockDb();
}

module.exports = db;
module.exports.getDbConfig = getDbConfig;
