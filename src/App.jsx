import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import Navbar from "./components/layout/Navbar";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import CourseDetailPage from "./pages/CourseDetailPage";
import ClassroomPage from "./pages/ClassroomPage";
import AdminStudioPage from "./pages/AdminStudioPage";
import DashboardPage from "./pages/DashboardPage";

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
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/kelas/:slug" element={<CourseDetailPage />} />
              <Route path="/belajar/:slug/:modul" element={<ClassroomPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />  

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
                      Dashboard Peserta
                    </div>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminStudioPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}