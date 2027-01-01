import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar';
import FlaticonIcon from '../components/FlaticonIcon';
import { useAuth } from '../context/AuthContext';
import { localeOf, useLang } from '../lib/i18n';
import {
  adminDeleteAlert, adminDeletePost, adminPushAlert, adminSetPostHidden, adminSetProfileBanned,
  adminSetProfileFlag, adminSetReportStatus, fetchAdminData, type AdminData, type AlertInput,
} from '../lib/api';
import { supabase } from '../lib/supabase';
import type { AuditEntry, Post, Profile, Report } from '../lib/types';
import type { AlertItem } from '../lib/showcase';

type Tab = 'posts' | 'members' | 'reports' | 'alerts' | 'security';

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
  const navigate = useNavigate();

  const [data, setData] = useState<AdminData | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [migration, setMigration] = useState(false);
  const [tab, setTab] = useState<Tab>('posts');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [banTarget, setBanTarget] = useState<Profile | null>(null);
  const [banReason, setBanReason] = useState('');
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertDescription, setAlertDescription] = useState('');
  const [alertCategory, setAlertCategory] = useState('Climat');
  const [alertPriority, setAlertPriority] = useState<AlertInput['priority']>('Info');
  const [alertVerified, setAlertVerified] = useState(true);
  const [alertSource, setAlertSource] = useState('Équipe BVERTE');
  const [alertLocation, setAlertLocation] = useState('Partout');
  const [alertAction, setAlertAction] = useState('');
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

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
        const missingSchema = /column .*does not exist|schema cache|relation .*does not exist/i.test(msg);
        if (missingSchema) {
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
    const reports = data?.reports ?? [];
    return {
      posts: posts.length,
      hidden: posts.filter((p) => p.hidden).length,
      members: data?.profiles.length ?? 0,
      likes: posts.reduce((sum, p) => sum + p.like_count, 0),
      openReports: reports.filter((r) => r.status === 'open').length,
      banned: data?.profiles.filter((p) => p.banned).length ?? 0,
      admins: data?.profiles.filter((p) => p.is_admin).length ?? 0,
      alerts: data?.alerts.length ?? 0,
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

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    const reports = data?.reports ?? [];
    if (!q) return reports;
    return reports.filter((report) => {
      const post = data?.posts.find((item) => item.id === report.post_id);
      const reporter = data?.profiles.find((item) => item.id === report.reporter_id);
      return (
        report.reason.toLowerCase().includes(q) ||
        (post?.body || '').toLowerCase().includes(q) ||
        (post?.author?.display_name || '').toLowerCase().includes(q) ||
        (reporter?.display_name || '').toLowerCase().includes(q)
      );
    });
  }, [data, query]);

  const adminAccounts = useMemo(() => (data?.profiles ?? []).filter((p) => p.is_admin), [data]);
  const bannedAccounts = useMemo(() => (data?.profiles ?? []).filter((p) => p.banned), [data]);

  const postForReport = (report: Report) => data?.posts.find((item) => item.id === report.post_id);
  const reportReporter = (report: Report) => data?.profiles.find((item) => item.id === report.reporter_id);
  const profileLabel = (id: string | null) => data?.profiles.find((item) => item.id === id)?.display_name || t.common.guestName;

  const pushAudit = (action: string, targetType: string, targetId: string) => {
    setData((d) =>
      d
        ? {
            ...d,
            audit: [
              {
                id: Date.now() + Math.random(),
                actor_id: user?.id ?? 'demo-admin',
                action,
                target_type: targetType,
                target_id: targetId,
                details: {},
                created_at: new Date().toISOString(),
              },
              ...d.audit,
            ].slice(0, 200),
          }
        : d,
    );
  };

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
      () => {
        setData((d) =>
          d
            ? {
                ...d,
                posts: d.posts.filter((p) => p.id !== post.id),
                reports: d.reports.filter((r) => r.post_id !== post.id),
              }
            : d,
        );
        pushAudit('delete_post', 'post', post.id);
      },
    );
  };

  const toggleHidden = (post: Post) => {
    const nextHidden = !post.hidden;
    void act(
      `hide-${post.id}`,
      () => adminSetPostHidden(post.id, nextHidden),
      () => {
        setData((d) =>
          d
            ? { ...d, posts: d.posts.map((p) => (p.id === post.id ? { ...p, hidden: nextHidden } : p)) }
            : d,
        );
        pushAudit(nextHidden ? 'hide_post' : 'unhide_post', 'post', post.id);
      },
    );
  };

  const toggleVerified = (profile: Profile) => {
    void act(
      `verify-${profile.id}`,
      () => adminSetProfileFlag(profile.id, 'verified', !profile.verified),
      () => {
        setData((d) =>
          d
            ? { ...d, profiles: d.profiles.map((p) => (p.id === profile.id ? { ...p, verified: !p.verified } : p)) }
            : d,
        );
        pushAudit(profile.verified ? 'unverify_user' : 'verify_user', 'profile', profile.id);
      },
    );
  };

  const toggleAdmin = (profile: Profile) => {
    if (profile.id === user?.id) return;
    if (profile.is_admin && !window.confirm(t.admin.confirmDemote)) return;
    void act(
      `admin-${profile.id}`,
      () => adminSetProfileFlag(profile.id, 'is_admin', !profile.is_admin),
      () => {
        setData((d) =>
          d
            ? { ...d, profiles: d.profiles.map((p) => (p.id === profile.id ? { ...p, is_admin: !p.is_admin } : p)) }
            : d,
        );
        pushAudit(profile.is_admin ? 'demote_admin' : 'promote_admin', 'profile', profile.id);
      },
    );
  };

  const resolveReport = (report: Report, status: 'resolved' | 'dismissed') => {
    void act(
      `report-${report.id}`,
      () => adminSetReportStatus(report.id, status),
      () => {
        setData((d) =>
          d
            ? {
                ...d,
                reports: d.reports.map((r) =>
                  r.id === report.id
                    ? { ...r, status, resolved_at: new Date().toISOString(), resolved_by: user?.id ?? null }
                    : r,
                ),
              }
            : d,
        );
        pushAudit(status === 'resolved' ? 'resolve_report' : 'dismiss_report', 'report', report.id);
      },
    );
  };

  const openBan = (profile: Profile) => {
    if (profile.id === user?.id || profile.is_admin) {
      setActionError(t.admin.cannotBanAdmin);
      return;
    }
    setBanReason('');
    setBanTarget(profile);
  };

  const confirmBan = () => {
    if (!banTarget) return;
    if (!banReason.trim()) {
      setActionError(t.admin.banReasonRequired);
      return;
    }
    const target = banTarget;
    const reason = banReason.trim();
    void act(
      `ban-${target.id}`,
      () => adminSetProfileBanned(target.id, true, reason),
      () => {
        setData((d) =>
          d
            ? {
                ...d,
                profiles: d.profiles.map((p) =>
                  p.id === target.id ? { ...p, banned: true, banned_reason: reason } : p,
                ),
              }
            : d,
        );
        pushAudit('ban_user', 'profile', target.id);
        setBanTarget(null);
        setBanReason('');
      },
    );
  };

  const unbanMember = (profile: Profile) => {
    void act(
      `unban-${profile.id}`,
      () => adminSetProfileBanned(profile.id, false, ''),
      () => {
        setData((d) =>
          d
            ? {
                ...d,
                profiles: d.profiles.map((p) =>
                  p.id === profile.id ? { ...p, banned: false, banned_reason: '' } : p,
                ),
              }
            : d,
        );
        pushAudit('unban_user', 'profile', profile.id);
      },
    );
  };

  const signOutEverywhere = async () => {
    if (!window.confirm(t.admin.signOutAllConfirm)) return;
    if (!supabase) return;
    setBusy('signout-all');
    setActionError(null);
    try {
      const { error } = await supabase.auth.signOut({ scope: 'global' });
      if (error) throw error;
      setSessionMessage(t.admin.signOutAllDone);
      navigate('/feed', { replace: true });
    } catch (e: any) {
      setActionError(`${t.admin.actionError}${e?.message || ''}`);
    } finally {
      setBusy(null);
    }
  };

  const submitAlert = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);
    setAlertMessage(null);
    if (!alertTitle.trim() || !alertDescription.trim()) {
      setActionError(t.admin.alertFormRequired);
      return;
    }
    const payload: AlertInput = {
      title: alertTitle.trim(),
      description: alertDescription.trim(),
      category: alertCategory,
      priority: alertPriority,
      verified: alertVerified,
      source: alertSource.trim() || 'Équipe BVERTE',
      location: alertLocation.trim() || 'Partout',
      action: alertAction.trim(),
    };
    setBusy('alert');
    void (async () => {
      try {
        const created = await adminPushAlert(payload);
        setData((d) => (d ? { ...d, alerts: [created, ...d.alerts] } : d));
        pushAudit('push_alert', 'alert', created.id);
        setAlertTitle('');
        setAlertDescription('');
        setAlertAction('');
        setAlertMessage(t.admin.alertPublished);
      } catch (e: any) {
        setActionError(`${t.admin.actionError}${e?.message || ''}`);
      } finally {
        setBusy(null);
      }
    })();
  };

  const removeAlert = (alert: AlertItem) => {
    if (!window.confirm(t.admin.confirmDeleteAlert)) return;
    void act(
      `delete-alert-${alert.id}`,
      () => adminDeleteAlert(alert.id),
      () => {
        setData((d) => (d ? { ...d, alerts: d.alerts.filter((item) => item.id !== alert.id) } : d));
        pushAudit('delete_alert', 'alert', alert.id);
      },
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

  const searchPlaceholder =
    tab === 'posts' ? t.admin.searchPosts : tab === 'members' ? t.admin.searchMembers : t.admin.searchReports;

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

            <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              <StatCard tone="bv-admin-tone-a" icon="posts" label={t.admin.statPosts} value={stats.posts} tint="#2f5133" />
              <StatCard tone="bv-admin-tone-b" icon="members" label={t.admin.statMembers} value={stats.members} tint="#2f5133" />
              <StatCard tone="bv-admin-tone-c" icon="heart" label={t.admin.statLikes} value={stats.likes} />
              <StatCard tone="bv-admin-tone-d" icon="hidden" label={t.admin.statHidden} value={stats.hidden} tint="#8b4d2d" />
              <StatCard tone="bv-admin-tone-e" icon="warning" label={t.admin.statReports} value={stats.openReports} />
              <StatCard tone="bv-admin-tone-f" icon="shield" label={t.admin.statBanned} value={stats.banned} />
            </section>

            <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-end">
              <div className="flex flex-wrap items-end gap-x-6 gap-y-2" role="tablist" aria-label={t.admin.title}>
                {(['posts', 'members', 'reports', 'alerts', 'security'] as Tab[]).map((value) => {
                  const label = value === 'posts'
                    ? t.admin.tabPosts
                    : value === 'members'
                      ? t.admin.tabMembers
                      : value === 'reports'
                        ? t.admin.tabReports
                        : value === 'alerts'
                          ? t.admin.tabAlerts
                          : t.admin.tabSecurity;
                  const count = value === 'posts'
                    ? stats.posts
                    : value === 'members'
                      ? stats.members
                      : value === 'reports'
                        ? stats.openReports
                        : value === 'alerts'
                          ? stats.alerts
                          : stats.admins;
                  return (
                    <button
                      key={value}
                      role="tab"
                      aria-selected={tab === value}
                      onClick={() => { setTab(value); setQuery(''); }}
                      className={`bv-admin-tab ${tab === value ? 'is-active' : ''}`}
                    >
                      {label}
                      <sup>{count}</sup>
                    </button>
                  );
                })}
              </div>
              {tab !== 'security' && tab !== 'alerts' && (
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
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="bv-admin-search"
                  />
                </label>
              )}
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
                          {profile.banned && (
                            <span className="bv-admin-stamp text-[#b4532a]">
                              <FlaticonIcon name="hidden" size={12} tint="currentColor" /> {t.admin.bannedBadge}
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
                      {profile.banned ? (
                        <button
                          type="button"
                          onClick={() => unbanMember(profile)}
                          disabled={busy !== null}
                          className="bv-admin-action disabled:opacity-40"
                        >
                          <FlaticonIcon name="shield" size={15} />
                          {t.admin.unban}
                        </button>
                      ) : profile.id !== user?.id && !profile.is_admin ? (
                        <button
                          type="button"
                          onClick={() => openBan(profile)}
                          disabled={busy !== null}
                          className="bv-admin-action is-danger disabled:opacity-40"
                        >
                          <FlaticonIcon name="warning" size={15} />
                          {t.admin.ban}
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {tab === 'reports' && (
              <div className="space-y-3.5">
                {filteredReports.length === 0 && (
                  <p className="bv-admin-paper bv-admin-serif px-4 py-8 text-center text-[15px] text-[#7c6a52]">
                    {t.admin.noReports}
                  </p>
                )}
                {filteredReports.map((report) => {
                  const post = postForReport(report);
                  const reporter = reportReporter(report);
                  const statusLabel = report.status === 'open'
                    ? t.admin.open
                    : report.status === 'resolved'
                      ? t.admin.resolved
                      : t.admin.dismissed;
                  const statusColor = report.status === 'open'
                    ? 'text-[#8a5a1f]'
                    : report.status === 'resolved'
                      ? 'text-[#1f5e3d]'
                      : 'text-[#7c6a52]';
                  return (
                    <article key={report.id} className="bv-admin-paper">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className={`bv-admin-stamp ${statusColor}`}>
                          <FlaticonIcon
                            name={report.status === 'open' ? 'warning' : report.status === 'resolved' ? 'verify' : 'hidden'}
                            size={13}
                            tint={report.status === 'dismissed' ? 'currentColor' : undefined}
                          />
                          {statusLabel}
                        </span>
                        <span className="bv-admin-kicker">
                          {t.admin.reportedOn}{' '}
                          {new Date(report.created_at).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                        <span className="bv-admin-kicker">
                          {t.admin.reportedBy} {reporter?.display_name || t.common.guestName}
                        </span>
                      </div>
                      <p className="mt-3 bv-admin-serif text-[14px] font-semibold text-[#2c2418]">
                        {t.admin.reportReason} : {report.reason || '—'}
                      </p>
                      {post && (
                        <div className="mt-3 border-t border-dashed border-[#decfb4] pt-3">
                          <p className="bv-admin-kicker">{t.admin.reportOnPost}</p>
                          <div className="mt-1 flex items-start gap-2">
                            <Avatar profile={post.author} size={32} showVerified={false} />
                            <div className="min-w-0">
                              <p className="bv-admin-serif text-[14px] font-bold">{post.author?.display_name}</p>
                              <p className="bv-admin-post-body">{post.body}</p>
                            </div>
                          </div>
                        </div>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-dashed border-[#decfb4] pt-3">
                        {report.status === 'open' && (
                          <>
                            <button
                              type="button"
                              onClick={() => resolveReport(report, 'resolved')}
                              disabled={busy !== null}
                              className="bv-admin-action disabled:opacity-40"
                            >
                              <FlaticonIcon name="verify" size={15} /> {t.admin.resolve}
                            </button>
                            <button
                              type="button"
                              onClick={() => resolveReport(report, 'dismissed')}
                              disabled={busy !== null}
                              className="bv-admin-action disabled:opacity-40"
                            >
                              <FlaticonIcon name="hidden" size={15} tint="currentColor" /> {t.admin.dismiss}
                            </button>
                          </>
                        )}
                        {post && report.status === 'open' && (
                          <button
                            type="button"
                            onClick={() => toggleHidden(post)}
                            disabled={busy !== null}
                            className="bv-admin-action disabled:opacity-40"
                          >
                            <FlaticonIcon name="hidden" size={15} tint="currentColor" />
                            {post.hidden ? t.admin.unhide : t.admin.hide}
                          </button>
                        )}
                        {post && (
                          <button
                            type="button"
                            onClick={() => removePost(post)}
                            disabled={busy !== null}
                            className="bv-admin-action is-danger disabled:opacity-40"
                          >
                            <FlaticonIcon name="trash" size={15} tint="currentColor" /> {t.admin.delete}
                          </button>
                        )}
                        {post && (
                          <Link to={`/post/${post.id}`} className="bv-admin-action">
                            <FlaticonIcon name="post" size={15} tint="currentColor" /> {t.admin.viewPost}
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {tab === 'alerts' && (
              <div className="space-y-4">
                <section className="bv-admin-paper">
                  <h3 className="bv-admin-serif text-[1.25rem] font-bold">{t.admin.alertComposeTitle}</h3>
                  <p className="bv-admin-italic mt-1 text-[13px] leading-relaxed">{t.admin.alertComposeText}</p>
                  <form onSubmit={submitAlert} className="mt-4 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="bv-admin-kicker">{t.admin.alertTitle}</span>
                        <input
                          value={alertTitle}
                          onChange={(e) => setAlertTitle(e.target.value)}
                          required
                          maxLength={200}
                          className="bv-admin-field"
                        />
                      </label>
                      <label className="block">
                        <span className="bv-admin-kicker">{t.admin.alertCategory}</span>
                        <select
                          value={alertCategory}
                          onChange={(e) => setAlertCategory(e.target.value)}
                          className="bv-admin-field"
                        >
                          {['Climat', 'Santé', 'Énergie', 'Environnement'].map((value) => (
                            <option key={value}>{value}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label className="block">
                      <span className="bv-admin-kicker">{t.admin.alertDescription}</span>
                      <textarea
                        value={alertDescription}
                        onChange={(e) => setAlertDescription(e.target.value)}
                        required
                        rows={3}
                        maxLength={4000}
                        className="bv-admin-field"
                      />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="bv-admin-kicker">{t.admin.alertPriority}</span>
                        <select
                          value={alertPriority}
                          onChange={(e) => setAlertPriority(e.target.value as AlertInput['priority'])}
                          className="bv-admin-field"
                        >
                          <option value="Info">Info</option>
                          <option value="Moyenne">Moyenne</option>
                          <option value="Haute">Haute</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="bv-admin-kicker">{t.admin.alertLocation}</span>
                        <input
                          value={alertLocation}
                          onChange={(e) => setAlertLocation(e.target.value)}
                          maxLength={120}
                          className="bv-admin-field"
                        />
                      </label>
                    </div>
                    <label className="block">
                      <span className="bv-admin-kicker">{t.admin.alertAction}</span>
                      <input
                        value={alertAction}
                        onChange={(e) => setAlertAction(e.target.value)}
                        maxLength={1000}
                        className="bv-admin-field"
                      />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="bv-admin-kicker">{t.admin.alertSource}</span>
                        <input
                          value={alertSource}
                          onChange={(e) => setAlertSource(e.target.value)}
                          maxLength={160}
                          className="bv-admin-field"
                        />
                      </label>
                      <label className="flex items-center gap-2 self-end pb-2 text-[13px] text-[#2c2418]">
                        <input
                          type="checkbox"
                          checked={alertVerified}
                          onChange={(e) => setAlertVerified(e.target.checked)}
                          className="h-4 w-4 accent-[#1f5e3d]"
                        />
                        {t.admin.alertVerified}
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="submit"
                        disabled={busy !== null}
                        className="rounded-full bg-[#1f5e3d] px-5 py-2 font-display text-[13px] font-bold text-white shadow-sm transition hover:bg-[#174a30] disabled:opacity-50"
                      >
                        {busy === 'alert' ? '…' : t.admin.alertPublish}
                      </button>
                      {alertMessage && <span className="text-[13px] text-[#1f5e3d]">{alertMessage}</span>}
                    </div>
                  </form>
                </section>

                <section className="space-y-3">
                  <h3 className="bv-admin-serif text-[1.15rem] font-bold">{t.admin.alertHistory}</h3>
                  {data.alerts.length === 0 ? (
                    <p className="bv-admin-paper bv-admin-serif px-4 py-8 text-center text-[15px] text-[#7c6a52]">
                      {t.admin.noAlerts}
                    </p>
                  ) : (
                    data.alerts.map((item) => (
                      <article key={item.id} className="bv-admin-paper">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="bv-admin-serif text-[1.05rem] font-bold">{item.title}</h4>
                            <p className="bv-admin-kicker mt-1 flex flex-wrap items-center gap-2">
                              <span className={`bv-admin-stamp ${
                                item.priority === 'Haute'
                                  ? 'text-[#b4532a]'
                                  : item.priority === 'Moyenne'
                                    ? 'text-[#8a5a1f]'
                                    : 'text-[#7c6a52]'
                              }`}>
                                <FlaticonIcon name="warning" size={12} /> {item.priority}
                              </span>
                              <span>{item.category}</span>
                              {item.verified && (
                                <span className="bv-admin-stamp text-[#1f5e3d]">
                                  <FlaticonIcon name="verify" size={12} /> {t.admin.verifiedBadge}
                                </span>
                              )}
                              {item.created_at && (
                                <span>
                                  {new Date(item.created_at).toLocaleDateString(locale, {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })}
                                </span>
                              )}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeAlert(item)}
                            disabled={busy !== null}
                            className="bv-admin-action is-danger shrink-0 disabled:opacity-40"
                          >
                            <FlaticonIcon name="trash" size={15} tint="currentColor" /> {t.admin.delete}
                          </button>
                        </div>
                        <p className="bv-admin-post-body">{item.description}</p>
                        <p className="mt-2 text-[12px] text-[#7c6a52]">
                          {item.location} · {item.source}
                        </p>
                      </article>
                    ))
                  )}
                </section>
              </div>
            )}

            {tab === 'security' && (
              <div className="space-y-4">
                <section className="bv-admin-paper">
                  <h3 className="bv-admin-serif text-[1.25rem] font-bold">{t.admin.securityTitle}</h3>
                  <p className="bv-admin-italic mt-1 text-[14px]">{t.admin.securitySubtitle}</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {[
                      { title: t.admin.secAuth, desc: t.admin.secAuthDesc },
                      { title: t.admin.secRls, desc: t.admin.secRlsDesc },
                      { title: t.admin.secRpc, desc: t.admin.secRpcDesc },
                      { title: t.admin.secAudit, desc: t.admin.secAuditDesc },
                      { title: t.admin.secBan, desc: t.admin.secBanDesc },
                      { title: t.admin.secSecret, desc: t.admin.secSecretDesc },
                      { title: t.admin.secMigration, desc: t.admin.secMigrationDesc },
                    ].map((item) => (
                      <div key={item.title} className="flex items-start gap-3">
                        <FlaticonIcon name="verify" size={20} className="mt-0.5 shrink-0" />
                        <div>
                          <p className="bv-admin-serif text-[14px] font-bold">{item.title}</p>
                          <p className="text-[12px] text-[#7c6a52] leading-snug">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {configured && user && (
                  <section className="bv-admin-paper">
                    <h3 className="bv-admin-serif text-[1.15rem] font-bold">{t.admin.sessionTitle}</h3>
                    <p className="bv-admin-italic mt-1 text-[13px]">
                      {t.admin.signedInAs.replace('{email}', user.email || '—')}
                    </p>
                    <p className="mt-2 text-[12px] text-[#7c6a52]">{t.admin.signOutAllHelp}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void signOutEverywhere()}
                        disabled={busy !== null}
                        className="bv-admin-action is-danger disabled:opacity-40"
                      >
                        <FlaticonIcon name="shield" size={15} /> {t.admin.signOutAll}
                      </button>
                      {sessionMessage && <span className="text-[12px] text-[#1f5e3d]">{sessionMessage}</span>}
                    </div>
                  </section>
                )}

                <section className="bv-admin-paper">
                  <h3 className="bv-admin-serif text-[1.15rem] font-bold">{t.admin.adminAccounts}</h3>
                  {adminAccounts.length === 0 ? (
                    <p className="mt-3 text-[13px] text-[#7c6a52]">{t.admin.noAdmins}</p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {adminAccounts.map((profile) => (
                        <div key={profile.id} className="flex items-center gap-3">
                          <Avatar profile={profile} size={36} showVerified={false} />
                          <div className="min-w-0 flex-1">
                            <p className="bv-admin-serif truncate text-[14px] font-bold">{profile.display_name}</p>
                            <p className="truncate text-[11px] text-[#7c6a52]">
                              {profile.username ? `@${profile.username}` : profile.id.slice(0, 8)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleAdmin(profile)}
                            disabled={busy !== null || profile.id === user?.id}
                            className="bv-admin-action is-danger text-[12px] disabled:opacity-40"
                          >
                            <FlaticonIcon name="crown" size={14} /> {t.admin.removeAdmin}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="bv-admin-paper">
                  <h3 className="bv-admin-serif text-[1.15rem] font-bold">{t.admin.bannedAccounts}</h3>
                  {bannedAccounts.length === 0 ? (
                    <p className="mt-3 text-[13px] text-[#7c6a52]">{t.admin.noBanned}</p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {bannedAccounts.map((profile) => (
                        <div key={profile.id} className="flex items-center gap-3">
                          <Avatar profile={profile} size={36} showVerified={false} />
                          <div className="min-w-0 flex-1">
                            <p className="bv-admin-serif truncate text-[14px] font-bold">{profile.display_name}</p>
                            <p className="truncate text-[11px] text-[#7c6a52]">{profile.banned_reason || '—'}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => unbanMember(profile)}
                            disabled={busy !== null}
                            className="bv-admin-action disabled:opacity-40"
                          >
                            <FlaticonIcon name="shield" size={14} /> {t.admin.unban}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="bv-admin-paper">
                  <h3 className="bv-admin-serif text-[1.15rem] font-bold">{t.admin.auditTitle}</h3>
                  {data.audit.length === 0 ? (
                    <p className="mt-3 text-[13px] text-[#7c6a52]">{t.admin.noAudit}</p>
                  ) : (
                    <ol className="mt-3 space-y-3">
                      {data.audit.slice(0, 30).map((entry) => {
                        const actor = data.profiles.find((profile) => profile.id === entry.actor_id)?.display_name
                          || (entry.actor_id === 'demo-admin' ? t.admin.adminBadge : '—');
                        const target = entry.target_type === 'post'
                          ? t.admin.targetPost
                          : entry.target_type === 'profile'
                            ? t.admin.targetProfile
                            : t.admin.targetReport;
                        const action = (t.admin.actions as Record<string, string>)[entry.action] || t.admin.actions.unknown;
                        return (
                          <li key={entry.id} className="flex items-start gap-3">
                            <FlaticonIcon name="shield" size={16} className="mt-0.5 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <p className="text-[13px] font-semibold text-[#2c2418]">{action}</p>
                              <p className="truncate text-[11px] text-[#7c6a52]">
                                {target} · {actor} ·{' '}
                                {new Date(entry.created_at).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </section>
              </div>
            )}
          </>
        )}

        <footer className="pt-1 text-center">
          <CreditLine />
        </footer>
      </div>

      {banTarget && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ban-title"
        >
          <div className="bv-admin-hero w-full max-w-md p-5 shadow-xl">
            <h3 id="ban-title" className="bv-admin-serif text-[1.35rem] font-bold">
              {t.admin.banTitle}
            </h3>
            <p className="bv-admin-italic mt-2 text-[14px] leading-relaxed">{t.admin.banText}</p>
            <p className="mt-2 text-[13px] font-semibold text-[#2c2418]">{banTarget.display_name}</p>
            <label className="bv-admin-kicker mt-4 block" htmlFor="ban-reason">
              {t.admin.banReason}
            </label>
            <textarea
              id="ban-reason"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              rows={3}
              placeholder={t.admin.banReasonPlaceholder}
              className="mt-1 w-full rounded-xl border border-[#dccfb6] bg-white p-3 text-[14px] text-[#2c2418] outline-none focus:border-[#1f5e3d]"
            />
            {actionError && <p className="mt-2 text-[12px] text-[#8a3f25]">{actionError}</p>}
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setBanTarget(null);
                  setBanReason('');
                }}
                className="bv-admin-action text-[13px]"
              >
                {t.admin.cancel}
              </button>
              <button
                type="button"
                onClick={confirmBan}
                disabled={busy !== null}
                className="inline-flex items-center justify-center rounded-full bg-[#b4532a] px-5 py-2 font-display text-[13px] font-bold text-white transition hover:bg-[#96401e] disabled:opacity-50"
              >
                {t.admin.banConfirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
