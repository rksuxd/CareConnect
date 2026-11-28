import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { formatDate } from "../utils/format";
import StatusBadge from "../components/StatusBadge";
import Notice from "../components/Notice";

export default function MyPledgesPage() {
  const [pledges, setPledges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api
      .get("/pledges/mine")
      .then((response) => setPledges(response.data))
      .catch((err) => setError(errorMessage(err, "Unable to load your pledges.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  async function cancel(id) {
    if (!window.confirm("Cancel this pledge?")) return;
    try {
      await api.patch(`/pledges/${id}/cancel`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <main className="mx-auto max-w-5xl p-5 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">My pledges</h1>
        <Link to="/needs" className="btn btn-primary">Make a new pledge</Link>
      </div>

      <div className="mt-5 space-y-4">
        <Notice type="error">{error}</Notice>
        {loading ? (
          <p>Loading...</p>
        ) : pledges.length === 0 ? (
          <p className="text-stone-600">You have not made a pledge yet.</p>
        ) : (
          pledges.map((pledge) => (
            <article key={pledge.id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold">Pledge #{pledge.id}</h2>
                  <p className="text-sm text-stone-500">Submitted {formatDate(pledge.created_at)} · {pledge.delivery_method}</p>
                </div>
                <StatusBadge status={pledge.status} />
              </div>
              <ul className="mt-3 space-y-1 text-sm text-stone-700">
                {pledge.items.map((item) => (
                  <li key={item.id}>
                    {item.quantity} {item.unit} of {item.item_name}
                    {["Received", "Distributed"].includes(pledge.status) && (
                      <span className="text-stone-500"> (received {item.quantity_received})</span>
                    )}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex gap-3">
                <Link to={`/my/pledges/${pledge.id}`} className="btn btn-outline btn-sm">View progress</Link>
                {["Pending", "Approved"].includes(pledge.status) && (
                  <button onClick={() => cancel(pledge.id)} className="btn btn-sm text-red-600 hover:bg-red-50">Cancel pledge</button>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </main>
  );
}
