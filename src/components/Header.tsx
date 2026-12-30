import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FaUser } from 'react-icons/fa6';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const { user, configured, signOut } = useAuth();
  const navigate = useNavigate();

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `px-3.5 py-1.5 rounded-full text-sm font-semibold transition ${
      isActive ? 'bg-green-700 text-white shadow-sm shadow-green-700/25' : 'text-neutral-600 hover:text-green-800 hover:bg-green-50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-green-950/[0.06]">
      <div className="max-w-xl mx-auto px-4 h-16 flex items-center gap-2">
        <Link to="/feed" className="flex items-center gap-2.5 mr-auto">
          <img src="/logo.svg" alt="B-Verte" className="w-9 h-9 rounded-xl shadow-sm shadow-green-700/20" />
          <span className="flex flex-col leading-none">
            <span className="font-display font-extrabold text-[19px] tracking-tight text-green-950">
              B<span className="text-green-600">-</span>VERTE
            </span>
            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.24em] text-neutral-400 mt-1">
              Connecter · Vérifier · Agir
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          <NavLink to="/feed" className={linkCls}>
            Fil
          </NavLink>
          <NavLink to="/new" className={linkCls}>
            Publier
          </NavLink>
          {user ? (
            <button
              onClick={async () => {
                await signOut();
                navigate('/feed');
              }}
              className="px-3.5 py-1.5 rounded-full text-sm font-semibold text-neutral-600 hover:text-green-800 hover:bg-green-50 transition"
            >
              Déconnexion
            </button>
          ) : (
            <>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-green-800 bg-green-50 ring-1 ring-green-600/15 rounded-full px-2.5 py-1.5">
                <FaUser size={11} aria-hidden /> Invité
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
