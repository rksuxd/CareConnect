import { Link } from "react-router-dom";
import { ORGANIZATION_NAME, CONTACT_EMAIL, POLICY_UPDATED } from "../config/siteInfo";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-5 md:p-8">
      <div>
        <h1 className="page-title">Privacy Policy</h1>
        <p className="mt-1 text-sm text-stone-500">Last updated {POLICY_UPDATED}</p>
      </div>

      <p className="text-stone-700">
        {ORGANIZATION_NAME} helps people donate goods and volunteer their time. This page explains what we collect about you, why we collect it, who can see it and what you can do about it.
      </p>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">What we collect</h2>
        <ul className="list-disc space-y-1 pl-5 text-stone-700">
          <li>Your account details: full name, email address, an optional phone number and your password. The password is stored only in scrambled form, so nobody can read it.</li>
          <li>Your donation pledges: the items, quantities, the drop off or pickup details you enter and the status of each pledge.</li>
          <li>Your volunteer details: your application, the days and times you are available, your agreement to the code of conduct, the shifts you sign up for and your attendance.</li>
          <li>Email records: a log of the emails we send you, such as confirmations and reminders, and whether they were delivered.</li>
        </ul>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Why we collect it</h2>
        <ul className="list-disc space-y-1 pl-5 text-stone-700">
          <li>To run your account and keep it secure.</li>
          <li>To track each donation from pledge to distribution.</li>
          <li>To review volunteer applications, schedule shifts and record attendance.</li>
          <li>To email you about your pledges, applications and shifts, and to reset your password.</li>
        </ul>
        <p className="text-stone-700">We do not sell your information and we do not use it for advertising.</p>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Who can see it</h2>
        <p className="text-stone-700">
          The organization's administrators and volunteer coordinators can see your pledges, volunteer details and attendance, because they need them to do the work. Other donors and volunteers cannot see your details.
        </p>
        <p className="text-stone-700">
          We use outside services to run the site: web hosting, a database host and an email delivery service. They handle your data only to provide those services for us. We may also share information if the law requires it.
        </p>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">How long we keep it</h2>
        <p className="text-stone-700">
          We keep your information while your account is open and for as long as we need donation and attendance records for the charity's own accounting and reporting. When you delete your account, your name, email, phone number and password are removed or replaced, and the email log entries tied to your address are scrubbed. Records of pledges and shifts may remain without your identity attached, so the charity's totals stay correct.
        </p>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Your choices</h2>
        <ul className="list-disc space-y-1 pl-5 text-stone-700">
          <li>See and update your details on your <Link to="/account" className="font-semibold text-brand-700">account page</Link>.</li>
          <li>Delete your account at any time from the same page.</li>
          <li>Ask us what we hold about you, ask us to correct it, or raise a concern by emailing <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand-700">{CONTACT_EMAIL}</a>.</li>
        </ul>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Security</h2>
        <p className="text-stone-700">
          Passwords are scrambled before they are stored, connections to the site are encrypted, and repeated failed logins are slowed down. No system is perfectly safe, so please use a password you do not use anywhere else.
        </p>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Changes</h2>
        <p className="text-stone-700">If we change this policy, we will update the date at the top of this page. Questions about it can go to <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand-700">{CONTACT_EMAIL}</a>. See also our <Link to="/terms" className="font-semibold text-brand-700">Terms of Use</Link>.</p>
      </section>
    </main>
  );
}
