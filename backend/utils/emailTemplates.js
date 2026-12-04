// Email wording and layout. Every template returns { subject, html, text }.
// Colors match the website: red 2347 C, icy blue P 115-9 U and off-white P 1-1 C.

const RED = "#e10600";
const INK = "#14202c";
const SKY = "#dce9f2";
const SKY_LIGHT = "#f2f7fb";
const PAPER = "#f7f6f1";

const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const clientUrl = () => (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");

function formatDate(value) {
  if (!value) return "";
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

function formatTime(value) {
  if (!value) return "";
  const [h, m] = String(value).split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

const shiftWhen = (shift) => `${formatDate(shift.shift_date)}, ${formatTime(shift.start_time)} to ${formatTime(shift.end_time)}`;

// Builds both the HTML and the plain text version from one description
function render({ subject, heading, intro, details = [], note, outro, cta }) {
  const detailRows = details
    .filter(([, value]) => value)
    .map(
      ([label, value]) => `<tr>
        <td style="padding:6px 0;color:#56728a;font-size:14px;vertical-align:top;width:34%">${esc(label)}</td>
        <td style="padding:6px 0;font-size:14px;font-weight:bold;vertical-align:top">${esc(value).replace(/\n/g, "<br>")}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="en"><body style="margin:0;padding:0;background:${PAPER};font-family:Arial,Helvetica,sans-serif;color:${INK}">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(intro)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px">
    <tr><td style="background:${INK};border-radius:16px 16px 0 0;padding:20px 28px;color:#ffffff;font-size:20px;font-weight:bold">
      CareConnect
    </td></tr>
    <tr><td style="background:#fffefb;border:1px solid ${SKY};border-top:4px solid ${RED};border-radius:0 0 16px 16px;padding:28px">
      <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;color:${INK}">${esc(heading)}</h1>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.6">${esc(intro)}</p>
      ${detailRows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${SKY_LIGHT};border-radius:12px;margin:0 0 18px"><tr><td style="padding:12px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${detailRows}</table></td></tr></table>` : ""}
      ${note ? `<p style="margin:0 0 18px;padding:12px 16px;background:${SKY};border-radius:12px;font-size:14px;line-height:1.6"><strong>${esc(note.label)}:</strong> ${esc(note.text)}</p>` : ""}
      ${outro ? `<p style="margin:0 0 22px;font-size:15px;line-height:1.6">${esc(outro)}</p>` : ""}
      ${cta ? `<p style="margin:0 0 6px"><a href="${esc(cta.url)}" style="display:inline-block;background:${RED};color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:12px 22px;border-radius:10px">${esc(cta.label)}</a></p>` : ""}
    </td></tr>
    <tr><td style="padding:16px 8px;font-size:12px;line-height:1.5;color:#56728a;text-align:center">
      You are receiving this email because you have an account on CareConnect.
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

  const text = [
    heading,
    "",
    intro,
    "",
    ...details.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`),
    ...(details.some(([, value]) => value) ? [""] : []),
    ...(note ? [`${note.label}: ${note.text}`, ""] : []),
    ...(outro ? [outro, ""] : []),
    ...(cta ? [`${cta.label}: ${cta.url}`, ""] : []),
    "CareConnect",
  ].join("\n");

  return { subject, html, text };
}

const itemLines = (items, field = "quantity") =>
  items.map((item) => `${item[field]} ${item.unit} of ${item.item_name}`).join("\n");

// ---------- Pledges ----------

function pledgeSubmitted(pledge) {
  return render({
    subject: `We received your pledge #${pledge.id}`,
    heading: "Thank you for your pledge",
    intro: `Hi ${pledge.full_name}, we received your donation pledge. Our team will review it and email you as soon as it is approved.`,
    details: [
      ["Pledge", `#${pledge.id}`],
      ["Items", itemLines(pledge.items)],
      ["Delivery", pledge.delivery_method],
      ["Preferred date", pledge.scheduled_date ? formatDate(pledge.scheduled_date) : ""],
      ["Pickup address", pledge.pickup_address],
    ],
    cta: { label: "Follow your pledge", url: `${clientUrl()}/my/pledges/${pledge.id}` },
  });
}

function pledgeStatus(pledge, status, note) {
  const name = pledge.full_name;
  const url = `${clientUrl()}/my/pledges/${pledge.id}`;
  const base = { details: [["Pledge", `#${pledge.id}`], ["Items", itemLines(pledge.items)]], cta: { label: "View your pledge", url } };

  if (status === "Approved") {
    const pickup = pledge.delivery_method === "Pickup";
    return render({
      ...base,
      subject: `Your pledge #${pledge.id} was approved`,
      heading: "Your pledge was approved",
      intro: pickup
        ? `Hi ${name}, good news. Your pledge was approved and our team will arrange to pick it up from ${pledge.pickup_address}.`
        : `Hi ${name}, good news. Your pledge was approved. Please bring your items to the charity${pledge.scheduled_date ? ` on ${formatDate(pledge.scheduled_date)}` : ""}.`,
      note: note ? { label: "Note from the team", text: note } : undefined,
    });
  }
  if (status === "Declined") {
    return render({
      ...base,
      subject: `Your pledge #${pledge.id} could not be accepted`,
      heading: "We could not accept your pledge",
      intro: `Hi ${name}, thank you for offering to help. Unfortunately we are not able to accept this pledge.`,
      note: note ? { label: "Reason", text: note } : undefined,
      outro: "You are welcome to look at our current needs and make another pledge at any time.",
    });
  }
  if (status === "Received") {
    return render({
      subject: `We received your donation (pledge #${pledge.id})`,
      heading: "Your donation arrived",
      intro: `Hi ${name}, thank you. We received your donation and added it to our inventory.`,
      details: [["Pledge", `#${pledge.id}`], ["Received", itemLines(pledge.items, "quantity_received")]],
      cta: { label: "View your pledge", url },
    });
  }
  if (status === "Distributed") {
    return render({
      subject: `Your donation reached people in need (pledge #${pledge.id})`,
      heading: "Your donation was distributed",
      intro: `Hi ${name}, the items you gave have now been handed out to the people we serve. Thank you for making that possible.`,
      details: [["Pledge", `#${pledge.id}`], ["Distributed", itemLines(pledge.items, "quantity_distributed")]],
      note: note ? { label: "Given to", text: note } : undefined,
      cta: { label: "View your pledge", url },
    });
  }
  return render({
    ...base,
    subject: `Your pledge #${pledge.id} was cancelled`,
    heading: "Your pledge was cancelled",
    intro: `Hi ${name}, your pledge was cancelled by our team.`,
    note: note ? { label: "Note from the team", text: note } : undefined,
  });
}

function adminNewPledge(pledge) {
  return render({
    subject: `New pledge #${pledge.id} from ${pledge.full_name}`,
    heading: "A new pledge is waiting for review",
    intro: `${pledge.full_name} (${pledge.email}) submitted a pledge.`,
    details: [["Items", itemLines(pledge.items)], ["Delivery", pledge.delivery_method]],
    cta: { label: "Review pledge", url: `${clientUrl()}/admin/pledges` },
  });
}

// ---------- Volunteer applications ----------

function applicationSubmitted(user) {
  return render({
    subject: "We received your volunteer application",
    heading: "Thank you for applying to volunteer",
    intro: `Hi ${user.full_name}, we received your application. An administrator will review your availability and email you with a decision.`,
    cta: { label: "View application", url: `${clientUrl()}/volunteer/apply` },
  });
}

function adminNewApplication(user) {
  return render({
    subject: `New volunteer application from ${user.full_name}`,
    heading: "A volunteer application is waiting for review",
    intro: `${user.full_name} (${user.email}) applied to volunteer.`,
    cta: { label: "Review application", url: `${clientUrl()}/admin/volunteers` },
  });
}

function applicationDecision(user, status, note, extra = {}) {
  const cancelled = (extra.cancelledShifts || []).map((s) => `${s.title}, ${formatDate(s.shift_date)}`).join("\n");
  if (status === "Approved") {
    return render({
      subject: "Your volunteer application was approved",
      heading: "Welcome to the volunteer team",
      intro: `Hi ${user.full_name}, your application was approved. You can now sign up for volunteer shifts.`,
      note: note ? { label: "Note from the team", text: note } : undefined,
      cta: { label: "Browse shifts", url: `${clientUrl()}/shifts` },
    });
  }
  return render({
    subject: extra.previousStatus === "Approved" ? "Your volunteer approval was removed" : "Your volunteer application was not approved",
    heading: extra.previousStatus === "Approved" ? "Your volunteer approval was removed" : "Your application was not approved",
    intro:
      extra.previousStatus === "Approved"
        ? `Hi ${user.full_name}, your volunteer approval was removed by our team.`
        : `Hi ${user.full_name}, thank you for your interest in volunteering. We are not able to approve your application right now.`,
    details: [["Shifts cancelled", cancelled]],
    note: note ? { label: "Note from the team", text: note } : undefined,
    outro: "You are welcome to apply again.",
    cta: { label: "Apply again", url: `${clientUrl()}/volunteer/apply` },
  });
}

// ---------- Shifts ----------

const shiftDetails = (shift) => [
  ["Shift", shift.title],
  ["When", shiftWhen(shift)],
  ["Where", shift.location],
  ["What you will do", shift.description],
];

function shiftSignup(user, shift) {
  return render({
    subject: `You are signed up: ${shift.title}`,
    heading: "You are signed up for a shift",
    intro: `Hi ${user.full_name}, thank you for volunteering. Your spot is confirmed.`,
    details: shiftDetails(shift),
    outro: "If your plans change, please cancel your signup so someone else can take the spot.",
    cta: { label: "View my shifts", url: `${clientUrl()}/shifts` },
  });
}

function signupCancelled(user, shift) {
  return render({
    subject: `Signup cancelled: ${shift.title}`,
    heading: "Your signup was cancelled",
    intro: `Hi ${user.full_name}, you are no longer signed up for this shift.`,
    details: [["Shift", shift.title], ["When", shiftWhen(shift)]],
    cta: { label: "Browse other shifts", url: `${clientUrl()}/shifts` },
  });
}

function shiftCancelled(user, shift) {
  return render({
    subject: `Shift cancelled: ${shift.title}`,
    heading: "A shift you signed up for was cancelled",
    intro: `Hi ${user.full_name}, we are sorry, but this shift was cancelled and you do not need to come.`,
    details: [["Shift", shift.title], ["Was scheduled for", shiftWhen(shift)]],
    cta: { label: "Browse other shifts", url: `${clientUrl()}/shifts` },
  });
}

function shiftUpdated(user, shift) {
  return render({
    subject: `Shift updated: ${shift.title}`,
    heading: "The details of your shift changed",
    intro: `Hi ${user.full_name}, the schedule or location of a shift you signed up for was updated. Please check the new details.`,
    details: shiftDetails(shift),
    outro: "If the new time does not suit you, you can cancel your signup from the shifts page.",
    cta: { label: "View my shifts", url: `${clientUrl()}/shifts` },
  });
}

function shiftReminder(user, shift) {
  return render({
    subject: `Reminder: ${shift.title} is tomorrow`,
    heading: "Your volunteer shift is tomorrow",
    intro: `Hi ${user.full_name}, this is a friendly reminder about your shift tomorrow.`,
    details: shiftDetails(shift),
    outro: "Cannot make it? Please cancel your signup so we can find someone else.",
    cta: { label: "View my shifts", url: `${clientUrl()}/shifts` },
  });
}

// ---------- Accounts ----------
function verifyEmail(user, token, hours) {
  return render({
    subject: "Confirm your email for CareConnect",
    heading: "Confirm your email address",
    intro: `Hi ${user.full_name}, thank you for creating a CareConnect account. Please confirm that this is your email address. The link works once and expires in ${hours} hours.`,
    outro: "If you did not create an account, you can ignore this email and nothing will happen.",
    cta: { label: "Confirm my email", url: `${clientUrl()}/verify-email?token=${encodeURIComponent(token)}` },
  });
}

function accountDeleted(name) {
  return render({
    subject: "Your CareConnect account was deleted",
    heading: "Your account was deleted",
    intro: `Hi ${name}, your CareConnect account was deleted as you asked. Your name, email address, phone number and volunteer application were removed, and your open pledges and shift signups were cancelled.`,
    outro: "Thank you for the help you gave. You are always welcome to create a new account and join us again.",
  });
}

function passwordReset(user, token, minutes) {
  return render({
    subject: "Reset your CareConnect password",
    heading: "Reset your password",
    intro: `Hi ${user.full_name}, we got a request to reset the password for your CareConnect account. Use the button below to choose a new one. The link works once and expires in ${minutes} minutes.`,
    outro: "If you did not ask for this, you can ignore this email. Your password will stay the same.",
    cta: { label: "Choose a new password", url: `${clientUrl()}/reset-password?token=${encodeURIComponent(token)}` },
  });
}

function passwordChanged(user) {
  return render({
    subject: "Your CareConnect password was changed",
    heading: "Your password was changed",
    intro: `Hi ${user.full_name}, the password for your CareConnect account was just changed.`,
    outro: "If this was not you, reset your password again right away and contact the charity.",
    cta: { label: "Reset your password", url: `${clientUrl()}/forgot-password` },
  });
}

module.exports = {
  accountDeleted,
  verifyEmail,  
  passwordReset,
  passwordChanged,
  pledgeSubmitted,
  pledgeStatus,
  adminNewPledge,
  applicationSubmitted,
  adminNewApplication,
  applicationDecision,
  shiftSignup,
  signupCancelled,
  shiftCancelled,
  shiftUpdated,
  shiftReminder,
};