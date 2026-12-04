import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  HandHeart,
  HeartHandshake,
  HeartPulse,
  Home,
  PackageCheck,
  Shirt,
  Truck,
  Users,
  Utensils,
} from "lucide-react";

const STAGES = [
  {
    key: "choose",
    step: "01",
    label: "Choose",
    title: "Pick items families need right now",
    description:
      "After you log in, browse active drives, see how much is still needed, and pledge the items you would like to give.",
    badge: "Step 1 • Your Pledge",
    progress: 25,
    sampleTitle: "Rice (25 kg sacks) • Flood Relief Drive",
    sampleMeta: "10 sacks pledged for drop-off",
    icon: HandHeart,
  },
  {
    key: "confirm",
    step: "02",
    label: "Confirm",
    title: "We confirm your drop-off or pickup",
    description:
      "Our charity team reviews your pledge and confirms a convenient day for you to bring your items in or arrange a pickup.",
    badge: "Step 2 • Scheduled",
    progress: 50,
    sampleTitle: "Drop-off day confirmed",
    sampleMeta: "Ready for your arrival this week",
    icon: ClipboardCheck,
  },
  {
    key: "arrive",
    step: "03",
    label: "Receive",
    title: "Your items arrive and are packed with care",
    description:
      "When your donation arrives, volunteers count and pack it for families, and the drive goal updates right away.",
    badge: "Step 3 • Received",
    progress: 75,
    sampleTitle: "10 sacks received and packed",
    sampleMeta: "Drive progress updated for everyone",
    icon: PackageCheck,
  },
  {
    key: "deliver",
    step: "04",
    label: "Deliver",
    title: "Shared directly with neighbors in need",
    description:
      "Once your items are handed out to families, shelters, or students, you can see right in your account that your gift arrived.",
    badge: "Step 4 • Delivered",
    progress: 100,
    sampleTitle: "Delivered to partner evacuation center",
    sampleMeta: "10 sacks reached local families",
    icon: Truck,
  },
];

const ROLES = [
  {
    id: "donor",
    label: "For Donors",
    icon: HandHeart,
    headline: "Give what families truly need, with zero guesswork.",
    summary:
      "See which supplies are running low across active drives, bundle items together in minutes, and follow your donation until it reaches people.",
    bullets: [
      "Browse open needs by category, drive, or urgency",
      "Choose between dropping off or scheduling a pickup",
      "Check on your donation at every step until delivery",
    ],
  },
  {
    id: "volunteer",
    label: "For Volunteers",
    icon: Users,
    headline: "Lend your time on days that fit your week.",
    summary:
      "Fill out a quick volunteer application once, then join upcoming packing, sorting, and community distribution days whenever you are free.",
    bullets: [
      "Share your weekly availability and skills once",
      "Pick upcoming shifts or cancel anytime if plans change",
      "Keep a personal record of your volunteer hours",
    ],
  },
  {
    id: "community",
    label: "How We Help",
    icon: HeartHandshake,
    headline: "Organized teamwork behind every relief drive.",
    summary:
      "Our coordinators and volunteers work side by side so donated goods never sit unused and every community drive gets what it needs on time.",
    bullets: [
      "Donations are matched directly to active local drives",
      "Family relief packs are sorted and counted together",
      "Every gift is followed all the way to the people it serves",
    ],
  },
];

const CATEGORIES = [
  {
    name: "Food & Water",
    icon: Utensils,
    examples: "Rice sacks, bottled drinking water, canned goods, ready-to-eat relief packs",
    note: "Helps families facing emergencies or sudden hardship.",
  },
  {
    name: "Hygiene & Health",
    icon: HeartPulse,
    examples: "Soap bars, toothpaste, toothbrushes, sanitary kits, first-aid essentials",
    note: "Packed into clean personal kits for shelters and outreach.",
  },
  {
    name: "Clothing & Bedding",
    icon: Shirt,
    examples: "Blankets, clean adult and children's shirts, towels, warm layers",
    note: "Sorted by size so families receive comfortable essentials.",
  },
  {
    name: "School Supplies",
    icon: BookOpen,
    examples: "Notebooks, ballpens, pencils, sturdy backpacks for students",
    note: "Helps children start the school year prepared.",
  },
  {
    name: "Household Basics",
    icon: Home,
    examples: "Foldable sleeping mats, flashlights, reusable containers, family kits",
    note: "Supports families rebuilding or staying at partner centers.",
  },
];

