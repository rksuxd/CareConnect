import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-sm text-stone-600">
        <p>CareConnect, Charity Donation and Volunteer Management System</p>
        <div className="flex gap-5">
          <Link to="/needs" className="hover:text-brand-700">Donate</Link>
          <Link to="/shifts" className="hover:text-brand-700">Volunteer</Link>
          <Link to="/login" className="hover:text-brand-700">Account</Link>
        </div>
      </div>
    </footer>
  );
}
