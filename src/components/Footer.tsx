import { Link } from 'react-router-dom';
import { PiBroadcast } from 'react-icons/pi';

/** Club RFI Beni — demo profile seeded in Supabase / demo data. */
const CLUB_RFI_PROFILE = '/profile/11111111-1111-4111-8111-111111111111';

export default function Footer() {
  return (
    <footer className="border-t border-line bg-white/70 backdrop-blur-xl">
      <div className="max-w-xl lg:max-w-6xl mx-auto px-4 py-6 flex flex-col items-center text-center gap-3">
        {/* Sole official partner */}
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">
          Partenaire officiel
        </p>
        <Link
          to={CLUB_RFI_PROFILE}
          aria-label="Club RFI Beni — notre partenaire. Voir le profil."
          className="group inline-flex items-center gap-3 rounded-2xl bg-white ring-1 ring-line shadow-[0_2px_10px_rgba(7,91,54,0.08)] pl-2.5 pr-4 py-2.5 hover:ring-brand-600/35 transition active:scale-[0.98]"
        >
          <span className="w-11 h-11 rounded-xl bg-brand-700 text-white flex items-center justify-center shadow-md shadow-brand-700/25 group-hover:bg-brand-600 transition shrink-0">
            <PiBroadcast size={22} aria-hidden />
          </span>
          <span className="text-left leading-tight">
            <span className="block font-display font-extrabold tracking-tight text-[15px] text-brand-950">
              Club <span className="text-brand-600">RFI</span>
            </span>
            <span className="block text-[11px] text-muted mt-0.5">Beni · Radio &amp; environnement</span>
          </span>
        </Link>

        <div className="flex items-center gap-2 pt-1 text-muted">
          <img src="/logo.svg" alt="" className="w-5 h-5 rounded-md" aria-hidden />
          <p className="font-mono text-[10px] uppercase tracking-[0.18em]">
            Connecter · Vérifier · Alerter · Former · Agir
          </p>
        </div>
        <p className="text-[11px] text-muted">© {new Date().getFullYear()} B-VERTE — RDC</p>
      </div>
    </footer>
  );
}
