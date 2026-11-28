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

  return (
    <main className="mx-auto max-w-7xl space-y-14 p-5 md:p-8">
      <section className="rounded-3xl bg-brand-800 px-6 py-14 text-white md:px-12 md:py-20">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-200">Charity donation and volunteer system</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-tight md:text-6xl">
          Give what is needed, where it is needed.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-brand-100">
          See the charity's current needs, pledge your donation online, and track it until it reaches the people it is meant for.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/needs" className="rounded-lg bg-white px-6 py-3 font-semibold text-brand-800 hover:bg-brand-50">
            See current needs
          </Link>
          <Link to="/shifts" className="rounded-lg border border-brand-200 px-6 py-3 font-semibold text-white hover:bg-brand-700">
            Volunteer with us
          </Link>
        </div>
      </section>

      <section aria-labelledby="how">
        <h2 id="how" className="font-display text-3xl font-bold">How it works</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <div key={title} className="card">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-100 text-brand-800">
                <Icon size={22} aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-bold">{index + 1}. {title}</h3>
              <p className="mt-2 text-stone-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {needs.length > 0 && (
        <section aria-labelledby="urgent">
          <div className="flex items-end justify-between gap-4">
            <h2 id="urgent" className="font-display text-3xl font-bold">Most needed right now</h2>
            <Link to="/needs" className="font-semibold text-brand-700 hover:underline">View all needs</Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {needs.map((need) => (
              <Link key={need.id} to={`/needs/${need.id}`} className="card transition hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-800">
                    <CategoryIcon slug={need.category_slug} />
                  </span>
                  <StatusBadge status={need.priority} />
                </div>
                <h3 className="mt-3 font-bold">{need.item_name}</h3>
                <div className="mt-3">
                  <ProgressBar needed={need.quantity_needed} pledged={need.quantity_pledged} received={need.quantity_received} />
                </div>
                <p className="mt-2 text-sm text-stone-600">
                  {need.remaining} {need.unit} still needed
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="card flex flex-wrap items-center justify-between gap-5 bg-brand-50">
        <div>
          <h2 className="font-display text-2xl font-bold">Prefer to give your time?</h2>
          <p className="mt-1 text-stone-600">Apply to become a volunteer, then sign up for shifts that fit your schedule.</p>
        </div>
        <Link to="/volunteer/apply" className="btn btn-primary">Apply to volunteer</Link>
      </section>
    </main>
  );
}
