import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import InstallPrompt from './components/InstallPrompt';
import ThemeToggle from './components/ThemeToggle';
import Footer from './components/Footer';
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

function RootGate() {
  let seen = false;
  try {
    seen = localStorage.getItem('bv-onboarded') === '1';
  } catch {
    seen = true;
  }
  return <Navigate to={seen ? '/feed' : '/welcome'} replace />;
}

export default function App() {
  const { pathname } = useLocation();
  const bare = pathname === '/welcome' || pathname === '/auth';
  const hideFooter = pathname.startsWith('/messages') || pathname === '/new';

  return (
    <div className="min-h-dvh flex flex-col" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      {!bare && <Header />}
      {bare && <ThemeToggle className="fixed top-[calc(env(safe-area-inset-top)+12px)] right-3 z-50 shadow-[0_8px_24px_rgba(7,91,54,0.25)]" />}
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
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/feed" replace />} />
        </Routes>
      </div>
      {!bare && (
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
