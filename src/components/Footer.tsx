import { Link } from 'react-router-dom';

/** Club RFI Beni — demo profile seeded in Supabase / demo data. */
const CLUB_RFI_PROFILE = '/profile/11111111-1111-4111-8111-111111111111';

const LINKS = [
  { to: '/feed', label: 'Accueil' },
  { to: '/communities', label: 'Communautés' },
  { to: '/learn', label: 'VERTER' },
  { to: '/alerts', label: 'Alertes' },
  { to: '/messages', label: 'Messages' },
];

/**
 * Compact, classic footer — small centred type, quick links,
 * the sole partner (Club RFI) and the essentials only.
 */
export default function Footer() {
  return (
    <footer className="border-t border-line bg-white font-futura">
      <div className="max-w-xl lg:max-w-6xl mx-auto px-4 py-4 flex flex-col items-center gap-2 text-center">
        <nav aria-label="Pied de page" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          {LINKS.map((l, i) => (
            <span key={l.to} className="inline-flex items-center gap-3">
              {i > 0 && <span aria-hidden className="text-neutral-300 text-[10px]">·</span>}
              <Link to={l.to} className="text-[11px] font-semibold text-brand-800 hover:underline">
                {l.label}
              </Link>
            </span>
          ))}
        </nav>

        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
          <span className="font-medium text-[11px] uppercase tracking-[0.22em] text-muted">
            Partenaire
          </span>
          <Link
            to={CLUB_RFI_PROFILE}
            aria-label="Club RFI Beni — notre partenaire. Voir le profil."
            className="inline-flex items-center rounded-lg bg-brand-50 px-2 py-1 transition active:scale-[0.98]"
          >
            {/* Club RFI logo with the white font removed (soft-green tile shows through the cutouts) */}
            <img src="/partners/club-rfi.png" alt="" aria-hidden className="h-8 w-auto" />
          </Link>
          <span aria-hidden className="text-neutral-300 text-[10px]">·</span>
          <span className="text-[11px] text-muted">Beni, Nord-Kivu · RDC</span>
        </div>

        <p className="flex items-center gap-1.5 font-medium text-[11px] uppercase tracking-[0.18em] text-muted">
          <img src="/logo.svg" alt="" className="w-3.5 h-3.5 rounded-[4px]" aria-hidden />
          © {new Date().getFullYear()} B-VERTE
        </p>
      </div>
    </footer>
  );
}
