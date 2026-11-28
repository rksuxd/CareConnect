import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import api, { getNeeds } from "../services/api";
import ProgressBar from "../components/ProgressBar";
import StatusBadge from "../components/StatusBadge";
import CategoryIcon from "../components/CategoryIcon";
import Notice from "../components/Notice";

export default function NeedsPage() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "";

  const [categories, setCategories] = useState([]);
  const [needs, setNeeds] = useState([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("priority");
  const [availableOnly, setAvailableOnly] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/categories").then((response) => setCategories(response.data)).catch(console.error);
  }, []);

  useEffect(() => {
    // Wait briefly after typing so we do not query on every keystroke
    const timer = setTimeout(() => {
      getNeeds({
        category: category || undefined,
        search: search || undefined,
        sort,
        available: availableOnly ? 1 : undefined,
      })
        .then((response) => {
          setNeeds(response.data);
          setError("");
        })
        .catch(() => setError("Unable to load the current needs. Please try again."))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [category, search, sort, availableOnly]);

  function chooseCategory(slug) {
    setParams(slug ? { category: slug } : {});
  }

  const chip = (active) =>
    `rounded-full border px-4 py-1.5 text-sm font-medium ${
      active ? "border-transparent bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-md" : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
    }`;

  return (
    <main className="mx-auto max-w-7xl p-5 md:p-8">
      <h1 className="page-title">Current needs</h1>
      <p className="mt-2 max-w-2xl text-stone-600">
        Pick an item, choose how many you can give, and add it to your pledge.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button className={chip(!category)} onClick={() => chooseCategory("")}>All</button>
        {categories.map((c) => (
          <button key={c.id} className={chip(category === c.slug)} onClick={() => chooseCategory(c.slug)}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1 md:max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input
            className="input pl-9"
            placeholder="Search needs..."
            aria-label="Search needs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input w-auto" aria-label="Sort needs" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="priority">Most urgent first</option>
          <option value="newest">Newest</option>
          <option value="name">Name A to Z</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input type="checkbox" checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} />
          Hide fully pledged items
        </label>
      </div>

      <div className="mt-6">
        {error && <Notice type="error">{error}</Notice>}
        {loading ? (
          <p>Loading needs...</p>
        ) : needs.length === 0 ? (
          <p className="text-stone-600">No needs match your filters.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {needs.map((need) => (
              <Link key={need.id} to={`/needs/${need.id}`} className="card card-link flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-indigo-100 text-brand-800">
                    <CategoryIcon slug={need.category_slug} />
                  </span>
                  <StatusBadge status={need.priority} />
                </div>
                <h2 className="mt-3 font-bold">{need.item_name}</h2>
                <p className="text-sm text-stone-500">{need.drive_title || need.category_name}</p>
                <div className="mt-auto pt-4">
                  <ProgressBar needed={need.quantity_needed} pledged={need.quantity_pledged} received={need.quantity_received} />
                  <p className="mt-2 text-sm text-stone-600">
                    {need.remaining > 0
                      ? `${need.remaining} of ${need.quantity_needed} ${need.unit} still needed`
                      : "Fully pledged, thank you!"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}