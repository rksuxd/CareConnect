import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Clock, MapPin, Users } from "lucide-react";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatLongDate, formatTime } from "../utils/format";
import StatusBadge from "../components/StatusBadge";
import Notice from "../components/Notice";

export default function ShiftsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState("open");
  const [shifts, setShifts] = useState([]);
  const [mine, setMine] = useState([]);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(() => {
    const requests = [api.get("/shifts")];
    if (user) requests.push(api.get("/shifts/mine"), api.get("/volunteers/me"));
    Promise.all(requests)
      .then(([open, own, app]) => {
        setShifts(open.data);
        setMine(own ? own.data : []);
        setApplication(app ? app.data.application : null);
      })
      .catch((err) => setError(errorMessage(err, "Unable to load shifts.")))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(load, [load]);

  async function act(shiftId, action) {
    setBusyId(shiftId);
    setError("");
    setMessage("");
    try {
      if (action === "signup") {
        await api.post(`/shifts/${shiftId}/signup`);
        setMessage("You are signed up. Thank you!");
      } else {
        await api.delete(`/shifts/${shiftId}/signup`);
        setMessage("Your signup was cancelled.");
      }
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const approved = application?.status === "Approved";
  const totalHours = mine.filter((m) => m.signup_status === "Attended").reduce((sum, m) => sum + Number(m.hours || 0), 0);

  function action(shift) {
    if (shift.my_status === "Signed Up") {
      return <button disabled={busyId === shift.id} onClick={() => act(shift.id, "cancel")} className="btn btn-outline btn-sm">Cancel signup</button>;
    }
    if (!user) return <Link to="/login" state={{ from: "/shifts" }} className="btn btn-primary btn-sm">Log in to sign up</Link>;
    if (!approved) {
      return (
        <Link to="/volunteer/apply" className="btn btn-outline btn-sm">
          {application?.status === "Pending" ? "Application under review" : "Apply to volunteer first"}
        </Link>
      );
    }
    if (shift.filled >= shift.capacity) return <span className="text-sm font-semibold text-stone-500">Shift full</span>;
    return <button disabled={busyId === shift.id} onClick={() => act(shift.id, "signup")} className="btn btn-primary btn-sm">Sign up</button>;
  }

  const tabClass = (name) =>
    `rounded-xl px-4 py-2 text-sm font-semibold ${tab === name ? "bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-md" : "bg-white text-stone-700 hover:bg-stone-100"}`;

  return (
    <main className="mx-auto max-w-5xl p-5 md:p-8">
      <h1 className="page-title">Volunteer shifts</h1>
      <p className="mt-2 text-stone-600">Pick a shift that fits your schedule. Only approved volunteers can sign up.</p>

      {!approved && (
        <div className="mt-4">
          <Notice type="info">
            {application?.status === "Pending"
              ? "Your volunteer application is under review. You can sign up for shifts once it is approved."
              : <>Want to help? <Link to="/volunteer/apply" className="font-semibold underline">Apply to become a volunteer</Link> first.</>}
          </Notice>
        </div>
      )}

      {user && (
        <div className="mt-6 flex gap-2">
          <button className={tabClass("open")} onClick={() => setTab("open")}>Open shifts</button>
          <button className={tabClass("mine")} onClick={() => setTab("mine")}>My shifts</button>
        </div>
      )}

      <div className="mt-5 space-y-4">
        <Notice type="error">{error}</Notice>
        <Notice type="success">{message}</Notice>

        {loading ? (
          <p>Loading...</p>
        ) : tab === "open" ? (
          shifts.length === 0 ? (
            <p className="text-stone-600">There are no upcoming shifts right now. Please check back soon.</p>
          ) : (
            shifts.map((shift) => (
              <article key={shift.id} className="card flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-60 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold">{shift.title}</h2>
                    {shift.my_status === "Signed Up" && <StatusBadge status="Signed Up" />}
                  </div>
                  {shift.description && <p className="text-sm text-stone-600">{shift.description}</p>}
                  <p className="flex items-center gap-1.5 text-sm text-stone-600"><CalendarDays size={15} /> {formatLongDate(shift.shift_date)}</p>
                  <p className="flex items-center gap-1.5 text-sm text-stone-600"><Clock size={15} /> {formatTime(shift.start_time)} to {formatTime(shift.end_time)}</p>
                  <p className="flex items-center gap-1.5 text-sm text-stone-600"><MapPin size={15} /> {shift.location}</p>
                  <p className="flex items-center gap-1.5 text-sm text-stone-600"><Users size={15} /> {shift.filled} of {shift.capacity} spots filled</p>
                </div>
                {action(shift)}
              </article>
            ))
          )
        ) : (
          <>
            <p className="text-sm text-stone-600">Volunteer hours recorded: <strong>{totalHours.toFixed(1)}</strong></p>
            {mine.length === 0 ? (
              <p className="text-stone-600">You have not signed up for a shift yet.</p>
            ) : (
              <div className="card overflow-x-auto p-0">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-stone-200">
                    <tr>
                      <th className="th">Shift</th>
                      <th className="th">Date</th>
                      <th className="th">Time</th>
                      <th className="th">Status</th>
                      <th className="th">Hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mine.map((row) => (
                      <tr key={row.signup_id} className="border-t border-stone-100">
                        <td className="p-3">{row.title}<br /><span className="text-xs text-stone-500">{row.location}</span></td>
                        <td className="p-3">{formatDate(row.shift_date)}</td>
                        <td className="p-3">{formatTime(row.start_time)} to {formatTime(row.end_time)}</td>
                        <td className="p-3"><StatusBadge status={row.signup_status} /></td>
                        <td className="p-3">{row.hours ?? ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}