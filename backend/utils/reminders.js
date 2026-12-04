// Emails every signed-up volunteer the day before their shift.
// Runs once an hour while the server is up and never sends the same reminder twice.
const db = require("../config/db");
const { isConfigured } = require("./mailer");
const notify = require("./notify");

async function ensureSchema() {
  await db.query(`CREATE TABLE IF NOT EXISTS email_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    to_email VARCHAR(190) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    kind VARCHAR(40) NULL,
    status ENUM('Sent','Failed','Logged') NOT NULL,
    error VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email_log_created (created_at)
  ) ENGINE=InnoDB`);

  await db.query(`CREATE TABLE IF NOT EXISTS password_resets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL,
    used_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_reset_token (token_hash),
    INDEX idx_reset_user (user_id),
    CONSTRAINT fk_resets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`);

  await db.query(`CREATE TABLE IF NOT EXISTS email_verifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL,
    used_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_verification_token (token_hash),
    INDEX idx_verification_user (user_id),
    CONSTRAINT fk_verifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`);

  // Databases created before email verification get the new column here. Everyone who already
  // has an account is marked verified once, so nobody is locked out by the upgrade.
  const [verifiedCol] = await db.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'email_verified_at'`
  );
  if (!verifiedCol.length) {
    await db.query("ALTER TABLE users ADD COLUMN email_verified_at DATETIME NULL");
    await db.query("UPDATE users SET email_verified_at = NOW() WHERE email_verified_at IS NULL");
  }
    // Databases created before account deletion get the new column here
  const [deletedCol] = await db.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'deleted_at'`
  );
  if (!deletedCol.length) await db.query("ALTER TABLE users ADD COLUMN deleted_at DATETIME NULL");

  // Databases created before email support get the new column here
  const [cols] = await db.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'shift_signups' AND COLUMN_NAME = 'reminder_sent_at'`
  );
  if (!cols.length) await db.query("ALTER TABLE shift_signups ADD COLUMN reminder_sent_at DATETIME NULL");
}

async function sendDueReminders() {
  if (!isConfigured()) return;
  const [due] = await db.query(
    `SELECT ss.id, ss.user_id, ss.shift_id
     FROM shift_signups ss JOIN shifts s ON s.id = ss.shift_id
     WHERE ss.status = 'Signed Up' AND s.status = 'Scheduled'
       AND ss.reminder_sent_at IS NULL
       AND s.shift_date = DATE_ADD(CURDATE(), INTERVAL 1 DAY)`
  );
  for (const row of due) {
    if (await notify.shiftReminder(row.shift_id, row.user_id)) {
      await db.execute("UPDATE shift_signups SET reminder_sent_at = NOW() WHERE id = ?", [row.id]);
    }
  }
}

// The database is prepared by ensureSchema() before the server starts listening (see server.js)
function start() {
  const run = () => sendDueReminders().catch((error) => console.error(`Reminder error: ${error.message}`));
  setTimeout(run, 30 * 1000);
  setInterval(run, 60 * 60 * 1000).unref();
}

module.exports = { start, ensureSchema, sendDueReminders };