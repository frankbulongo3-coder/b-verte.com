import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../components/Avatar';
import FlaticonIcon from '../components/FlaticonIcon';
import { useAuth } from '../context/AuthContext';
import { localeOf, useLang } from '../lib/i18n';
import { adminDeletePost, adminSetPostHidden, adminSetProfileFlag, fetchAdminData, type AdminData } from '../lib/api';
import type { Post, Profile } from '../lib/types';

type Tab = 'posts' | 'members';

function CreditLine() {
  const { t } = useLang();
  return (
    <p className="bv-admin-credit">
      {t.admin.iconsPrefix}
      <a href="/flaticon-credits.html" target="_blank" rel="noreferrer">Flaticon</a>
      {' · '}Freepik · Pixel perfect · KP Arts · RIkas Dzihab · Smartline · Royyan Wijaya · Corner Pixel · gajah mada
    </p>
  );
}

function Gate({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <main className="bv-admin min-h-screen">
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="bv-admin-hero px-6 py-10 text-center">
          <span className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-[44%_56%_50%_50%_/_52%_44%_56%_48%] bg-[#e4ecd9]">
            <FlaticonIcon name="shield" size={50} className="rotate-2" />
          </span>
          <h1 className="bv-admin-title text-[2rem]">{title}</h1>
          <p className="bv-admin-italic mt-3 text-[15px] leading-relaxed">{text}</p>
          {children}
          <div className="mt-6">
            <CreditLine />
          </div>
        </div>
      </div>
    </main>
  );
}

export default function AdminPage() {
  const { t, lang } = useLang();
  const { user, configured, isAdmin, adminReady, loading } = useAuth();
  const locale = localeOf(lang);

  const [data, setData] = useState<AdminData | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [migration, setMigration] = useState(false);
  const [tab, setTab] = useState<Tab>('posts');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  const allowed = !configured || (Boolean(user) && adminReady && isAdmin);

  useEffect(() => {
    if (!allowed) return;
    let alive = true;
    setLoadingData(true);
    setError(null);
    setMigration(false);
    fetchAdminData()
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((e: any) => {
        if (!alive) return;
        const msg = String(e?.message || e || '');
        const missingColumn = /column .*does not exist|schema cache|is_admin|hidden/i.test(msg)
          && /column|schema cache|does not exist/i.test(msg);
        if (missingColumn) {
          setMigration(true);
          setError(null);
        } else {
          setError(msg || t.admin.loadError);
        }
        setData(null);
      })
      .finally(() => {
        if (alive) setLoadingData(false);
      });
    return () => {
      alive = false;
    };
  }, [allowed, reload, configured, user?.id, adminReady, isAdmin]);

  const stats = useMemo(() => {
    const posts = data?.posts ?? [];
    return {
      posts: posts.length,
      hidden: posts.filter((p) => p.hidden).length,
      members: data?.profiles.length ?? 0,
      likes: posts.reduce((sum, p) => sum + p.like_count, 0),
    };
  }, [data]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data?.posts ?? [];
    return (data?.posts ?? []).filter(
      (p) => p.body.toLowerCase().includes(q) || p.author?.display_name?.toLowerCase().includes(q),
    );
  }, [data, query]);

  const filteredProfiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data?.profiles ?? [];
    return (data?.profiles ?? []).filter(
      (p) =>
        p.display_name.toLowerCase().includes(q) ||
        (p.username || '').toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q),
    );
  }, [data, query]);

  const act = async (id: string, fn: () => Promise<void>, apply: () => void) => {
    setBusy(id);
    setActionError(null);
    try {
      await fn();
      apply();
    } catch (e: any) {
      setActionError(`${t.admin.actionError}${e?.message || ''}`);
    } finally {
      setBusy(null);
    }
  };

  const removePost = (post: Post) => {
    if (!window.confirm(t.admin.confirmDelete)) return;
    void act(
      `delete-${post.id}`,
      () => adminDeletePost(post.id),
      () => setData((d) => (d ? { ...d, posts: d.posts.filter((p) => p.id !== post.id) } : d)),
    );
  };

  const toggleHidden = (post: Post) => {
    void act(
      `hide-${post.id}`,
      () => adminSetPostHidden(post.id, !post.hidden),
      () =>
        setData((d) =>
          d
            ? { ...d, posts: d.posts.map((p) => (p.id === post.id ? { ...p, hidden: !p.hidden } : p)) }
            : d,
        ),
    );
  };

  const toggleVerified = (profile: Profile) => {
    void act(
      `verify-${profile.id}`,
      () => adminSetProfileFlag(profile.id, 'verified', !profile.verified),
      () =>
        setData((d) =>
          d
            ? { ...d, profiles: d.profiles.map((p) => (p.id === profile.id ? { ...p, verified: !p.verified } : p)) }
            : d,
        ),
    );
  };

  const toggleAdmin = (profile: Profile) => {
    if (profile.id === user?.id) return;
    if (profile.is_admin && !window.confirm(t.admin.confirmDemote)) return;
    void act(
      `admin-${profile.id}`,
      () => adminSetProfileFlag(profile.id, 'is_admin', !profile.is_admin),
      () =>
        setData((d) =>
          d
            ? { ...d, profiles: d.profiles.map((p) => (p.id === profile.id ? { ...p, is_admin: !p.is_admin } : p)) }
            : d,
        ),
    );
  };

  // ----- access gates -----
  if (configured && loading) return <Gate title={t.admin.title} text="…" />;
  if (configured && !user) {
    return (
      <Gate title={t.admin.signInTitle} text={t.admin.signInText}>
        <Link
          to="/auth?from=/admin"
          className="mt-5 inline-flex items-center justify-center rounded-[14px_18px_16px_20px] bg-[#1f5e3d] px-6 py-2.5 font-display text-sm font-bold text-white shadow-[4px_5px_0_rgba(31,94,61,0.18)] transition hover:-translate-y-0.5 hover:bg-[#174a30] active:translate-y-0"
        >
          {t.admin.signInAction}
        </Link>
      </Gate>
    );
  }
  if (configured && !adminReady) return <Gate title={t.admin.title} text="…" />;
  if (configured && !isAdmin) return <Gate title={t.admin.deniedTitle} text={t.admin.deniedText} />;

  const StatCard = ({
    tone,
    icon,
    label,
    value,
    tint,
  }: {
    tone: string;
    icon: string;
    label: string;
    value: number;
    tint?: string;
  }) => (
    <div className={`bv-admin-stat flex items-center gap-3.5 px-4 py-3.5 ${tone}`}>
      <span className="bv-admin-stat-icon">
        <FlaticonIcon name={icon} size={30} tint={tint} />
      </span>
      <span className="min-w-0">
        <span className="bv-admin-stat-label block truncate">{label}</span>
        <span className="bv-admin-stat-value block">{value.toLocaleString(locale)}</span>
      </span>
    </div>
  );

  return (
    <main className="bv-admin min-h-screen pb-28">
      <div className="mx-auto max-w-xl space-y-5 px-4 pt-5 sm:px-6 lg:max-w-5xl">
        <header className="flex items-center justify-between">
          <Link
            to="/feed"
            className="bv-admin-kicker inline-flex items-center gap-2 transition hover:text-[#1f5e3d]"
          >
            <span className="bv-admin-serif text-[18px] leading-none">←</span> {t.common.back}
          </Link>
          <span className="bv-admin-kicker">BVERTE · RDC</span>
        </header>

        <section className="bv-admin-hero relative overflow-hidden px-5 py-7 sm:px-8 sm:py-9">
          <div aria-hidden className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-[45%_55%_42%_58%_/_52%_46%_54%_48%] bg-[#dbe8d1]/70 blur-2xl" />
          <div aria-hidden className="pointer-events-none absolute -left-10 bottom-[-4rem] h-40 w-40 rounded-[55%_45%_50%_50%_/_48%_55%_45%_52%] bg-[#f0d58f]/50 blur-2xl" />
          <div className="relative max-w-[34rem]">
            <p className="bv-admin-kicker flex items-center gap-2">
              <FlaticonIcon name="shield" size={18} /> {t.admin.kicker}
            </p>
            <h1 className="bv-admin-title mt-2.5">{t.admin.title}</h1>
            <svg aria-hidden viewBox="0 0 220 12" className="mt-1.5 h-3 w-44 text-[#d79a3f]" fill="none">
              <path d="M2 8c18-7 34 6 52 0s36-7 54 0 36 6 54 0 30-6 56 1" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <p className="bv-admin-italic mt-4 max-w-[27rem] text-[16px] leading-relaxed">{t.admin.subtitle}</p>
          </div>
          <div aria-hidden className="pointer-events-none absolute right-6 top-1/2 hidden -translate-y-1/2 sm:block">
            <span className="bv-admin-hero-blob absolute -inset-5 bg-[#e4ecd9]" />
            <FlaticonIcon name="shield" size={96} className="relative rotate-3 drop-shadow-[0_10px_10px_rgba(47,60,28,0.18)]" />
          </div>
        </section>

        {!configured && (
          <div className="bv-admin-note flex items-start gap-3 px-4 py-3">
            <FlaticonIcon name="warning" size={22} className="mt-0.5 shrink-0" />
            <p className="bv-admin-serif text-[14px] leading-snug">{t.admin.demoNotice}</p>
          </div>
        )}
        {migration && (
          <div className="bv-admin-note flex items-start gap-3 px-4 py-3">
            <FlaticonIcon name="warning" size={22} className="mt-0.5 shrink-0" />
            <p className="bv-admin-serif text-[14px] leading-snug">{t.admin.migrationNotice}</p>
          </div>
        )}

        {error && (
          <div className="bv-admin-note bv-admin-note-error flex items-start gap-3 px-4 py-3">
            <FlaticonIcon name="warning" size={22} className="mt-0.5 shrink-0" />
            <p className="min-w-0 flex-1 text-[13px] leading-snug">{error}</p>
            <button
              type="button"
              onClick={() => setReload((n) => n + 1)}
              className="bv-admin-action shrink-0 text-[12px]"
            >
              <FlaticonIcon name="retry" size={14} tint="currentColor" /> {t.admin.retry}
            </button>
          </div>
        )}

        {loadingData && !data && !error && !migration && (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bv-admin-paper h-28 animate-pulse" />
            ))}
          </div>
        )}

        {data && (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="bv-admin-serif text-[1.25rem] font-bold tracking-tight text-[#2c3b29]">{t.admin.overview}</h2>
              <span className="bv-admin-kicker">BVERTE</span>
            </div>

            <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <StatCard tone="bv-admin-tone-a" icon="posts" label={t.admin.statPosts} value={stats.posts} tint="#2f5133" />
              <StatCard tone="bv-admin-tone-b" icon="members" label={t.admin.statMembers} value={stats.members} tint="#2f5133" />
              <StatCard tone="bv-admin-tone-c" icon="heart" label={t.admin.statLikes} value={stats.likes} />
              <StatCard tone="bv-admin-tone-d" icon="hidden" label={t.admin.statHidden} value={stats.hidden} tint="#8b4d2d" />
            </section>

            <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-end">
              <div className="flex items-end gap-6" role="tablist" aria-label={t.admin.title}>
                {(['posts', 'members'] as Tab[]).map((value) => (
                  <button
                    key={value}
                    role="tab"
                    aria-selected={tab === value}
                    onClick={() => { setTab(value); setQuery(''); }}
                    className={`bv-admin-tab ${tab === value ? 'is-active' : ''}`}
                  >
                    {value === 'posts' ? t.admin.tabPosts : t.admin.tabMembers}
                    <sup>{value === 'posts' ? stats.posts : stats.members}</sup>
                  </button>
                ))}
              </div>
              <label className="relative w-full sm:ml-auto sm:w-64">
                <FlaticonIcon
                  name="search"
                  size={15}
                  tint="#8a7a5e"
                  className="absolute left-0 top-1/2 -translate-y-1/2"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={tab === 'posts' ? t.admin.searchPosts : t.admin.searchMembers}
                  aria-label={tab === 'posts' ? t.admin.searchPosts : t.admin.searchMembers}
                  className="bv-admin-search"
                />
              </label>
            </div>

            {actionError && (
              <p className="bv-admin-note bv-admin-note-error px-4 py-2.5 text-[13px]">{actionError}</p>
            )}

            {tab === 'posts' && (
              <div className="space-y-3.5">
                {filteredPosts.length === 0 && (
                  <p className="bv-admin-paper bv-admin-serif px-4 py-8 text-center text-[15px] text-[#7c6a52]">
                    {t.admin.noPosts}
                  </p>
                )}
                {filteredPosts.map((post) => (
                  <article key={post.id} className="bv-admin-paper">
                    <div className="flex items-start gap-3">
                      <Avatar profile={post.author} size={40} showVerified={false} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <h3 className="bv-admin-serif text-[1.05rem] font-bold leading-tight text-[#2c2418]">
                            {post.author?.display_name}
                          </h3>
                          {post.author?.verified && (
                            <span className="bv-admin-stamp text-[#1f5e3d]">
                              <FlaticonIcon name="verify" size={13} /> {t.admin.verifiedBadge}
                            </span>
                          )}
                          {post.hidden && (
                            <span className="bv-admin-stamp text-[#b4532a]">
                              <FlaticonIcon name="hidden" size={12} tint="currentColor" /> {t.admin.hidden}
                            </span>
                          )}
                        </div>
                        <p className="bv-admin-kicker mt-1 flex items-center gap-2 text-[9px] tracking-[0.12em]">
                          {new Date(post.created_at).toLocaleDateString(locale, {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                          <FlaticonIcon name="heart" size={12} />
                          {post.like_count}
                        </p>
                        <p className="bv-admin-post-body">{post.body}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-5 border-t border-dashed border-[#decfb4] pt-3">
                      <button
                        type="button"
                        onClick={() => toggleHidden(post)}
                        disabled={busy !== null}
                        className="bv-admin-action disabled:opacity-40"
                      >
                        <FlaticonIcon name="hidden" size={15} tint="currentColor" />
                        {post.hidden ? t.admin.unhide : t.admin.hide}
                      </button>
                      <button
                        type="button"
                        onClick={() => removePost(post)}
                        disabled={busy !== null}
                        className="bv-admin-action is-danger disabled:opacity-40"
                      >
                        <FlaticonIcon name="trash" size={15} tint="currentColor" />
                        {t.admin.delete}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {tab === 'members' && (
              <div className="space-y-3.5">
                {filteredProfiles.length === 0 && (
                  <p className="bv-admin-paper bv-admin-serif px-4 py-8 text-center text-[15px] text-[#7c6a52]">
                    {t.admin.noMembers}
                  </p>
                )}
                {filteredProfiles.map((profile) => (
                  <article key={profile.id} className="bv-admin-paper flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar profile={profile} size={46} showVerified={false} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <h3 className="bv-admin-serif truncate text-[1.1rem] font-bold leading-tight">
                            {profile.display_name}
                          </h3>
                          {profile.verified && (
                            <span className="bv-admin-stamp text-[#1f5e3d]">
                              <FlaticonIcon name="verify" size={13} /> {t.admin.verifiedBadge}
                            </span>
                          )}
                          {profile.is_admin && (
                            <span className="bv-admin-stamp text-[#8a5a1f]">
                              <FlaticonIcon name="crown" size={13} /> {t.admin.adminBadge}
                            </span>
                          )}
                        </div>
                        <p className="bv-admin-italic mt-0.5 truncate text-[12.5px]">
                          {profile.username ? `@${profile.username}` : profile.id.slice(0, 8)}
                          {' · '}
                          {t.admin.memberSince}{' '}
                          {new Date(profile.created_at).toLocaleDateString(locale, { month: 'short', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:justify-end">
                      <button
                        type="button"
                        onClick={() => toggleVerified(profile)}
                        disabled={busy !== null}
                        className="bv-admin-action disabled:opacity-40"
                      >
                        <FlaticonIcon name="verify" size={15} />
                        {profile.verified ? t.admin.unverify : t.admin.verify}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleAdmin(profile)}
                        disabled={busy !== null || profile.id === user?.id}
                        className={`bv-admin-action disabled:opacity-40 ${profile.is_admin ? 'is-danger' : ''}`}
                      >
                        <FlaticonIcon name="crown" size={15} />
                        {profile.is_admin ? t.admin.removeAdmin : t.admin.makeAdmin}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        <footer className="pt-1 text-center">
          <CreditLine />
        </footer>
      </div>
    </main>
  );
}
