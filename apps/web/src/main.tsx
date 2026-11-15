import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./styles/index.css";
import PublicLayout from "./layouts/PublicLayout";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";

// Route-level code splitting
const Classes = lazy(() => import("./pages/Classes"));
const Contact = lazy(() => import("./pages/Contact"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const named = (k: "About" | "Schedule" | "Results" | "Privacy" | "Terms" | "Refunds") =>
  lazy(() => import("./pages/Simple").then((m) => ({ default: m[k] })));
const About = named("About"), Schedule = named("Schedule"), Results = named("Results");
const Privacy = named("Privacy"), Terms = named("Terms"), Refunds = named("Refunds");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Suspense fallback={<div className="p-8 text-muted">Loading…</div>}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/classes" element={<Classes />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/results" element={<Results />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/refund-policy" element={<Refunds />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </StrictMode>,
);
