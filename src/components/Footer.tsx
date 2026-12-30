import { Link } from 'react-router-dom';
import { useTheme } from '../lib/theme';
import { useLang } from '../lib/i18n';

/** Club RFI Beni, demo profile seeded in Supabase / demo data. */
const CLUB_RFI_PROFILE = '/profile/11111111-1111-4111-8111-111111111111';

/**
 * Minimal footer, the Club RFI partner logo (red by day, white at
 * night) and the copyright line. No menu, no extra text, no icons.
 */
export default function Footer() {
  const { isDark } = useTheme();
  const { lang } = useLang();
  return (
    <footer className="bg-white font-sans">
      <div className="max-w-xl lg:max-w-6xl mx-auto px-4 py-4 flex flex-col items-center gap-2 text-center">
        <Link
          to={CLUB_RFI_PROFILE}
          aria-label={lang === 'fr' ? 'Club RFI Beni, notre partenaire. Voir le profil.' : 'Club RFI Beni, our partner. See the profile.'}
          className={`inline-flex items-center rounded-lg transition active:scale-[0.98] ${isDark ? 'px-1 py-1' : 'bg-brand-50 px-2 py-1'}`}
        >
          {/* Day: red Club RFI logo (white font removed; soft-green tile shows through the cutouts).
              Night: all-white Club RFI logo, no tile/border. */}
          <img src={isDark ? '/partners/club-rfi-white.png' : '/partners/club-rfi.png'} alt="" aria-hidden className="h-8 w-auto" />
        </Link>

        <p className="font-medium text-[11px] tracking-[0.04em] text-muted">
          © {new Date().getFullYear()} BVERTE
        </p>
      </div>
    </footer>
  );
}
