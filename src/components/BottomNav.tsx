import { Link, NavLink } from 'react-router-dom';
import { Home, Plus, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GUEST_ID } from '../lib/api';

function itemCls(active: boolean) {
  return `flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition ${
    active ? 'text-green-700' : 'text-neutral-500 hover:text-green-700'
  }`;
}

export default function BottomNav() {
  const { user } = useAuth();
  const profileTo = user ? `/profile/${user.id}` : `/profile/${GUEST_ID}`;

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-green-100"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="max-w-xl mx-auto px-4 grid grid-cols-3 items-end">
        <NavLink to="/feed" className={({ isActive }) => itemCls(isActive)}>
          <Home size={23} strokeWidth={2.1} aria-hidden />
          Fil
        </NavLink>

        {/* Centre publish button — elevated action */}
        <div className="flex flex-col items-center">
          <Link
            to="/new"
            aria-label="Publier"
            className="-mt-6 w-14 h-14 rounded-full bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-600/40 border-4 border-white flex items-center justify-center transition active:scale-95"
          >
            <Plus size={28} strokeWidth={2.5} aria-hidden />
          </Link>
          <span className="text-[11px] font-semibold text-green-700 pb-2 pt-0.5">Publier</span>
        </div>

        <NavLink to={profileTo} className={({ isActive }) => itemCls(isActive || (!user && location.pathname === profileTo))}>
          <UserRound size={23} strokeWidth={2.1} aria-hidden />
          {user ? 'Profil' : 'Invité'}
        </NavLink>
      </div>
    </nav>
  );
}
