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
      <footer className="border-t border-green-950/[0.06] bg-white/70 backdrop-blur">
        <div className="max-w-xl mx-auto px-4 py-6">
          <div className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="" className="w-8 h-8 rounded-lg" />
            <span className="font-display font-extrabold tracking-tight text-green-950">
              B<span className="text-green-600">-</span>VERTE
            </span>
          </div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-neutral-400 mt-2.5">
            Connecter · Vérifier · Alerter · Former · Agir
          </p>
          <nav className="flex gap-4 mt-3 text-[13px] font-semibold text-neutral-500" aria-label="Pied de page">
            <a href="/feed" className="hover:text-green-800">Fil</a>
            <a href="/new" className="hover:text-green-800">Publier</a>
            <a href="/auth" className="hover:text-green-800">Connexion</a>
          </nav>
          <p className="text-[11px] text-neutral-400 mt-4">
            © {new Date().getFullYear()} B-VERTE — Réseau environnemental, RDC.
          </p>
        </div>
      </footer>
      <div className="h-20" aria-hidden />
      <BottomNav />
      <InstallPrompt />
    </div>
  );
}
