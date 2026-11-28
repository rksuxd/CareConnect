import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ClipboardList, Download, PackageCheck, Timer, UserCheck, Users } from "lucide-react";
import api, { downloadCsv, errorMessage } from "../../services/api";
import { formatDate, formatTime } from "../../utils/format";
import ProgressBar from "../../components/ProgressBar";
import StatusBadge from "../../components/StatusBadge";
import Notice from "../../components/Notice";

const PIPELINE = ["Pending", "Approved", "Received", "Distributed"];

function Metric({ icon: Icon, label, value, hint, to, tone = "white" }) {
  const tones = {
    white: "bg-white border-stone-200",
    brand: "border-transparent bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-800 text-white",
    warn: "bg-amber-50 border-amber-200",
  };
  const body = (
    <div className={`h-full rounded-2xl border p-5 shadow-sm ${tones[tone]}`}>
      <div className="flex items-center justify-between">
        <p className={`text-sm ${tone === "brand" ? "text-brand-100" : "text-stone-600"}`}>{label}</p>
        <Icon size={18} aria-hidden="true" className={tone === "brand" ? "text-brand-100" : "text-stone-400"} />
      </div>
      <p className={`mt-2 font-display text-3xl font-bold ${tone === "brand" ? "text-white" : "text-ink"}`}>{value}</p>
      {hint && <p className={`mt-1 text-xs ${tone === "brand" ? "text-brand-100" : "text-stone-500"}`}>{hint}</p>}
    </div>
  );
  return to ? <Link to={to} className="block transition hover:-translate-y-0.5">{body}</Link> : body;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [exporting, setExporting] = useState("");

  useEffect(() => {
    api
      .get("/admin/dashboard")
      .then((response) => setData(response.data))
      .catch((err) => setError(errorMessage(err, "Unable to load the dashboard.")));
  }, []);

  async function exportFile(kind) {
    setExporting(kind);
    setError("");
    try {
      await downloadCsv(
        `/admin/export/${kind}`,
        { from: from || undefined, to: to || undefined },
        kind === "donations" ? "donation-log.csv" : "attendance-records.csv"
      );
    } catch (err) {
      // Blob responses hide the JSON error, so use a plain message
      setError(err?.response?.status === 400 ? "Check that the end date is not before the start date." : "Unable to export. Please try again.");
    } finally {
      setExporting("");
    }
  }

  if (error && !data) return <Notice type="error">{error}</Notice>;
  if (!data) return <p>Loading dashboard...</p>;

  const total = PIPELINE.reduce((sum, s) => sum + data.pledgesByStatus[s], 0) || 1;

  return (
    <div className="space-y-6">
      <h1 className="page-title">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={ClipboardList} label="Pending donations" value={data.pendingPledges} hint="Waiting for your review" to="/admin/pledges" tone={data.pendingPledges ? "warn" : "white"} />
        <Metric icon={PackageCheck} label="Approved, awaiting delivery" value={data.awaitingReceipt} hint={`${data.inStorage} received, not yet distributed`} to="/admin/pledges" />
        <Metric icon={Users} label="Active volunteers" value={data.activeVolunteers} hint={`${data.pendingApplications} application(s) to review`} to="/admin/volunteers" tone="brand" />
        <Metric icon={Timer} label="Volunteer hours" value={data.volunteerHours.toFixed(1)} hint={`${data.upcomingShifts} upcoming shift(s), ${data.openSlots} open spot(s)`} to="/admin/shifts" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="font-bold">Pledge pipeline</h2>
          <div className="mt-4 space-y-3">
            {PIPELINE.map((status) => (
              <div key={status}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{status}</span>
                  <span className="font-semibold">{data.pledgesByStatus[status]}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-stone-200">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-indigo-500" style={{ width: `${(data.pledgesByStatus[status] / total) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-stone-500">
            Declined: {data.pledgesByStatus.Declined} · Cancelled: {data.pledgesByStatus.Cancelled}
          </p>
        </section>

        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Inventory</h2>
            <Link to="/admin/inventory" className="text-sm font-semibold text-brand-700">Manage</Link>
          </div>
          <p className="mt-3 page-title">{data.inventory.units} <span className="text-base font-normal text-stone-500">units across {data.inventory.items} items</span></p>
          {data.inventory.lowStock > 0 && (
            <p className="mt-3 flex items-center gap-2 text-sm text-amber-700">
              <AlertTriangle size={16} aria-hidden="true" /> {data.inventory.lowStock} item(s) at {data.inventory.lowStockLimit} units or fewer
            </p>
          )}
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Biggest open needs</h2>
            <Link to="/admin/needs" className="text-sm font-semibold text-brand-700">Manage</Link>
          </div>
          <ul className="mt-4 space-y-4">
            {data.topNeeds.map((need) => (
              <li key={need.id}>
                <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{need.item_name}</span>
                  <StatusBadge status={need.priority} />
                </div>
                <ProgressBar needed={need.quantity_needed} pledged={need.quantity_pledged} received={need.quantity_received} />
                <p className="mt-1 text-xs text-stone-500">{need.remaining} {need.unit} still needed</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Upcoming shifts</h2>
            <Link to="/admin/shifts" className="text-sm font-semibold text-brand-700">Manage</Link>
          </div>
          {data.nextShifts.length === 0 ? (
            <p className="mt-3 text-sm text-stone-600">No upcoming shifts.</p>
          ) : (
            <ul className="mt-4 divide-y divide-stone-100">
              {data.nextShifts.map((shift) => (
                <li key={shift.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    <span className="font-medium">{shift.title}</span><br />
                    <span className="text-stone-500">{formatDate(shift.shift_date)}, {formatTime(shift.start_time)}</span>
                  </span>
                  <span className="whitespace-nowrap text-stone-600">{shift.filled}/{shift.capacity}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <h2 className="font-bold">Recent pledges</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <tbody>
              {data.recentPledges.map((pledge) => (
                <tr key={pledge.id} className="border-t border-stone-100 first:border-0">
                  <td className="p-2">#{pledge.id}</td>
                  <td className="p-2">{pledge.donor_name}</td>
                  <td className="p-2">{pledge.item_count} item(s)</td>
                  <td className="p-2">{formatDate(pledge.created_at)}</td>
                  <td className="p-2"><StatusBadge status={pledge.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2 className="flex items-center gap-2 font-bold"><UserCheck size={18} aria-hidden="true" /> Export records</h2>
        <p className="mt-1 text-sm text-stone-600">Download CSV files that open in Excel or Google Sheets. Leave the dates empty to export everything.</p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="label" htmlFor="from">From</label>
            <input id="from" type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="to">To</label>
            <input id="to" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <button className="btn btn-primary" disabled={Boolean(exporting)} onClick={() => exportFile("donations")}>
            <Download size={16} /> {exporting === "donations" ? "Preparing..." : "Donation log"}
          </button>
          <button className="btn btn-outline" disabled={Boolean(exporting)} onClick={() => exportFile("attendance")}>
            <Download size={16} /> {exporting === "attendance" ? "Preparing..." : "Attendance records"}
          </button>
        </div>
        <div className="mt-3"><Notice type="error">{error}</Notice></div>
      </section>
    </div>
  );
}