import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Notice from "../components/Notice";

export default function AccountPage() {
  const { user, isAdmin, logout, updateProfile } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user.full_name || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const [password, setPassword] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handleProfileSave(event) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileErr("");
    setProfileMsg("");
    try {
      const data = await updateProfile({ full_name: fullName, phone });
      setFullName(data.user.full_name || "");
      setPhone(data.user.phone || "");
      setProfileMsg(data.message || "Profile updated.");
    } catch (err) {
      setProfileErr(errorMessage(err, "Unable to update your profile."));
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordChange(event) {
    event.preventDefault();
    setPwErr("");
    setPwMsg("");
    if (newPassword !== confirmPassword) {
      setPwErr("New passwords do not match.");
      return;
    }
    setSavingPw(true);
    try {
      const { data } = await api.post("/auth/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPwMsg(data.message || "Your password was changed.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwErr(errorMessage(err, "Unable to change your password."));
    } finally {
      setSavingPw(false);
    }
  }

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

      <section className="card space-y-4" aria-labelledby="details-heading">
        <div>
          <h2 id="details-heading" className="text-lg font-bold text-ink">Your details</h2>
          <p className="text-sm text-stone-600">Signed in as <span className="font-medium text-ink">{user.email}</span></p>
        </div>

        <form onSubmit={handleProfileSave} className="space-y-4">
          <div>
            <label className="label" htmlFor="full-name">Full name</label>
            <input
              id="full-name"
              required
              minLength={2}
              autoComplete="name"
              className="input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="phone">Phone (optional)</label>
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              className="input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <Notice type="error">{profileErr}</Notice>
          <Notice type="success">{profileMsg}</Notice>
          <button type="submit" disabled={savingProfile} className="btn btn-primary">
            {savingProfile ? "Saving..." : "Save details"}
          </button>
        </form>
      </section>

      <section className="card space-y-4" aria-labelledby="password-heading">
        <h2 id="password-heading" className="text-lg font-bold text-ink">Change password</h2>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="label" htmlFor="current-password">Current password</label>
            <input
              id="current-password"
              type="password"
              required
              autoComplete="current-password"
              className="input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="new-password">New password</label>
              <input
                id="new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="confirm-new-password">Confirm new password</label>
              <input
                id="confirm-new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-stone-500">At least 8 characters.</p>
          <Notice type="error">{pwErr}</Notice>
          <Notice type="success">{pwMsg}</Notice>
          <button type="submit" disabled={savingPw} className="btn btn-outline">
            {savingPw ? "Updating..." : "Update password"}
          </button>
        </form>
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