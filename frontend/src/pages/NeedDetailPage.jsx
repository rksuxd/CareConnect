import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Minus, Plus } from "lucide-react";
import { getNeed } from "../services/api";
import { usePledge } from "../context/PledgeContext";
import ProgressBar from "../components/ProgressBar";
import StatusBadge from "../components/StatusBadge";
import CategoryIcon from "../components/CategoryIcon";
import Notice from "../components/Notice";

export default function NeedDetailPage() {
  const { id } = useParams();
  const { addToPledge, items } = usePledge();
  const [need, setNeed] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getNeed(id)
      .then((response) => setNeed(response.data))
      .catch(() => setError("This item could not be found. It may no longer be collected."));
  }, [id]);

  if (error) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <Notice type="error">{error}</Notice>
        <Link to="/needs" className="mt-4 inline-block font-semibold text-brand-700">Back to current needs</Link>
      </main>
    );
  }
  if (!need) return <p className="p-8">Loading...</p>;

  const inBasket = items.find((item) => item.id === need.id)?.quantity || 0;
  const available = Math.max(0, need.remaining - inBasket);

  function handleAdd() {
    addToPledge(need, quantity);
    setAdded(true);
    setQuantity(1);
  }

  return (
    <main className="mx-auto max-w-5xl p-5 md:p-8">
      <p className="mb-5 text-sm text-stone-500">
        <Link to="/" className="hover:underline">Home</Link> / <Link to="/needs" className="hover:underline">Current needs</Link> / {need.category_name}
      </p>

      <div className="grid gap-8 rounded-3xl bg-white p-6 shadow-sm md:grid-cols-[260px_1fr] md:p-10">
        <div className="flex aspect-square items-center justify-center rounded-2xl bg-gradient-to-br from-brand-100 to-indigo-100 text-brand-700">
          <CategoryIcon slug={need.category_slug} size={96} />
        </div>

        <section>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={need.priority} />
            {need.drive_title && <span className="text-sm text-stone-500">{need.drive_title}</span>}
          </div>
          <h1 className="mt-2 page-title md:text-4xl">{need.item_name}</h1>
          {need.description && <p className="mt-4 leading-7 text-stone-600">{need.description}</p>}

          <div className="mt-6">
            <ProgressBar needed={need.quantity_needed} pledged={need.quantity_pledged} received={need.quantity_received} />
            <p className="mt-2 text-sm text-stone-600">
              {need.quantity_pledged} of {need.quantity_needed} {need.unit} pledged, {need.quantity_received} received so far
            </p>
          </div>

          {available > 0 ? (
            <div className="mt-6">
              <label className="label" htmlFor="qty">How many {need.unit} can you give? (up to {available})</label>
              <div className="flex items-center gap-3">
                <button className="btn btn-outline" onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity">
                  <Minus size={16} />
                </button>
                <input
                  id="qty"
                  type="number"
                  min="1"
                  max={available}
                  className="input w-24 text-center"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.min(available, Math.max(1, Number(e.target.value) || 1)))}
                />
                <button className="btn btn-outline" onClick={() => setQuantity(Math.min(available, quantity + 1))} disabled={quantity >= available} aria-label="Increase quantity">
                  <Plus size={16} />
                </button>
              </div>
              <button onClick={handleAdd} className="btn btn-primary mt-5 w-full py-3 text-base">
                Add to my pledge
              </button>
            </div>
          ) : (
            <div className="mt-6">
              <Notice type="info">
                {need.remaining === 0
                  ? "This item is fully pledged. Thank you to everyone who gave!"
                  : "You already have the most that is needed in your pledge basket."}
              </Notice>
            </div>
          )}

          {added && (
            <div className="mt-4">
              <Notice type="success">
                Added to your pledge.{" "}
                <Link to="/pledge" className="font-semibold underline">Review and submit</Link> or{" "}
                <Link to="/needs" className="font-semibold underline">keep browsing</Link>.
              </Notice>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}