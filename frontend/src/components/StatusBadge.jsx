const STYLES = {
  // Pledge lifecycle
  Pending: "bg-amber-100 text-amber-800",
  Approved: "bg-sky-100 text-sky-800",
  Received: "bg-indigo-100 text-indigo-800",
  Distributed: "bg-emerald-100 text-emerald-800",
  Declined: "bg-red-100 text-red-800",
  Cancelled: "bg-stone-200 text-stone-700",
  // Volunteer applications
  Rejected: "bg-red-100 text-red-800",
  // Shifts and signups
  Scheduled: "bg-sky-100 text-sky-800",
  Completed: "bg-emerald-100 text-emerald-800",
  "Signed Up": "bg-sky-100 text-sky-800",
  Attended: "bg-emerald-100 text-emerald-800",
  "No Show": "bg-red-100 text-red-800",
  // Drives
  Active: "bg-emerald-100 text-emerald-800",
  Planned: "bg-amber-100 text-amber-800",
  Closed: "bg-stone-200 text-stone-700",
  // Priority
  Urgent: "bg-red-600 text-white",
  High: "bg-orange-100 text-orange-800",
  Medium: "bg-amber-100 text-amber-800",
  Low: "bg-stone-100 text-stone-700",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        STYLES[status] || "bg-stone-100 text-stone-700"
      }`}
    >
      {status}
    </span>
  );
}
