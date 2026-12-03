import { useState } from "react";
import api, { errorMessage } from "../services/api";
import Notice from "./Notice";

// Asks the server to send the confirmation email again. Pass an email when it is already known,
// otherwise the person is asked to type it.
export default function ResendVerification({ email: knownEmail = "" }) {
  const [typed, setTyped] = useState("");
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const address = knownEmail || typed;

  async function resend() {
    setState("sending");
    setError("");
    try {
      await api.post("/auth/resend-verification", { email: address });
      setState("sent");
    } catch (err) {
      setError(errorMessage(err, "Unable to send the email."));
      setState("idle");
    }
  }

  if (state === "sent") {
    return <Notice type="success">If this account is waiting for confirmation, a new link is on its way to {address}. Check your spam folder too.</Notice>;
  }

  return (
    <div className="space-y-3">
      {!knownEmail && (
        <div>
          <label className="label" htmlFor="resend-email">Your email</label>
          <input id="resend-email" type="email" autoComplete="email" className="input" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </div>
      )}
      <Notice type="error">{error}</Notice>
      <button type="button" onClick={resend} disabled={!address || state === "sending"} className="btn btn-outline w-full py-3">
        {state === "sending" ? "Sending..." : "Send the link again"}
      </button>
    </div>
  );
}