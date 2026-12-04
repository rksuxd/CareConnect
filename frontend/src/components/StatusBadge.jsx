// Only the three brand colors: red (needs attention or stopped), blue (in progress), solid dark blue (finished)
const OUTLINE = "bg-paper text-sky-800 ring-sky-500";
const ACTIVE = "bg-sky-100 text-sky-800 ring-sky-200";
const DONE = "bg-sky-800 text-white ring-sky-800";
const STOPPED = "bg-brand-50 text-brand-800 ring-brand-200";
const MUTED = "bg-stone-100 text-stone-700 ring-stone-200";

const STYLES = {
  // Pledge lifecycle
  Pending: OUTLINE,
  Approved: ACTIVE,
  Received: "bg-sky-200 text-sky-800 ring-sky-500",
  Distributed: DONE,
  Declined: STOPPED,
  Cancelled: MUTED,
  // Volunteer applications
  Rejected: STOPPED,
  // Shifts and signups
  Scheduled: ACTIVE,
  Completed: DONE,
  "Signed Up": ACTIVE,
  Attended: DONE,
  "No Show": STOPPED,
  // Drives
  Active: DONE,
  Planned: OUTLINE,
  Closed: MUTED,
  // Priority
  High: "bg-brand-100 text-brand-800 ring-brand-200",
  Medium: ACTIVE,
  Low: MUTED,
  // Users and emails
  admin: DONE,
  member: ACTIVE,
  Verified: ACTIVE,
  Unverified: OUTLINE,
  Sent: DONE,
  Failed: STOPPED,
  Logged: MUTED,
};

export default function StatusBadge({ status }) {
  if (status === "Urgent") {
    return (
      <span
        className="inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm"
        style={{ backgroundImage: "var(--gradient-warm)" }}
      >
        Urgent
      </span>
    );
  }
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        STYLES[status] || MUTED
      }`}
    >
      {status}
    </span>
  );
}