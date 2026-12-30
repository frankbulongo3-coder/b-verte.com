import { FaMoon, FaSun } from 'react-icons/fa6';
import { useTheme } from '../lib/theme';

/**
 * Day / night switch icon.
 * Light mode shows a moon (tap → night), night mode shows a sun (tap → day).
 * The choice is persisted (`bv-theme`) and stays in sync everywhere via useTheme.
 */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { isDark, toggle } = useTheme();
  const label = isDark ? 'Activer le mode jour' : 'Activer le mode nuit';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isDark}
      aria-label={label}
      title={label}
      className={`relative w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full bg-brand-50 ring-1 ring-brand-600/15 text-brand-800 flex items-center justify-center hover:bg-brand-100 transition active:scale-90 ${className}`}
    >
      <span key={isDark ? 'sun' : 'moon'} className="bv-pop flex items-center justify-center" aria-hidden>
        {isDark ? (
          <FaSun size={16} className="text-solar-400" aria-hidden />
        ) : (
          <FaMoon size={15} aria-hidden />
        )}
      </span>
    </button>
  );
}
