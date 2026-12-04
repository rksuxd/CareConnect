import { Link } from "react-router-dom";
import Notice from "../components/Notice";

export default function AccountDeletedPage() {
  return (
    <main className="mx-auto max-w-md p-5 md:p-8">
      <div className="card space-y-4 border-t-4 border-t-brand-600">
        <h1 className="page-title">Your account was deleted</h1>
        <Notice type="success">Your details were removed and you are logged out. We sent a confirmation to your email.</Notice>
        <p className="text-sm text-stone-600">Thank you for the help you gave. You can browse the current needs at any time, or create a new account if you want to join us again.</p>
        <Link to="/" className="btn btn-primary w-full py-3">Back to the home page</Link>
      </div>
    </main>
  );
}