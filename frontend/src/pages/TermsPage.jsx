import { Link } from "react-router-dom";
import { ORGANIZATION_NAME, CONTACT_EMAIL, POLICY_UPDATED } from "../config/siteInfo";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-5 md:p-8">
      <div>
        <h1 className="page-title">Terms of Use</h1>
        <p className="mt-1 text-sm text-stone-500">Last updated {POLICY_UPDATED}</p>
      </div>

      <p className="text-stone-700">
        By creating an account or using {ORGANIZATION_NAME}, you agree to these terms. They are written to be short and clear.
      </p>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Your account</h2>
        <ul className="list-disc space-y-1 pl-5 text-stone-700">
          <li>Give accurate details and use an email address you can open.</li>
          <li>Keep your password private. You are responsible for what happens under your account.</li>
          <li>You can delete your account at any time from your account page.</li>
        </ul>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Donation pledges</h2>
        <ul className="list-disc space-y-1 pl-5 text-stone-700">
          <li>A pledge is a promise to give the listed items. It is not a payment, and the site does not take money.</li>
          <li>Please pledge only what you intend to give, and only items you own and are allowed to donate.</li>
          <li>The organization may decline items that are unsafe, expired, damaged or not currently needed.</li>
          <li>Each pledge shows its status as it moves from submission to distribution.</li>
        </ul>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Volunteering</h2>
        <ul className="list-disc space-y-1 pl-5 text-stone-700">
          <li>Volunteer applications are reviewed by the organization, and approval is not guaranteed.</li>
          <li>Volunteers must follow the code of conduct they agree to when they apply.</li>
          <li>If you can no longer attend a shift you signed up for, please cancel it so someone else can take it.</li>
          <li>The organization may remove a volunteer who breaks the code of conduct or puts others at risk.</li>
        </ul>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Using the site</h2>
        <ul className="list-disc space-y-1 pl-5 text-stone-700">
          <li>Do not try to break into accounts, overload the site, or use it to send spam or harmful content.</li>
          <li>We may suspend an account that is misused.</li>
        </ul>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Limits</h2>
        <p className="text-stone-700">
          We work to keep the site available and accurate, but we cannot promise it will always be without errors or interruptions. Dates and quantities shown are managed by the organization and can change.
        </p>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">Questions</h2>
        <p className="text-stone-700">
          Email <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand-700">{CONTACT_EMAIL}</a>. How we handle your information is explained in the <Link to="/privacy" className="font-semibold text-brand-700">Privacy Policy</Link>.
        </p>
      </section>
    </main>
  );
}
