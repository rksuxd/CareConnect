import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, HandHeart, PackageCheck } from "lucide-react";
import { getNeeds } from "../services/api";
import ProgressBar from "../components/ProgressBar";
import StatusBadge from "../components/StatusBadge";
import CategoryIcon from "../components/CategoryIcon";

const STEPS = [
  { icon: HandHeart, title: "Choose what to give", text: "Browse the items the charity needs right now and pledge the amount you can give." },
  { icon: PackageCheck, title: "Drop off or arrange pickup", text: "Once approved, bring your items in or schedule a pickup. We record exactly what arrives." },
  { icon: CalendarCheck, title: "See it reach people", text: "Follow your pledge from submission to distribution, and join a volunteer shift if you want to help in person." },
];

export default function HomePage() {
  const [needs, setNeeds] = useState([]);

  useEffect(() => {
    getNeeds({ sort: "priority", available: 1 })
      .then((response) => setNeeds(response.data.slice(0, 4)))
      .catch(console.error);
  }, []);

  const featured = needs[0];

  return (
    <main className="mx-auto max-w-7xl space-y-16 p-5 md:p-8">
      <section
        className="relative overflow-hidden rounded-[2rem] px-6 py-14 text-white shadow-xl shadow-ink/20 md:px-14 md:py-20"
        style={{
          backgroundImage:
            "radial-gradient(38rem 22rem at 85% 10%, rgba(251,113,133,0.45), transparent 65%), radial-gradient(34rem 24rem at 10% 110%, rgba(45,212,191,0.35), transparent 65%), linear-gradient(135deg, #1e1b4b 0%, #134e4a 70%, #0f766e 100%)",
        }}
      >
        <div className="relative grid items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <h1 className="max-w-2xl font-display text-4xl font-extrabold leading-[1.05] md:text-6xl">
              Give what is needed, where it is needed.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-8 text-brand-100">
              See the charity's current needs, pledge your donation online, and follow it until it reaches the people it is meant for.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/needs" className="btn btn-accent px-6 py-3 text-base">See current needs</Link>
              <Link
                to="/shifts"
                className="btn border border-white/30 bg-white/10 px-6 py-3 text-base text-white backdrop-blur hover:bg-white/20"
              >
                Volunteer with us
              </Link>
            </div>
          </div>

          {featured && (
            <Link
              to={`/needs/${featured.id}`}
              className="block rounded-3xl border border-white/25 bg-white/10 p-6 shadow-2xl backdrop-blur-md transition duration-200 hover:-translate-y-1 hover:bg-white/15"
              aria-label={`Most needed right now: ${featured.item_name}`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-brand-100">Most needed right now</p>
                <StatusBadge status={featured.priority} />
              </div>
              <div className="mt-4 flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20">
                  <CategoryIcon slug={featured.category_slug} size={24} />
                </span>
                <h2 className="font-display text-2xl font-bold leading-tight">{featured.item_name}</h2>
              </div>
              <div className="mt-6">
                <ProgressBar needed={featured.quantity_needed} pledged={featured.quantity_pledged} received={featured.quantity_received} />
              </div>
              <p className="mt-3 text-sm text-brand-100">
                <span className="font-display text-3xl font-bold text-white">{featured.remaining}</span>{" "}
                {featured.unit} still needed of {featured.quantity_needed}
              </p>
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="how">
        <h2 id="how" className="page-title">How it works</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <div key={title} className="card relative overflow-hidden">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-md shadow-brand-700/25"
                style={{ backgroundImage: ["var(--gradient-brand)", "linear-gradient(135deg,#6366f1,#4338ca)", "var(--gradient-warm)"][index] }}
              >
                <Icon size={22} aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 leading-7 text-stone-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {needs.length > 0 && (
        <section aria-labelledby="urgent">
          <div className="flex items-end justify-between gap-4">
            <h2 id="urgent" className="page-title">Where help is needed</h2>
            <Link to="/needs" className="font-semibold text-brand-700 hover:underline">View all needs</Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {needs.map((need) => (
              <Link key={need.id} to={`/needs/${need.id}`} className="card card-link">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-100 to-indigo-100 text-brand-800">
                    <CategoryIcon slug={need.category_slug} />
                  </span>
                  <StatusBadge status={need.priority} />
                </div>
                <h3 className="mt-3 font-bold text-ink">{need.item_name}</h3>
                <div className="mt-3">
                  <ProgressBar needed={need.quantity_needed} pledged={need.quantity_pledged} received={need.quantity_received} />
                </div>
                <p className="mt-2 text-sm text-stone-600">{need.remaining} {need.unit} still needed</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section
        className="flex flex-wrap items-center justify-between gap-5 rounded-3xl p-8 md:p-10"
        style={{ backgroundImage: "linear-gradient(120deg, #ccfbf1 0%, #e0e7ff 55%, #ffe4e6 100%)" }}
      >
        <div>
          <h2 className="font-display text-2xl font-bold text-ink md:text-3xl">Prefer to give your time?</h2>
          <p className="mt-1 max-w-lg text-stone-700">Apply to become a volunteer, then sign up for shifts that fit your schedule.</p>
        </div>
        <Link to="/volunteer/apply" className="btn btn-primary px-6 py-3 text-base">Apply to volunteer</Link>
      </section>
    </main>
  );
}