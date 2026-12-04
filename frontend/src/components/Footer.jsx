import { Link } from "react-router-dom";
import { HandHeart } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Footer() {
  const { user, isAdmin } = useAuth();
  return (
    <footer className="mt-20 text-white" style={{ backgroundImage: "var(--gradient-night)" }}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-10">
        <div>
          <p className="flex items-center gap-2 font-display text-xl font-bold">
            <HandHeart size={22} aria-hidden="true" /> CareConnect
          </p>
          <p className="mt-1 max-w-sm text-sm text-sky-100/80">
            Charity donation and volunteer management. Every pledge is tracked until it reaches someone who needs it.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium" aria-label="Footer">
          <Link to="/needs" className="text-sky-100 hover:text-white">Donate</Link>
          <Link to="/shifts" className="text-sky-100 hover:text-white">Volunteer</Link>
          <Link to={user ? (isAdmin ? "/admin" : "/account") : "/login"} className="text-sky-100 hover:text-white">Account</Link>
          <Link to="/privacy" className="text-sky-100 hover:text-white">Privacy</Link>
          <Link to="/terms" className="text-sky-100 hover:text-white">Terms</Link>
        </nav>
      </div>
    </footer>
  );
}