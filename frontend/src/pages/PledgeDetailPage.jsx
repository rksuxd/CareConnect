import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { formatDate, formatDateTime } from "../utils/format";
import LifecycleSteps from "../components/LifecycleSteps";
import Notice from "../components/Notice";

export default function PledgeDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const [pledge, setPledge] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api
      .get(`/pledges/${id}`)
      .then((response) => setPledge(response.data))
      .catch((err) => setError(errorMessage(err, "Unable to load this pledge.")));
  }, [id]);

  useEffect(load, [load]);

  async function cancel() {
    if (!window.confirm("Cancel this pledge?")) return;
    try {
      await api.patch(`/pledges/${id}/cancel`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (error && !pledge) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <Notice type="error">{error}</Notice>
        <Link to="/my/pledges" className="mt-4 inline-block font-semibold text-brand-700">Back to my pledges</Link>
      </main>
    );
  }
  if (!pledge) return <p className="p-8">Loading...</p>;

  const showReceived = ["Received", "Distributed"].includes(pledge.status);

  return (
    <main className="mx-auto max-w-4xl space-y-5 p-5 md:p-8">
      <Link to="/my/pledges" className="text-sm font-semibold text-brand-700">Back to my pledges</Link>
      <h1 className="page-title">Pledge #{pledge.id}</h1>

      {location.state?.justSubmitted && (
        <Notice type="success">Thank you! Your pledge was submitted. We will email you when the charity reviews it, and the status is always shown here.</Notice>
      )}
      <Notice type="error">{error}</Notice>

      <section className="card">
        <LifecycleSteps status={pledge.status} />
      </section>

      <section className="card">
        <h2 className="font-bold">Items</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200">
              <tr>
                <th className="th">Item</th>
                <th className="th">Pledged</th>
                {showReceived && <th className="th">Received</th>}
                {pledge.status === "Distributed" && <th className="th">Distributed</th>}
              </tr>
            </thead>
            <tbody>
              {pledge.items.map((item) => (
                <tr key={item.id} className="border-t border-stone-100">
                  <td className="p-3">{item.item_name}</td>
                  <td className="p-3">{item.quantity} {item.unit}</td>
                  {showReceived && <td className="p-3">{item.quantity_received} {item.unit}</td>}
                  {pledge.status === "Distributed" && <td className="p-3">{item.quantity_distributed} {item.unit}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="mt-4 grid gap-2 text-sm text-stone-600 sm:grid-cols-2">
          <div><dt className="inline font-medium">Delivery: </dt><dd className="inline">{pledge.delivery_method}</dd></div>
          {pledge.scheduled_date && <div><dt className="inline font-medium">Preferred date: </dt><dd className="inline">{formatDate(pledge.scheduled_date)}</dd></div>}
          {pledge.pickup_address && <div><dt className="inline font-medium">Pickup address: </dt><dd className="inline">{pledge.pickup_address}</dd></div>}
          {pledge.notes && <div className="sm:col-span-2"><dt className="inline font-medium">Notes: </dt><dd className="inline">{pledge.notes}</dd></div>}
        </dl>
      </section>

      <section className="card">
        <h2 className="font-bold">History</h2>
        <ol className="mt-3 space-y-3 border-l-2 border-brand-100 pl-5">
          {pledge.events.map((event, index) => (
            <li key={index} className="relative">
              <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-brand-700" />
              <p className="font-semibold">{event.status}</p>
              <p className="text-sm text-stone-500">{formatDateTime(event.created_at)}{event.actor_name ? ` · ${event.actor_name}` : ""}</p>
              {event.note && <p className="text-sm text-stone-700">{event.note}</p>}
            </li>
          ))}
        </ol>
      </section>

      {["Pending", "Approved"].includes(pledge.status) && (
        <button onClick={cancel} className="btn btn-outline text-brand-600">Cancel this pledge</button>
      )}
    </main>
  );
}