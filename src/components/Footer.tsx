import { Link } from 'react-router-dom';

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
          className="inline-flex items-center rounded-2xl bg-brand-50 ring-1 ring-brand-600/15 shadow-[0_2px_10px_rgba(7,91,54,0.08)] px-4 py-3 hover:ring-brand-600/35 transition active:scale-[0.98]"
        >
          {/* Club RFI logo with the white font removed (transparent cutouts show the soft-green tile) */}
          <img src="/partners/club-rfi.png" alt="" aria-hidden className="h-16 w-auto" />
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
