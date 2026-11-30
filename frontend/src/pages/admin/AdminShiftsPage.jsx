import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import api, { errorMessage } from "../../services/api";
import { formatDate, formatTime, todayInputValue } from "../../utils/format";
import StatusBadge from "../../components/StatusBadge";
import Modal from "../../components/Modal";
import Notice from "../../components/Notice";

const EMPTY = { title: "", description: "", location: "", shift_date: "", start_time: "09:00", end_time: "12:00", capacity: 10, drive_id: "" };

export default function AdminShiftsPage() {
  const [tab, setTab] = useState("upcoming");
  const [shifts, setShifts] = useState([]);
  const [drives, setDrives] = useState([]);
  const [editing, setEditing] = useState(null);
  const [roster, setRoster] = useState(null); // { shift, rows }
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [modalError, setModalError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    Promise.all([api.get("/shifts/admin/all"), api.get("/drives")])
      .then(([s, d]) => {
        setShifts(s.data);
        setDrives(d.data);
      })
      .catch((err) => setError(errorMessage(err, "Unable to load shifts.")));
  }, []);

  useEffect(load, [load]);

  function openEdit(shift) {
    setModalError("");
    setEditing(
      shift
        ? { id: shift.id, form: { ...shift, description: shift.description ?? "", drive_id: shift.drive_id ?? "", start_time: shift.start_time.slice(0, 5), end_time: shift.end_time.slice(0, 5) } }
        : { form: EMPTY }
    );
  }

  const setField = (field) => (e) => setEditing({ ...editing, form: { ...editing.form, [field]: e.target.value } });

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setModalError("");
    try {
      if (editing.id) await api.put(`/shifts/${editing.id}`, editing.form);
      else await api.post("/shifts", editing.form);
      setEditing(null);
      load();
    } catch (err) {
      setModalError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(shift, status) {
    const warning =
      status === "Completed"
        ? "Mark this shift completed? Anyone not marked Attended will be recorded as a no-show."
        : "Cancel this shift? Everyone signed up will be released.";
    if (!window.confirm(warning)) return;
    setError("");
    try {
      await api.patch(`/shifts/${shift.id}/status`, { status });
      setMessage(`"${shift.title}" is now ${status.toLowerCase()}.`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function openRoster(shift) {
    setModalError("");
    try {
      const { data } = await api.get(`/shifts/${shift.id}/roster`);
      setRoster({ shift, rows: data });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function mark(row, status) {
    setModalError("");
    try {
      await api.patch(`/shifts/signups/${row.id}`, { status });
      const { data } = await api.get(`/shifts/${roster.shift.id}/roster`);
      setRoster({ ...roster, rows: data });
      load();
    } catch (err) {
      setModalError(errorMessage(err));
    }
  }

  const today = todayInputValue();
  const upcoming = shifts.filter((s) => s.status === "Scheduled");
  const history = shifts.filter((s) => s.status !== "Scheduled").reverse();
  const list = tab === "upcoming" ? upcoming : history;
  const tabClass = (name) => `rounded-xl px-4 py-2 text-sm font-semibold ${tab === name ? "bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-md" : "bg-white hover:bg-stone-100"}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Volunteer shifts</h1>
        <button className="btn btn-primary" onClick={() => openEdit(null)}><Plus size={16} /> Add shift</button>
      </div>

      <div className="flex gap-2">
        <button className={tabClass("upcoming")} onClick={() => setTab("upcoming")}>Scheduled ({upcoming.length})</button>
        <button className={tabClass("history")} onClick={() => setTab("history")}>Completed and cancelled</button>
      </div>

      <Notice type="error">{error}</Notice>
      <Notice type="success">{message}</Notice>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200">
            <tr><th className="th">Shift</th><th className="th">When</th><th className="th">Filled</th><th className="th">Status</th><th className="th">Actions</th></tr>
          </thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-stone-500">No shifts here.</td></tr>}
            {list.map((shift) => (
              <tr key={shift.id} className="border-t border-stone-100 align-top">
                <td className="p-3 font-medium">{shift.title}<br /><span className="text-xs font-normal text-stone-500">{shift.location}{shift.drive_title ? ` · ${shift.drive_title}` : ""}</span></td>
                <td className="p-3">{formatDate(shift.shift_date)}<br /><span className="text-xs text-stone-500">{formatTime(shift.start_time)} to {formatTime(shift.end_time)}</span></td>
                <td className="p-3">{shift.filled}/{shift.capacity}{shift.status === "Completed" && <><br /><span className="text-xs text-stone-500">{shift.attended} attended</span></>}</td>
                <td className="p-3"><StatusBadge status={shift.status} /></td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    <button className="btn btn-outline btn-sm" onClick={() => openRoster(shift)}>Roster</button>
                    {shift.status === "Scheduled" && (
                      <>
                        <button className="btn btn-outline btn-sm" onClick={() => openEdit(shift)}>Edit</button>
                        {shift.shift_date <= today && <button className="btn btn-primary btn-sm" onClick={() => setStatus(shift, "Completed")}>Complete</button>}
                        <button className="btn btn-sm text-brand-700 hover:bg-brand-50" onClick={() => setStatus(shift, "Cancelled")}>Cancel</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-stone-500">Attendance can be recorded on or after the shift date. A shift can be completed once its date has arrived.</p>

      {editing && (
        <Modal title={editing.id ? "Edit shift" : "Add shift"} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <div>
              <label className="label" htmlFor="title">Title</label>
              <input id="title" required className="input" value={editing.form.title} onChange={setField("title")} />
            </div>
            <div>
              <label className="label" htmlFor="desc">What will volunteers do?</label>
              <textarea id="desc" rows={2} className="input" value={editing.form.description} onChange={setField("description")} />
            </div>
            <div>
              <label className="label" htmlFor="loc">Location</label>
              <input id="loc" required className="input" value={editing.form.location} onChange={setField("location")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="date">Date</label>
                <input id="date" type="date" required className="input" min={editing.id ? undefined : today} value={editing.form.shift_date} onChange={setField("shift_date")} />
              </div>
              <div>
                <label className="label" htmlFor="cap">Capacity</label>
                <input id="cap" type="number" min="1" required className="input" value={editing.form.capacity} onChange={setField("capacity")} />
              </div>
              <div>
                <label className="label" htmlFor="start">Start</label>
                <input id="start" type="time" required className="input" value={editing.form.start_time} onChange={setField("start_time")} />
              </div>
              <div>
                <label className="label" htmlFor="end">End</label>
                <input id="end" type="time" required className="input" value={editing.form.end_time} onChange={setField("end_time")} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="drive">Donation drive (optional)</label>
              <select id="drive" className="input" value={editing.form.drive_id} onChange={setField("drive_id")}>
                <option value="">None</option>
                {drives.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
            </div>
            <Notice type="error">{modalError}</Notice>
            <div className="flex justify-end gap-3">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            </div>
          </form>
        </Modal>
      )}

      {roster && (
        <Modal title={`Roster: ${roster.shift.title}`} onClose={() => setRoster(null)} wide>
          <p className="mb-3 text-sm text-stone-600">{formatDate(roster.shift.shift_date)}, {formatTime(roster.shift.start_time)} to {formatTime(roster.shift.end_time)}</p>
          <Notice type="error">{modalError}</Notice>
          {roster.rows.length === 0 ? (
            <p className="text-sm text-stone-600">Nobody has signed up yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200">
                <tr><th className="th">Volunteer</th><th className="th">Status</th><th className="th">Hours</th><th className="th">Attendance</th></tr>
              </thead>
              <tbody>
                {roster.rows.map((row) => (
                  <tr key={row.id} className="border-t border-stone-100">
                    <td className="p-3 font-medium">{row.full_name}<br /><span className="text-xs font-normal text-stone-500">{row.email}</span></td>
                    <td className="p-3"><StatusBadge status={row.status} /></td>
                    <td className="p-3">{row.hours ?? ""}</td>
                    <td className="p-3">
                      {row.status !== "Cancelled" && roster.shift.status !== "Cancelled" && (
                        <div className="flex flex-wrap gap-2">
                          <button className="btn btn-outline btn-sm" disabled={row.status === "Attended"} onClick={() => mark(row, "Attended")}>Attended</button>
                          <button className="btn btn-outline btn-sm" disabled={row.status === "No Show"} onClick={() => mark(row, "No Show")}>No show</button>
                          {row.status !== "Signed Up" && <button className="btn btn-sm text-stone-600 hover:bg-stone-100" onClick={() => mark(row, "Signed Up")}>Reset</button>}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Modal>
      )}
    </div>
  );
}