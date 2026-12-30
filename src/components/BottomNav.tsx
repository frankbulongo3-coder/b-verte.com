import { Link, NavLink } from 'react-router-dom';
import { PiChats, PiHouse, PiPlus, PiUser, PiUsers } from 'react-icons/pi';
import { useAuth } from '../context/AuthContext';
import { GUEST_ID } from '../lib/api';
import { useLang } from '../lib/i18n';

function itemCls(active: boolean) {
  return `relative flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-semibold transition active:scale-95 ${
    active ? 'text-brand-700' : 'text-neutral-500 hover:text-brand-700'
  }`;
}

export default function BottomNav() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const profileTo = user ? `/profile/${user.id}` : `/profile/${GUEST_ID}`;

  return (
    <nav
      aria-label={lang === 'fr' ? 'Navigation principale' : 'Main navigation'}
      className="fixed bottom-0 inset-x-0 z-40 pointer-events-none"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 10px)' }}
    >
      <div className="max-w-xl mx-auto px-3">
        {/* Floating transparent glass bar, Accueil · Communautés · + · Messages · Profil */}
        <div className="pointer-events-auto grid grid-cols-5 items-center rounded-full bg-white/55 backdrop-blur-xl backdrop-saturate-150 border border-white/60 shadow-[0_10px_36px_rgba(7,91,54,0.22)] px-2 py-1">
          <NavLink to="/feed" className={({ isActive }) => itemCls(isActive)}>
            <PiHouse size={20} aria-hidden />
            {t.nav.home}
          </NavLink>
          <NavLink to="/communities" className={({ isActive }) => itemCls(isActive)}>
            <PiUsers size={19} aria-hidden />
            {t.nav.communities}
          </NavLink>

          <div className="flex flex-col items-center">
            <Link
              to="/new"
              aria-label={t.newPost.title}
              className="-mt-7 w-[52px] h-[52px] rounded-full bg-brand-600/95 hover:bg-brand-600 backdrop-blur text-white shadow-lg shadow-brand-700/40 border-[3px] border-white/70 flex items-center justify-center transition active:scale-95"
            >
              <PiPlus size={22} aria-hidden />
            </Link>
            <span className="text-[10px] font-semibold text-brand-800 pb-0.5 pt-0.5">{t.common.publish}</span>
          </div>

          <NavLink to="/messages" className={({ isActive }) => itemCls(isActive)}>
            <PiChats size={19} aria-hidden />
            {t.nav.messages}
            <span className="absolute top-0.5 right-[18%] min-w-[16px] h-4 px-0.5 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white/80" aria-hidden>2</span>
          </NavLink>
          <NavLink to={profileTo} className={({ isActive }) => itemCls(isActive || (!user && location.pathname === profileTo))}>
            <PiUser size={19} aria-hidden />
            {user ? t.nav.profile : t.nav.guest}
          </NavLink>
        </div>
      </div>
    </nav>
  );
}
