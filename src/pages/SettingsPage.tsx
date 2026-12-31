import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PiArrowLeft, PiBell, PiCaretRight, PiInfo, PiGear, PiGlobe, PiLock, PiMoon, PiPalette, PiSignOut, PiShieldCheck, PiSun, PiUser, PiUserMinus, PiQuestion,
} from 'react-icons/pi';
import Avatar from '../components/Avatar';
import FlaticonIcon from '../components/FlaticonIcon';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../lib/theme';
import { guestProfile } from '../lib/api';
import { useLang } from '../lib/i18n';

interface ToggleRow {
  key: string;
  label: string;
  desc: string;
  initial: boolean;
}

const TOGGLES: ToggleRow[] = [
  { key: 'notif-alerts', label: 'Alertes vérifiées', desc: 'Recevoir uniquement les alertes de sources officielles', initial: true },
  { key: 'notif-community', label: 'Signalements communautaires', desc: 'Voir aussi les signalements non vérifiés, clairement étiquetés', initial: false },
  { key: 'notif-messages', label: 'Nouveaux messages', desc: 'Badge sur l’onglet Messages', initial: true },
  { key: 'profile-public', label: 'Profil public', desc: 'Visible par toutes les communautés BVERTE', initial: true },
  { key: 'activity-status', label: 'Statut d’activité', desc: 'Afficher « en ligne » dans les conversations', initial: false },
];

