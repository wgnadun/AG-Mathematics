import { Link } from "react-router-dom";
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="text-6xl font-display font-extrabold text-brand">404</p>
        <p className="mt-2 text-muted">This page could not be found.</p>
        <Link to="/" className="mt-6 inline-block rounded-full bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-hover">Back home</Link>
      </div>
    </main>
  );
}
