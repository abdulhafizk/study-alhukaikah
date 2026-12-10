import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import Navbar from "./components/layout/Navbar";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import CourseDetailPage from "./pages/CourseDetailPage";
import ClassroomPage from "./pages/ClassroomPage";
import AdminStudioPage from "./pages/AdminStudioPage";
import DashboardPage from "./pages/DashboardPage";
import PublicProfilePage from "./pages/PublicProfilePage";
import ReferralProgramPage from "./pages/ReferralProgramPage";
import TeacherReferralHubPage from "./pages/TeacherReferralHubPage";

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <div key={location.pathname} className="animate-impeccable-page">
      <Routes location={location}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/kelas/:slug" element={<CourseDetailPage />} />
        <Route path="/belajar/:slug/:modul" element={<ClassroomPage />} />
        <Route path="/users/:username" element={<PublicProfilePage />} />
        <Route
          path="/program-referral"
          element={
            <ProtectedRoute>
              <ReferralProgramPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ruang-pengajar"
          element={
            <ProtectedRoute>
              <TeacherReferralHubPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users/:username/academies"
          element={<PublicProfilePage />}
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireStaff>
              <AdminStudioPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  );
}

export default function App() {
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem("study-theme") === "dark";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("study-theme", isDark ? "dark" : "light");
  }, [isDark]);

  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
          <Navbar isDark={isDark} onToggleTheme={() => setIsDark((p) => !p)} />
          <main>
            <AnimatedRoutes />
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}