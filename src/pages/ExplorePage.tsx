import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PiArrowRight, PiHash, PiMagnifyingGlass, PiUsers } from 'react-icons/pi';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import { fetchFeed, fetchProfiles } from '../lib/api';
import { communities, projects } from '../lib/showcase';
import type { Post, Profile } from '../lib/types';
import { useLang, catLabel } from '../lib/i18n';

const TABS = ['Tout', 'Personnes', 'Communautés', 'Publications', 'Projets', 'Hashtags'] as const;

export default function ExplorePage() {
  const { t, lang } = useLang();
  const tabLabel = (x: string) => ({ Tout: t.cats.all, Personnes: t.explore.tabPeople, Communautés: t.nav.communities, Publications: t.explore.tabPosts, Projets: t.projects.tabProjects, Hashtags: t.explore.tabHashtags } as Record<string, string>)[x] ?? x;
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<(typeof TABS)[number]>('Tout');
  const [people, setPeople] = useState<Profile[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    Promise.all([fetchProfiles().catch(() => [] as Profile[]), fetchFeed(null).catch(() => [] as Post[])])
      .then(([p, f]) => {
        if (!alive) return;
        setPeople(p);
        setPosts(f);
        setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const q = query.trim().toLowerCase();
  const match = (s: string) => !q || s.toLowerCase().includes(q);

  const foundPeople = people.filter((p) => match(p.display_name) || match(p.bio || ''));
  const foundPosts = posts.filter((p) => match(p.body) || match(p.author.display_name));
  const foundCommunities = communities.filter((c) => match(c.name) || match(c.description) || match(c.category));
  const foundProjects = projects.filter((p) => match(p.title) || match(p.description) || match(p.category));

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of posts) {
      for (const m of p.body.toLowerCase().match(/#[\p{L}\p{N}_]+/gu) ?? []) counts.set(m, (counts.get(m) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [posts]);

  const showPeople = tab === 'Tout' || tab === 'Personnes';
  const showCommunities = tab === 'Tout' || tab === 'Communautés';
  const showPosts = tab === 'Tout' || tab === 'Publications';
  const showProjects = tab === 'Tout' || tab === 'Projets';
  const showTags = tab === 'Tout' || tab === 'Hashtags';

  return (
    <main className="max-w-xl lg:max-w-5xl mx-auto px-3 sm:px-4 py-4 pb-28 space-y-5">
      <div>
        <h1 className="font-display font-extrabold tracking-tight text-[1.6rem] text-brand-950">{t.explore.title}</h1>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted mt-1">
          {t.explore.subtitle}
        </p>
      </div>

      <label className="flex items-center gap-2.5 bg-white ring-1 ring-line rounded-full px-4 py-3 shadow-[0_1px_2px_rgba(23,37,29,0.05)] focus-within:ring-brand-600/40">
        <PiMagnifyingGlass size={15} className="text-muted shrink-0" aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.explore.searchPlaceholder}
          className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-muted min-w-0"
          aria-label={t.common.search}
        />
      </label>

      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1" role="tablist" aria-label={t.explore.filtersAria}>
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-display font-bold transition active:scale-95 ${
              tab === t ? 'bg-brand-700 text-white shadow-sm shadow-brand-700/25' : 'bg-white text-neutral-600 ring-1 ring-line hover:text-brand-800'
            }`}
          >
            {tabLabel(t)}
          </button>
        ))}
      </div>

      {loading && <div className="bg-white rounded-[1.4rem] ring-1 ring-line h-40 animate-pulse" aria-busy="true" />}

      {!loading && showTags && topTags.length > 0 && (
        <section>
          <h2 className="font-display font-bold tracking-tight text-[15px] flex items-center gap-2 px-1">
            <PiHash size={13} className="text-brand-600" aria-hidden /> {t.feed.trends}
          </h2>
          <div className="flex flex-wrap gap-2 mt-3">
            {topTags.filter(([t]) => match(t)).map(([t, c]) => (
              <button
                key={t}
                onClick={() => setQuery(t)}
                className="inline-flex items-center gap-1.5 bg-white ring-1 ring-line rounded-full px-3.5 py-1.5 text-[13px] font-semibold hover:ring-brand-600/30 hover:text-brand-800 transition active:scale-95"
              >
                <PiHash size={10} className="text-brand-600" aria-hidden />
                {t.slice(1)}
                <span className="font-mono text-[10px] text-muted">{c}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {!loading && showPeople && foundPeople.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between px-1">
            <h2 className="font-display font-bold tracking-tight text-[15px]">{t.explore.recommendedPeople}</h2>
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted">{foundPeople.length}</span>
          </div>
          <ul className="mt-3 space-y-2">
            {foundPeople.slice(0, 6).map((p) => (
              <li key={p.id}>
                <Link to={`/profile/${p.id}`} className="flex items-center gap-3 bg-white rounded-2xl ring-1 ring-line px-4 py-3 hover:ring-brand-600/25 transition">
                  <Avatar profile={p} size={46} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display font-bold text-[15px] truncate">{p.display_name}</span>
                    <span className="block text-[13px] text-muted truncate">{p.bio || t.explore.memberBVERTE}</span>
                  </span>
                  <PiArrowRight size={12} className="text-muted shrink-0" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!loading && showCommunities && foundCommunities.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between px-1">
            <h2 className="font-display font-bold tracking-tight text-[15px] flex items-center gap-2">
              <PiUsers size={13} className="text-brand-600" aria-hidden /> {t.explore.featuredCommunities}
            </h2>
            <Link to="/communities" className="text-[13px] font-bold text-brand-700 hover:underline">{t.explore.seeAll}</Link>
          </div>
          <div className="mt-3 space-y-2">
            {foundCommunities.slice(0, 4).map((c) => (
              <Link key={c.id} to={`/community/${c.id}`} className="flex items-center gap-3 bg-white rounded-2xl ring-1 ring-line px-3.5 py-2.5 hover:ring-brand-600/25 transition group">
                <img src={c.cover} alt="" className="w-12 h-12 rounded-xl object-cover bg-brand-50 shrink-0" loading="lazy" />
                <span className="min-w-0 flex-1 truncate text-[14px] leading-snug">
                  <strong className="font-display font-bold tracking-tight group-hover:text-brand-800">{c.name}</strong>{' '}
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">· {c.members} {t.feed.members} · {catLabel(c.category, lang)}</span>
                </span>
                <PiArrowRight size={12} className="text-muted shrink-0" aria-hidden />
              </Link>
            ))}
          </div>
        </section>
      )}

      {!loading && showProjects && foundProjects.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between px-1">
            <h2 className="font-display font-bold tracking-tight text-[15px]">{t.explore.projectsToDiscover}</h2>
            <Link to="/projects" className="text-[13px] font-bold text-brand-700 hover:underline">{t.explore.seeAll}</Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 mt-3">
            {foundProjects.slice(0, 4).map((p) => (
              <Link key={p.id} to="/projects" className="bg-white rounded-[1.2rem] ring-1 ring-line overflow-hidden hover:ring-brand-600/25 transition group">
                <img src={p.image} alt="" className="h-24 w-full object-cover" loading="lazy" />
                <div className="px-4 py-3">
                  <p className="font-display font-bold tracking-tight truncate group-hover:text-brand-800">{p.title}</p>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted mt-0.5">{p.location} · {p.progress}%</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {!loading && showPosts && (
        <section className="space-y-4">
          <h2 className="font-display font-bold tracking-tight text-[15px] px-1">{t.explore.postsTitle} {q && t.explore.postsFor.replace('{q}', query)}</h2>
          {foundPosts.length === 0 ? (
            <p className="bg-white rounded-[1.4rem] ring-1 ring-line px-4 py-8 text-center text-sm text-muted">
              {t.explore.noPostsFound}
            </p>
          ) : (
            foundPosts.slice(0, 5).map((post) => <PostCard key={post.id} post={post} />)
          )}
        </section>
      )}
    </main>
  );
}
