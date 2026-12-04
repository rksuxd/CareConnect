import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-md p-5 md:p-8">
      <div className="card space-y-4 border-t-4 border-t-brand-600">
        <h1 className="page-title">We can't find that page</h1>
        <p className="text-stone-600">The address may be mistyped, or the page may have moved. Here is where you can go next.</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link to="/" className="btn btn-primary flex-1 py-3">Home page</Link>
          <Link to="/needs" className="btn btn-outline flex-1 py-3">See current needs</Link>
        </div>
      </div>
    </main>
  );
}