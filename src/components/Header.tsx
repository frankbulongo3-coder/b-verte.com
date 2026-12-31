import { Link, NavLink, useNavigate } from 'react-router-dom';
import { PiBell, PiGraduationCap, PiHouse, PiMagnifyingGlass, PiChats, PiPlus, PiWarning, PiUsers } from 'react-icons/pi';
import { useAuth } from '../context/AuthContext';
import { GUEST_ID, guestProfile } from '../lib/api';
import Avatar from './Avatar';
import { useLang } from '../lib/i18n';
import ThemeToggle from './ThemeToggle';

const desktopLink = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold transition ${
    isActive ? 'bg-brand-700 text-white shadow-sm shadow-brand-700/25' : 'text-neutral-600 hover:text-brand-800 hover:bg-brand-50'
  }`;

export default function Header() {
  const { t, lang } = useLang();
  const { user, configured, signOut } = useAuth();
  const navigate = useNavigate();
  const profileTo = user ? `/profile/${user.id}` : `/profile/${GUEST_ID}`;
  const me = user
    ? { id: user.id, display_name: (user.user_metadata?.display_name as string) || user.email?.split('@')[0] || t.common.you, avatar_path: null, bio: '', created_at: user.created_at }
    : guestProfile;

  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-40 bg-white/85 backdrop-blur-xl border-b border-line">
      <div className="max-w-xl lg:max-w-6xl mx-auto px-4 h-16 flex items-center gap-2">
        <Link to="/feed" aria-label={`BVERTE, ${t.nav.home}`} className="flex items-center mr-auto lg:mr-2 active:scale-95 transition">
          <img src="/logo.svg" alt="BVERTE" className="w-10 h-10 rounded-xl shadow-sm shadow-brand-700/20" />
        </Link>

        {/* Desktop / tablet primary navigation */}
        <nav className="hidden lg:flex items-center gap-0.5 mx-auto" aria-label={lang === 'fr' ? 'Navigation principale' : 'Main navigation'}>
          <NavLink to="/feed" className={desktopLink}><PiHouse size={13} aria-hidden /> {t.nav.home}</NavLink>
          <NavLink to="/communities" className={desktopLink}><PiUsers size={13} aria-hidden /> {t.nav.communities}</NavLink>
          <NavLink to="/learn" className={desktopLink}><PiGraduationCap size={14} aria-hidden /> {t.nav.learn}</NavLink>
          <NavLink to="/alerts" className={desktopLink}><PiWarning size={13} aria-hidden /> {t.nav.alerts}</NavLink>
          <NavLink to="/messages" className={desktopLink}><PiChats size={13} aria-hidden /> {t.nav.messages}</NavLink>
        </nav>

        <div className="flex items-center gap-1.5 ml-auto lg:ml-0">
          <Link
            to="/new"
            className="hidden md:inline-flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white font-display font-bold text-[13px] rounded-full px-4 py-2 shadow-sm shadow-brand-700/25 transition active:scale-95"
          >
            <PiPlus size={12} aria-hidden /> {t.common.publish}
          </Link>
          <ThemeToggle />
          <Link to="/explore" aria-label={t.common.search} className="w-10 h-10 rounded-full bg-brand-50 ring-1 ring-brand-600/10 text-brand-800 flex items-center justify-center hover:bg-brand-100 transition active:scale-95">
            <PiMagnifyingGlass size={16} aria-hidden />
          </Link>
          <Link to="/notifications" aria-label={t.common.notifications} className="relative w-10 h-10 rounded-full bg-brand-50 ring-1 ring-brand-600/10 text-brand-800 flex items-center justify-center hover:bg-brand-100 transition active:scale-95">
            <PiBell size={16} aria-hidden />
            <span className="absolute top-1.5 right-2 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white" aria-hidden />
          </Link>
          <Link to="/messages" aria-label={t.nav.messages} className="relative w-10 h-10 rounded-full bg-brand-50 ring-1 ring-brand-600/10 text-brand-800 flex items-center justify-center hover:bg-brand-100 transition active:scale-95">
            <PiChats size={16} aria-hidden />
            <span className="absolute top-0.5 right-1.5 min-w-[16px] h-4 px-0.5 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white/80" aria-hidden>2</span>
          </Link>
          <Link to={profileTo} aria-label={t.common.myProfile} className="rounded-full ring-2 ring-brand-600/15 shrink-0 active:scale-95 transition">
            <Avatar profile={me} size={38} />
          </Link>
          {user && (
            <button
              onClick={async () => { await signOut(); navigate('/feed'); }}
              className="hidden xl:block px-2.5 py-1.5 rounded-full text-[13px] font-semibold text-neutral-500 hover:text-brand-800 transition"
            >
              {t.common.signOut}
            </button>
          )}
        </div>
      </div>
      {!configured && (
        <p className="bg-amber-50 text-amber-800 text-xs text-center py-1 px-4">
          {t.common.demoBanner}
        </p>
      )}
    </header>
  );
}
