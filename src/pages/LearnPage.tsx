import { useMemo, useState } from 'react';
import { PiPlayCircle, PiClock, PiGraduationCap, PiCellSignalMedium } from 'react-icons/pi';
import { courseCategories, courses as seedCourses } from '../lib/showcase';
import { useLang, catLabel, levelLabel } from '../lib/i18n';

function loadProgress(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem('bv-course-progress') || '{}'); } catch { return {}; }
}

export default function LearnPage() {
  const { t, lang } = useLang();
  const [cat, setCat] = useState('Tout');
  const [progress, setProgress] = useState<Record<string, number>>(loadProgress);
  const [courses, setCourses] = useState(seedCourses);

  const list = useMemo(() => courses.filter((c) => cat === 'Tout' || c.category === cat), [courses, cat]);
  const avg = Math.round(courses.reduce((s, c) => s + (progress[c.id] ?? c.progress), 0) / Math.max(1, courses.length));
  const done = courses.filter((c) => (progress[c.id] ?? c.progress) >= 100).length;

  const advance = (id: string) => {
    setCourses((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const cur = progress[id] ?? c.progress;
        const next = cur >= 100 ? 100 : Math.min(100, cur + 25);
        setProgress((p) => {
          const np = { ...p, [id]: next };
          try { localStorage.setItem('bv-course-progress', JSON.stringify(np)); } catch { /* ignore */ }
          return np;
        });
        return { ...c, progress: next };
      }),
    );
  };

  return (
    <main className="max-w-xl lg:max-w-5xl mx-auto px-3 sm:px-4 py-4 pb-28 space-y-4">
      <div className="flex items-start gap-3">
        <span className="w-11 h-11 rounded-2xl bg-brand-700 text-white flex items-center justify-center shrink-0 shadow-lg shadow-brand-700/25">
          <PiGraduationCap size={20} aria-hidden />
        </span>
        <div>
          <h1 className="font-display font-extrabold tracking-tight text-[1.6rem] leading-none text-brand-950">VERTER</h1>
          <p className="text-sm text-muted mt-1">{t.learn.subtitle}</p>
        </div>
      </div>

      {/* Learning progress infographic */}
      <section className="bg-gradient-to-br from-brand-800 to-brand-600 text-white rounded-[1.4rem] px-5 py-4 shadow-[0_16px_35px_-16px_rgba(7,91,54,0.55)]">
        <div className="flex items-baseline justify-between">
          <p className="font-display font-bold tracking-tight">{t.learn.progressTitle}</p>
          <p className="font-mono text-[11px] uppercase tracking-wider text-brand-100">{(done > 1 ? t.learn.doneMany : t.learn.doneOne).replace('{done}', String(done)).replace('{total}', String(courses.length))}</p>
        </div>
        <div className="flex items-center gap-3 mt-3">
          <div className="flex-1 h-2.5 rounded-full bg-white/20 overflow-hidden">
            <div className="h-full rounded-full bg-solar-400 transition-all duration-700" style={{ width: `${avg}%` }} />
          </div>
          <span className="font-display font-extrabold text-lg leading-none">{avg}%</span>
        </div>
        <p className="text-[13px] text-brand-50/85 mt-2">{t.learn.progressHint}</p>
      </section>

      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1" role="tablist" aria-label={t.learn.catsAria}>
        {courseCategories.map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={cat === c}
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-display font-bold transition active:scale-95 ${
              cat === c ? 'bg-brand-700 text-white shadow-sm' : 'bg-white text-neutral-600 ring-1 ring-line hover:text-brand-800'
            }`}
          >
            {catLabel(c, lang)}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {list.map((c) => {
          const p = progress[c.id] ?? c.progress;
          return (
            <article key={c.id} className="bg-white rounded-[1.4rem] ring-1 ring-line overflow-hidden shadow-[0_1px_2px_rgba(23,37,29,0.05)] hover:ring-brand-600/25 transition">
              <div className="relative">
                <img src={c.image} alt="" className="h-36 w-full object-cover" loading="lazy" />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="w-12 h-12 rounded-full bg-white/90 backdrop-blur text-brand-700 flex items-center justify-center shadow-lg">
                    <PiPlayCircle size={22} aria-hidden />
                  </span>
                </span>
                <span className="absolute top-2.5 left-2.5 bg-brand-700 text-white font-mono text-[10px] font-semibold uppercase tracking-wider rounded-full px-2.5 py-1">{catLabel(c.category, lang)}</span>
                <span className="absolute top-2.5 right-2.5 bg-solar-400 text-brand-950 font-mono text-[10px] font-bold rounded-full px-2 py-1">★ {c.rating}</span>
              </div>
              <div className="px-4 py-3.5">
                <h3 className="font-display font-bold tracking-tight leading-snug">{c.title}</h3>
                <p className="text-[13px] text-muted mt-0.5">{t.learn.by.replace('{name}', c.instructor)}</p>
                <div className="flex items-center gap-4 mt-2 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                  <span className="inline-flex items-center gap-1"><PiClock size={10} aria-hidden /> {c.duration}</span>
                  <span className="inline-flex items-center gap-1"><PiCellSignalMedium size={10} aria-hidden /> {levelLabel(c.level, lang)}</span>
                </div>
                {p > 0 && (
                  <div className="flex items-center gap-2 mt-3">
                    <div className="flex-1 h-2 rounded-full bg-brand-50 overflow-hidden">
                      <div className="h-full bg-brand-600 rounded-full transition-all duration-500" style={{ width: `${p}%` }} />
                    </div>
                    <span className="font-mono text-[10px] font-semibold text-brand-700">{p}%</span>
                  </div>
                )}
                <button
                  onClick={() => advance(c.id)}
                  className={`mt-3.5 w-full font-display font-bold text-[13px] rounded-full py-2.5 transition active:scale-[0.98] ${
                    p >= 100 ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-600/25' : 'bg-brand-600 text-white shadow-sm shadow-brand-700/25 hover:bg-brand-700'
                  }`}
                >
                  {p >= 100 ? t.learn.completed : p > 0 ? t.learn.continueBtn : t.learn.start}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {list.length === 0 && (
        <p className="bg-white rounded-[1.4rem] ring-1 ring-line px-4 py-8 text-center text-sm text-muted">{t.learn.empty}</p>
      )}
    </main>
  );
}
