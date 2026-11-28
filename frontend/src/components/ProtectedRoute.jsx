import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Wrap a page in this to require a login, or an administrator login with role="admin"
export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p className="p-8">Loading...</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (role === "admin" && user.role !== "admin") {
    return (
      <main className="mx-auto max-w-xl p-8 text-center">
        <h1 className="font-display text-2xl font-bold">Administrators only</h1>
        <p className="mt-3 text-stone-600">Your account does not have access to this area.</p>
        <Link to="/" className="mt-5 inline-block font-semibold text-brand-700">
          Back to home
        </Link>
      </main>
    );
  }

  return children;
}
