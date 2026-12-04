import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import api, { errorMessage } from "../../services/api";
import { formatDate } from "../../utils/format";
import StatusBadge from "../../components/StatusBadge";
import Notice from "../../components/Notice";

export default function AdminEmailsPage() {
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEmails = useCallback(() => {
    return api
      .get("/admin/emails")
      .then((res) => {
        setEmails(res.data);
        setError("");
      })
      .catch((err) => setError(errorMessage(err, "Unable to load email log.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchEmails();
  }, [fetchEmails]);

  function handleRefresh() {
    setLoading(true);
    fetchEmails();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Email log</h1>
          <p className="mt-1 text-sm text-stone-600">Recent notification attempts triggered by pledges, applications, shifts, and accounts.</p>
        </div>
        <button className="btn btn-outline" onClick={handleRefresh} disabled={loading}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <Notice type="info">
        Emails marked <strong>Logged</strong> were written to the server console because <code>SMTP_HOST</code> is not configured.
      </Notice>

      <Notice type="error">{error}</Notice>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200">
            <tr>
              <th className="th">Date</th>
              <th className="th">Recipient</th>
              <th className="th">Subject</th>
              <th className="th">Type</th>
              <th className="th">Status</th>
            </tr>
          </thead>
          <tbody>
            {!loading && emails.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-stone-500">No emails recorded yet.</td>
              </tr>
            )}
            {emails.map((entry) => (
              <tr key={entry.id} className="border-t border-stone-100">
                <td className="p-3 whitespace-nowrap">{formatDate(entry.created_at)}</td>
                <td className="p-3">{entry.to_email}</td>
                <td className="p-3 font-medium">
                  {entry.subject}
                  {entry.error && <p className="text-xs font-normal text-brand-700">{entry.error}</p>}
                </td>
                <td className="p-3 text-stone-500">{entry.kind || "general"}</td>
                <td className="p-3"><StatusBadge status={entry.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
