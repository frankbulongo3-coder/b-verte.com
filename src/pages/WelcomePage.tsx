import { useState } from 'react';
import { useLang } from '../lib/i18n';
import { useNavigate } from 'react-router-dom';
import { PiArrowRight, PiHeartbeat, PiLeaf, PiSolarPanel } from 'react-icons/pi';

const SLIDES = [
  {
    icon: <PiLeaf size={26} aria-hidden />,
    title: 'Agissons pour le climat.',
    text: 'Découvre les initiatives environnementales et connecte toi avec les activistes du climat.',
  },
  {
    icon: <PiSolarPanel size={26} aria-hidden />,
    title: "Accélérons l'énergie propre.",
    text: 'Découvre les solutions, projets et innovations en énergie renouvelable près de chez toi.',
  },
  {
    icon: <PiHeartbeat size={26} aria-hidden />,
    title: 'Construisons des communautés en bonne santé.',
    text: 'Partage tes connaissances et promouvois la santé publique et le bien être pour tous.',
  },
];

export default function WelcomePage() {
  const { t } = useLang();
  const slides = SLIDES.map((s, i) => ({ icon: s.icon, title: t.welcome.slides[i].title, text: t.welcome.slides[i].text }));
  const [idx, setIdx] = useState(0);
  const navigate = useNavigate();
  const last = idx === slides.length - 1;

  const finish = (to: string) => {
    try { localStorage.setItem('bv-onboarded', '1'); } catch { /* ignore */ }
    navigate(to, { replace: true });
  };

  return (
    <main className="min-h-screen bg-brand-800 flex flex-col">
      <div className="relative max-w-xl w-full mx-auto flex-1 flex flex-col">
        <img src="/demo/earth-hands.jpg" alt="" className="bv-rise absolute inset-x-0 top-0 h-[46%] w-full object-cover" />
        <div aria-hidden className="absolute inset-x-0 top-0 h-[46%] bg-gradient-to-b from-brand-950/30 via-transparent to-brand-800" />
        <button
          onClick={() => finish('/feed')}
          className="bv-rise absolute top-4 right-4 z-10 bg-white/20 backdrop-blur text-white font-mono text-[11px] font-semibold uppercase tracking-[0.16em] rounded-full px-3.5 py-1.5 ring-1 ring-white/30 active:scale-95 transition"
          style={{ animationDelay: '1050ms' }}
        >
          {t.welcome.skip}
        </button>
        <div className="relative flex flex-col items-center pt-14 px-6 text-center">
          <img src="/logo.svg" alt="BVERTE" className="bv-rise w-16 h-16 rounded-2xl shadow-xl shadow-brand-950/30" style={{ animationDelay: '100ms' }} />
          <p className="font-display font-extrabold tracking-tight text-white text-2xl mt-3 drop-shadow" aria-label="BVERTE">
            {'BVERTE'.split('').map((ch, i) => (
              <span key={i} aria-hidden className="bv-word" style={{ animationDelay: `${250 + i * 70}ms` }}>{ch}</span>
            ))}
          </p>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-50/90 mt-1.5 drop-shadow" aria-label={t.common.tagline}>
            {t.common.tagline.split(/\s+/).map((word, i, arr) => (
              <span key={i} aria-hidden className="bv-word" style={{ animationDelay: `${720 + i * 70}ms` }}>
                {word}
                {i < arr.length - 1 ? ' ' : ''}
              </span>
            ))}
          </p>
        </div>

        <div className="relative flex-1" />

        <section className="bv-rise relative bg-white rounded-t-[2rem] px-6 pt-7 pb-[calc(env(safe-area-inset-bottom)+24px)] shadow-[0_-18px_45px_rgba(6,63,39,0.35)]" style={{ animationDelay: '400ms' }}>
          <div key={idx} className="bv-rise text-center">
            <span className="mx-auto w-14 h-14 rounded-2xl bg-brand-700 text-white flex items-center justify-center shadow-lg shadow-brand-700/30">
              {slides[idx].icon}
            </span>
            <h1 className="font-display font-extrabold tracking-tight text-[1.55rem] leading-tight text-brand-950 mt-4 text-balance">
              {slides[idx].title}
            </h1>
            <p className="text-[15px] leading-relaxed text-muted mt-2 max-w-[38ch] mx-auto">{slides[idx].text}</p>
          </div>

          <div className="flex items-center justify-center gap-1.5 mt-6" aria-hidden>
            {slides.map((_, i) => (
              <span
                key={i}
                className={`h-2 rounded-full transition-all duration-500 ${i === idx ? 'w-7 bg-brand-600' : 'w-2 bg-neutral-300'}`}
              />
            ))}
          </div>

          <button
            onClick={() => (last ? finish('/feed') : setIdx(idx + 1))}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-display font-bold rounded-full py-3.5 shadow-lg shadow-brand-700/25 transition active:scale-[0.98]"
          >
            {last ? t.welcome.start : t.welcome.next} <PiArrowRight size={14} aria-hidden />
          </button>
          <button onClick={() => finish('/auth')} className="mt-3 w-full text-center font-semibold text-brand-800 text-sm py-1.5 hover:underline">
            {t.welcome.login}
          </button>
          <p className="bv-rise text-center font-mono text-[10px] uppercase tracking-[0.18em] text-muted mt-2" style={{ animationDelay: '1000ms' }}>
            {t.welcome.slogan}
          </p>
        </section>
      </div>
    </main>
  );
}
