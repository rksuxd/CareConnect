import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { HandHeart, LogOut, Menu, ShoppingBasket, UserRound, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium ${
    isActive ? "bg-brand-50 text-brand-800" : "text-stone-700 hover:bg-stone-100"
  }`;

export default function Navbar({ pledgeCount = 0 }) {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    setOpen(false);
    navigate("/");
  }

  const links = (
    <>
      <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>Home</NavLink>
      <NavLink to="/needs" className={linkClass} onClick={() => setOpen(false)}>Current Needs</NavLink>
      <NavLink to="/shifts" className={linkClass} onClick={() => setOpen(false)}>Volunteer</NavLink>
      {user && (
        <NavLink to="/my/pledges" className={linkClass} onClick={() => setOpen(false)}>My Pledges</NavLink>
      )}
      {isAdmin && (
        <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>Admin</NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3">
        <Link to="/" className="flex items-center gap-2 font-display text-2xl font-bold text-brand-700">
          <HandHeart size={26} aria-hidden="true" />
          CareConnect
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">{links}</nav>

        <div className="flex items-center gap-3">
          <Link to="/pledge" className="relative rounded-lg p-2 text-stone-700 hover:bg-stone-100" aria-label="My pledge basket">
            <ShoppingBasket size={22} />
            {pledgeCount > 0 && (
              <span className="absolute -right-1 -top-1 rounded-full bg-brand-700 px-1.5 text-xs font-semibold text-white">
                {pledgeCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="hidden items-center gap-3 md:flex">
              <span className="flex items-center gap-1.5 text-sm text-stone-600">
                <UserRound size={18} aria-hidden="true" />
                {user.full_name.split(" ")[0]}
              </span>
              <button onClick={handleLogout} className="btn btn-outline btn-sm">
                <LogOut size={14} /> Log out
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/login" className="btn btn-outline btn-sm">Log in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </div>
          )}

          <button
            className="rounded-lg p-2 hover:bg-stone-100 md:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="space-y-1 border-t border-stone-200 px-5 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">{links}</nav>
          <div className="flex gap-2 pt-2">
            {user ? (
              <button onClick={handleLogout} className="btn btn-outline btn-sm">Log out ({user.full_name.split(" ")[0]})</button>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="btn btn-outline btn-sm">Log in</Link>
                <Link to="/register" onClick={() => setOpen(false)} className="btn btn-primary btn-sm">Sign up</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
