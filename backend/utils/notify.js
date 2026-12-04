// Looks up the data an email needs and sends it. Every function here is safe to call without
// await after a request has finished: it never throws, so email problems cannot break the app.
const db = require("../config/db");
const { sendMail } = require("./mailer");
const t = require("./emailTemplates");

function safe(fn) {
  return async (...args) => {
    try {
      await fn(...args);
    } catch (error) {
      console.error(`Notification error: ${error.message}`);
    }
  };
}

async function loadPledge(id) {
  const [rows] = await db.execute(
    "SELECT p.*, u.full_name, u.email FROM pledges p JOIN users u ON u.id = p.user_id WHERE p.id = ?",
    [id]
  );
  if (!rows.length) return null;
  const [items] = await db.execute(
    `SELECT pi.quantity, pi.quantity_received, pi.quantity_distributed, n.item_name, n.unit
     FROM pledge_items pi JOIN needs n ON n.id = pi.need_id WHERE pi.pledge_id = ? ORDER BY pi.id`,
    [id]
  );
  return { ...rows[0], items };
}

async function loadUser(id) {
  const [rows] = await db.execute("SELECT id, full_name, email FROM users WHERE id = ?", [id]);
  return rows[0] || null;
}

async function loadShift(id) {
  const [rows] = await db.execute("SELECT * FROM shifts WHERE id = ?", [id]);
  return rows[0] || null;
}

// Optional address that is told when something new needs the admin's attention
function adminAddress() {
  return process.env.ADMIN_NOTIFY_EMAIL || null;
}

async function deliver(to, message, kind) {
  return sendMail({ to, kind, ...message });
}

// Sent to the old address after the account was anonymized, so it takes the details directly.
// The old address is then removed from the email log as well.
const accountDeleted = safe(async (email, name, anonymizedEmail) => {
  await deliver(email, t.accountDeleted(name), "account_deleted");
  await db.execute("UPDATE email_log SET to_email = ? WHERE to_email = ?", [anonymizedEmail, email]);
});

const verifyEmail = safe(async (userId, token, hours) => {
  const user = await loadUser(userId);
  if (!user) return;
  await deliver(user.email, t.verifyEmail(user, token, hours), "email_verification");
});

const passwordReset = safe(async (userId, token, minutes) => {
  const user = await loadUser(userId);
  if (!user) return;
  await deliver(user.email, t.passwordReset(user, token, minutes), "password_reset");
});

const passwordChanged = safe(async (userId) => {
  const user = await loadUser(userId);
  if (!user) return;
  await deliver(user.email, t.passwordChanged(user), "password_changed");
});

const pledgeSubmitted = safe(async (pledgeId) => {
  const pledge = await loadPledge(pledgeId);
  if (!pledge) return;
  await deliver(pledge.email, t.pledgeSubmitted(pledge), "pledge_submitted");
  if (adminAddress()) await deliver(adminAddress(), t.adminNewPledge(pledge), "admin_new_pledge");
});

const pledgeStatus = safe(async (pledgeId, status, note) => {
  const pledge = await loadPledge(pledgeId);
  if (!pledge) return;
  await deliver(pledge.email, t.pledgeStatus(pledge, status, note), `pledge_${status.toLowerCase()}`);
});

const applicationSubmitted = safe(async (userId) => {
  const user = await loadUser(userId);
  if (!user) return;
  await deliver(user.email, t.applicationSubmitted(user), "application_submitted");
  if (adminAddress()) await deliver(adminAddress(), t.adminNewApplication(user), "admin_new_application");
});

const applicationDecision = safe(async (userId, status, note, extra) => {
  const user = await loadUser(userId);
  if (!user) return;
  await deliver(user.email, t.applicationDecision(user, status, note, extra), `application_${status.toLowerCase()}`);
});

const shiftSignup = safe(async (shiftId, userId) => {
  const [user, shift] = await Promise.all([loadUser(userId), loadShift(shiftId)]);
  if (user && shift) await deliver(user.email, t.shiftSignup(user, shift), "shift_signup");
});

const signupCancelled = safe(async (shiftId, userId) => {
  const [user, shift] = await Promise.all([loadUser(userId), loadShift(shiftId)]);
  if (user && shift) await deliver(user.email, t.signupCancelled(user, shift), "signup_cancelled");
});

// Sends one email per volunteer
async function toEachVolunteer(shiftId, userIds, build, kind) {
  const shift = await loadShift(shiftId);
  if (!shift) return;
  for (const userId of userIds) {
    const user = await loadUser(userId);
    if (user) await deliver(user.email, build(user, shift), kind);
  }
}

const shiftCancelled = safe((shiftId, userIds) => toEachVolunteer(shiftId, userIds, t.shiftCancelled, "shift_cancelled"));
const shiftUpdated = safe((shiftId, userIds) => toEachVolunteer(shiftId, userIds, t.shiftUpdated, "shift_updated"));

// Returns true when the reminder was handed to the mail server
async function shiftReminder(shiftId, userId) {
  try {
    const [user, shift] = await Promise.all([loadUser(userId), loadShift(shiftId)]);
    if (!user || !shift) return false;
    return await deliver(user.email, t.shiftReminder(user, shift), "shift_reminder");
  } catch (error) {
    console.error(`Notification error: ${error.message}`);
    return false;
  }
}

module.exports = {
  accountDeleted,
  verifyEmail,  
  passwordReset,
  passwordChanged,
  pledgeSubmitted,
  pledgeStatus,
  applicationSubmitted,
  applicationDecision,
  shiftSignup,
  signupCancelled,
  shiftCancelled,
  shiftUpdated,
  shiftReminder,
};