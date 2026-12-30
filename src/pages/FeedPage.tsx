import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaChartLine, FaHashtag, FaHeart, FaLeaf, FaNewspaper, FaUsers } from 'react-icons/fa6';
import PostCard from '../components/PostCard';
import { fetchFeed } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Post } from '../lib/types';

function AnimatedNumber({ value }: { value: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setN(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{n.toLocaleString('fr-FR')}</>;
}

function monthKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}`;
}

export default function FeedPage() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    let alive = true;
    fetchFeed(user?.id ?? null)
      .then((p) => alive && setPosts(p))
      .catch((e) => alive && setError(e.message || 'Erreur de chargement'));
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
        label: d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''),
        count: list.filter((p) => monthKey(new Date(p.created_at)) === key).length,
      };
    });
  }, [posts]);
  const maxMonth = Math.max(1, ...months.map((m) => m.count));

  const visible = useMemo(() => {
    if (!posts) return null;
    return tag ? posts.filter((p) => p.body.toLowerCase().includes(tag)) : posts;
  }, [posts, tag]);

  return (
    <main className="max-w-xl mx-auto px-3 sm:px-4 py-4 space-y-4 pb-28">
      {/* ------- Hero + impact infographic ------- */}
      <section className="relative overflow-hidden rounded-[1.6rem] bg-gradient-to-br from-green-800 via-green-700 to-emerald-600 text-white shadow-[0_20px_45px_-18px_rgba(20,80,40,0.55)]">
        <FaLeaf aria-hidden className="absolute -right-8 -top-8 text-white/10 rotate-12" size={190} />
        <div aria-hidden className="absolute -left-16 -bottom-24 w-56 h-56 rounded-full bg-white/10 blur-2xl" />
        <div className="relative px-5 sm:px-6 pt-6 pb-5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.26em] text-green-200/90">
            B-Verte · Réseau environnemental — RDC
          </p>
          <h1 className="font-display font-extrabold tracking-tight text-[2rem] leading-[1.08] mt-3 text-balance">
            Des communautés qui font{' '}
            <span className="underline decoration-emerald-300 decoration-[3px] underline-offset-4">reverdir</span>{' '}
            la planète.
          </h1>
          <p className="text-[15px] leading-relaxed text-green-50/90 mt-3 max-w-[42ch]">
            Le fil des actions de terrain : salongo, reboisement, sensibilisation plastique et protection des
            forêts — porté par des jeunes de Beni à Bukavu.
          </p>
          <div className="flex flex-wrap gap-2.5 mt-5">
            <Link
              to="/new"
              className="inline-flex items-center gap-2 bg-white text-green-800 font-display font-bold text-sm rounded-full px-5 py-2.5 shadow-lg shadow-green-950/20 hover:bg-green-50 transition active:scale-95"
            >
              Publier une action
            </Link>
            <a
              href="#fil"
              className="inline-flex items-center gap-2 font-display font-bold text-sm rounded-full px-5 py-2.5 ring-1 ring-white/40 text-white hover:bg-white/10 transition active:scale-95"
            >
              Découvrir le fil
            </a>
          </div>

          {/* Live stats */}
          <dl className="grid grid-cols-3 divide-x divide-white/15 bg-white/10 backdrop-blur rounded-2xl mt-6 p-3.5 ring-1 ring-white/15">
            {[
              { icon: <FaNewspaper size={13} aria-hidden />, value: stats.total, label: 'Publications' },
              { icon: <FaUsers size={13} aria-hidden />, value: stats.authors, label: 'Contributeur·ice·s' },
              { icon: <FaHeart size={13} aria-hidden />, value: stats.likes, label: 'Mentions' },
            ].map((s) => (
              <div key={s.label} className="px-2 first:pl-0 text-center">
                <dd className="font-display font-extrabold text-xl leading-none flex items-center justify-center gap-1.5">
                  <span className="text-emerald-200">{s.icon}</span>
                  <AnimatedNumber value={s.value} />
                </dd>
                <dt className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-green-100/80 mt-1.5">
                  {s.label}
                </dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ------- Activity chart (6 months) ------- */}
      {posts && posts.length > 0 && (
        <section
          className="bg-white rounded-[1.4rem] ring-1 ring-green-950/[0.06] shadow-[0_1px_2px_rgba(20,40,28,0.05)] px-5 py-4"
          aria-label="Activité du réseau sur les 6 derniers mois"
        >
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-green-50 ring-1 ring-green-600/15 text-green-700 flex items-center justify-center shrink-0">
              <FaChartLine size={16} aria-hidden />
            </span>
            <div>
              <h2 className="font-display font-bold tracking-tight text-[15px] leading-tight">Activité du réseau</h2>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-neutral-400 mt-0.5">
                Publications par mois · 6 derniers mois
              </p>
            </div>
          </div>
          <div className="flex items-end gap-2.5 h-28 mt-4 px-1" role="img" aria-label={months.map((m) => `${m.label} : ${m.count}`).join(', ')}>
            {months.map((m) => (
              <div key={m.label} className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full">
                <span className="font-mono text-[10px] font-semibold text-neutral-500">{m.count || ''}</span>
                <div
                  className="w-full max-w-[30px] rounded-t-lg bg-gradient-to-t from-green-700 to-green-400 transition-all duration-700"
                  style={{ height: `${Math.max(6, (m.count / maxMonth) * 100)}%` }}
                />
                <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">{m.label}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ------- Feed heading + hashtag filter ------- */}
      <div id="fil" className="scroll-mt-24 pt-1">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="font-display font-extrabold tracking-tight text-xl text-green-950">Fil d'actualité</h2>
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
            {visible ? `${visible.length} publication${visible.length > 1 ? 's' : ''}` : ''}
          </span>
        </div>

        {topTags.length > 0 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-1 pt-3 pb-1 -mx-1" aria-label="Filtrer par hashtag">
            <button
              onClick={() => setTag(null)}
              aria-pressed={tag === null}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition active:scale-95 ${
                tag === null
                  ? 'bg-green-700 text-white shadow-sm shadow-green-700/25'
                  : 'bg-white text-neutral-600 ring-1 ring-green-950/10 hover:text-green-800 hover:ring-green-600/30'
              }`}
            >
              Tous
              <span className="font-mono text-[10px] opacity-75">{posts?.length ?? 0}</span>
            </button>
            {topTags.map(([t, c]) => (
              <button
                key={t}
                onClick={() => setTag(tag === t ? null : t)}
                aria-pressed={tag === t}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition active:scale-95 ${
                  tag === t
                    ? 'bg-green-700 text-white shadow-sm shadow-green-700/25'
                    : 'bg-white text-neutral-600 ring-1 ring-green-950/10 hover:text-green-800 hover:ring-green-600/30'
                }`}
              >
                <FaHashtag size={10} aria-hidden />
                {t.slice(1)}
                <span className="font-mono text-[10px] opacity-75">{c}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <p className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-sm">
          Impossible de charger le fil pour le moment. ({error})
        </p>
      )}

      {visible === null && !error && (
        <div className="space-y-4" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-white rounded-[1.4rem] ring-1 ring-green-950/[0.06] h-64 animate-pulse" />
          ))}
        </div>
      )}

      {visible !== null && visible.length === 0 && (
        <div className="bg-white rounded-[1.4rem] ring-1 ring-green-950/[0.06] px-4 py-10 text-center">
          <FaLeaf size={38} className="mx-auto mb-3 text-green-600" aria-hidden />
          <p className="font-display font-bold tracking-tight">
            {tag ? `Aucune publication avec ${tag}` : 'Aucune publication pour le moment'}
          </p>
          <p className="text-sm text-neutral-500 mt-1">
            {tag ? 'Essaie un autre hashtag ou réinitialise le filtre.' : 'Le fil se remplira dès les premières publications.'}
          </p>
          {tag ? (
            <button
              onClick={() => setTag(null)}
              className="mt-4 bg-green-700 text-white font-display font-bold rounded-full px-5 py-2 text-sm active:scale-95 transition"
            >
              Tout afficher
            </button>
          ) : (
            <Link
              to="/new"
              className="inline-block mt-4 bg-green-700 text-white font-display font-bold rounded-full px-5 py-2 text-sm active:scale-95 transition"
            >
              Publier la première action
            </Link>
          )}
        </div>
      )}

      <div className="space-y-4">
        {visible?.map((post) => <PostCard key={post.id} post={post} />)}
      </div>
    </main>
  );
}