export default function LandingPage() {
  const [stageIndex, setStageIndex] = useState(0);
  const [roleId, setRoleId] = useState("donor");
  const [categoryIndex, setCategoryIndex] = useState(0);

  const stage = STAGES[stageIndex];
  const StageIcon = stage.icon;
  const activeRole = ROLES.find((r) => r.id === roleId) || ROLES[0];
  const RoleIcon = activeRole.icon;
  const activeCategory = CATEGORIES[categoryIndex];
  const CategoryIcon = activeCategory.icon;

  return (
    <main className="mx-auto max-w-7xl space-y-20 px-5 py-8 md:px-8 md:py-12">
      {/* Split Hero + Interactive Donation Journey */}
      <section className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">
            Community Giving &amp; Volunteering
          </span>

          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] text-ink md:text-6xl">
            Give what matters, <span className="gradient-text">see it reach home.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-7 text-stone-600 md:text-lg">
            CareConnect connects kind-hearted neighbors with local relief drives—making it easy to donate the exact items families need or volunteer a few hours of your time.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/register" className="btn btn-primary px-6 py-3 text-base">
              Create an account <ArrowRight size={17} />
            </Link>
            <Link to="/login" className="btn btn-outline px-6 py-3 text-base">
              Log in
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-6 border-t border-stone-200/80 pt-6 text-sm text-stone-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={17} className="text-brand-600" aria-hidden="true" />
              <span>Clear item needs</span>
            </div>
            <div className="flex items-center gap-2">
              <PackageCheck size={17} className="text-sky-800" aria-hidden="true" />
              <span>Follow every gift</span>
            </div>
            <div className="flex items-center gap-2">
              <CalendarClock size={17} className="text-brand-600" aria-hidden="true" />
              <span>Flexible volunteer days</span>
            </div>
          </div>
        </div>

        {/* Interactive 4-Step Donation Journey Card */}
        <div
          className="rounded-3xl p-6 text-white shadow-2xl shadow-ink/20 md:p-7"
          style={{
            backgroundImage:
              "radial-gradient(26rem 18rem at 95% 5%, rgba(225, 6, 0, 0.35), transparent 65%), linear-gradient(145deg, #101a24 0%, #1a2b3c 65%, #2c4b66 100%)",
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-200">How CareConnect works</p>
              <h2 className="mt-0.5 font-display text-lg font-bold">From your hands to a family in need</h2>
            </div>
            <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-sky-100">
              {stage.step} / 04
            </span>
          </div>

          <div className="mt-5 grid grid-cols-4 gap-2" role="tablist" aria-label="How a donation works">
            {STAGES.map((item, idx) => {
              const selected = idx === stageIndex;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setStageIndex(idx)}
                  className={`rounded-xl px-2 py-2.5 text-center text-xs font-semibold transition ${
                    selected
                      ? "bg-white text-ink shadow-md"
                      : "bg-white/10 text-sky-100 hover:bg-white/20"
                  }`}
                >
                  <span className="block text-[10px] opacity-70">{item.step}</span>
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/15" aria-hidden="true">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${stage.progress}%`, backgroundImage: "var(--gradient-warm)" }}
            />
          </div>

          <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
            <div className="flex items-start gap-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-md"
                style={{ backgroundImage: "var(--gradient-brand)" }}
              >
                <StageIcon size={20} aria-hidden="true" />
              </span>
              <div>
                <span className="text-xs font-semibold text-sky-200">{stage.badge}</span>
                <h3 className="font-display text-lg font-bold leading-snug text-white">{stage.title}</h3>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-sky-100/90">{stage.description}</p>

            <div className="mt-4 rounded-xl border border-white/10 bg-ink/50 px-4 py-3">
              <p className="text-xs font-semibold text-white">{stage.sampleTitle}</p>
              <p className="mt-0.5 text-xs text-sky-200">{stage.sampleMeta}</p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-sky-200">
            <span>Tap any step above to explore</span>
            <button
              type="button"
              onClick={() => setStageIndex((stageIndex + 1) % STAGES.length)}
              className="inline-flex items-center gap-1 font-semibold text-white hover:underline"
            >
              Next step <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </section>

      {/* About CareConnect */}
      <section id="about" className="space-y-8 border-t border-stone-200/80 pt-14">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">About CareConnect</p>
          <h2 className="page-title mt-2">Built to make giving simple and personal</h2>
          <p className="mt-3 text-stone-600">
            Whether you have food and school supplies to share or a few free hours on the weekend, CareConnect brings donors and volunteers together for families nearby.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Interactive Role Switcher */}
          <div className="card flex flex-col justify-between p-6">
            <div>
              <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-4" role="tablist" aria-label="Ways to get involved">
                {ROLES.map((role) => {
                  const Icon = role.icon;
                  const active = role.id === roleId;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setRoleId(role.id)}
                      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                        active
                          ? "bg-ink text-white shadow-sm"
                          : "border border-stone-200 bg-paper text-stone-700 hover:bg-sky-50"
                      }`}
                    >
                      <Icon size={16} aria-hidden="true" />
                      {role.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex items-start gap-4">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-md shadow-brand-700/20"
                  style={{ backgroundImage: "var(--gradient-brand)" }}
                >
                  <RoleIcon size={22} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-2xl font-bold text-ink">{activeRole.headline}</h3>
                  <p className="mt-2 leading-7 text-stone-600">{activeRole.summary}</p>
                </div>
              </div>

              <ul className="mt-6 grid gap-2.5 sm:grid-cols-1">
                {activeRole.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-center gap-2.5 rounded-xl bg-sky-50/70 px-4 py-2.5 text-sm font-medium text-stone-700">
                    <CheckCircle2 size={16} className="shrink-0 text-brand-600" aria-hidden="true" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200/80 pt-5">
              <p className="text-sm text-stone-500">Sign up in under a minute to see active drives and shifts.</p>
              <Link to="/register" className="btn btn-primary btn-sm">
                Get started <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* Interactive Supply Categories Preview */}
          <div className="card flex flex-col justify-between p-6">
            <div>
              <h3 className="font-display text-xl font-bold text-ink">What you can give</h3>
              <p className="mt-1 text-sm text-stone-600">Select a category to see examples of items our community drives welcome.</p>

              <div className="mt-4 flex flex-wrap gap-2">
                {CATEGORIES.map((cat, idx) => {
                  const Icon = cat.icon;
                  const active = idx === categoryIndex;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => setCategoryIndex(idx)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        active
                          ? "border-brand-600 bg-brand-50 text-brand-800 shadow-sm"
                          : "border-stone-200 bg-white text-stone-700 hover:border-sky-200 hover:bg-sky-50"
                      }`}
                    >
                      <Icon size={14} aria-hidden="true" />
                      {cat.name}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 rounded-2xl border border-stone-200 bg-paper p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
                    <CategoryIcon size={20} aria-hidden="true" />
                  </span>
                  <h4 className="font-display text-lg font-bold text-ink">{activeCategory.name}</h4>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-stone-700">
                  <span className="font-semibold text-ink">Examples:</span> {activeCategory.examples}
                </p>
                <p className="mt-2 text-xs font-medium text-stone-500">{activeCategory.note}</p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-sky-50 p-4 text-sm text-stone-700">
              <p className="font-semibold text-ink">Already have an account?</p>
              <p className="mt-0.5 text-xs text-stone-600">Log in to view today's active drives, your donations, and upcoming volunteer days.</p>
              <Link to="/login" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                Log in now <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
