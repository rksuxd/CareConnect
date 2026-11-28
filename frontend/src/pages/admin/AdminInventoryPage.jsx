import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import api, { errorMessage } from "../../services/api";
import { formatDateTime } from "../../utils/format";
import Modal from "../../components/Modal";
import Notice from "../../components/Notice";

export default function AdminInventoryPage() {
  const [tab, setTab] = useState("stock");
  const [items, setItems] = useState([]);
  const [movements, setMovements] = useState([]);
  const [categories, setCategories] = useState([]);
  const [adjust, setAdjust] = useState(null); // { item, type, quantity, note }
  const [adding, setAdding] = useState(null); // { name, unit, category_id, initial_quantity }
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    Promise.all([api.get("/inventory"), api.get("/inventory/movements"), api.get("/categories")])
      .then(([i, m, c]) => {
        setItems(i.data);
        setMovements(m.data);
        setCategories(c.data);
      })
      .catch((err) => setError(errorMessage(err, "Unable to load inventory.")));
  }, []);

  useEffect(load, [load]);

  async function submit(request) {
    setSaving(true);
    setModalError("");
    try {
      await request();
      setAdjust(null);
      setAdding(null);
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Inventory</h1>
        <button className="btn btn-primary" onClick={() => { setModalError(""); setAdding({ name: "", unit: "pcs", category_id: "", initial_quantity: 0 }); }}>
          <Plus size={16} /> Add item
        </button>
      </div>

      <div className="flex gap-2">
        <button className={tabClass("stock")} onClick={() => setTab("stock")}>Stock on hand</button>
        <button className={tabClass("log")} onClick={() => setTab("log")}>Movement log</button>
      </div>

      <Notice type="error">{error}</Notice>

      {tab === "stock" ? (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200">
              <tr><th className="th">Item</th><th className="th">Category</th><th className="th">On hand</th><th className="th" /></tr>
            </thead>
            <tbody>
              {items.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-stone-500">Nothing in stock yet. Items appear when pledges are marked received.</td></tr>}
              {items.map((item) => (
                <tr key={item.id} className="border-t border-stone-100">
                  <td className="p-3 font-medium">{item.name}</td>
                  <td className="p-3">{item.category_name || "None"}</td>
                  <td className={`p-3 font-semibold ${item.quantity_on_hand <= 10 ? "text-amber-700" : ""}`}>{item.quantity_on_hand} {item.unit}</td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <button className="btn btn-outline btn-sm" onClick={() => { setModalError(""); setAdjust({ item, type: "IN", quantity: 1, note: "" }); }}>Stock in</button>
                      <button className="btn btn-outline btn-sm" onClick={() => { setModalError(""); setAdjust({ item, type: "OUT", quantity: 1, note: "" }); }}>Stock out</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200">
              <tr><th className="th">When</th><th className="th">Item</th><th className="th">Movement</th><th className="th">Note</th><th className="th">By</th></tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id} className="border-t border-stone-100">
                  <td className="p-3">{formatDateTime(m.created_at)}</td>
                  <td className="p-3">{m.item_name}</td>
                  <td className={`p-3 font-semibold ${m.type === "IN" ? "text-emerald-700" : "text-red-700"}`}>{m.type === "IN" ? "+" : "-"}{m.quantity} {m.unit}</td>
                  <td className="p-3">{m.note}{m.pledge_id ? ` (pledge #${m.pledge_id})` : ""}</td>
                  <td className="p-3">{m.actor_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {adjust && (
        <Modal title={`${adjust.type === "IN" ? "Stock in" : "Stock out"}: ${adjust.item.name}`} onClose={() => setAdjust(null)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit(() => api.post(`/inventory/${adjust.item.id}/adjust`, { type: adjust.type, quantity: Number(adjust.quantity), note: adjust.note }));
            }}
          >
            <p className="text-sm text-stone-600">Currently {adjust.item.quantity_on_hand} {adjust.item.unit} on hand.</p>
            <div>
              <label className="label" htmlFor="aq">Quantity</label>
              <input id="aq" type="number" min="1" required className="input" value={adjust.quantity} onChange={(e) => setAdjust({ ...adjust, quantity: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="an">Reason</label>
              <input id="an" required className="input" maxLength={255} placeholder={adjust.type === "IN" ? "For example: walk-in donation" : "For example: given to a partner shelter, damaged"} value={adjust.note} onChange={(e) => setAdjust({ ...adjust, note: e.target.value })} />
            </div>
            <Notice type="error">{modalError}</Notice>
            <div className="flex justify-end gap-3">
              <button type="button" className="btn btn-outline" onClick={() => setAdjust(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            </div>
          </form>
        </Modal>
      )}

      {adding && (
        <Modal title="Add inventory item" onClose={() => setAdding(null)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit(() => api.post("/inventory", { ...adding, initial_quantity: Number(adding.initial_quantity) }));
            }}
          >
            <div>
              <label className="label" htmlFor="nn">Item name</label>
              <input id="nn" required className="input" value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label" htmlFor="nu">Unit</label>
                <input id="nu" required className="input" value={adding.unit} onChange={(e) => setAdding({ ...adding, unit: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="nc">Category</label>
                <select id="nc" className="input" value={adding.category_id} onChange={(e) => setAdding({ ...adding, category_id: e.target.value })}>
                  <option value="">None</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="nq">Starting qty</label>
                <input id="nq" type="number" min="0" className="input" value={adding.initial_quantity} onChange={(e) => setAdding({ ...adding, initial_quantity: e.target.value })} />
              </div>
            </div>
            <Notice type="error">{modalError}</Notice>
            <div className="flex justify-end gap-3">
              <button type="button" className="btn btn-outline" onClick={() => setAdding(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Add item"}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}