// Sends email through any SMTP account (Gmail, Outlook, Brevo, SendGrid, Mailtrap and so on).
// If SMTP is not configured the message is printed to the server console instead, so the app
// still works in development. A failed email never breaks the request that triggered it.
const nodemailer = require("nodemailer");
const db = require("../config/db");

let transporter = null;

function isConfigured() {
  return Boolean(process.env.SMTP_HOST);
}

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: String(process.env.SMTP_SECURE || "false").toLowerCase() === "true",
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });
  }
  return transporter;
}

async function record(to, subject, kind, status, error = null) {
  try {
    await db.execute("INSERT INTO email_log (to_email, subject, kind, status, error) VALUES (?, ?, ?, ?, ?)", [
      to, subject.slice(0, 255), kind || null, status, error ? String(error).slice(0, 250) : null,
    ]);
  } catch {
    // The log is a convenience, never a reason to fail
  }
}

// Returns true when the message was handed to the mail server
async function sendMail({ to, subject, html, text, kind }) {
  if (!to) return false;

  if (!isConfigured()) {
    console.log(`[email not sent, SMTP is not configured] To: ${to} | Subject: ${subject}\n${text}\n`);
    await record(to, subject, kind, "Logged");
    return false;
  }

  try {
    await getTransporter().sendMail({
      from: process.env.MAIL_FROM || "CareConnect <no-reply@careconnect.local>",
      to,
      subject,
      html,
      text,
    });
    await record(to, subject, kind, "Sent");
    return true;
  } catch (error) {
    console.error(`Email to ${to} failed: ${error.message}`);
    await record(to, subject, kind, "Failed", error.message);
    return false;
  }
}

module.exports = { sendMail, isConfigured };