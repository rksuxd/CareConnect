import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { HandHeart, LogOut, Menu, ShoppingBasket, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const linkClass = ({ isActive }) =>
  `rounded-full px-4 py-2 text-sm font-medium transition ${
    isActive ? "bg-ink text-white shadow-sm" : "text-stone-700 hover:bg-white hover:shadow-sm"
  }`;

function Avatar({ name }) {
  return (
    <span
      className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white"
      style={{ backgroundImage: "var(--gradient-warm)" }}
      aria-hidden="true"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export default function Navbar({ pledgeCount = 0 }) {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isLanding = !user && pathname === "/";

  function handleLogout() {
    logout();
    setOpen(false);
    navigate("/");
  }

  // Show navigation tabs only when logged in as a member (admins use the admin sidebar)
  const links = !user || isAdmin ? null : (
    <>
      <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>Home</NavLink>
      <NavLink to="/needs" className={linkClass} onClick={() => setOpen(false)}>Current needs</NavLink>
      <NavLink to="/shifts" className={linkClass} onClick={() => setOpen(false)}>Volunteer</NavLink>
      <NavLink to="/my/pledges" className={linkClass} onClick={() => setOpen(false)}>My pledges</NavLink>
    </>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-white/60 bg-white/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3">
        <Link to={isAdmin ? "/admin" : "/"} className="flex items-center gap-2.5 font-display text-2xl font-extrabold text-ink">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-md shadow-brand-700/30"
            style={{ backgroundImage: "var(--gradient-brand)" }}
          >
            <HandHeart size={20} aria-hidden="true" />
          </span>
          CareConnect
        </Link>

        {user && !isAdmin && <nav className="hidden items-center gap-1 md:flex" aria-label="Main">{links}</nav>}

        <div className="flex items-center gap-2">
          {user && !isAdmin && (
            <Link to="/pledge" className="relative rounded-full p-2.5 text-stone-700 transition hover:bg-white hover:shadow-sm" aria-label="My pledge basket">
              <ShoppingBasket size={21} />
              {pledgeCount > 0 && (
                <span
                  className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full px-1.5 text-center text-xs font-bold text-white"
                  style={{ backgroundImage: "var(--gradient-warm)" }}
                >
                  {pledgeCount}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className={`items-center gap-2 ${isAdmin ? "flex" : "hidden md:flex"}`}>
              {isAdmin ? (
                <>
                  <Avatar name={user.full_name} />
                  <span className="text-sm font-medium text-stone-700">{user.full_name.split(" ")[0]}</span>
                </>
              ) : (
                <Link to="/account" className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 transition hover:bg-white hover:shadow-sm" aria-label="My account">
                  <Avatar name={user.full_name} />
                  <span className="text-sm font-medium text-stone-700">{user.full_name.split(" ")[0]}</span>
                </Link>
              )}
              <button onClick={handleLogout} className="btn btn-outline btn-sm">
                <LogOut size={14} /> Log out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <a
                href="/#about"
                className={`rounded-xl px-3 py-1.5 text-sm font-semibold text-stone-700 hover:bg-white ${
                  isLanding ? "inline-flex" : "hidden sm:inline-flex"
                }`}
              >
                About
              </a>
              {!isLanding && (
                <>
                  <Link to="/login" className="btn btn-outline btn-sm whitespace-nowrap">Log in</Link>
                  <Link to="/register" className="btn btn-primary btn-sm whitespace-nowrap">Sign up</Link>
                </>
              )}
            </div>
          )}

          {user && !isAdmin && (
            <button
              className="rounded-full p-2 hover:bg-white md:hidden"
              onClick={() => setOpen(!open)}
              aria-label="Toggle menu"
              aria-expanded={open}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          )}
        </div>
      </div>

      {open && user && !isAdmin && (
        <div className="space-y-2 border-t border-stone-200/70 bg-white px-5 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {links}
            <NavLink to="/account" className={linkClass} onClick={() => setOpen(false)}>My account</NavLink>
          </nav>
          <div className="flex gap-2 pt-2">
            <button onClick={handleLogout} className="btn btn-outline btn-sm">Log out ({user.full_name.split(" ")[0]})</button>
          </div>
        </div>
      )}
    </header>
  );
}