import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Notice from "../components/Notice";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await register(form);
      navigate(location.state?.from || "/", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Unable to create your account."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md p-5 md:p-8">
      <form onSubmit={handleSubmit} className="card space-y-4 border-t-4 border-t-brand-600">
        <h1 className="page-title">Create your account</h1>
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" required autoComplete="name" className="input" value={form.full_name} onChange={set("full_name")} />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" className="input" value={form.email} onChange={set("email")} />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone (optional)</label>
          <input id="phone" type="tel" autoComplete="tel" className="input" value={form.phone} onChange={set("phone")} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" required minLength={8} autoComplete="new-password" className="input" value={form.password} onChange={set("password")} />
          <p className="mt-1 text-xs text-stone-500">At least 8 characters.</p>
        </div>
        <p className="text-xs text-stone-500">
          By signing up, you agree to the <Link to="/terms" className="font-semibold text-brand-700">Terms of Use</Link> and the <Link to="/privacy" className="font-semibold text-brand-700">Privacy Policy</Link>.
        </p>
        <Notice type="error">{error}</Notice>
        <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3">
          {submitting ? "Creating account..." : "Sign up"}
        </button>
        <p className="text-center text-sm text-stone-600">
          Already have an account? <Link to="/login" state={location.state} className="font-semibold text-brand-700">Log in</Link>
        </p>
      </form>
    </main>
  );
}