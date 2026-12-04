import { NavLink, Outlet } from "react-router-dom";
import { Boxes, CalendarDays, ClipboardList, HandHeart, LayoutDashboard, Mail, UserCog, Users } from "lucide-react";

const ITEMS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/pledges", label: "Pledges", icon: ClipboardList },
  { to: "/admin/needs", label: "Needs and drives", icon: HandHeart },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes },
  { to: "/admin/volunteers", label: "Volunteers", icon: Users },
  { to: "/admin/shifts", label: "Shifts", icon: CalendarDays },
  { to: "/admin/users", label: "Users", icon: UserCog },
  { to: "/admin/emails", label: "Email log", icon: Mail },
];

export default function AdminLayout() {
  return (
    <div className="mx-auto max-w-7xl p-5 md:grid md:grid-cols-[230px_1fr] md:gap-8">
      <nav
        aria-label="Admin"
        className="mb-5 flex gap-1 overflow-x-auto rounded-2xl p-2 md:sticky md:top-24 md:mb-0 md:h-fit md:flex-col md:overflow-visible md:p-3"
        style={{ backgroundImage: "var(--gradient-night)" }}
      >
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? "bg-white text-ink shadow-md" : "text-sky-100 hover:bg-white/10"
              }`
            }
          >
            <Icon size={17} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}