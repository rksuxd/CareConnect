import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import Notice from "../components/Notice";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err, "Unable to send the reset link."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md p-5 md:p-8">
      <form onSubmit={handleSubmit} className="card space-y-4 border-t-4 border-t-brand-600">
        <h1 className="page-title">Forgot your password?</h1>
        <p className="text-sm text-stone-600">
          Enter the email you signed up with. We will send you a link to choose a new password. The link works for one hour.
        </p>

        {sent ? (
          <>
            <Notice type="success">
              If an account exists for {email}, a reset link is on its way. Check your inbox and your spam folder.
            </Notice>
            <Link to="/login" className="btn btn-outline w-full py-3">Back to log in</Link>
          </>
        ) : (
          <>
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <Notice type="error">{error}</Notice>
            <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3">
              {submitting ? "Sending..." : "Send reset link"}
            </button>
            <p className="text-center text-sm text-stone-600">
              Remembered it? <Link to="/login" className="font-semibold text-brand-700">Log in</Link>
            </p>
          </>
        )}
      </form>
    </main>
  );
}