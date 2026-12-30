import { useState } from 'react';
import { PiCalendar, PiMapPin, PiUsers } from 'react-icons/pi';
import { events as seedEvents, projects as seedProjects } from '../lib/showcase';
import { useLang, catLabel } from '../lib/i18n';

export default function ProjectsPage() {
  const { t, lang } = useLang();
  const [tab, setTab] = useState<'Projets' | 'Événements'>('Projets');
  const [supported, setSupported] = useState<string[]>([]);
  const [going, setGoing] = useState<string[]>([]);

  const toggle = (list: string[], set: (v: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  return (
    <main className="max-w-xl lg:max-w-5xl mx-auto px-3 sm:px-4 py-4 pb-28 space-y-4">
      <div>
        <h1 className="font-display font-extrabold tracking-tight text-[1.6rem] text-brand-950">{t.projects.title}</h1>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted mt-1">
          {t.projects.subtitle}
        </p>
      </div>

      <div className="flex bg-white ring-1 ring-line rounded-full p-1 w-fit" role="tablist" aria-label={t.projects.tabsAria}>
        {(['Projets', 'Événements'] as const).map((tabName) => (
          <button
            key={tabName}
            role="tab"
            aria-selected={tab === tabName}
            onClick={() => setTab(tabName)}
            className={`rounded-full px-5 py-2 text-[13px] font-display font-bold transition active:scale-95 ${
              tab === tabName ? 'bg-brand-700 text-white shadow-sm' : 'text-neutral-500 hover:text-brand-800'
            }`}
          >
            {tabName === 'Projets' ? t.projects.tabProjects : t.projects.tabEvents}
          </button>
        ))}
      </div>

      {tab === 'Projets' ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {seedProjects.map((p) => {
            const isIn = supported.includes(p.id);
            return (
              <article key={p.id} className="bg-white rounded-[1.4rem] ring-1 ring-line overflow-hidden shadow-[0_1px_2px_rgba(23,37,29,0.05)] hover:ring-brand-600/25 transition">
                <div className="relative">
                  <img src={p.image} alt="" className="h-36 w-full object-cover" loading="lazy" />
                  <span className="absolute top-2.5 left-2.5 bg-brand-700 text-white font-mono text-[10px] font-semibold uppercase tracking-wider rounded-full px-2.5 py-1">{catLabel(p.category, lang)}</span>
                </div>
                <div className="px-4 py-3.5">
                  <h3 className="font-display font-bold tracking-tight leading-snug">{p.title}</h3>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted mt-1">{p.org}</p>
                  <p className="text-[14px] leading-relaxed text-neutral-700 mt-2">{p.description}</p>
                  <div className="flex items-center gap-3 mt-2.5 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    <span className="inline-flex items-center gap-1"><PiMapPin size={10} aria-hidden /> {p.location}</span>
                    <span className="inline-flex items-center gap-1"><PiUsers size={10} aria-hidden /> {p.participants}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <div className="flex-1 h-2 rounded-full bg-brand-50 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-brand-700 to-brand-400 rounded-full" style={{ width: `${p.progress}%` }} />
                    </div>
                    <span className="font-mono text-[10px] font-semibold text-brand-700">{p.progress}%</span>
                  </div>
                  <button
                    onClick={() => toggle(supported, setSupported, p.id)}
                    aria-pressed={isIn}
                    className={`mt-3.5 w-full font-display font-bold text-[13px] rounded-full py-2.5 transition active:scale-[0.98] ${
                      isIn ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-600/25' : 'bg-brand-600 text-white shadow-sm shadow-brand-700/25 hover:bg-brand-700'
                    }`}
                  >
                    {isIn ? t.projects.supported : t.projects.support}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {seedEvents.map((e) => {
            const isIn = going.includes(e.id);
            return (
              <article key={e.id} className="bg-white rounded-[1.4rem] ring-1 ring-line overflow-hidden shadow-[0_1px_2px_rgba(23,37,29,0.05)] hover:ring-brand-600/25 transition">
                <img src={e.image} alt="" className="h-32 w-full object-cover" loading="lazy" />
                <div className="px-4 py-3.5">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-700 bg-brand-50 ring-1 ring-brand-600/15 rounded-full px-2.5 py-1">
                    <PiCalendar size={10} aria-hidden /> {e.date}
                  </span>
                  <h3 className="font-display font-bold tracking-tight leading-snug mt-2">{e.title}</h3>
                  <div className="flex items-center gap-3 mt-1.5 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    <span className="inline-flex items-center gap-1"><PiMapPin size={10} aria-hidden /> {e.location}</span>
                    <span className="inline-flex items-center gap-1"><PiUsers size={10} aria-hidden /> {t.projects.attending.replace('{n}', e.participants)}</span>
                  </div>
                  <button
                    onClick={() => toggle(going, setGoing, e.id)}
                    aria-pressed={isIn}
                    className={`mt-3.5 w-full font-display font-bold text-[13px] rounded-full py-2.5 transition active:scale-[0.98] ${
                      isIn ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-600/25' : 'bg-brand-600 text-white shadow-sm shadow-brand-700/25 hover:bg-brand-700'
                    }`}
                  >
                    {isIn ? t.projects.participating : t.projects.participate}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
