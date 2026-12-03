import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import Notice from "../components/Notice";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err, "Unable to change the password."));
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <main className="mx-auto max-w-md p-5 md:p-8">
        <div className="card space-y-4 border-t-4 border-t-brand-600">
          <h1 className="page-title">Reset link not valid</h1>
          <Notice type="error">This link is missing its code. Please open the link from your email again, or request a new one.</Notice>
          <Link to="/forgot-password" className="btn btn-primary w-full py-3">Request a new link</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md p-5 md:p-8">
      <form onSubmit={handleSubmit} className="card space-y-4 border-t-4 border-t-brand-600">
        <h1 className="page-title">Choose a new password</h1>

        {done ? (
          <>
            <Notice type="success">Your password was changed. You can log in with it now.</Notice>
            <Link to="/login" className="btn btn-primary w-full py-3">Log in</Link>
          </>
        ) : (
          <>
            <div>
              <label className="label" htmlFor="password">New password</label>
              <input id="password" type="password" required minLength={8} autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
              <p className="mt-1 text-xs text-stone-600">At least 8 characters.</p>
            </div>
            <div>
              <label className="label" htmlFor="confirm">Confirm new password</label>
              <input id="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <Notice type="error">{error}</Notice>
            {error.includes("expired") && (
              <Link to="/forgot-password" className="btn btn-outline w-full py-3">Request a new link</Link>
            )}
            <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3">
              {submitting ? "Saving..." : "Change password"}
            </button>
          </>
        )}
      </form>
    </main>
  );
}