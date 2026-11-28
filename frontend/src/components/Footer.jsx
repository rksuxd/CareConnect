import { Link } from "react-router-dom";
import { HandHeart } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-20 text-white" style={{ backgroundImage: "var(--gradient-night)" }}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-10">
        <div>
          <p className="flex items-center gap-2 font-display text-xl font-bold">
            <HandHeart size={22} aria-hidden="true" /> CareConnect
          </p>
          <p className="mt-1 max-w-sm text-sm text-brand-100/80">
            Charity donation and volunteer management. Every pledge is tracked until it reaches someone who needs it.
          </p>
        </div>
        <nav className="flex gap-6 text-sm font-medium" aria-label="Footer">
          <Link to="/needs" className="text-brand-100 hover:text-white">Donate</Link>
          <Link to="/shifts" className="text-brand-100 hover:text-white">Volunteer</Link>
          <Link to="/login" className="text-brand-100 hover:text-white">Account</Link>
        </nav>
      </div>
    </footer>
  );
}