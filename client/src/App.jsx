import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { useAuth } from './hooks/useAuth.js';
import { AppShell } from './components/layout/AppShell.jsx';
import { Skeleton } from './components/ui/Skeleton.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { MatchPage } from './pages/MatchPage.jsx';
import { LeaderboardPage } from './pages/LeaderboardPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { AchievementsPage } from './pages/AchievementsPage.jsx';
import { AdminPage } from './pages/AdminPage.jsx';
import { PrivacyPage } from './pages/PrivacyPage.jsx';
import { TermsPage } from './pages/TermsPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Skeleton className="h-40 w-full" />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function RequireAdmin({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Skeleton className="h-40 w-full" />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}

function GuestOnly({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <Skeleton className="h-40 w-full" />;
  if (isAuthenticated) return <Navigate to="/" replace />;
  return children;
}

function RouteTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    let page = 'Krikbuzz Live';
    if (pathname === '/') page = 'Krikbuzz Live - Simulated Cricket Match';
    else if (pathname.startsWith('/match/')) page = 'Live Match | Krikbuzz Live';
    else if (pathname === '/leaderboard') page = 'Leaderboard | Krikbuzz Live';
    else if (pathname === '/login') page = 'Log in | Krikbuzz Live';
    else if (pathname === '/signup') page = 'Sign up | Krikbuzz Live';
    else if (pathname === '/profile') page = 'Profile | Krikbuzz Live';
    else if (pathname === '/achievements') page = 'Achievements | Krikbuzz Live';
    else if (pathname === '/admin') page = 'Admin | Krikbuzz Live';
    else if (pathname === '/privacy') page = 'Privacy Policy | Krikbuzz Live';
    else if (pathname === '/terms') page = 'Terms of Use | Krikbuzz Live';
    else page = 'Page not found | Krikbuzz Live';
    document.title = page;
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <RouteTitle />
          <AppShell>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/match/:id" element={<MatchPage />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route
                path="/login"
                element={
                  <GuestOnly>
                    <LoginPage />
                  </GuestOnly>
                }
              />
              <Route
                path="/signup"
                element={
                  <GuestOnly>
                    <SignupPage />
                  </GuestOnly>
                }
              />
              <Route
                path="/profile"
                element={
                  <RequireAuth>
                    <ProfilePage />
                  </RequireAuth>
                }
              />
              <Route
                path="/achievements"
                element={
                  <RequireAuth>
                    <AchievementsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireAdmin>
                    <AdminPage />
                  </RequireAdmin>
                }
              />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
