import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { errorCode, errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Notice from "../components/Notice";
import ResendVerification from "../components/ResendVerification";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [unverified, setUnverified] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setUnverified(false);
    try {
      const user = await login(email, password);
      navigate(location.state?.from || (user.role === "admin" ? "/admin" : "/"), { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Unable to log in."));
      setUnverified(errorCode(err) === "EMAIL_NOT_VERIFIED");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md p-5 md:p-8">
      <form onSubmit={handleSubmit} className="card space-y-4 border-t-4 border-t-brand-600">
        <h1 className="page-title">Welcome back</h1>
        {location.state?.from && <Notice type="info">Please log in to continue.</Notice>}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label className="label" htmlFor="password">Password</label>
            <Link to="/forgot-password" className="text-sm font-semibold text-brand-700">Forgot password?</Link>
          </div>
          <input id="password" type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Notice type="error">{error}</Notice>
        {unverified && <ResendVerification email={email.trim().toLowerCase()} />}
        <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3">
          {submitting ? "Logging in..." : "Log in"}
        </button>
        <p className="text-center text-sm text-stone-600">
          New here? <Link to="/register" state={location.state} className="font-semibold text-brand-700">Create an account</Link>
        </p>
      </form>
    </main>
  );
}