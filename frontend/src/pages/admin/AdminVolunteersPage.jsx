import { useCallback, useEffect, useState } from "react";
import api, { errorMessage } from "../../services/api";
import { formatDate, DAYS, BLOCKS } from "../../utils/format";
import StatusBadge from "../../components/StatusBadge";
import Modal from "../../components/Modal";
import Notice from "../../components/Notice";

function AvailabilityGrid({ availability }) {
  return (
    <table className="w-full text-center text-xs">
      <thead>
        <tr><th />{BLOCKS.map((b) => <th key={b} className="p-1 font-medium">{b}</th>)}</tr>
      </thead>
      <tbody>
        {DAYS.map((day) => (
          <tr key={day} className="border-t border-stone-100">
            <th scope="row" className="p-1 text-left font-medium">{day}</th>
            {BLOCKS.map((b) => (
              <td key={b} className="p-1">
                {(availability[day] || []).includes(b) ? <span className="font-bold text-brand-700" aria-label="available">Yes</span> : <span className="text-stone-300">-</span>}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function AdminVolunteersPage() {
  const [tab, setTab] = useState("applications");
  const [filter, setFilter] = useState("Pending");
  const [applications, setApplications] = useState([]);
  const [active, setActive] = useState([]);
  const [review, setReview] = useState(null);
  const [adminNote, setAdminNote] = useState("");
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    Promise.all([
      api.get("/volunteers/applications", { params: { status: filter || undefined } }),
      api.get("/volunteers/active"),
    ])
      .then(([a, v]) => {
        setApplications(a.data);
        setActive(v.data);
      })
      .catch((err) => setError(errorMessage(err, "Unable to load volunteers.")));
  }, [filter]);

  useEffect(load, [load]);

  async function decide(status) {
    setSaving(true);
    setModalError("");
    try {
      await api.patch(`/volunteers/applications/${review.id}`, { status, admin_note: adminNote });
      setMessage(`${review.full_name}'s application was ${status.toLowerCase()}.`);
      setReview(null);
      load();
    } catch (err) {
      setModalError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const tabClass = (name) => `rounded-xl px-4 py-2 text-sm font-semibold ${tab === name ? "bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-md" : "bg-white hover:bg-stone-100"}`;

  return (
    <div className="space-y-5">
      <h1 className="page-title">Volunteers</h1>

      <div className="flex gap-2">
        <button className={tabClass("applications")} onClick={() => setTab("applications")}>Applications</button>
        <button className={tabClass("active")} onClick={() => setTab("active")}>Active volunteers ({active.length})</button>
      </div>

      <Notice type="error">{error}</Notice>
      <Notice type="success">{message}</Notice>

      {tab === "applications" ? (
        <>
          <div className="flex gap-2">
            {["Pending", "Approved", "Rejected", ""].map((s) => (
              <button key={s || "all"} onClick={() => setFilter(s)} className={`rounded-full border px-3 py-1 text-sm ${filter === s ? "border-transparent bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-md" : "border-stone-300 bg-white"}`}>
                {s || "All"}
              </button>
            ))}
          </div>
          <div className="card overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200">
                <tr><th className="th">Applicant</th><th className="th">Submitted</th><th className="th">Skills</th><th className="th">Status</th><th className="th" /></tr>
              </thead>
              <tbody>
                {applications.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-stone-500">No applications here.</td></tr>}
                {applications.map((app) => (
                  <tr key={app.id} className="border-t border-stone-100">
                    <td className="p-3 font-medium">{app.full_name}<br /><span className="text-xs font-normal text-stone-500">{app.email}</span></td>
                    <td className="p-3">{formatDate(app.created_at)}</td>
                    <td className="p-3">{app.skills || ""}</td>
                    <td className="p-3"><StatusBadge status={app.status} /></td>
                    <td className="p-3"><button className="btn btn-outline btn-sm" onClick={() => { setReview(app); setAdminNote(app.admin_note || ""); setModalError(""); }}>Review</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200">
              <tr><th className="th">Volunteer</th><th className="th">Contact</th><th className="th">Shifts attended</th><th className="th">No shows</th><th className="th">Hours</th></tr>
            </thead>
            <tbody>
              {active.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-stone-500">No approved volunteers yet.</td></tr>}
              {active.map((v) => (
                <tr key={v.id} className="border-t border-stone-100">
                  <td className="p-3 font-medium">{v.full_name}<br /><span className="text-xs font-normal text-stone-500">{v.email}</span></td>
                  <td className="p-3">{v.phone}</td>
                  <td className="p-3">{v.shifts_attended}</td>
                  <td className="p-3">{v.no_shows}</td>
                  <td className="p-3 font-semibold">{v.total_hours.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {review && (
        <Modal title={`Application: ${review.full_name}`} onClose={() => setReview(null)} wide>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-3 text-sm">
              <p><span className="font-medium">Email:</span> {review.email}</p>
              <p><span className="font-medium">Phone:</span> {review.phone}</p>
              <p><span className="font-medium">Skills:</span> {review.skills || "None given"}</p>
              <div>
                <p className="font-medium">Why they want to volunteer</p>
                <p className="mt-1 whitespace-pre-wrap text-stone-700">{review.motivation}</p>
              </div>
              <p className="rounded-lg bg-emerald-50 p-3 text-emerald-800">
                Agreed to the code of conduct (version {review.code_version}) on {formatDate(review.agreed_at)}.
              </p>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Availability</p>
              <AvailabilityGrid availability={review.availability} />
            </div>
          </div>

          <div className="mt-5">
            <label className="label" htmlFor="admin_note">Note to applicant (shown if rejected)</label>
            <textarea id="admin_note" rows={2} className="input" maxLength={500} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
          </div>
          <div className="mt-3"><Notice type="error">{modalError}</Notice></div>
          <div className="mt-5 flex justify-end gap-3">
            <button className="btn btn-outline" onClick={() => setReview(null)}>Close</button>
            {review.status !== "Rejected" && <button className="btn btn-danger" disabled={saving} onClick={() => decide("Rejected")}>{review.status === "Approved" ? "Revoke approval" : "Reject"}</button>}
            {review.status !== "Approved" && <button className="btn btn-primary" disabled={saving} onClick={() => decide("Approved")}>Approve</button>}
          </div>
        </Modal>
      )}
    </div>
  );
}