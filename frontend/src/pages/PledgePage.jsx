import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { usePledge } from "../context/PledgeContext";
import { todayInputValue } from "../utils/format";
import Notice from "../components/Notice";

export default function PledgePage() {
  const { items, updateQuantity, removeFromPledge, clearPledge } = usePledge();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [method, setMethod] = useState("Drop-off");
  const [date, setDate] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!user) {
      navigate("/login", { state: { from: "/pledge" } });
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const { data } = await api.post("/pledges", {
        items: items.map((item) => ({ need_id: item.id, quantity: item.quantity })),
        delivery_method: method,
        scheduled_date: date || null,
        pickup_address: method === "Pickup" ? address : null,
        notes,
      });
      clearPledge();
      navigate(`/my/pledges/${data.id}`, { state: { justSubmitted: true } });
    } catch (err) {
      setError(errorMessage(err, "Unable to submit your pledge."));
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-5xl p-8">
        <h1 className="font-display text-3xl font-bold">My pledge</h1>
        <p className="mt-5">Your pledge is empty.</p>
        <Link to="/needs" className="mt-4 inline-block font-semibold text-brand-700">See what is needed</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl p-5 md:p-8">
      <h1 className="mb-6 font-display text-3xl font-bold">My pledge</h1>

      <form onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-[1fr_360px]">
        <section className="space-y-4">
          {items.map((item) => (
            <article key={item.id} className="card flex flex-wrap items-center gap-4">
              <div className="min-w-40 flex-1">
                <h2 className="font-semibold">{item.item_name}</h2>
                <p className="text-sm text-stone-500">Up to {item.remaining} {item.unit} needed</p>
                <button type="button" className="mt-2 flex items-center gap-1 text-sm text-red-600" onClick={() => removeFromPledge(item.id)}>
                  <Trash2 size={14} /> Remove
                </button>
              </div>
              <div className="flex items-center gap-3">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => updateQuantity(item.id, item.quantity - 1)} aria-label={`Decrease ${item.item_name}`}>
                  <Minus size={14} />
                </button>
                <span className="w-8 text-center font-semibold">{item.quantity}</span>
                <button type="button" className="btn btn-outline btn-sm" disabled={item.quantity >= item.remaining} onClick={() => updateQuantity(item.id, item.quantity + 1)} aria-label={`Increase ${item.item_name}`}>
                  <Plus size={14} />
                </button>
              </div>
              <span className="w-16 text-right text-sm text-stone-600">{item.unit}</span>
            </article>
          ))}
        </section>

        <aside className="card h-fit space-y-4">
          <h2 className="font-display text-xl font-bold">How will you give?</h2>

          <fieldset>
            <legend className="label">Delivery</legend>
            <div className="flex gap-4 text-sm">
              {["Drop-off", "Pickup"].map((m) => (
                <label key={m} className="flex items-center gap-2">
                  <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} />
                  {m}
                </label>
              ))}
            </div>
          </fieldset>

          {method === "Pickup" && (
            <div>
              <label className="label" htmlFor="address">Pickup address</label>
              <input id="address" className="input" required value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
          )}

          <div>
            <label className="label" htmlFor="date">Preferred date (optional)</label>
            <input id="date" type="date" min={todayInputValue()} className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <div>
            <label className="label" htmlFor="notes">Notes (optional)</label>
            <textarea id="notes" rows={3} className="input" maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <Notice type="error">{error}</Notice>

          {!user && <Notice type="info">You will be asked to log in before your pledge is sent.</Notice>}

          <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3 text-base">
            {submitting ? "Submitting..." : user ? "Submit pledge" : "Log in to submit"}
          </button>
          <p className="text-xs text-stone-500">
            The charity reviews each pledge first. You can follow its progress under My Pledges.
          </p>
        </aside>
      </form>
    </main>
  );
}
