import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PiArrowRight, PiHeartbeat, PiLeaf, PiSolarPanel } from 'react-icons/pi';
import { useLang } from '../lib/i18n';

const SLIDES = [
  {
    icon: <PiLeaf size={30} aria-hidden />,
    title: 'Agissons pour le climat.',
    text: 'Découvre les initiatives environnementales et connecte toi avec les activistes du climat.',
  },
  {
    icon: <PiSolarPanel size={30} aria-hidden />,
    title: "Accélérons l'énergie propre.",
    text: 'Découvre les solutions, projets et innovations en énergie renouvelable près de chez toi.',
  },
  {
    icon: <PiHeartbeat size={30} aria-hidden />,
    title: 'Construisons des communautés en bonne santé.',
    text: 'Partage tes connaissances et promouvois la santé publique et le bien être pour tous.',
  },
];

export default function WelcomePage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [idx, setIdx] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const slides = SLIDES.map((s, i) => ({ icon: s.icon, title: t.welcome.slides[i].title, text: t.welcome.slides[i].text }));
  const taglineWords = t.common.tagline.split(/\s*·\s*/).filter(Boolean);

  useEffect(() => {
    if (slides.length < 2 || leaving) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setTimeout(() => setIdx((i) => (i + 1) % slides.length), 4500);
    return () => window.clearTimeout(timer);
  }, [idx, slides.length, leaving]);

  const finish = (to: string) => {
    if (leaving) return;
    try { localStorage.setItem('bv-onboarded', '1'); } catch { /* ignore */ }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      navigate(to, { replace: true });
      return;
    }
    setLeaving(true);
    window.setTimeout(() => navigate(to, { replace: true }), 260);
  };

  return (
    <main className={`bv-welcome relative min-h-screen overflow-hidden${leaving ? ' is-leaving' : ''}`}>
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <span className="bv-welcome-sky" />
        <span className="bv-welcome-wind bv-welcome-wind-a" />
        <span className="bv-welcome-wind bv-welcome-wind-b" />
        <span className="bv-welcome-wind bv-welcome-wind-c" />
        <span className="bv-welcome-blob -left-16 -top-12 h-60 w-60 bg-brand-400/20" />
        <span className="bv-welcome-blob -right-20 top-24 h-64 w-64 bg-solar-400/25" style={{ animationDelay: '-5s' }} />
        <span className="bv-welcome-blob -bottom-24 left-1/3 h-72 w-72 bg-brand-400/15" style={{ animationDelay: '-9s' }} />
        <PiLeaf className="bv-welcome-leaf left-[6%] text-brand-400/50" size={28} style={{ animationDelay: '-2s', animationDuration: '12s' }} />
        <PiLeaf className="bv-welcome-leaf bv-welcome-leaf-b left-[19%] text-solar-400/55" size={20} style={{ animationDelay: '-9s', animationDuration: '15s' }} />
        <PiLeaf className="bv-welcome-leaf bv-welcome-leaf-b left-[31%] text-brand-400/40" size={24} style={{ animationDelay: '-5s', animationDuration: '13s' }} />
        <PiLeaf className="bv-welcome-leaf left-[45%] text-brand-400/50" size={18} style={{ animationDelay: '-13s', animationDuration: '16s' }} />
        <PiLeaf className="bv-welcome-leaf left-[58%] text-solar-400/50" size={26} style={{ animationDelay: '-7s', animationDuration: '12s' }} />
        <PiLeaf className="bv-welcome-leaf bv-welcome-leaf-b left-[71%] text-brand-400/45" size={22} style={{ animationDelay: '-15s', animationDuration: '17s' }} />
        <PiLeaf className="bv-welcome-leaf left-[84%] text-brand-400/50" size={30} style={{ animationDelay: '-4s', animationDuration: '14s' }} />
        <PiLeaf className="bv-welcome-leaf bv-welcome-leaf-b left-[94%] text-solar-400/50" size={20} style={{ animationDelay: '-11s', animationDuration: '16s' }} />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-5">
        <section className="flex flex-1 flex-col items-center justify-center py-3 text-center">
          <div className="relative">
            <span aria-hidden className="bv-welcome-halo absolute -inset-2 rounded-[2rem] bg-brand-400/30" style={{ animationDelay: '300ms' }} />
            <div className="bv-welcome-float relative">
              <img
                src="/logo.svg"
                alt="BVERTE"
                className="bv-welcome-logo h-20 w-20 rounded-[1.4rem] shadow-xl shadow-brand-700/25"
                style={{ animationDelay: '60ms' }}
              />
            </div>
          </div>

          <p className="bv-welcome-wordmark mt-4 font-display text-[1.15rem] font-extrabold tracking-[0.28em]" aria-label="BVERTE">
            {'BVERTE'.split('').map((ch, i) => (
              <span key={i} aria-hidden className="bv-welcome-letter" style={{ animationDelay: `${200 + i * 50}ms` }}>{ch}</span>
            ))}
          </p>
          <span aria-hidden className="bv-welcome-rule" style={{ animationDelay: '500ms' }} />

          <h1
            className="bv-welcome-headline bv-welcome-up mt-5 max-w-[22rem] font-display text-[1.85rem] font-extrabold leading-[1.08] tracking-tight text-balance"
            style={{ animationDelay: '650ms' }}
          >
            {t.welcome.slogan}
          </h1>

          <p
            className="bv-welcome-accent mt-4 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em]"
            aria-label={t.common.tagline}
          >
            {taglineWords.map((word, i) => (
              <span key={word + i} aria-hidden className="inline-flex items-center gap-x-1.5">
                <span className="bv-welcome-tagline-word" style={{ animationDelay: `${1000 + i * 110}ms` }}>{word}</span>
                {i < taglineWords.length - 1 && (
                  <span className="bv-welcome-tagline-dot text-brand-400" style={{ animationDelay: `${1050 + i * 110}ms` }}>·</span>
                )}
              </span>
            ))}
          </p>

          <div className="bv-welcome-up mt-6 flex w-full max-w-xs flex-col gap-2.5" style={{ animationDelay: '1700ms' }}>
            <button
              onClick={() => finish('/feed')}
              disabled={leaving}
              className="bv-welcome-cta group inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 py-3.5 font-display text-[15px] font-bold text-white shadow-lg shadow-brand-600/25 transition duration-200 hover:-translate-y-0.5 hover:bg-brand-700 active:scale-[0.98] disabled:opacity-70"
            >
              {t.welcome.start} <PiArrowRight size={15} aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5" />
            </button>
            <button
              onClick={() => finish('/auth?mode=signup')}
              disabled={leaving}
              className="bv-welcome-ghost inline-flex w-full items-center justify-center rounded-full py-3.5 font-display text-[15px] font-bold transition duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-70"
            >
              {t.welcome.signup}
            </button>
          </div>
        </section>

        <section
          className="bv-welcome-card bv-welcome-up relative rounded-[1.75rem] p-4"
          style={{ animationDelay: '1900ms' }}
          aria-live="polite"
        >
          <span key={`progress-${idx}`} aria-hidden className="bv-welcome-progress" />
          <div key={`slide-${idx}`} className="bv-welcome-card-in flex items-start gap-4 text-left">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center text-brand-700">
              <span className="bv-welcome-eco-icon">{slides[idx].icon}</span>
            </span>
            <div>
              <h2 className="font-display text-[15px] font-extrabold leading-snug tracking-tight">{slides[idx].title}</h2>
              <p className="bv-welcome-muted mt-1 text-[13px] leading-relaxed">{slides[idx].text}</p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`${i + 1} / ${slides.length}`}
                aria-current={i === idx ? 'true' : undefined}
                className={`bv-welcome-dot ${i === idx ? 'is-active' : ''}`}
              />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
