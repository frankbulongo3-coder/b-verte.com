import { useTheme } from '../lib/theme';

/**
 * Minimal footer, the Club RFI partner logo (red by day, white at
 * night) and the copyright line. No menu, no extra text, no icons.
 */
export default function Footer() {
  const { isDark } = useTheme();
  return (
    <footer className="bg-white font-sans">
      <div className="max-w-xl lg:max-w-6xl mx-auto px-4 py-4 flex flex-col items-center gap-2 text-center">
        <span className={`inline-flex items-center rounded-lg ${isDark ? 'px-1 py-1' : 'bg-brand-50 px-2 py-1'}`}>
          {/* Day: red Club RFI logo (white font removed; soft-green tile shows through the cutouts).
              Night: all-white Club RFI logo, no tile/border. Plain logo, no link. */}
          <img src={isDark ? '/partners/club-rfi-white.png' : '/partners/club-rfi.png'} alt="" aria-hidden className="h-8 w-auto" />
        </span>

        <p className="font-medium text-[11px] tracking-[0.04em] text-muted">
          © {new Date().getFullYear()} BVERTE
        </p>
      </div>
    </footer>
  );
}
