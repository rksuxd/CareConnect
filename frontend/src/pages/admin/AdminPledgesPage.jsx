import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import api, { errorMessage } from "../../services/api";
import { formatDate, formatDateTime } from "../../utils/format";
import StatusBadge from "../../components/StatusBadge";
import Modal from "../../components/Modal";
import Notice from "../../components/Notice";

const FILTERS = ["", "Pending", "Approved", "Received", "Distributed", "Declined", "Cancelled"];

// Which actions an admin can take from each status
const ACTIONS = {
  Pending: [
    { to: "Approved", label: "Approve", style: "btn-primary" },
    { to: "Declined", label: "Decline", style: "btn-outline" },
  ],
  Approved: [
    { to: "Received", label: "Mark received", style: "btn-primary" },
    { to: "Cancelled", label: "Cancel", style: "btn-outline" },
  ],
  Received: [{ to: "Distributed", label: "Mark distributed", style: "btn-primary" }],
};

export default function AdminPledgesPage() {
  const [pledges, setPledges] = useState([]);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [action, setAction] = useState(null); // { pledge, to }
  const [note, setNote] = useState("");
  const [received, setReceived] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [modalError, setModalError] = useState("");

  const load = useCallback(() => {
    api
      .get("/pledges/admin/all", { params: { status: status || undefined, search: search || undefined } })
      .then((response) => setPledges(response.data))
      .catch((err) => setError(errorMessage(err, "Unable to load pledges.")));
  }, [status, search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  function openAction(pledge, to) {
    setAction({ pledge, to });
    setNote("");
    setModalError("");
    setReceived(Object.fromEntries(pledge.items.map((item) => [item.id, item.quantity])));
  }

  async function confirm() {
    setSaving(true);
    setModalError("");
    try {
      await api.patch(`/pledges/admin/${action.pledge.id}/status`, {
        status: action.to,
        note,
        received:
          action.to === "Received"
            ? action.pledge.items.map((item) => ({ item_id: item.id, quantity_received: Number(received[item.id]) }))
            : undefined,
      });
      setMessage(`Pledge #${action.pledge.id} marked ${action.to}.`);
      setAction(null);
      load();
    } catch (err) {
      setModalError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const prompts = {
    Approved: "Approve this pledge so the donor can bring or hand over the items.",
    Declined: "Tell the donor why the pledge could not be accepted.",
    Received: "Confirm how many of each item actually arrived. They will be added to inventory.",
    Cancelled: "Cancel this approved pledge.",
    Distributed: "The received items will be taken out of inventory. Note who received them.",
  };

  return (
    <div className="space-y-5">
      <h1 className="page-title">Donation pledges</h1>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f || "all"}
            onClick={() => setStatus(f)}
            className={`rounded-full border px-3 py-1 text-sm ${status === f ? "border-transparent bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-md" : "border-stone-300 bg-white"}`}
          >
            {f || "All"}
          </button>
        ))}
        <input className="input ml-auto w-60" placeholder="Search donor or #id" aria-label="Search pledges" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <Notice type="error">{error}</Notice>
      <Notice type="success">{message}</Notice>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200">
            <tr>
              <th className="th">Pledge</th>
              <th className="th">Donor</th>
              <th className="th">Items</th>
              <th className="th">Delivery</th>
              <th className="th">Status</th>
              <th className="th">Actions</th>
            </tr>
          </thead>
          <tbody>
            {pledges.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-stone-500">No pledges found.</td></tr>
            )}
            {pledges.map((pledge) => (
              <PledgeRow
                key={pledge.id}
                pledge={pledge}
                open={expanded === pledge.id}
                onToggle={() => setExpanded(expanded === pledge.id ? null : pledge.id)}
                onAction={openAction}
              />
            ))}
          </tbody>
        </table>
      </div>

      {action && (
        <Modal title={`${action.to}: pledge #${action.pledge.id}`} onClose={() => setAction(null)}>
          <p className="text-sm text-stone-600">{prompts[action.to]}</p>

          {action.to === "Received" && (
            <div className="mt-4 space-y-2">
              {action.pledge.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3">
                  <label htmlFor={`recv-${item.id}`} className="text-sm">{item.item_name} (pledged {item.quantity} {item.unit})</label>
                  <input
                    id={`recv-${item.id}`}
                    type="number"
                    min="0"
                    className="input w-24"
                    value={received[item.id]}
                    onChange={(e) => setReceived({ ...received, [item.id]: e.target.value })}
                  />
                </div>
              ))}
            </div>
          )}

          <div className="mt-4">
            <label className="label" htmlFor="note">
              {action.to === "Distributed" ? "Given to (recipient or program)" : "Note (optional)"}
            </label>
            <textarea id="note" rows={2} className="input" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          <div className="mt-3"><Notice type="error">{modalError}</Notice></div>
          <div className="mt-5 flex justify-end gap-3">
            <button className="btn btn-outline" onClick={() => setAction(null)}>Back</button>
            <button className="btn btn-primary" disabled={saving} onClick={confirm}>{saving ? "Saving..." : "Confirm"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PledgeRow({ pledge, open, onToggle, onAction }) {
  return (
    <>
      <tr className="border-t border-stone-100 align-top">
        <td className="p-3 font-semibold">
          #{pledge.id}<br />
          <span className="text-xs font-normal text-stone-500">{formatDate(pledge.created_at)}</span>
        </td>
        <td className="p-3">{pledge.donor_name}<br /><span className="text-xs text-stone-500">{pledge.donor_email}</span></td>
        <td className="p-3">
          <button onClick={onToggle} className="flex items-center gap-1 text-brand-700" aria-expanded={open}>
            {pledge.items.length} item(s) {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </td>
        <td className="p-3">{pledge.delivery_method}{pledge.scheduled_date && <><br /><span className="text-xs text-stone-500">{formatDate(pledge.scheduled_date)}</span></>}</td>
        <td className="p-3"><StatusBadge status={pledge.status} /></td>
        <td className="p-3">
          <div className="flex flex-wrap gap-2">
            {(ACTIONS[pledge.status] || []).map((a) => (
              <button key={a.to} className={`btn btn-sm ${a.style}`} onClick={() => onAction(pledge, a.to)}>{a.label}</button>
            ))}
          </div>
        </td>
      </tr>
      {open && (
        <tr className="bg-stone-50">
          <td colSpan={6} className="p-4">
            <table className="w-full max-w-xl text-sm">
              <thead>
                <tr className="text-left text-xs text-stone-500">
                  <th className="pb-1">Item</th><th className="pb-1">Pledged</th><th className="pb-1">Received</th><th className="pb-1">Distributed</th>
                </tr>
              </thead>
              <tbody>
                {pledge.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-0.5">{item.item_name}</td>
                    <td>{item.quantity} {item.unit}</td>
                    <td>{item.quantity_received}</td>
                    <td>{item.quantity_distributed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pledge.pickup_address && <p className="mt-2 text-sm">Pickup address: {pledge.pickup_address}</p>}
            {pledge.notes && <p className="mt-1 text-sm">Donor notes: {pledge.notes}</p>}
            <p className="mt-1 text-xs text-stone-500">Last updated {formatDateTime(pledge.updated_at)}</p>
          </td>
        </tr>
      )}
    </>
  );
}