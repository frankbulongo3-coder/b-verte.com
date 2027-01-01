import { useEffect, useMemo, useState } from 'react';
import {
  PiBell, PiCheckCircle, PiInfo, PiDrop, PiHeartbeat, PiLeaf, PiWarning, PiUsers, PiLightning,
} from 'react-icons/pi';
import { fetchAlerts } from '../lib/api';
import { alerts, type AlertItem } from '../lib/showcase';
import { useLang, catLabel, priorityLabel, relativeTime } from '../lib/i18n';
import {
  enableAlertPush, getAlertPushPermission, isAlertPushPreferred, registerAlertServiceWorker,
  requestAlertPushPermission, showAlertNotification, type AlertPushPermission,
} from '../lib/pushAlerts';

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
  const [adminAlerts, setAdminAlerts] = useState<AlertItem[]>([]);
  const [pushStatus, setPushStatus] = useState<AlertPushPermission>('default');
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const list = await fetchAlerts();
        if (alive) setAdminAlerts(list);
      } catch {
        /* table not migrated yet, offline, or demo without local alerts */
      }
    };
    void load();
    const onArrived = (event: Event) => {
      const alert = (event as CustomEvent<AlertItem>).detail;
      if (!alert) return;
      setAdminAlerts((list) => (list.some((item) => item.id === alert.id) ? list : [alert, ...list]));
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load();
    };
    window.addEventListener('bv-alert-arrived', onArrived);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      window.removeEventListener('bv-alert-arrived', onArrived);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    void registerAlertServiceWorker();
    void (async () => {
      const status = await getAlertPushPermission();
      if (!alive) return;
      setPushStatus(status);
      if (status !== 'default' || !isAlertPushPreferred()) return;
      let alreadyAsked = false;
      try {
        alreadyAsked = localStorage.getItem('bv-push-autoasked') === '1';
      } catch {
        alreadyAsked = false;
      }
      if (alreadyAsked) return;
      try {
        localStorage.setItem('bv-push-autoasked', '1');
      } catch {
        /* storage unavailable */
      }
      const next = await requestAlertPushPermission();
      if (!alive) return;
      setPushStatus(next);
      if (next === 'granted') {
        const latest = alerts.find((alert) => alert.verified && alert.priority === 'Haute') ?? alerts[0];
        if (latest) await showAlertNotification(latest);
        setPushMessage(t.alerts.pushActivated);
      } else if (next === 'denied') {
        setPushMessage(t.alerts.pushDenied);
      }
    })();
    return () => {
      alive = false;
    };
  }, [t.alerts.pushActivated, t.alerts.pushDenied]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') void getAlertPushPermission().then(setPushStatus);
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);

  const allAlerts = useMemo(() => [...adminAlerts, ...alerts], [adminAlerts]);
  const list = useMemo(
    () => allAlerts.filter((a) => (cat === 'Toutes' || a.category === cat) && (!onlyVerified || a.verified)),
    [allAlerts, cat, onlyVerified],
  );

  const activatePush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    setPushMessage(null);
    try {
      const status = await enableAlertPush();
      setPushStatus(status);
      if (status === 'granted') {
        const latest = allAlerts.find((alert) => alert.verified && alert.priority === 'Haute') ?? allAlerts[0];
        if (latest) await showAlertNotification(latest);
        setPushMessage(t.alerts.pushActivated);
      } else if (status === 'denied') {
        setPushMessage(t.alerts.pushDenied);
      } else if (status === 'unsupported') {
        setPushMessage(t.alerts.pushUnsupported);
      } else {
        setPushMessage(t.alerts.pushPending);
      }
    } finally {
      setPushBusy(false);
    }
  };

  const testPush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    setPushMessage(null);
    try {
      const latest = allAlerts.find((alert) => alert.verified && alert.priority === 'Haute') ?? allAlerts[0];
      if (!latest) {
        setPushMessage(t.alerts.pushUnsupported);
        return;
      }
      const ok = await showAlertNotification(latest);
      setPushMessage(ok ? t.alerts.pushTestSent : t.alerts.pushDenied);
    } finally {
      setPushBusy(false);
    }
  };

  const pushLine = pushStatus === 'granted'
    ? t.alerts.pushOn
    : pushStatus === 'denied'
      ? t.alerts.pushDenied
      : pushStatus === 'unsupported'
        ? t.alerts.pushUnsupported
        : t.alerts.pushOff;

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

      <section className="bg-white rounded-[1.3rem] ring-1 ring-line px-4 py-4">
        <div className="flex items-start gap-3">
          <span className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
            pushStatus === 'granted'
              ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-600/15'
              : 'bg-amber-50 text-amber-600 ring-1 ring-amber-200'
          }`}>
            <PiBell size={18} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold tracking-tight text-[15px]">{t.alerts.pushTitle}</p>
            <p className="text-[13px] text-muted mt-0.5">{pushLine}</p>
            {pushMessage && <p className="text-[12px] text-brand-800 mt-1.5">{pushMessage}</p>}
          </div>
          {pushStatus === 'granted' ? (
            <button
              type="button"
              onClick={() => void testPush()}
              disabled={pushBusy}
              className="shrink-0 rounded-full bg-white ring-1 ring-line px-3.5 py-2 text-[12px] font-display font-bold text-brand-800 hover:bg-brand-50 disabled:opacity-50"
            >
              {t.alerts.pushTest}
            </button>
          ) : pushStatus === 'default' ? (
            <button
              type="button"
              onClick={() => void activatePush()}
              disabled={pushBusy}
              className="shrink-0 rounded-full bg-brand-700 text-white px-3.5 py-2 text-[12px] font-display font-bold shadow-sm shadow-brand-700/25 hover:bg-brand-800 disabled:opacity-50"
            >
              {t.alerts.pushEnable}
            </button>
          ) : null}
        </div>
      </section>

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
                    {a.location} · {a.created_at ? relativeTime(a.created_at, lang) : a.time}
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
