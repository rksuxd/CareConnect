const STYLES = {
  // Pledge lifecycle
  Pending: "bg-amber-50 text-amber-800 ring-amber-200",
  Approved: "bg-sky-50 text-sky-800 ring-sky-200",
  Received: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  Distributed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Declined: "bg-red-50 text-red-800 ring-red-200",
  Cancelled: "bg-stone-100 text-stone-700 ring-stone-200",
  // Volunteer applications
  Rejected: "bg-red-50 text-red-800 ring-red-200",
  // Shifts and signups
  Scheduled: "bg-sky-50 text-sky-800 ring-sky-200",
  Completed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "Signed Up": "bg-sky-50 text-sky-800 ring-sky-200",
  Attended: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "No Show": "bg-red-50 text-red-800 ring-red-200",
  // Drives
  Active: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Planned: "bg-amber-50 text-amber-800 ring-amber-200",
  Closed: "bg-stone-100 text-stone-700 ring-stone-200",
  // Priority
  High: "bg-orange-50 text-orange-800 ring-orange-200",
  Medium: "bg-amber-50 text-amber-800 ring-amber-200",
  Low: "bg-stone-100 text-stone-700 ring-stone-200",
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
        STYLES[status] || "bg-stone-100 text-stone-700 ring-stone-200"
      }`}
    >
      {status}
    </span>
  );
}