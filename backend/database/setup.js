// Creates the database, the tables and (on an empty database) demo data.
// Usage: npm run db:setup
require("dotenv").config();
const mysql = require("mysql2/promise");
const { getDbConfig } = require("../config/db");
const { applySchema, seedDemoData } = require("./bootstrap");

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

  try {
    await conn.query(`USE \`${dbName}\``);
  } catch {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conn.query(`USE \`${dbName}\``);
  }

  await applySchema(conn);
  console.log("Tables are ready.");

  const seeded = await seedDemoData(conn);
  if (!seeded) {
    console.log("Database already has users, so demo data was skipped.");
  } else {
    console.log("\nDemo data created. Sign in with:");
    console.log("  Admin      careconnect.adminuser@gmail.com  newPasswordAdmin123!");
    console.log("  Donor      donor@careconnect.test           Password123!");
    console.log("  Volunteer  volunteer@careconnect.test       Password123!");
    console.log("  Applicant  applicant@careconnect.test       Password123!  (application pending review)");
  }
  await conn.end();
}

main().catch((error) => {
  console.error("Setup failed:", error.message);
  process.exit(1);
});
