import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import api, { errorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../utils/format";
import StatusBadge from "../../components/StatusBadge";
import Notice from "../../components/Notice";

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(() => {
    api
      .get("/admin/users", {
        params: {
          role: roleFilter || undefined,
          search: search || undefined,
        },
      })
      .then((res) => {
        setUsers(res.data);
        setError("");
      })
      .catch((err) => setError(errorMessage(err, "Unable to load users.")));
  }, [roleFilter, search]);

  useEffect(() => {
    const timer = setTimeout(load, 200);
    return () => clearTimeout(timer);
  }, [load]);

  async function toggleRole(target) {
    const nextRole = target.role === "admin" ? "member" : "admin";
    setBusyId(target.id);
    setError("");
    setMessage("");
    try {
      await api.patch(`/admin/users/${target.id}/role`, { role: nextRole });
      setMessage(`${target.full_name} is now ${nextRole === "admin" ? "an administrator" : "a member"}.`);
      load();
    } catch (err) {
      setError(errorMessage(err, "Unable to change role."));
    } finally {
      setBusyId(null);
    }
  }

  async function verifyUser(target) {
    setBusyId(target.id);
    setError("");
    setMessage("");
    try {
      await api.patch(`/admin/users/${target.id}/verify`);
      setMessage(`${target.email} is now marked as verified.`);
      load();
    } catch (err) {
      setError(errorMessage(err, "Unable to verify user."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">Users</h1>
        <p className="mt-1 text-sm text-stone-600">Manage member and administrator roles or verify pending accounts.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1 md:max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input
            className="input pl-9"
            placeholder="Search name or email..."
            aria-label="Search users"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          {[
            { value: "", label: "All" },
            { value: "admin", label: "Admins" },
            { value: "member", label: "Members" },
          ].map((item) => (
            <button
              key={item.value || "all"}
              onClick={() => setRoleFilter(item.value)}
              className={`rounded-full border px-3 py-1 text-sm ${
                roleFilter === item.value
                  ? "border-transparent bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-md"
                  : "border-stone-300 bg-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <Notice type="error">{error}</Notice>
      <Notice type="success">{message}</Notice>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200">
            <tr>
              <th className="th">Name</th>
              <th className="th">Email</th>
              <th className="th">Verified</th>
              <th className="th">Role</th>
              <th className="th">Joined</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-stone-500">No users match your filter.</td>
              </tr>
            )}
            {users.map((u) => {
              const isSelf = u.id === currentUser.id;
              return (
                <tr key={u.id} className="border-t border-stone-100">
                  <td className="p-3 font-medium">
                    {u.full_name}
                    {u.phone && <><br /><span className="text-xs font-normal text-stone-500">{u.phone}</span></>}
                  </td>
                  <td className="p-3">{u.email}</td>
                  <td className="p-3">
                    <StatusBadge status={u.email_verified_at ? "Verified" : "Unverified"} />
                  </td>
                  <td className="p-3">
                    <StatusBadge status={u.role} />
                  </td>
                  <td className="p-3">{formatDate(u.created_at)}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      {!u.email_verified_at && (
                        <button
                          className="btn btn-outline btn-sm"
                          disabled={busyId === u.id}
                          onClick={() => verifyUser(u)}
                        >
                          Verify email
                        </button>
                      )}
                      <button
                        className="btn btn-outline btn-sm"
                        disabled={busyId === u.id || isSelf}
                        title={isSelf ? "You cannot change your own role" : undefined}
                        onClick={() => toggleRole(u)}
                      >
                        {isSelf ? "Current user" : u.role === "admin" ? "Remove admin" : "Make admin"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
