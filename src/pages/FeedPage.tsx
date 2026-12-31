import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PiChartLine, PiChartBar, PiHash, PiHeartFill, PiImage, PiLeaf, PiNewspaper, PiPlus, PiWarning, PiUsers, PiVideoCamera,
} from 'react-icons/pi';
import PostCard from '../components/PostCard';
import Avatar from '../components/Avatar';
import { fetchFeed, fetchProfiles, guestProfile } from '../lib/api';
import { alerts, communities } from '../lib/showcase';
import { useAuth } from '../context/AuthContext';
import { useLang, catLabel, localeOf } from '../lib/i18n';
import type { Post, Profile } from '../lib/types';

const CATEGORIES = [
  { label: 'Tout', keys: [] as string[] },
  { label: 'Climat', keys: ['climat', 'climateaction', 'greenafrica', 'salongo', 'environnement', 'reboisement'] },
  { label: 'Énergie', keys: ['énergie', 'energie', 'solarenergy', 'cleanenergy', 'solaire'] },
  { label: 'Santé', keys: ['santé', 'sante', 'publichealth', 'healthycommunities', 'eau potable'] },
  { label: 'Innovation', keys: ['innovation', 'application', 'technologie'] },
];

function AnimatedNumber({ value, locale, delay = 0 }: { value: number; locale: string; delay?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setN(value);
      return;
    }
    let raf = 0;
    let timer = 0;
    timer = window.setTimeout(() => {
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 1300);
        setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, delay);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [value, delay]);
  return <>{n.toLocaleString(locale)}</>;
}

function monthKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}`;
}

function ActivityChart({ months, maxMonth, title, subtitle, aria }: { months: { label: string; count: number }[]; maxMonth: number; title: string; subtitle: string; aria: string }) {
  return (
    <section
      className="bg-white rounded-[1.4rem] ring-1 ring-line shadow-[0_1px_2px_rgba(23,37,29,0.05)] px-5 py-4"
      aria-label={aria}
    >
      <div className="flex items-start gap-3">
        <span className="w-9 h-9 rounded-xl bg-brand-50 ring-1 ring-brand-600/15 text-brand-700 flex items-center justify-center shrink-0">
          <PiChartLine size={16} aria-hidden />
        </span>
        <div>
          <h2 className="font-display font-bold tracking-tight text-[15px] leading-tight">{title}</h2>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted mt-0.5">{subtitle}</p>
        </div>
      </div>
      <div className="flex items-end gap-2.5 h-28 mt-4 px-1" role="img" aria-label={months.map((m) => `${m.label} : ${m.count}`).join(', ')}>
        {months.map((m) => (
          <div key={m.label} className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full">
            <span className="font-mono text-[10px] font-semibold text-neutral-500">{m.count || ''}</span>
            <div
              className="w-full max-w-[30px] rounded-t-lg bg-gradient-to-t from-brand-800 to-brand-400 transition-all duration-700"
              style={{ height: `${Math.max(6, (m.count / maxMonth) * 100)}%` }}
            />
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted">{m.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function FeedPage() {
  const { t, lang } = useLang();
  const locale = localeOf(lang);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [people, setPeople] = useState<Profile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [cat, setCat] = useState(CATEGORIES[0]);
  const { user, loading } = useAuth();
  const me = user
    ? { id: user.id, display_name: (user.user_metadata?.display_name as string) || user.email?.split('@')[0] || t.common.you, avatar_path: null, bio: '', created_at: user.created_at }
    : guestProfile;

  useEffect(() => {
    if (loading) return;
    let alive = true;
    fetchFeed(user?.id ?? null)
      .then((p) => alive && setPosts(p))
      .catch((e) => alive && setError(e.message || t.feed.loadErrorFallback));
    fetchProfiles().then((p) => alive && setPeople(p)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [user?.id, loading]);

  const stats = useMemo(() => {
    const list = posts ?? [];
    return {
      total: list.length,
      authors: new Set(list.map((p) => p.author_id)).size,
      likes: list.reduce((s, p) => s + p.like_count, 0),
    };
  }, [posts]);

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of posts ?? []) {
      for (const m of p.body.toLowerCase().match(/#[\p{L}\p{N}_]+/gu) ?? []) {
        counts.set(m, (counts.get(m) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [posts]);

  const months = useMemo(() => {
    const list = posts ?? [];
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const key = monthKey(d);
      return {
        label: d.toLocaleDateString(locale, { month: 'short' }).replace('.', ''),
        count: list.filter((p) => monthKey(new Date(p.created_at)) === key).length,
      };
    });
  }, [posts, locale]);
  const maxMonth = Math.max(1, ...months.map((m) => m.count));

  const visible = useMemo(() => {
    if (!posts) return null;
    return posts.filter((p) => {
      const body = p.body.toLowerCase();
      const inCat = cat.keys.length === 0 || cat.keys.some((k) => body.includes(k));
      const inTag = !tag || body.includes(tag);
      return inCat && inTag;
    });
  }, [posts, cat, tag]);

  const firstAlert = alerts[0];

  // Hero entrance animation (replays on every mount of the home screen, i.e. every login)
  const heroWords: { w: string; green?: boolean }[] = [
    ...t.feed.heroPrefix.trim().split(/\s+/).filter(Boolean).map((w) => ({ w })),
    { w: t.feed.heroGreen + (t.feed.heroSuffix.trimStart().startsWith(',') ? ',' : ''), green: true },
    ...t.feed.heroSuffix.replace(/^\s*,?\s*/, '').split(/\s+/).filter(Boolean).map((w) => ({ w })),
  ];
  const wordBase = 200;
  const statsDelay = wordBase + heroWords.length * 50 + 120;

  return (
    <main className="max-w-xl lg:max-w-6xl mx-auto px-3 sm:px-4 py-4 pb-28">
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-6 items-start">
        <div className="space-y-4 min-w-0">
          {/* ------- Hero + impact stats ------- */}
          <section className="bv-rise relative overflow-hidden rounded-[1.6rem] bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 text-white shadow-[0_20px_45px_-18px_rgba(7,91,54,0.55)]">
            <PiLeaf aria-hidden className="absolute -right-8 -top-8 text-white/10 rotate-12" size={190} />
            <div aria-hidden className="absolute -left-16 -bottom-24 w-56 h-56 rounded-full bg-white/10 blur-2xl" />
            <div key={lang} className="relative px-5 sm:px-6 pt-5 pb-4">
              <p className="bv-rise font-mono text-[10px] font-semibold uppercase tracking-[0.26em] text-brand-100/90" style={{ animationDelay: '60ms' }}>
                {t.feed.heroEyebrow}
              </p>
              <h1 className="font-display font-extrabold tracking-tight text-[1.7rem] leading-[1.1] mt-2.5 text-balance">
                {heroWords.map((word, i) => (
                  <span
                    key={i}
                    className={`bv-word ${word.green ? 'underline decoration-solar-400 decoration-[3px] underline-offset-4' : ''}`}
                    style={{ animationDelay: `${wordBase + i * 50}ms` }}
                  >
                    {word.w}
                    {i < heroWords.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </h1>
              <dl className="bv-rise grid grid-cols-3 divide-x divide-white/15 bg-white/10 backdrop-blur rounded-2xl mt-4 p-3 ring-1 ring-white/15" style={{ animationDelay: `${statsDelay}ms` }}>
                {[
                  { icon: <PiNewspaper size={12} aria-hidden />, value: stats.total, label: t.feed.statPosts },
                  { icon: <PiUsers size={12} aria-hidden />, value: stats.authors, label: t.feed.statContributors },
                  { icon: <PiHeartFill size={12} aria-hidden />, value: stats.likes, label: t.feed.statLikes },
                ].map((s, i) => (
                  <div key={s.label} className="px-2 text-center">
                    <dd className="font-display font-extrabold text-lg leading-none flex items-center justify-center gap-1.5">
                      <span className="text-solar-400">{s.icon}</span>
                      <AnimatedNumber value={s.value} locale={locale} delay={statsDelay + i * 140} />
                    </dd>
                    <dt className="font-mono text-[10px] font-medium text-brand-50/80 mt-1.5">{s.label}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {/* ------- Stories ------- */}
          <section aria-label="Stories" className="flex gap-3 overflow-x-auto no-scrollbar px-1 pb-1 -mx-1">
            <Link to="/new" className="flex flex-col items-center gap-1.5 shrink-0 w-16 group">
              <span className="w-14 h-14 rounded-full border-2 border-dashed border-brand-600/40 bg-brand-50 flex items-center justify-center text-brand-700 group-hover:bg-brand-100 transition">
                <PiPlus size={18} aria-hidden />
              </span>
              <span className="text-[11px] font-semibold text-neutral-600 text-center leading-tight">{t.feed.yourStory}</span>
            </Link>
            {people.slice(0, 12).map((person) => (
              <Link key={person.id} to={`/profile/${person.id}`} className="flex flex-col items-center gap-1.5 shrink-0 w-16">
                <span className="rounded-full p-[2.5px] bg-gradient-to-tr from-brand-600 via-brand-400 to-solar-400">
                  <Avatar profile={person} size={52} />
                </span>
                <span className="text-[11px] font-medium text-neutral-600 text-center leading-tight truncate w-full">{person.display_name.split(' ')[0]}</span>
              </Link>
            ))}
          </section>

          {/* ------- Composer ------- */}
          <section className="bg-white rounded-[1.4rem] ring-1 ring-line shadow-[0_1px_2px_rgba(23,37,29,0.05)] px-4 py-3.5">
            <div className="flex items-center gap-3">
              <Avatar profile={me} size={42} />
              <Link
                to="/new"
                className="flex-1 bg-appbg ring-1 ring-line rounded-full px-4 py-2.5 text-[15px] text-muted hover:ring-brand-600/30 transition text-left"
              >
                {t.feed.composerPlaceholder}
              </Link>
              <Link to="/new" className="bg-brand-600 hover:bg-brand-700 text-white font-display font-bold text-[13px] rounded-full px-4 py-2 shadow-sm shadow-brand-700/25 transition active:scale-95">
                {t.common.publish}
              </Link>
            </div>
            <div className="flex items-center gap-1 mt-2.5 pt-2.5 border-t border-line text-[13px] font-semibold">
              <Link to="/new" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-brand-700 hover:bg-brand-50 transition"><PiImage size={14} aria-hidden /> {t.feed.photo}</Link>
              <Link to="/new" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-brand-700 hover:bg-brand-50 transition"><PiVideoCamera size={15} aria-hidden /> {t.feed.video}</Link>
              <Link to="/new" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-brand-700 hover:bg-brand-50 transition"><PiChartBar size={14} aria-hidden /> {t.feed.poll}</Link>
              <Link to="/alerts" className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-amber-600 hover:bg-amber-50 transition"><PiWarning size={13} aria-hidden /> {t.nav.alerts}</Link>
            </div>
          </section>

          {/* ------- Categories ------- */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-1 -mx-1" role="tablist" aria-label={t.feed.categoriesAria}>
            {CATEGORIES.map((c) => (
              <button
                key={c.label}
                role="tab"
                aria-selected={cat.label === c.label}
                onClick={() => setCat(c)}
                className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-display font-bold transition active:scale-95 ${
                  cat.label === c.label
                    ? 'bg-brand-700 text-white shadow-sm shadow-brand-700/25'
                    : 'bg-white text-neutral-600 ring-1 ring-line hover:text-brand-800 hover:ring-brand-600/30'
                }`}
              >
                {catLabel(c.label, lang)}
              </button>
            ))}
          </div>

          {/* Activity chart (mobile/tablet placement) */}
          {posts && posts.length > 0 && (
            <div className="lg:hidden">
              <ActivityChart months={months} maxMonth={maxMonth} title={t.feed.activityTitle} subtitle={t.feed.activitySub} aria={t.feed.activityAria} />
            </div>
          )}

          {/* ------- Feed heading + hashtag filter ------- */}
          <div id="fil" className="scroll-mt-24 pt-1">
            <div className="flex items-baseline justify-between px-1">
              <h2 className="font-display font-extrabold tracking-tight text-xl text-brand-950">{t.feed.feedTitle}</h2>
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                {visible ? (visible.length > 1 ? t.feed.postsMany.replace('{n}', String(visible.length)) : t.feed.postsOne.replace('{n}', String(visible.length))) : ''}
              </span>
            </div>
            {topTags.length > 0 && (
              <div className="flex gap-2 overflow-x-auto no-scrollbar px-1 pt-3 pb-1 -mx-1" aria-label={t.feed.hashtagFilterAria}>
                <button
                  onClick={() => setTag(null)}
                  aria-pressed={tag === null}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition active:scale-95 ${
                    tag === null ? 'bg-brand-700 text-white shadow-sm' : 'bg-white text-neutral-600 ring-1 ring-line hover:text-brand-800'
                  }`}
                >
                  {t.feed.allTags} <span className="font-mono text-[10px] opacity-75">{posts?.length ?? 0}</span>
                </button>
                {topTags.map(([tagName, cnt]) => (
                  <button
                    key={tagName}
                    onClick={() => setTag(tag === tagName ? null : tagName)}
                    aria-pressed={tag === tagName}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition active:scale-95 ${
                      tag === tagName ? 'bg-brand-700 text-white shadow-sm' : 'bg-white text-neutral-600 ring-1 ring-line hover:text-brand-800'
                    }`}
                  >
                    <PiHash size={10} aria-hidden /> {tagName.slice(1)}
                    <span className="font-mono text-[10px] opacity-75">{cnt}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-sm">
              {t.feed.loadError} ({error})
            </p>
          )}

          {visible === null && !error && (
            <div className="space-y-4" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="bg-white rounded-[1.4rem] ring-1 ring-line h-64 animate-pulse" />
              ))}
            </div>
          )}

          {visible !== null && visible.length === 0 && (
            <div className="bg-white rounded-[1.4rem] ring-1 ring-line px-4 py-10 text-center">
              <PiLeaf size={38} className="mx-auto mb-3 text-brand-600" aria-hidden />
              <p className="font-display font-bold tracking-tight">
                {tag || cat.label !== 'Tout' ? t.feed.emptyFilteredTitle : t.feed.emptyTitle}
              </p>
              <p className="text-sm text-muted mt-1">
                {tag || cat.label !== 'Tout' ? t.feed.emptyFilteredText : t.feed.emptyText}
              </p>
              {tag || cat.label !== 'Tout' ? (
                <button
                  onClick={() => { setTag(null); setCat(CATEGORIES[0]); }}
                  className="mt-4 bg-brand-700 text-white font-display font-bold rounded-full px-5 py-2 text-sm active:scale-95 transition"
                >
                  {t.feed.showAll}
                </button>
              ) : (
                <Link to="/new" className="inline-block mt-4 bg-brand-700 text-white font-display font-bold rounded-full px-5 py-2 text-sm active:scale-95 transition">
                  {t.feed.publishFirst}
                </Link>
              )}
            </div>
          )}

          <div className="space-y-4">
            {visible?.map((post) => <PostCard key={post.id} post={post} />)}
          </div>
        </div>

        {/* ------- Desktop right sidebar ------- */}
        <aside className="hidden lg:block space-y-4 sticky top-24">
          {posts && posts.length > 0 && <ActivityChart months={months} maxMonth={maxMonth} title={t.feed.activityTitle} subtitle={t.feed.activitySub} aria={t.feed.activityAria} />}

          <section className="bg-white rounded-[1.4rem] ring-1 ring-line shadow-[0_1px_2px_rgba(23,37,29,0.05)] px-5 py-4">
            <h3 className="font-display font-bold tracking-tight text-[15px] flex items-center gap-2">
              <PiHash size={14} className="text-brand-600" aria-hidden /> {t.feed.trends}
            </h3>
            <ul className="mt-3 space-y-2.5">
              {topTags.length === 0 && <li className="text-sm text-muted">{t.feed.noTags}</li>}
              {topTags.map(([tagName, cnt]) => (
                <li key={tagName}>
                  <button onClick={() => setTag(tagName)} className="w-full flex items-baseline justify-between text-left group">
                    <span className="font-semibold text-[14px] text-neutral-800 group-hover:text-brand-800">{tagName}</span>
                    <span className="font-mono text-[11px] text-muted">{cnt > 1 ? t.feed.postsMany.replace('{n}', String(cnt)) : t.feed.postsOne.replace('{n}', String(cnt))}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white rounded-[1.4rem] ring-1 ring-line shadow-[0_1px_2px_rgba(23,37,29,0.05)] px-5 py-4">
            <h3 className="font-display font-bold tracking-tight text-[15px]">{t.feed.suggestedCommunities}</h3>
            <ul className="mt-3 space-y-3">
              {communities.slice(0, 3).map((c) => (
                <li key={c.id} className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-2xl bg-brand-700 text-white font-display font-extrabold flex items-center justify-center shrink-0">{c.name[0]}</span>
                  <span className="min-w-0 flex-1 truncate text-[14px] leading-snug">
                    <strong className="font-display font-bold tracking-tight">{c.name}</strong>{' '}
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted">· {c.members} {t.feed.members}</span>
                  </span>
                  <Link to={`/community/${c.id}`} className="text-[12px] font-bold text-brand-700 hover:underline shrink-0">{t.feed.view}</Link>
                </li>
              ))}
            </ul>
            <Link to="/communities" className="inline-block mt-3 text-[13px] font-bold text-brand-700 hover:underline">{t.feed.allCommunities}</Link>
          </section>

          <section className="bg-amber-50 rounded-[1.4rem] ring-1 ring-amber-200/70 px-5 py-4">
            <h3 className="font-display font-bold tracking-tight text-[15px] flex items-center gap-2 text-amber-800">
              <PiWarning size={14} aria-hidden /> {t.feed.verifiedAlert}
            </h3>
            <p className="font-semibold text-[14px] mt-2">{firstAlert.title}</p>
            <p className="text-[13px] text-neutral-600 leading-relaxed mt-1 line-clamp-2">{firstAlert.description}</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-amber-700 mt-2">{firstAlert.source}</p>
            <Link to="/alerts" className="inline-block mt-2 text-[13px] font-bold text-brand-700 hover:underline">{t.feed.seeAllAlerts}</Link>
          </section>

          <section className="bg-white rounded-[1.4rem] ring-1 ring-line px-5 py-4">
            <p className="font-display font-extrabold tracking-tight text-brand-950">
              BVERTE
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted mt-1.5">{t.common.tagline}</p>
            <p className="text-[11px] text-muted mt-3">© {new Date().getFullYear()} {t.feed.rightsRdc}</p>
          </section>
        </aside>
      </div>
    </main>
  );
}
