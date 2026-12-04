import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Notice from "../components/Notice";

export default function AccountPage() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handleDelete(event) {
    event.preventDefault();
    setDeleting(true);
    setError("");
    try {
      await api.post("/auth/delete-account", { password });
      logout();
      navigate("/account-deleted", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Unable to delete your account."));
      setDeleting(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-5 md:p-8">
      <h1 className="page-title">My account</h1>

      <section className="card space-y-3" aria-labelledby="details-heading">
        <h2 id="details-heading" className="text-lg font-bold text-ink">Your details</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-[8rem_1fr]">
          <dt className="text-stone-600">Name</dt>
          <dd className="font-medium text-ink">{user.full_name}</dd>
          <dt className="text-stone-600">Email</dt>
          <dd className="font-medium text-ink">{user.email}</dd>
          <dt className="text-stone-600">Phone</dt>
          <dd className="font-medium text-ink">{user.phone || "Not given"}</dd>
        </dl>
      </section>

      <section className="card space-y-4 border-brand-200" aria-labelledby="delete-heading">
        <h2 id="delete-heading" className="text-lg font-bold text-brand-800">Delete my account</h2>

        {isAdmin ? (
          <Notice type="info">
            Administrator accounts cannot be deleted here, so the charity is never left without an admin. Ask another administrator to change your role first.
          </Notice>
        ) : (
          <form onSubmit={handleDelete} className="space-y-4">
            <div className="space-y-2 text-sm text-stone-700">
              <p>When you delete your account:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Your name, email address, phone number, pickup addresses and volunteer application are removed.</li>
                <li>Pledges that are still pending or approved are cancelled, and your upcoming volunteer shifts are released.</li>
                <li>Donations the charity already received and the hours you volunteered stay in its records, without your name.</li>
                <li>You can no longer log in. You are welcome to create a new account later.</li>
              </ul>
              <p className="font-semibold text-ink">This cannot be undone.</p>
            </div>

            <div>
              <label className="label" htmlFor="confirm-password">Enter your password to confirm</label>
              <input
                id="confirm-password"
                type="password"
                required
                autoComplete="current-password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <label className="flex items-start gap-3 text-sm text-stone-700">
              <input type="checkbox" className="mt-1" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} />
              <span>I understand that my account will be deleted for good.</span>
            </label>

            <Notice type="error">{error}</Notice>
            <button type="submit" disabled={deleting || !understood || !password} className="btn btn-primary w-full py-3">
              {deleting ? "Deleting..." : "Delete my account"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}