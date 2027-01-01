import { Link } from "react-router-dom";
export default function NotFound() {
  return (
    <section className="grid min-h-[60vh] place-items-center px-4 text-center">
      <div>
        <h1 className="text-6xl font-display font-extrabold text-brand">404</h1>
        <p className="mt-2 text-muted">This page could not be found.</p>
        <Link to="/" className="mt-6 inline-block rounded-full bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-hover">Back home</Link>
      </div>
    </section>
  );
}