export default function SettingsPage() {
  const { t, lang, setLang } = useLang();
  const { user, isAdmin, signOut } = useAuth();
  const { isDark, toggle: toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [state, setState] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(TOGGLES.map((t) => [t.key, t.initial])),
  );
  const me = user
    ? { id: user.id, display_name: (user.user_metadata?.display_name as string) || user.email?.split('@')[0] || t.common.you, avatar_path: null, bio: '', created_at: user.created_at }
    : guestProfile;

  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // 0 at the top of Paramètres, 1 once scrolled ~160px (picture has "moved" to top-right)
  const progress = Math.min(1, Math.max(0, scrollY / 160));

  const flip = (key: string) =>
    setState((s) => {
      const next = { ...s, [key]: !s[key] };
      try { localStorage.setItem('bv-settings', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });

  const Row = ({ icon, label, desc, right }: { icon: React.ReactNode; label: string; desc?: string; right?: React.ReactNode }) => (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span className="w-9 h-9 rounded-xl bg-brand-50 ring-1 ring-brand-600/10 text-brand-700 flex items-center justify-center shrink-0">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-[14px] leading-tight">{label}</span>
        {desc && <span className="block text-[12px] text-muted mt-0.5 leading-snug">{desc}</span>}
      </span>
      {right ?? <PiCaretRight size={11} className="text-neutral-300 shrink-0" aria-hidden />}
    </div>
  );

  const Switch = ({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) => (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`relative w-11 h-6 rounded-full transition shrink-0 ${on ? 'bg-brand-600' : 'bg-neutral-300'}`}
    >
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );

  return (
    <main className="max-w-xl lg:max-w-2xl mx-auto px-3 sm:px-4 py-4 pb-28 space-y-4">
      {/* Même animation que le profil : en glissant, la photo se déplace en haut à droite */}
      <div
        aria-hidden
        className="fixed top-[calc(env(safe-area-inset-top)+76px)] z-40 pointer-events-none transition-opacity duration-150"
        style={{
          right: 'max(0.75rem, calc((100vw - 42rem) / 2 + 0.75rem))',
          opacity: progress,
          transform: `translateY(${((1 - progress) * -14).toFixed(1)}px) scale(${(0.75 + progress * 0.25).toFixed(3)})`,
        }}
      >
        <span className="block rounded-full bg-white p-0.5 shadow-[0_10px_28px_-8px_rgba(7,91,54,0.45)] ring-1 ring-brand-600/20">
          <Avatar profile={me} size={42} />
        </span>
      </div>
      <div className="flex items-center gap-3">
        <Link to="/feed" aria-label={t.common.back} className="w-9 h-9 rounded-full bg-white ring-1 ring-line flex items-center justify-center text-brand-800 active:scale-95 transition">
          <PiArrowLeft size={14} aria-hidden />
        </Link>
        <h1 className="font-display font-extrabold tracking-tight text-[1.5rem] text-brand-950 flex items-center gap-2.5">
          <PiGear size={20} className="text-brand-700" aria-hidden /> {t.settings.title}
        </h1>
      </div>

      <section className="bg-white rounded-[1.3rem] ring-1 ring-line px-4 py-4 flex items-center gap-3.5">
        <span
          className="shrink-0 rounded-full origin-left inline-block"
          style={{
            transform: `translateX(${(progress * 22).toFixed(1)}px) translateY(${(progress * -4).toFixed(1)}px) scale(${(1 - progress * 0.2).toFixed(3)})`,
            opacity: 1 - progress * 0.35,
          }}
        >
          <Avatar profile={me} size={52} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display font-bold tracking-tight truncate">{me.display_name}</p>
          <p className="text-[13px] text-muted truncate">{user ? user.email : t.settings.guestModeLine}</p>
        </div>
        {!user && (
          <Link to="/auth" className="bg-brand-600 text-white font-display font-bold text-[13px] rounded-full px-4 py-2 shadow-sm shadow-brand-700/25 active:scale-95 transition shrink-0">
            {t.settings.login}
          </Link>
        )}
      </section>

      {isAdmin && (
        <Link
          to="/admin"
          className="bg-white rounded-[1.3rem] ring-1 ring-line px-4 py-3.5 flex items-center gap-3 hover:ring-brand-600/30 transition"
        >
          <span className="w-9 h-9 rounded-xl bg-brand-50 ring-1 ring-brand-600/10 text-brand-700 flex items-center justify-center shrink-0">
            <FlaticonIcon name="shield" size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-[14px] leading-tight">{t.admin.title}</span>
            <span className="block text-[12px] text-muted mt-0.5 leading-snug">{t.admin.openDesc}</span>
          </span>
          <PiCaretRight size={11} className="text-neutral-300 shrink-0" aria-hidden />
        </Link>
      )}

      <section className="bg-white rounded-[1.3rem] ring-1 ring-line divide-y divide-line overflow-hidden">
        <Row icon={<PiUser size={15} aria-hidden />} label={t.settings.personal} desc={t.settings.personalDesc} />
        <Row icon={<PiLock size={14} aria-hidden />} label={t.settings.security} desc={t.settings.securityDesc} />
        <Row icon={<PiShieldCheck size={15} aria-hidden />} label={t.settings.privacy} desc={t.settings.privacyDesc} />
        <Row icon={<PiUserMinus size={15} aria-hidden />} label={t.settings.blocked} desc={t.settings.blockedDesc} />
      </section>

      <section className="bg-white rounded-[1.3rem] ring-1 ring-line divide-y divide-line overflow-hidden" aria-label={t.settings.notifHeading}>
        <p className="px-4 pt-3.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted flex items-center gap-2">
          <PiBell size={11} aria-hidden /> {t.settings.notifHeading}
        </p>
        {TOGGLES.map((row) => (
          <Row
            key={row.key}
            icon={row.key.startsWith('notif') ? <PiBell size={14} aria-hidden /> : <PiShieldCheck size={14} aria-hidden />}
            label={t.settings.toggles[row.key].label}
            desc={t.settings.toggles[row.key].desc}
            right={<Switch on={!!state[row.key]} onClick={() => flip(row.key)} label={t.settings.toggles[row.key].label} />}
          />
        ))}
      </section>

      <section className="bg-white rounded-[1.3rem] ring-1 ring-line divide-y divide-line overflow-hidden">
        <Row
          icon={isDark ? <PiMoon size={15} aria-hidden /> : <PiSun size={15} className="text-solar-500" aria-hidden />}
          label={t.settings.nightMode}
          desc={isDark ? t.settings.nightOn : t.settings.nightOff}
          right={<Switch on={isDark} onClick={toggleTheme} label={t.settings.nightMode} />}
        />
        <Row
          icon={<PiGlobe size={15} aria-hidden />}
          label={t.settings.language}
          desc={t.settings.languageDesc}
          right={
            <span className="flex bg-brand-50 ring-1 ring-brand-600/15 rounded-full p-0.5 shrink-0" role="group" aria-label={t.settings.chooseLanguage}>
              {(['fr', 'en'] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  aria-pressed={lang === l}
                  className={`rounded-full px-3 py-1 text-[12px] font-bold transition active:scale-95 ${lang === l ? 'bg-brand-700 text-white' : 'text-neutral-500'}`}
                >
                  {l === 'fr' ? 'FR' : 'EN'}
                </button>
              ))}
            </span>
          }
        />
        <Row icon={<PiPalette size={15} aria-hidden />} label={t.settings.accessibility} desc={t.settings.accessibilityDesc} />
        <Row icon={<PiQuestion size={15} aria-hidden />} label={t.settings.help} desc={t.settings.helpDesc} />
        <Row icon={<PiInfo size={15} aria-hidden />} label={t.settings.about} desc={t.common.tagline} />
      </section>

      {user ? (
        <button
          onClick={async () => { await signOut(); navigate('/feed'); }}
          className="w-full inline-flex items-center justify-center gap-2 bg-red-50 ring-1 ring-red-200 text-red-600 font-display font-bold rounded-full py-3 transition active:scale-[0.98]"
        >
          <PiSignOut size={14} aria-hidden /> {t.common.signOut}
        </button>
      ) : (
        <p className="text-center text-[13px] text-muted px-4">
          {t.settings.guestNote}
        </p>
      )}
      <p className="text-center font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
        {t.settings.slogan}
      </p>
    </main>
  );
}
