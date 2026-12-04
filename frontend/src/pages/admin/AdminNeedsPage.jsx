import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import api, { errorMessage } from "../../services/api";
import { formatDate } from "../../utils/format";
import StatusBadge from "../../components/StatusBadge";
import ProgressBar from "../../components/ProgressBar";
import NeedThumbnail from "../../components/NeedThumbnail";
import Modal from "../../components/Modal";
import Notice from "../../components/Notice";

const EMPTY_NEED = { item_name: "", description: "", unit: "pcs", quantity_needed: 10, priority: "Medium", category_id: "", drive_id: "", image_url: "", is_active: true };
const EMPTY_DRIVE = { title: "", description: "", start_date: "", end_date: "", status: "Planned" };
const EMPTY_CATEGORY = { name: "", slug: "" };

export default function AdminNeedsPage() {
  const [tab, setTab] = useState("needs");
  const [needs, setNeeds] = useState([]);
  const [drives, setDrives] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null); // { kind, id?, form }
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    Promise.all([api.get("/needs/admin/all"), api.get("/drives"), api.get("/categories")])
      .then(([n, d, c]) => {
        setNeeds(n.data);
        setDrives(d.data);
        setCategories(c.data);
      })
      .catch((err) => setError(errorMessage(err, "Unable to load data.")));
  }, []);

  useEffect(load, [load]);

  function open(kind, item) {
    setModalError("");
    if (kind === "need") {
      setEditing({
        kind,
        id: item?.id,
        form: item
          ? {
              ...item,
              category_id: item.category_id ?? "",
              drive_id: item.drive_id ?? "",
              description: item.description ?? "",
              image_url: item.image_url ?? "",
              is_active: Boolean(item.is_active),
            }
          : EMPTY_NEED,
      });
    } else if (kind === "drive") {
      setEditing({ kind, id: item?.id, form: item ? { ...item, description: item.description ?? "" } : EMPTY_DRIVE });
    } else {
      setEditing({ kind, id: item?.id, form: item ? { name: item.name, slug: item.slug } : EMPTY_CATEGORY });
    }
  }

  const setField = (field) => (e) =>
    setEditing({ ...editing, form: { ...editing.form, [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value } });

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setModalError("");
    const path = editing.kind === "need" ? "/needs" : editing.kind === "drive" ? "/drives" : "/categories";
    try {
      if (editing.id) await api.put(`${path}/${editing.id}`, editing.form);
      else await api.post(path, editing.form);
      setEditing(null);
      load();
    } catch (err) {
      setModalError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category) {
    setError("");
    try {
      await api.delete(`/categories/${category.id}`);
      load();
    } catch (err) {
      setError(errorMessage(err, "Unable to delete category."));
    }
  }

  const f = editing?.form;
  const tabClass = (name) => `rounded-xl px-4 py-2 text-sm font-semibold ${tab === name ? "bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-md" : "bg-white hover:bg-stone-100"}`;

  const addLabel = tab === "needs" ? "Add need" : tab === "drives" ? "Add drive" : "Add category";
  const addKind = tab === "needs" ? "need" : tab === "drives" ? "drive" : "category";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Needs and donation drives</h1>
        <button className="btn btn-primary" onClick={() => open(addKind)}>
          <Plus size={16} /> {addLabel}
        </button>
      </div>

      <div className="flex gap-2">
        <button className={tabClass("needs")} onClick={() => setTab("needs")}>Needs</button>
        <button className={tabClass("drives")} onClick={() => setTab("drives")}>Drives</button>
        <button className={tabClass("categories")} onClick={() => setTab("categories")}>Categories</button>
      </div>

      <Notice type="error">{error}</Notice>

      {tab === "needs" ? (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200">
              <tr>
                <th className="th">Item</th><th className="th">Drive</th><th className="th">Priority</th><th className="th min-w-40">Progress</th><th className="th">Visible</th><th className="th" />
              </tr>
            </thead>
            <tbody>
              {needs.map((need) => (
                <tr key={need.id} className={`border-t border-stone-100 ${need.is_active ? "" : "opacity-60"}`}>
                  <td className="p-3 font-medium">
                    <div className="flex items-center gap-3">
                      <NeedThumbnail need={need} size={18} className="h-9 w-9 shrink-0 rounded-lg" />
                      <div>
                        {need.item_name}
                        <br />
                        <span className="text-xs font-normal text-stone-500">{need.category_name || "Uncategorized"}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">{need.drive_title || "None"}</td>
                  <td className="p-3"><StatusBadge status={need.priority} /></td>
                  <td className="p-3">
                    <ProgressBar needed={need.quantity_needed} pledged={need.quantity_pledged} received={need.quantity_received} />
                    <p className="mt-1 text-xs text-stone-500">{need.quantity_pledged} pledged, {need.quantity_received} received of {need.quantity_needed} {need.unit}</p>
                  </td>
                  <td className="p-3">{need.is_active && (!need.drive_status || need.drive_status === "Active") ? "Yes" : need.is_active ? "Drive not active" : "Hidden"}</td>
                  <td className="p-3"><button className="btn btn-outline btn-sm" onClick={() => open("need", need)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === "drives" ? (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200">
              <tr><th className="th">Drive</th><th className="th">Dates</th><th className="th">Needs</th><th className="th">Status</th><th className="th" /></tr>
            </thead>
            <tbody>
              {drives.map((drive) => (
                <tr key={drive.id} className="border-t border-stone-100">
                  <td className="p-3 font-medium">{drive.title}</td>
                  <td className="p-3">{formatDate(drive.start_date)} to {formatDate(drive.end_date)}</td>
                  <td className="p-3">{drive.need_count}</td>
                  <td className="p-3"><StatusBadge status={drive.status} /></td>
                  <td className="p-3"><button className="btn btn-outline btn-sm" onClick={() => open("drive", drive)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200">
              <tr><th className="th">Category</th><th className="th">Slug</th><th className="th" /></tr>
            </thead>
            <tbody>
              {categories.length === 0 && (
                <tr><td colSpan={3} className="p-6 text-center text-stone-500">No categories yet.</td></tr>
              )}
              {categories.map((cat) => (
                <tr key={cat.id} className="border-t border-stone-100">
                  <td className="p-3 font-medium">{cat.name}</td>
                  <td className="p-3 text-stone-500"><code>{cat.slug}</code></td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <button className="btn btn-outline btn-sm" onClick={() => open("category", cat)}>Edit</button>
                      <button className="btn btn-outline btn-sm text-brand-700" onClick={() => deleteCategory(cat)} aria-label={`Delete ${cat.name}`}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-stone-500">Donors only see needs that are visible and belong to no drive or to an Active drive.</p>

      {editing && (
        <Modal
          title={`${editing.id ? "Edit" : "Add"} ${editing.kind === "need" ? "need" : editing.kind === "drive" ? "donation drive" : "category"}`}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={save} className="space-y-4">
            {editing.kind === "need" ? (
              <>
                <div>
                  <label className="label" htmlFor="item_name">Item name</label>
                  <input id="item_name" required className="input" value={f.item_name} onChange={setField("item_name")} />
                </div>
                <div>
                  <label className="label" htmlFor="description">Description</label>
                  <textarea id="description" rows={2} className="input" value={f.description} onChange={setField("description")} />
                </div>
                <div>
                  <label className="label" htmlFor="image_url">Photo URL (optional)</label>
                  <input id="image_url" type="url" placeholder="https://..." className="input" value={f.image_url} onChange={setField("image_url")} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="label" htmlFor="qty">Quantity needed</label>
                    <input id="qty" type="number" min="1" required className="input" value={f.quantity_needed} onChange={setField("quantity_needed")} />
                  </div>
                  <div>
                    <label className="label" htmlFor="unit">Unit</label>
                    <input id="unit" required className="input" value={f.unit} onChange={setField("unit")} />
                  </div>
                  <div>
                    <label className="label" htmlFor="priority">Priority</label>
                    <select id="priority" className="input" value={f.priority} onChange={setField("priority")}>
                      {["Low", "Medium", "High", "Urgent"].map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label" htmlFor="category">Category</label>
                    <select id="category" className="input" value={f.category_id} onChange={setField("category_id")}>
                      <option value="">None</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="drive">Donation drive</label>
                    <select id="drive" className="input" value={f.drive_id} onChange={setField("drive_id")}>
                      <option value="">None</option>
                      {drives.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                    </select>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={f.is_active} onChange={setField("is_active")} /> Visible to donors
                </label>
              </>
            ) : editing.kind === "drive" ? (
              <>
                <div>
                  <label className="label" htmlFor="title">Title</label>
                  <input id="title" required className="input" value={f.title} onChange={setField("title")} />
                </div>
                <div>
                  <label className="label" htmlFor="ddesc">Description</label>
                  <textarea id="ddesc" rows={2} className="input" value={f.description} onChange={setField("description")} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="label" htmlFor="start">Start</label>
                    <input id="start" type="date" required className="input" value={f.start_date} onChange={setField("start_date")} />
                  </div>
                  <div>
                    <label className="label" htmlFor="end">End</label>
                    <input id="end" type="date" required className="input" value={f.end_date} onChange={setField("end_date")} />
                  </div>
                  <div>
                    <label className="label" htmlFor="dstatus">Status</label>
                    <select id="dstatus" className="input" value={f.status} onChange={setField("status")}>
                      {["Planned", "Active", "Closed"].map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="label" htmlFor="cat_name">Category name</label>
                  <input id="cat_name" required minLength={2} className="input" value={f.name} onChange={setField("name")} />
                </div>
                <div>
                  <label className="label" htmlFor="cat_slug">Slug (optional)</label>
                  <input id="cat_slug" placeholder="auto-generated-from-name" className="input" value={f.slug} onChange={setField("slug")} />
                  <p className="mt-1 text-xs text-stone-500">Lowercase letters, numbers, and hyphens only.</p>
                </div>
              </>
            )}
            <Notice type="error">{modalError}</Notice>
            <div className="flex justify-end gap-3">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}