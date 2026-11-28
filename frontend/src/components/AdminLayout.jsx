import { NavLink, Outlet } from "react-router-dom";
import { Boxes, CalendarDays, ClipboardList, HandHeart, LayoutDashboard, Users } from "lucide-react";

const ITEMS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/pledges", label: "Pledges", icon: ClipboardList },
  { to: "/admin/needs", label: "Needs and Drives", icon: HandHeart },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes },
  { to: "/admin/volunteers", label: "Volunteers", icon: Users },
  { to: "/admin/shifts", label: "Shifts", icon: CalendarDays },
];

export default function AdminLayout() {
  return (
    <div className="mx-auto max-w-7xl p-5 md:grid md:grid-cols-[210px_1fr] md:gap-6">
      <nav aria-label="Admin" className="mb-5 flex gap-1 overflow-x-auto md:mb-0 md:flex-col md:overflow-visible">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${
                isActive ? "bg-brand-700 text-white" : "text-stone-700 hover:bg-stone-100"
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
