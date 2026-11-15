import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./styles/index.css";
import PublicLayout from "./layouts/PublicLayout";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import PortalLayout from "./layouts/PortalLayout";
import { AuthProvider, RequireRole } from "./lib/auth";

// Route-level code splitting
const Classes = lazy(() => import("./pages/Classes"));
const ClassDetail = lazy(() => import("./pages/ClassDetail"));
const Contact = lazy(() => import("./pages/Contact"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const CompleteProfile = lazy(() => import("./pages/CompleteProfile"));
const StudentDashboard = lazy(() => import("./pages/student/Dashboard"));
const StudentExplore = lazy(() => import("./pages/student/Explore"));
const StudentProfile = lazy(() => import("./pages/student/Profile"));
const StudentPayments = lazy(() => import("./pages/student/Payments"));
const AdminClasses = lazy(() => import("./pages/admin/Classes"));
const AdminCourses = lazy(() => import("./pages/admin/Courses"));
const AdminStudents = lazy(() => import("./pages/admin/Students"));
const AdminPayments = lazy(() => import("./pages/admin/Payments"));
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
  { to: "/admin/payments", label: "Payments" },
];
const named = (k: "About" | "Schedule" | "Results" | "Privacy" | "Terms" | "Refunds") =>
  lazy(() => import("./pages/Simple").then((m) => ({ default: m[k] })));
const About = named("About"), Schedule = named("Schedule"), Results = named("Results");
const Privacy = named("Privacy"), Terms = named("Terms"), Refunds = named("Refunds");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
      <Suspense fallback={<div className="p-8 text-muted">Loading…</div>}>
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
          <Route path="/register" element={<Register />} />
          <Route element={<RequireRole role="student" />}>
            <Route path="/complete-profile" element={<CompleteProfile />} />
            <Route element={<PortalLayout title="Student" items={studentNav} />}>
              <Route path="/student/dashboard" element={<StudentDashboard />} />
              <Route path="/student/classes" element={<StudentExplore />} />
              <Route path="/student/payments" element={<StudentPayments />} />
              <Route path="/student/profile" element={<StudentProfile />} />
            </Route>
          </Route>
          <Route element={<RequireRole role="admin" />}>
            <Route element={<PortalLayout title="Admin" items={adminNav} />}>
              <Route path="/admin/students" element={<AdminStudents />} />
              <Route path="/admin/classes" element={<AdminClasses />} />
              <Route path="/admin/courses" element={<AdminCourses />} />
              <Route path="/admin/payments" element={<AdminPayments />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
