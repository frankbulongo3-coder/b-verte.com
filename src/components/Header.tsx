import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FaBell, FaGraduationCap, FaHouse, FaMagnifyingGlass, FaComments, FaPlus, FaTriangleExclamation, FaUsers } from 'react-icons/fa6';
import { useAuth } from '../context/AuthContext';
import { GUEST_ID, guestProfile } from '../lib/api';
import Avatar from './Avatar';
import ThemeToggle from './ThemeToggle';

const desktopLink = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold transition ${
    isActive ? 'bg-brand-700 text-white shadow-sm shadow-brand-700/25' : 'text-neutral-600 hover:text-brand-800 hover:bg-brand-50'
  }`;

export default function Header() {
  const { user, configured, signOut } = useAuth();
  const navigate = useNavigate();
  const profileTo = user ? `/profile/${user.id}` : `/profile/${GUEST_ID}`;
  const me = user
    ? { id: user.id, display_name: (user.user_metadata?.display_name as string) || user.email?.split('@')[0] || 'Vous', avatar_path: null, bio: '', created_at: user.created_at }
    : guestProfile;

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-line">
      <div className="max-w-xl lg:max-w-6xl mx-auto px-4 h-16 flex items-center gap-2">
        <Link to="/feed" className="flex items-center gap-2.5 mr-auto lg:mr-2">
          <img src="/logo.svg" alt="B-Verte" className="w-9 h-9 rounded-xl shadow-sm shadow-brand-700/20" />
          <span className="flex flex-col leading-none">
            <span className="font-display font-extrabold text-[19px] tracking-tight text-brand-900">
              B<span className="text-brand-600">-</span>VERTE
            </span>
            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.24em] text-muted mt-1 hidden sm:block">
              Connecter · Vérifier · Agir
            </span>
          </span>
        </Link>

        {/* Desktop / tablet primary navigation */}
        <nav className="hidden lg:flex items-center gap-0.5 mx-auto" aria-label="Navigation principale">
          <NavLink to="/feed" className={desktopLink}><FaHouse size={13} aria-hidden /> Accueil</NavLink>
          <NavLink to="/communities" className={desktopLink}><FaUsers size={13} aria-hidden /> Communautés</NavLink>
          <NavLink to="/learn" className={desktopLink}><FaGraduationCap size={14} aria-hidden /> VERTER</NavLink>
          <NavLink to="/alerts" className={desktopLink}><FaTriangleExclamation size={13} aria-hidden /> Alertes</NavLink>
          <NavLink to="/messages" className={desktopLink}><FaComments size={13} aria-hidden /> Messages</NavLink>
        </nav>

        <div className="flex items-center gap-1.5 ml-auto lg:ml-0">
          <Link
            to="/new"
            className="hidden md:inline-flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white font-display font-bold text-[13px] rounded-full px-4 py-2 shadow-sm shadow-brand-700/25 transition active:scale-95"
          >
            <FaPlus size={12} aria-hidden /> Publier
          </Link>
          <ThemeToggle />
          <Link to="/explore" aria-label="Rechercher" className="w-10 h-10 rounded-full bg-brand-50 ring-1 ring-brand-600/10 text-brand-800 flex items-center justify-center hover:bg-brand-100 transition active:scale-95">
            <FaMagnifyingGlass size={16} aria-hidden />
          </Link>
          <Link to="/notifications" aria-label="Notifications" className="relative w-10 h-10 rounded-full bg-brand-50 ring-1 ring-brand-600/10 text-brand-800 flex items-center justify-center hover:bg-brand-100 transition active:scale-95">
            <FaBell size={16} aria-hidden />
            <span className="absolute top-1.5 right-2 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white" aria-hidden />
          </Link>
          <Link to={profileTo} aria-label="Mon profil" className="rounded-full ring-2 ring-brand-600/15 shrink-0 active:scale-95 transition">
            <Avatar profile={me} size={38} />
          </Link>
          {user && (
            <button
              onClick={async () => { await signOut(); navigate('/feed'); }}
              className="hidden xl:block px-2.5 py-1.5 rounded-full text-[13px] font-semibold text-neutral-500 hover:text-brand-800 transition"
            >
              Déconnexion
            </button>
          )}
        </div>
      </div>
      {!configured && (
        <p className="bg-amber-50 text-amber-800 text-xs text-center py-1 px-4">
          Mode démo — backend Supabase non configuré (voir .env.example)
        </p>
      )}
    </header>
  );
}
