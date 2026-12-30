import { Link, NavLink, useNavigate } from 'react-router-dom';
import { UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const { user, configured, signOut } = useAuth();
  const navigate = useNavigate();

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-1.5 rounded-full text-sm font-medium ${isActive ? 'bg-green-600 text-white' : 'text-green-900 hover:bg-green-100'}`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-green-100">
      <div className="max-w-xl mx-auto px-4 h-14 flex items-center gap-2">
        <Link to="/feed" className="flex items-center gap-2 mr-auto">
          <img src="/logo.svg" alt="B-Verte" className="w-8 h-8 rounded-lg" />
          <span className="font-bold text-lg tracking-tight text-green-800">
            B<span className="text-green-600">-</span>VERTE
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          <NavLink to="/feed" className={linkCls}>
            Fil
          </NavLink>
          {/* Publishing is open to everyone — no account required */}
          <NavLink to="/new" className={linkCls}>
            Publier
          </NavLink>
          {user ? (
            <button
              onClick={async () => {
                await signOut();
                navigate('/feed');
              }}
              className="px-3 py-1.5 rounded-full text-sm font-medium text-green-900 hover:bg-green-100"
            >
              Déconnexion
            </button>
          ) : (
            <>
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-green-800 bg-green-100 border border-green-200 rounded-full px-2.5 py-1.5">
                <UserRound size={14} aria-hidden /> Invité
              </span>
              <NavLink to="/auth" className={linkCls}>
                Connexion
              </NavLink>
            </>
          )}
        </nav>
      </div>
      {!configured && (
        <p className="bg-amber-50 text-amber-800 text-xs text-center py-1 px-4">
          Mode démo — backend Supabase non configuré (voir .env.example)
        </p>
      )}
    </header>
  );
}
