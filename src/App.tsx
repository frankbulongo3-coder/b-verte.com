import { Navigate, Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import InstallPrompt from './components/InstallPrompt';
import FeedPage from './pages/FeedPage';
import PostPage from './pages/PostPage';
import ProfilePage from './pages/ProfilePage';
import AuthPage from './pages/AuthPage';
import NewPostPage from './pages/NewPostPage';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Navigate to="/feed" replace />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/post/:id" element={<PostPage />} />
          <Route path="/profile/:id" element={<ProfilePage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/new" element={<NewPostPage />} />
          <Route path="*" element={<Navigate to="/feed" replace />} />
        </Routes>
      </div>
      <footer className="border-t border-green-100 bg-white">
        <p className="max-w-xl mx-auto px-4 py-4 text-center text-xs text-neutral-400">
          B-VERTE — Connecter, Vérifier, Alerter, Former, Agir
        </p>
      </footer>
      <div className="h-20" aria-hidden />
      <BottomNav />
      <InstallPrompt />
    </div>
  );
}
