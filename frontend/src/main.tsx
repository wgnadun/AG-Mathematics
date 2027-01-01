import { StrictMode, lazy, Suspense, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { isPagesPreview } from "./app/config/config";
import "./styles/index.css";
import PublicLayout from "./layouts/PublicLayout";
import { Container, Loading } from "./components/shared/Section";
import Home from "./features/public-site/pages/Home";
import NotFound from "./features/public-site/pages/NotFound";
import PortalLayout from "./layouts/PortalLayout";
import { AuthProvider, RequireRole } from "./features/auth/auth";

// Route-level code splitting
const Classes = lazy(() => import("./features/courses/pages/Classes"));
const ClassDetail = lazy(() => import("./features/courses/pages/ClassDetail"));
const Contact = lazy(() => import("./features/public-site/pages/Contact"));
const Login = lazy(() => import("./features/auth/pages/Login"));
const PasswordHelp = lazy(() => import("./features/auth/pages/PasswordHelp"));
const Register = lazy(() => import("./features/auth/pages/Register"));
const CompleteProfile = lazy(() => import("./features/auth/pages/CompleteProfile"));
const StudentDashboard = lazy(() => import("./features/students/pages/Dashboard"));
const StudentExplore = lazy(() => import("./features/students/pages/Explore"));
const StudentProfile = lazy(() => import("./features/students/pages/Profile"));
const StudentPayments = lazy(() => import("./features/payments/pages/Payments"));
const AdminClasses = lazy(() => import("./features/admin/pages/Classes"));
const AdminCourses = lazy(() => import("./features/admin/pages/Courses"));
const AdminStudents = lazy(() => import("./features/admin/pages/Students"));
const AdminRecordings = lazy(() => import("./features/admin/pages/Recordings"));
const AdminRevenue = lazy(() => import("./features/admin/pages/Revenue"));
const Watch = lazy(() => import("./features/recordings/pages/Watch"));
const AdminPayments = lazy(() => import("./features/admin/pages/Payments"));
const studentNav = [
  { to: "/student/dashboard", label: "Overview" },
  { to: "/student/classes", label: "Explore Classes" },
  { to: "/student/payments", label: "My Payments" },
  { to: "/student/profile", label: "Profile" },
];
const adminNav = [
  { to: "/admin/students", label: "Students" },
  { to: "/admin/courses", label: "Courses" },
  { to: "/admin/classes", label: "Classes" },
  { to: "/admin/recordings", label: "Past lessons" },
  { to: "/admin/payments", label: "Payments" },
  { to: "/admin/revenue", label: "Revenue" },
];
const named = (k: "About" | "Schedule" | "Results" | "Privacy" | "Terms" | "Refunds") =>
  lazy(() => import("./features/public-site/pages/Simple").then((m) => ({ default: m[k] })));
const About = named("About"), Schedule = named("Schedule"), Results = named("Results");
const Privacy = named("Privacy"), Terms = named("Terms"), Refunds = named("Refunds");

// GitHub Pages serves the preview in a subdirectory. Vercel rewrites deep links.
const Router = isPagesPreview && import.meta.env.BASE_URL !== "/" ? HashRouter : BrowserRouter;

function RouteEffects() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  const previous = useRef("");
  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (type !== "POP") {
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true });
    }
    const title = [...studentNav, ...adminNav].find(item => item.to === pathname)?.label
      ?? (pathname.startsWith("/classes/") ? "Class details" : document.querySelector("h1")?.textContent?.replace(/\.$/, ""));
    document.title = pathname === "/" || !title ? "Akila Gunawardhana Mathematics" : title + " · AG Mathematics";
  }, [pathname, type]);
  return null;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <Router>
        <Suspense fallback={<Container><Loading /></Container>}>
          <RouteEffects />
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/classes" element={<Classes />} />
              <Route path="/classes/:id" element={<ClassDetail />} />
              <Route path="/schedule" element={<Schedule />} />
              <Route path="/results" element={<Results />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/refund-policy" element={<Refunds />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<PasswordHelp key="request" />} />
            <Route path="/reset-password" element={<PasswordHelp key="reset" reset />} />
            <Route path="/register" element={<Register />} />
            <Route element={<RequireRole role="student" />}>
              <Route path="/complete-profile" element={<CompleteProfile />} />
              <Route element={<PortalLayout title="Student" items={studentNav} />}>
                <Route path="/student/dashboard" element={<StudentDashboard />} />
                <Route path="/student/classes" element={<StudentExplore />} />
                <Route path="/student/recordings/:id" element={<Watch />} />
                <Route path="/student/payments" element={<StudentPayments />} />
                <Route path="/student/profile" element={<StudentProfile />} />
              </Route>
            </Route>
            <Route element={<RequireRole role="admin" />}>
              <Route element={<PortalLayout title="Admin" items={adminNav} />}>
                <Route path="/admin/students" element={<AdminStudents />} />
                <Route path="/admin/classes" element={<AdminClasses />} />
                <Route path="/admin/courses" element={<AdminCourses />} />
                <Route path="/admin/recordings" element={<AdminRecordings />} />
                <Route path="/admin/payments" element={<AdminPayments />} />
                <Route path="/admin/revenue" element={<AdminRevenue />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  </StrictMode>,
);
