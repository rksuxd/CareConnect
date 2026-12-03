import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import Notice from "../components/Notice";
import ResendVerification from "../components/ResendVerification";

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [state, setState] = useState(token ? "checking" : "failed");
  const [message, setMessage] = useState(token ? "" : "This link is missing its code. Please open the link from your email again, or request a new one.");
  const started = useRef(false);

  useEffect(() => {
    // The page can render twice in development, but the link should only be sent once
    if (!token || started.current) return;
    started.current = true;
    api
      .post("/auth/verify-email", { token })
      .then((response) => {
        setMessage(response.data.message);
        setState("done");
      })
      .catch((err) => {
        setMessage(errorMessage(err, "Unable to confirm your email address."));
        setState("failed");
      });
  }, [token]);

  return (
    <main className="mx-auto max-w-md p-5 md:p-8">
      <div className="card space-y-4 border-t-4 border-t-brand-600">
        <h1 className="page-title">Confirm your email</h1>

        {state === "checking" && <p className="text-sm text-stone-600" role="status">Checking your link...</p>}

        {state === "done" && (
          <>
            <Notice type="success">{message}</Notice>
            <Link to="/login" className="btn btn-primary w-full py-3">Log in</Link>
          </>
        )}

        {state === "failed" && (
          <>
            <Notice type="error">{message}</Notice>
            <ResendVerification />
            <p className="text-center text-sm text-stone-600">
              Already confirmed? <Link to="/login" className="font-semibold text-brand-700">Log in</Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}