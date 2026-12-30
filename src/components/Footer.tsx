import { Link } from 'react-router-dom';
import { useTheme } from '../lib/theme';

/** Club RFI Beni — demo profile seeded in Supabase / demo data. */
const CLUB_RFI_PROFILE = '/profile/11111111-1111-4111-8111-111111111111';

/**
 * Compact, classic footer — small centred Futura type, the sole
 * partner (Club RFI) and the essentials only. No menu.
 */
export default function Footer() {
  const { isDark } = useTheme();
  return (
    <footer className="bg-white font-futura">
      <div className="max-w-xl lg:max-w-6xl mx-auto px-4 py-4 flex flex-col items-center gap-2 text-center">
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
          <span className="font-medium text-[11px] uppercase tracking-[0.22em] text-muted">
            Partenaire
          </span>
          <Link
            to={CLUB_RFI_PROFILE}
            aria-label="Club RFI Beni — notre partenaire. Voir le profil."
            className={`inline-flex items-center rounded-lg transition active:scale-[0.98] ${isDark ? 'px-1 py-1' : 'bg-brand-50 px-2 py-1'}`}
          >
            {/* Day: red Club RFI logo (white font removed; soft-green tile shows through the cutouts).
                Night: all-white Club RFI logo, no tile/border. */}
            <img src={isDark ? '/partners/club-rfi-white.png' : '/partners/club-rfi.png'} alt="" aria-hidden className="h-8 w-auto" />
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
