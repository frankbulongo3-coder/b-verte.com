import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import InstallPrompt from './components/InstallPrompt';
import ThemeToggle from './components/ThemeToggle';
import Footer from './components/Footer';
import AlertPushBridge from './components/AlertPushBridge';
import FeedPage from './pages/FeedPage';
import PostPage from './pages/PostPage';
import ProfilePage from './pages/ProfilePage';
import AuthPage from './pages/AuthPage';
import NewPostPage from './pages/NewPostPage';
import WelcomePage from './pages/WelcomePage';
import ExplorePage from './pages/ExplorePage';
import CommunitiesPage, { CommunityDetailPage } from './pages/CommunitiesPage';
import LearnPage from './pages/LearnPage';
import AlertsPage from './pages/AlertsPage';
import MessagesPage, { ConversationPage } from './pages/MessagesPage';
import NotificationsPage from './pages/NotificationsPage';
import ProjectsPage from './pages/ProjectsPage';
import SettingsPage from './pages/SettingsPage';
import AdminPage from './pages/AdminPage';
import { useAuth } from './context/AuthContext';
import { useLang } from './lib/i18n';
import { isNativeApp } from './lib/native';

function RootGate() {
  let seen = false;
  try {
    seen = localStorage.getItem('bv-onboarded') === '1';
  } catch {
    seen = true;
  }
  return <Navigate to={seen ? '/feed' : '/welcome'} replace />;
}

/**
 * The admin console is intentionally a standalone desktop-web page.
 * It has no in-app entry point, and mobile/native visitors are sent back to
 * the public feed instead of seeing the moderation console.
 */
function AdminRoute() {
  const [allowed, setAllowed] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !isNativeApp() && window.matchMedia('(min-width: 900px)').matches;
  });

  useEffect(() => {
    const media = window.matchMedia('(min-width: 900px)');
    const update = () => setAllowed(!isNativeApp() && media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  if (!allowed) return <Navigate to="/feed" replace />;
  return <AdminPage />;
}

export default function App() {
  const { pathname } = useLocation();
  const { isBanned } = useAuth();
  const { t } = useLang();
  const bare = pathname === '/welcome' || pathname === '/auth';
  const standaloneAdmin = pathname === '/admin';
  const hideFooter = pathname.startsWith('/messages') || pathname === '/new';

  return (
    <div className="min-h-dvh flex flex-col" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      {!standaloneAdmin && <AlertPushBridge />}
      {!bare && !standaloneAdmin && <Header />}
      {bare && <ThemeToggle className="fixed top-[calc(env(safe-area-inset-top)+12px)] right-3 z-50 shadow-[0_8px_24px_rgba(7,91,54,0.25)]" />}
      {!standaloneAdmin && isBanned && (
        <div className="bg-red-600 px-4 py-2 text-center text-[12px] font-semibold text-white" role="status">
          {t.common.accountSuspended}
        </div>
      )}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<RootGate />} />
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/post/:id" element={<PostPage />} />
          <Route path="/profile/:id" element={<ProfilePage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/new" element={<NewPostPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/communities" element={<CommunitiesPage />} />
          <Route path="/community/:id" element={<CommunityDetailPage />} />
          <Route path="/learn" element={<LearnPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/messages/:id" element={<ConversationPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/admin" element={<AdminRoute />} />
          <Route path="*" element={<Navigate to="/feed" replace />} />
        </Routes>
      </div>
      {!bare && !standaloneAdmin && (
        <>
          {!hideFooter && <Footer />}
          <div className="h-24 lg:h-10" aria-hidden />
          <BottomNav />
          <InstallPrompt />
        </>
      )}
    </div>
  );
}
