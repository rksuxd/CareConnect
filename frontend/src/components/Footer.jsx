import { Link } from "react-router-dom";
import { ORGANIZATION_NAME } from "../config/siteInfo";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-ink px-5 py-4 text-center text-xs text-sky-200/80">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-2 gap-y-1">
        <span>
          &copy; {year} <span className="font-semibold text-white">{ORGANIZATION_NAME}</span>
        </span>
        <span aria-hidden="true">&bull;</span>
        <Link to="/privacy" className="hover:text-white">Privacy</Link>
        <span aria-hidden="true">&bull;</span>
        <Link to="/terms" className="hover:text-white">Terms</Link>
      </div>
    </footer>
  );
}