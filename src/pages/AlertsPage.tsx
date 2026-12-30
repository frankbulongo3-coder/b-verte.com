import { useMemo, useState } from 'react';
import {
  PiCheckCircle, PiInfo, PiDrop, PiHeartbeat, PiLeaf, PiWarning, PiUsers, PiLightning,
} from 'react-icons/pi';
import { alerts } from '../lib/showcase';
import { useLang, catLabel, priorityLabel } from '../lib/i18n';

const CATS = ['Toutes', 'Climat', 'Santé', 'Énergie', 'Environnement'];

function catIcon(cat: string) {
  const c = cat.toLowerCase();
  if (c.includes('santé') || c.includes('sante')) return <PiHeartbeat size={15} aria-hidden />;
  if (c.includes('énergie') || c.includes('energie')) return <PiLightning size={14} aria-hidden />;
  if (c.includes('environnement')) return <PiDrop size={14} aria-hidden />;
  return <PiLeaf size={14} aria-hidden />;
}

export default function AlertsPage() {
  const { t, lang } = useLang();
  const [cat, setCat] = useState('Toutes');
  const [onlyVerified, setOnlyVerified] = useState(false);
  const list = useMemo(
    () => alerts.filter((a) => (cat === 'Toutes' || a.category === cat) && (!onlyVerified || a.verified)),
    [cat, onlyVerified],
  );

  return (
    <main className="max-w-xl lg:max-w-3xl mx-auto px-3 sm:px-4 py-4 pb-28 space-y-4">
      <div>
        <h1 className="font-display font-extrabold tracking-tight text-[1.6rem] text-brand-950 flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/30">
            <PiWarning size={18} aria-hidden />
          </span>
          {t.nav.alerts}
        </h1>
        <p className="text-sm text-muted mt-1.5">
          {t.alerts.introPre} <strong className="text-neutral-700">{t.alerts.introVerified}</strong> {t.alerts.introMid}{' '}
          <strong className="text-neutral-700">{t.alerts.introCommunity}</strong> {t.alerts.introPost}
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1" role="tablist" aria-label={t.alerts.catsAria}>
        {CATS.map((c) => (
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
        <button
          onClick={() => setOnlyVerified(!onlyVerified)}
          aria-pressed={onlyVerified}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-display font-bold transition active:scale-95 ${
            onlyVerified ? 'bg-solar-400 text-brand-950 shadow-sm' : 'bg-white text-neutral-600 ring-1 ring-line hover:text-brand-800'
          }`}
        >
          <PiCheckCircle size={12} aria-hidden /> {t.alerts.verifiedOnly}
        </button>
      </div>

      <div className="space-y-3">
        {list.map((a) => (
          <article
            key={a.id}
            className={`bg-white rounded-[1.3rem] ring-1 px-4 py-4 shadow-[0_1px_2px_rgba(23,37,29,0.05)] ${
              a.verified && a.priority === 'Haute' ? 'ring-red-200 border-l-4 border-l-red-500' : 'ring-line border-l-4 border-l-transparent'
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  a.priority === 'Haute' ? 'bg-red-50 text-red-600 ring-1 ring-red-200' : a.priority === 'Moyenne' ? 'bg-amber-50 text-amber-600 ring-1 ring-amber-200' : 'bg-brand-50 text-brand-700 ring-1 ring-brand-600/15'
                }`}
              >
                {catIcon(a.category)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display font-bold tracking-tight text-[15px]">{a.title}</h2>
                  <span
                    className={`font-mono text-[9px] font-bold uppercase tracking-[0.14em] rounded-full px-2 py-0.5 ${
                      a.priority === 'Haute' ? 'bg-red-500 text-white' : a.priority === 'Moyenne' ? 'bg-amber-100 text-amber-800' : 'bg-brand-50 text-brand-700'
                    }`}
                  >
                    {priorityLabel(a.priority, lang)}
                  </span>
                </div>
                <p className="text-[14px] leading-relaxed text-neutral-700 mt-1">{a.description}</p>
                <p className="inline-flex items-start gap-1.5 text-[13px] text-brand-800 bg-brand-50 ring-1 ring-brand-600/10 rounded-xl px-3 py-2 mt-2.5">
                  <PiInfo size={13} className="mt-0.5 shrink-0" aria-hidden />
                  <span><strong>{t.alerts.recommendedAction}</strong> {a.action}</span>
                </p>
                <div className="flex items-center gap-2 flex-wrap mt-3">
                  {a.verified ? (
                    <span className="inline-flex items-center gap-1.5 bg-brand-700 text-white text-[11px] font-bold rounded-full px-2.5 py-1">
                      <PiCheckCircle size={11} aria-hidden /> {t.alerts.officialVerified}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 bg-neutral-100 text-neutral-600 text-[11px] font-bold rounded-full px-2.5 py-1 ring-1 ring-neutral-200">
                      <PiUsers size={11} aria-hidden /> {t.alerts.communityUnverified}
                    </span>
                  )}
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    {a.location} · {a.time}
                  </span>
                </div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted mt-1.5">{t.alerts.source.replace('{source}', a.source)}</p>
              </div>
            </div>
          </article>
        ))}
        {list.length === 0 && (
          <p className="bg-white rounded-[1.4rem] ring-1 ring-line px-4 py-10 text-center text-sm text-muted">
            {t.alerts.empty}
          </p>
        )}
      </div>
    </main>
  );
}
