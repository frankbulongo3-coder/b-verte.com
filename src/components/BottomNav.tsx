import { Link, NavLink } from 'react-router-dom';
import { FaHouse, FaPlus, FaUser } from 'react-icons/fa6';
import { useAuth } from '../context/AuthContext';
import { GUEST_ID } from '../lib/api';

function itemCls(active: boolean) {
  return `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
    active ? 'text-green-700' : 'text-neutral-600 hover:text-green-700'
  }`;
}

export default function BottomNav() {
  const { user } = useAuth();
  const profileTo = user ? `/profile/${user.id}` : `/profile/${GUEST_ID}`;

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed bottom-0 inset-x-0 z-40 pointer-events-none md:hidden"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
    >
      <div className="max-w-xl mx-auto px-4">
        {/* Floating transparent glass bar */}
        <div className="pointer-events-auto grid grid-cols-3 items-center rounded-full bg-white/50 backdrop-blur-xl backdrop-saturate-150 border border-white/60 shadow-[0_10px_36px_rgba(22,101,52,0.22)] px-3 py-1.5">
          <NavLink to="/feed" className={({ isActive }) => itemCls(isActive)}>
            <FaHouse size={21} aria-hidden />
            Fil
          </NavLink>

          {/* Centre publish button — elevated above the floating bar */}
          <div className="flex flex-col items-center">
            <Link
              to="/new"
              aria-label="Publier"
              className="-mt-8 w-14 h-14 rounded-full bg-green-600/90 hover:bg-green-600 backdrop-blur text-white shadow-lg shadow-green-700/40 border-[3px] border-white/70 flex items-center justify-center transition active:scale-95"
            >
              <FaPlus size={24} aria-hidden />
            </Link>
            <span className="text-[11px] font-semibold text-green-800 pb-0.5 pt-0.5">Publier</span>
          </div>

          <NavLink to={profileTo} className={({ isActive }) => itemCls(isActive || (!user && location.pathname === profileTo))}>
            <FaUser size={20} aria-hidden />
            {user ? 'Profil' : 'Invité'}
          </NavLink>
        </div>
      </div>
    </nav>
  );
}
