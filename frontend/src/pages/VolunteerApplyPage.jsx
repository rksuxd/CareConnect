import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { formatDate, DAYS, BLOCKS } from "../utils/format";
import { CODE_OF_CONDUCT, CODE_VERSION } from "../utils/codeOfConduct";
import StatusBadge from "../components/StatusBadge";
import Notice from "../components/Notice";

export default function VolunteerApplyPage() {
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reapplying, setReapplying] = useState(false);

  const [phone, setPhone] = useState("");
  const [availability, setAvailability] = useState({});
  const [skills, setSkills] = useState("");
  const [motivation, setMotivation] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function load() {
    api
      .get("/volunteers/me")
      .then((response) => setApplication(response.data.application))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  function toggleSlot(day, block) {
    setAvailability((current) => {
      const blocks = current[day] || [];
      const next = blocks.includes(block) ? blocks.filter((b) => b !== block) : [...blocks, block];
      return { ...current, [day]: next };
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await api.post("/volunteers/apply", {
        phone,
        availability,
        skills,
        motivation,
        agreed_code_of_conduct: agreed,
        code_version: CODE_VERSION,
      });
      setReapplying(false);
      setLoading(true);
      load();
    } catch (err) {
      setError(errorMessage(err, "Unable to submit your application."));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="p-8">Loading...</p>;

  if (application && !reapplying) {
    return (
      <main className="mx-auto max-w-2xl space-y-4 p-5 md:p-8">
        <h1 className="font-display text-3xl font-bold">Volunteer application</h1>
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <p className="font-semibold">Status</p>
            <StatusBadge status={application.status} />
          </div>
          <p className="text-sm text-stone-600">Submitted {formatDate(application.created_at)}. You agreed to code of conduct version {application.code_version}.</p>
          {application.status === "Pending" && (
            <Notice type="info">Your application is being reviewed. We will check your availability and get back to you.</Notice>
          )}
          {application.status === "Approved" && (
            <>
              <Notice type="success">You are an approved volunteer. You can now sign up for shifts.</Notice>
              <Link to="/shifts" className="btn btn-primary">Browse shifts</Link>
            </>
          )}
          {application.status === "Rejected" && (
            <>
              <Notice type="error">
                Your application was not approved.{application.admin_note ? ` Note from the team: ${application.admin_note}` : ""}
              </Notice>
              <button onClick={() => setReapplying(true)} className="btn btn-outline">Apply again</button>
            </>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl p-5 md:p-8">
      <h1 className="font-display text-3xl font-bold">Apply to volunteer</h1>
      <p className="mt-2 text-stone-600">Tell us when you are free and why you want to help. An administrator reviews every application.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <div className="card space-y-4">
          <div>
            <label className="label" htmlFor="phone">Contact number</label>
            <input id="phone" type="tel" required className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="skills">Skills or experience (optional)</label>
            <input id="skills" className="input" maxLength={255} placeholder="For example: first aid, driving, cooking" value={skills} onChange={(e) => setSkills(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="motivation">Why do you want to volunteer?</label>
            <textarea id="motivation" rows={4} required minLength={10} className="input" value={motivation} onChange={(e) => setMotivation(e.target.value)} />
          </div>
        </div>

        <fieldset className="card">
          <legend className="px-1 font-bold">When are you available?</legend>
          <p className="mb-3 text-sm text-stone-600">Tick every time block you can usually help.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="p-2" />
                  {BLOCKS.map((b) => <th key={b} className="p-2 text-center font-medium">{b}</th>)}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((day) => (
                  <tr key={day} className="border-t border-stone-100">
                    <th scope="row" className="p-2 text-left font-medium">{day}</th>
                    {BLOCKS.map((block) => (
                      <td key={block} className="p-2 text-center">
                        <input
                          type="checkbox"
                          aria-label={`${day} ${block}`}
                          checked={(availability[day] || []).includes(block)}
                          onChange={() => toggleSlot(day, block)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </fieldset>

        <section className="card">
          <h2 className="font-bold">Volunteer code of conduct</h2>
          <ol className="mt-3 max-h-56 list-decimal space-y-2 overflow-y-auto rounded-lg bg-stone-50 p-4 pl-8 text-sm text-stone-700">
            {CODE_OF_CONDUCT.map((rule) => <li key={rule}>{rule}</li>)}
          </ol>
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} required />
            <span>I have read the code of conduct and I agree to follow it as a CareConnect volunteer.</span>
          </label>
        </section>

        <Notice type="error">{error}</Notice>
        <div className="flex gap-3">
          <button type="submit" disabled={submitting || !agreed} className="btn btn-primary px-6 py-3">
            {submitting ? "Submitting..." : "Submit application"}
          </button>
          {reapplying && <button type="button" className="btn btn-outline" onClick={() => setReapplying(false)}>Cancel</button>}
        </div>
      </form>
    </main>
  );
}
