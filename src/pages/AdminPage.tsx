import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PiArrowLeft, PiArrowSquareOut, PiBellRinging, PiCheckCircle, PiCrown, PiEye, PiEyeSlash,
  PiHeart, PiLeaf, PiMagnifyingGlass, PiNewspaper, PiProhibit, PiShieldCheck, PiSignOut,
  PiSquaresFour, PiTrash, PiUserCheck, PiUserMinus, PiUsers, PiWarning,
} from 'react-icons/pi';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { localeOf, useLang } from '../lib/i18n';
import {
  adminDeleteAlert, adminDeletePost, adminPushAlert, adminSetPostHidden, adminSetProfileBanned,
  adminSetProfileFlag, adminSetReportStatus, fetchAdminData, type AdminData, type AlertInput,
} from '../lib/api';
import { supabase } from '../lib/supabase';
import type { AuditEntry, Post, Profile, Report } from '../lib/types';
import type { AlertItem } from '../lib/showcase';

type Tab = 'overview' | 'posts' | 'members' | 'reports' | 'alerts' | 'security';

function Gate({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-100 px-4 text-neutral-950">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-950 text-white">
          <PiShieldCheck size={24} aria-hidden />
        </span>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">BVERTE Admin</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-500">{text}</p>
        {children}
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
  const [tab, setTab] = useState<Tab>('overview');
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
          className="mt-5 inline-flex items-center justify-center rounded-lg bg-neutral-950 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 active:scale-[0.99]"
        >
          {t.admin.signInAction}
        </Link>
      </Gate>
    );
  }
  if (configured && !adminReady) return <Gate title={t.admin.title} text="…" />;
  if (configured && !isAdmin) return <Gate title={t.admin.deniedTitle} text={t.admin.deniedText} />;

  const showSearch = tab === 'posts' || tab === 'members' || tab === 'reports';
  const searchPlaceholder =
    tab === 'posts' ? t.admin.searchPosts : tab === 'members' ? t.admin.searchMembers : t.admin.searchReports;
  const sectionTitle =
    tab === 'overview'
      ? t.admin.overview
      : tab === 'posts'
        ? t.admin.tabPosts
        : tab === 'members'
          ? t.admin.tabMembers
          : tab === 'reports'
            ? t.admin.tabReports
            : tab === 'alerts'
              ? t.admin.tabAlerts
              : t.admin.tabSecurity;
  const sectionSubtitle =
    tab === 'overview'
      ? t.admin.overviewSubtitle
      : tab === 'posts'
        ? t.admin.postsSubtitle
        : tab === 'members'
          ? t.admin.membersSubtitle
          : tab === 'reports'
            ? t.admin.reportsSubtitle
            : tab === 'alerts'
              ? t.admin.alertsSubtitle
              : t.admin.securitySubtitle;
  const openReports = (data?.reports ?? []).filter((report) => report.status === 'open');

  const navItems: { id: Tab; label: string; icon: ReactNode; count?: number }[] = [
    { id: 'overview', label: t.admin.overview, icon: <PiSquaresFour size={17} aria-hidden /> },
    { id: 'posts', label: t.admin.tabPosts, icon: <PiNewspaper size={17} aria-hidden />, count: stats.posts },
    { id: 'members', label: t.admin.tabMembers, icon: <PiUsers size={17} aria-hidden />, count: stats.members },
    { id: 'reports', label: t.admin.tabReports, icon: <PiWarning size={17} aria-hidden />, count: stats.openReports },
    { id: 'alerts', label: t.admin.tabAlerts, icon: <PiBellRinging size={17} aria-hidden />, count: stats.alerts },
    { id: 'security', label: t.admin.tabSecurity, icon: <PiShieldCheck size={17} aria-hidden /> },
  ];

  const buttonBase =
    'inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-neutral-900 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-40';
  const buttonPrimary =
    'inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40';
  const fieldClass =
    'mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900';
  const labelClass = 'block text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500';
  const badgeClass =
    'inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-neutral-600';
  const dateLabel = (value?: string | null) =>
    value
      ? new Date(value).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })
      : '';
  const auditActionLabel = (entry: AuditEntry) =>
    (t.admin.actions as Record<string, string>)[entry.action] || t.admin.actions.unknown;
  const auditActor = (id: string | null) =>
    data?.profiles.find((profile) => profile.id === id)?.display_name
    || (id === 'demo-admin' ? t.admin.adminBadge : '—');
  const auditTarget = (type: string) =>
    type === 'post'
      ? t.admin.targetPost
      : type === 'profile'
        ? t.admin.targetProfile
        : type === 'report'
          ? t.admin.targetReport
          : type === 'alert'
            ? t.admin.targetAlert
            : type;

  const EmptyState = ({ children }: { children: ReactNode }) => (
    <p className="rounded-xl border border-dashed border-neutral-300 bg-white px-4 py-10 text-center text-sm text-neutral-500">
      {children}
    </p>
  );

  const Badge = ({ children }: { children: ReactNode }) => (
    <span className={badgeClass}>{children}</span>
  );

  const AdminAvatar = ({ profile, size = 40 }: { profile: Profile; size?: number }) => (
    <span className="inline-flex shrink-0 grayscale">
      <Avatar profile={profile} size={size} showVerified={false} />
    </span>
  );

  const StatCard = ({ label, value, icon }: { label: string; value: number; icon: ReactNode }) => (
    <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">{label}</p>
        <span className="text-neutral-400">{icon}</span>
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-neutral-950">
        {value.toLocaleString(locale)}
      </p>
    </div>
  );

  return (
    <main className="min-h-screen bg-neutral-100 text-neutral-950">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-neutral-200 bg-white md:flex">
          <div className="flex h-16 items-center gap-3 border-b border-neutral-200 px-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-950 text-white">
              <PiLeaf size={18} aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight">BVERTE</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                {t.admin.title}
              </p>
            </div>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4" aria-label={t.admin.title}>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setQuery('');
                }}
                aria-current={tab === item.id ? 'page' : undefined}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                  tab === item.id
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
                }`}
              >
                {item.icon}
                <span className="flex-1 truncate">{item.label}</span>
                {typeof item.count === 'number' && (
                  <span className="text-[11px] tabular-nums text-neutral-400">{item.count}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="border-t border-neutral-200 px-5 py-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
              BVERTE · RDC
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-neutral-200 bg-white px-5 sm:px-8">
            <div className="flex min-w-0 items-center gap-2 text-sm text-neutral-500">
              <PiShieldCheck size={16} aria-hidden />
              <span className="truncate">{t.admin.consoleLabel}</span>
            </div>
            <div className="flex items-center gap-3">
              {configured && user?.email && (
                <span className="hidden max-w-[220px] truncate text-xs text-neutral-500 sm:block">
                  {user.email}
                </span>
              )}
              {!configured && (
                <span className="hidden rounded-full border border-neutral-200 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-neutral-500 sm:inline-flex">
                  {t.admin.demoMode}
                </span>
              )}
              <Link
                to="/feed"
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-neutral-900 hover:text-neutral-950"
              >
                <PiArrowLeft size={14} aria-hidden />
                {t.admin.backToSite}
              </Link>
            </div>
          </header>

          <div className="flex-1 px-5 py-6 sm:px-8">
            <div className="mx-auto max-w-6xl space-y-6">
              {!configured && (
                <div className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-700 shadow-sm">
                  <PiWarning size={18} className="mt-0.5 shrink-0 text-neutral-400" aria-hidden />
                  <p>{t.admin.demoNotice}</p>
                </div>
              )}

              {migration && (
                <div className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-700 shadow-sm">
                  <PiWarning size={18} className="mt-0.5 shrink-0 text-neutral-400" aria-hidden />
                  <p>{t.admin.migrationNotice}</p>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-3 rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-700 shadow-sm">
                  <PiWarning size={18} className="mt-0.5 shrink-0 text-neutral-400" aria-hidden />
                  <p className="min-w-0 flex-1">{error}</p>
                  <button
                    type="button"
                    onClick={() => setReload((n) => n + 1)}
                    className={buttonBase}
                  >
                    {t.admin.retry}
                  </button>
                </div>
              )}

              {loadingData && !data && !error && !migration && (
                <div className="space-y-3" aria-busy="true">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-28 animate-pulse rounded-xl border border-neutral-200 bg-white" />
                  ))}
                </div>
              )}

              {data && (
                <>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h1 className="text-2xl font-bold tracking-tight text-neutral-950">{sectionTitle}</h1>
                      <p className="mt-1 max-w-2xl text-sm text-neutral-500">{sectionSubtitle}</p>
                    </div>
                    {showSearch && (
                      <label className="relative w-full sm:w-72">
                        <PiMagnifyingGlass
                          size={15}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                          aria-hidden
                        />
                        <input
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder={searchPlaceholder}
                          aria-label={searchPlaceholder}
                          className="h-10 w-full rounded-lg border border-neutral-200 bg-white pl-9 pr-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900"
                        />
                      </label>
                    )}
                  </div>

                  {actionError && (
                    <div className="flex items-start gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-700">
                      <PiWarning size={16} className="mt-0.5 shrink-0 text-neutral-400" aria-hidden />
                      <p>{actionError}</p>
                    </div>
                  )}

                  {tab === 'overview' && (
                    <div className="space-y-6">
                      <section className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                        <StatCard label={t.admin.statPosts} value={stats.posts} icon={<PiNewspaper size={18} aria-hidden />} />
                        <StatCard label={t.admin.statMembers} value={stats.members} icon={<PiUsers size={18} aria-hidden />} />
                        <StatCard label={t.admin.statLikes} value={stats.likes} icon={<PiHeart size={18} aria-hidden />} />
                        <StatCard label={t.admin.statHidden} value={stats.hidden} icon={<PiEyeSlash size={18} aria-hidden />} />
                        <StatCard label={t.admin.statReports} value={stats.openReports} icon={<PiWarning size={18} aria-hidden />} />
                        <StatCard label={t.admin.statBanned} value={stats.banned} icon={<PiProhibit size={18} aria-hidden />} />
                      </section>

                      <div className="grid gap-4 lg:grid-cols-2">
                        <section className="rounded-xl border border-neutral-200 bg-white shadow-sm">
                          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
                            <h2 className="text-sm font-semibold text-neutral-950">{t.admin.recentReports}</h2>
                            <button
                              type="button"
                              onClick={() => {
                                setTab('reports');
                                setQuery('');
                              }}
                              className="text-xs font-semibold text-neutral-500 transition hover:text-neutral-950"
                            >
                              {t.admin.viewAll}
                            </button>
                          </div>
                          <div className="space-y-4 p-5">
                            {openReports.length === 0 ? (
                              <p className="text-sm text-neutral-500">{t.admin.noReports}</p>
                            ) : (
                              openReports.slice(0, 4).map((report) => {
                                const post = data.posts.find((item) => item.id === report.post_id);
                                const reporter = data.profiles.find((item) => item.id === report.reporter_id);
                                return (
                                  <div key={report.id} className="border-b border-neutral-100 pb-4 last:border-0 last:pb-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <Badge>
                                        <PiWarning size={11} aria-hidden /> {t.admin.open}
                                      </Badge>
                                      <span className="text-[11px] text-neutral-400">
                                        {dateLabel(report.created_at)}
                                      </span>
                                      <span className="text-[11px] text-neutral-400">
                                        {reporter?.display_name || t.common.guestName}
                                      </span>
                                    </div>
                                    <p className="mt-1.5 text-sm font-medium text-neutral-800">
                                      {report.reason || '—'}
                                    </p>
                                    {post && (
                                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-500">
                                        {post.body}
                                      </p>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </section>

                        <section className="rounded-xl border border-neutral-200 bg-white shadow-sm">
                          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
                            <h2 className="text-sm font-semibold text-neutral-950">{t.admin.recentActivity}</h2>
                            <button
                              type="button"
                              onClick={() => {
                                setTab('security');
                                setQuery('');
                              }}
                              className="text-xs font-semibold text-neutral-500 transition hover:text-neutral-950"
                            >
                              {t.admin.viewAll}
                            </button>
                          </div>
                          <div className="space-y-4 p-5">
                            {data.audit.length === 0 ? (
                              <p className="text-sm text-neutral-500">{t.admin.noAudit}</p>
                            ) : (
                              data.audit.slice(0, 5).map((entry) => (
                                <div key={entry.id} className="flex items-start gap-3 border-b border-neutral-100 pb-4 last:border-0 last:pb-0">
                                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500">
                                    <PiShieldCheck size={14} aria-hidden />
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-neutral-800">{auditActionLabel(entry)}</p>
                                    <p className="mt-0.5 truncate text-[11px] text-neutral-400">
                                      {auditActor(entry.actor_id)} · {auditTarget(entry.target_type)} · {dateLabel(entry.created_at)}
                                    </p>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </section>
                      </div>
                    </div>
                  )}

                  {tab === 'posts' && (
                    <div className="space-y-3">
                      {filteredPosts.length === 0 && <EmptyState>{t.admin.noPosts}</EmptyState>}
                      {filteredPosts.map((post) => (
                        <article key={post.id} className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
                          <div className="flex items-start gap-3">
                            <AdminAvatar profile={post.author} size={40} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-semibold text-neutral-950">
                                  {post.author?.display_name}
                                </h3>
                                {post.author?.verified && (
                                  <Badge>
                                    <PiCheckCircle size={11} aria-hidden /> {t.admin.verifiedBadge}
                                  </Badge>
                                )}
                                {post.hidden && (
                                  <Badge>
                                    <PiEyeSlash size={11} aria-hidden /> {t.admin.hidden}
                                  </Badge>
                                )}
                              </div>
                              <p className="mt-1 flex items-center gap-2 text-[11px] text-neutral-400">
                                {new Date(post.created_at).toLocaleDateString(locale, {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                                <span className="inline-flex items-center gap-1">
                                  <PiHeart size={11} aria-hidden /> {post.like_count}
                                </span>
                              </p>
                              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-700">
                                {post.body}
                              </p>
                            </div>
                          </div>
                          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-3">
                            <button
                              type="button"
                              onClick={() => toggleHidden(post)}
                              disabled={busy !== null}
                              className={buttonBase}
                            >
                              {post.hidden ? <PiEye size={14} aria-hidden /> : <PiEyeSlash size={14} aria-hidden />}
                              {post.hidden ? t.admin.unhide : t.admin.hide}
                            </button>
                            <button
                              type="button"
                              onClick={() => removePost(post)}
                              disabled={busy !== null}
                              className={buttonBase}
                            >
                              <PiTrash size={14} aria-hidden /> {t.admin.delete}
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}

                  {tab === 'members' && (
                    <div className="space-y-3">
                      {filteredProfiles.length === 0 && <EmptyState>{t.admin.noMembers}</EmptyState>}
                      {filteredProfiles.map((profile) => (
                        <article key={profile.id} className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
                          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              <AdminAvatar profile={profile} size={42} />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="truncate text-sm font-semibold text-neutral-950">
                                    {profile.display_name}
                                  </h3>
                                  {profile.verified && (
                                    <Badge>
                                      <PiCheckCircle size={11} aria-hidden /> {t.admin.verifiedBadge}
                                    </Badge>
                                  )}
                                  {profile.is_admin && (
                                    <Badge>
                                      <PiCrown size={11} aria-hidden /> {t.admin.adminBadge}
                                    </Badge>
                                  )}
                                  {profile.banned && (
                                    <Badge>
                                      <PiProhibit size={11} aria-hidden /> {t.admin.bannedBadge}
                                    </Badge>
                                  )}
                                </div>
                                <p className="mt-1 truncate text-[11px] text-neutral-400">
                                  {profile.username ? `@${profile.username}` : profile.id.slice(0, 8)}
                                  {' · '}
                                  {t.admin.memberSince}{' '}
                                  {new Date(profile.created_at).toLocaleDateString(locale, {
                                    month: 'short',
                                    year: 'numeric',
                                  })}
                                </p>
                                {profile.banned && profile.banned_reason && (
                                  <p className="mt-1 truncate text-[11px] text-neutral-500">{profile.banned_reason}</p>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                              <button
                                type="button"
                                onClick={() => toggleVerified(profile)}
                                disabled={busy !== null}
                                className={buttonBase}
                              >
                                <PiCheckCircle size={14} aria-hidden />
                                {profile.verified ? t.admin.unverify : t.admin.verify}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleAdmin(profile)}
                                disabled={busy !== null || profile.id === user?.id}
                                className={buttonBase}
                              >
                                <PiCrown size={14} aria-hidden />
                                {profile.is_admin ? t.admin.removeAdmin : t.admin.makeAdmin}
                              </button>
                              {profile.banned ? (
                                <button
                                  type="button"
                                  onClick={() => unbanMember(profile)}
                                  disabled={busy !== null}
                                  className={buttonBase}
                                >
                                  <PiUserCheck size={14} aria-hidden /> {t.admin.unban}
                                </button>
                              ) : profile.id !== user?.id && !profile.is_admin ? (
                                <button
                                  type="button"
                                  onClick={() => openBan(profile)}
                                  disabled={busy !== null}
                                  className={buttonBase}
                                >
                                  <PiUserMinus size={14} aria-hidden /> {t.admin.ban}
                                </button>
                              ) : null}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}

                  {tab === 'reports' && (
                    <div className="space-y-3">
                      {filteredReports.length === 0 && <EmptyState>{t.admin.noReports}</EmptyState>}
                      {filteredReports.map((report) => {
                        const post = postForReport(report);
                        const reporter = reportReporter(report);
                        const statusLabel =
                          report.status === 'open'
                            ? t.admin.open
                            : report.status === 'resolved'
                              ? t.admin.resolved
                              : t.admin.dismissed;
                        return (
                          <article key={report.id} className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge>
                                {report.status === 'open' ? (
                                  <PiWarning size={11} aria-hidden />
                                ) : report.status === 'resolved' ? (
                                  <PiCheckCircle size={11} aria-hidden />
                                ) : (
                                  <PiEyeSlash size={11} aria-hidden />
                                )}
                                {statusLabel}
                              </Badge>
                              <span className="text-[11px] text-neutral-400">
                                {t.admin.reportedOn} {dateLabel(report.created_at)}
                              </span>
                              <span className="text-[11px] text-neutral-400">
                                {t.admin.reportedBy} {reporter?.display_name || t.common.guestName}
                              </span>
                            </div>
                            <p className="mt-3 text-sm font-medium text-neutral-800">
                              {t.admin.reportReason} : {report.reason || '—'}
                            </p>
                            {post && (
                              <div className="mt-3 rounded-lg border border-neutral-100 bg-neutral-50 p-3">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400">
                                  {t.admin.reportOnPost}
                                </p>
                                <div className="mt-2 flex items-start gap-2">
                                  <AdminAvatar profile={post.author} size={32} />
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-neutral-900">{post.author?.display_name}</p>
                                    <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-neutral-600">
                                      {post.body}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )}
                            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-3">
                              {report.status === 'open' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => resolveReport(report, 'resolved')}
                                    disabled={busy !== null}
                                    className={buttonBase}
                                  >
                                    <PiCheckCircle size={14} aria-hidden /> {t.admin.resolve}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => resolveReport(report, 'dismissed')}
                                    disabled={busy !== null}
                                    className={buttonBase}
                                  >
                                    <PiEyeSlash size={14} aria-hidden /> {t.admin.dismiss}
                                  </button>
                                </>
                              )}
                              {post && report.status === 'open' && (
                                <button
                                  type="button"
                                  onClick={() => toggleHidden(post)}
                                  disabled={busy !== null}
                                  className={buttonBase}
                                >
                                  {post.hidden ? <PiEye size={14} aria-hidden /> : <PiEyeSlash size={14} aria-hidden />}
                                  {post.hidden ? t.admin.unhide : t.admin.hide}
                                </button>
                              )}
                              {post && (
                                <button
                                  type="button"
                                  onClick={() => removePost(post)}
                                  disabled={busy !== null}
                                  className={buttonBase}
                                >
                                  <PiTrash size={14} aria-hidden /> {t.admin.delete}
                                </button>
                              )}
                              {post && (
                                <Link to={`/post/${post.id}`} className={buttonBase}>
                                  <PiArrowSquareOut size={14} aria-hidden /> {t.admin.viewPost}
                                </Link>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {tab === 'alerts' && (
                    <div className="space-y-6">
                      <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                        <div className="flex items-start gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-900">
                            <PiBellRinging size={17} aria-hidden />
                          </span>
                          <div>
                            <h2 className="text-base font-semibold text-neutral-950">{t.admin.alertComposeTitle}</h2>
                            <p className="mt-1 text-sm leading-relaxed text-neutral-500">{t.admin.alertComposeText}</p>
                          </div>
                        </div>
                        <form onSubmit={submitAlert} className="mt-5 space-y-4">
                          <div className="grid gap-4 md:grid-cols-2">
                            <label className="block">
                              <span className={labelClass}>{t.admin.alertTitle}</span>
                              <input
                                value={alertTitle}
                                onChange={(e) => setAlertTitle(e.target.value)}
                                required
                                maxLength={200}
                                className={fieldClass}
                              />
                            </label>
                            <label className="block">
                              <span className={labelClass}>{t.admin.alertCategory}</span>
                              <select
                                value={alertCategory}
                                onChange={(e) => setAlertCategory(e.target.value)}
                                className={fieldClass}
                              >
                                {['Climat', 'Santé', 'Énergie', 'Environnement'].map((value) => (
                                  <option key={value}>{value}</option>
                                ))}
                              </select>
                            </label>
                          </div>
                          <label className="block">
                            <span className={labelClass}>{t.admin.alertDescription}</span>
                            <textarea
                              value={alertDescription}
                              onChange={(e) => setAlertDescription(e.target.value)}
                              required
                              rows={3}
                              maxLength={4000}
                              className={fieldClass}
                            />
                          </label>
                          <div className="grid gap-4 md:grid-cols-2">
                            <label className="block">
                              <span className={labelClass}>{t.admin.alertPriority}</span>
                              <select
                                value={alertPriority}
                                onChange={(e) => setAlertPriority(e.target.value as AlertInput['priority'])}
                                className={fieldClass}
                              >
                                <option value="Info">Info</option>
                                <option value="Moyenne">Moyenne</option>
                                <option value="Haute">Haute</option>
                              </select>
                            </label>
                            <label className="block">
                              <span className={labelClass}>{t.admin.alertLocation}</span>
                              <input
                                value={alertLocation}
                                onChange={(e) => setAlertLocation(e.target.value)}
                                maxLength={120}
                                className={fieldClass}
                              />
                            </label>
                          </div>
                          <label className="block">
                            <span className={labelClass}>{t.admin.alertAction}</span>
                            <input
                              value={alertAction}
                              onChange={(e) => setAlertAction(e.target.value)}
                              maxLength={1000}
                              className={fieldClass}
                            />
                          </label>
                          <div className="grid gap-4 md:grid-cols-2">
                            <label className="block">
                              <span className={labelClass}>{t.admin.alertSource}</span>
                              <input
                                value={alertSource}
                                onChange={(e) => setAlertSource(e.target.value)}
                                maxLength={160}
                                className={fieldClass}
                              />
                            </label>
                            <label className="flex items-end gap-2 pb-2 text-xs text-neutral-700">
                              <input
                                type="checkbox"
                                checked={alertVerified}
                                onChange={(e) => setAlertVerified(e.target.checked)}
                                className="h-4 w-4 accent-neutral-950"
                              />
                              {t.admin.alertVerified}
                            </label>
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="submit"
                              disabled={busy !== null}
                              className={buttonPrimary}
                            >
                              {busy === 'alert' ? '…' : t.admin.alertPublish}
                            </button>
                            {alertMessage && (
                              <span className="inline-flex items-center gap-1.5 text-xs text-neutral-600">
                                <PiCheckCircle size={14} aria-hidden /> {alertMessage}
                              </span>
                            )}
                          </div>
                        </form>
                      </section>

                      <section className="space-y-3">
                        <h2 className="text-sm font-semibold text-neutral-950">{t.admin.alertHistory}</h2>
                        {data.alerts.length === 0 ? (
                          <EmptyState>{t.admin.noAlerts}</EmptyState>
                        ) : (
                          data.alerts.map((item) => (
                            <article key={item.id} className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-sm font-semibold text-neutral-950">{item.title}</h3>
                                    <Badge>
                                      <PiWarning size={11} aria-hidden /> {item.priority}
                                    </Badge>
                                    <Badge>{item.category}</Badge>
                                    {item.verified && (
                                      <Badge>
                                        <PiCheckCircle size={11} aria-hidden /> {t.admin.verifiedBadge}
                                      </Badge>
                                    )}
                                  </div>
                                  {item.created_at && (
                                    <p className="mt-1 text-[11px] text-neutral-400">{dateLabel(item.created_at)}</p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeAlert(item)}
                                  disabled={busy !== null}
                                  className={`${buttonBase} shrink-0`}
                                >
                                  <PiTrash size={14} aria-hidden /> {t.admin.delete}
                                </button>
                              </div>
                              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-700">
                                {item.description}
                              </p>
                              <p className="mt-2 text-[11px] text-neutral-400">
                                {item.location} · {item.source}
                              </p>
                            </article>
                          ))
                        )}
                      </section>
                    </div>
                  )}

                  {tab === 'security' && (
                    <div className="space-y-6">
                      <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                        <div className="grid gap-4 md:grid-cols-2">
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
                              <PiCheckCircle size={18} className="mt-0.5 shrink-0 text-neutral-900" aria-hidden />
                              <div>
                                <p className="text-sm font-semibold text-neutral-900">{item.title}</p>
                                <p className="mt-0.5 text-xs leading-relaxed text-neutral-500">{item.desc}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>

                      {configured && user && (
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <h2 className="text-sm font-semibold text-neutral-950">{t.admin.sessionTitle}</h2>
                              <p className="mt-1 text-xs text-neutral-500">
                                {t.admin.signedInAs.replace('{email}', user.email || '—')}
                              </p>
                              <p className="mt-1 text-xs text-neutral-400">{t.admin.signOutAllHelp}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void signOutEverywhere()}
                              disabled={busy !== null}
                              className={buttonBase}
                            >
                              <PiSignOut size={14} aria-hidden /> {t.admin.signOutAll}
                            </button>
                          </div>
                          {sessionMessage && <p className="mt-3 text-xs text-neutral-500">{sessionMessage}</p>}
                        </section>
                      )}

                      <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                        <h2 className="text-sm font-semibold text-neutral-950">{t.admin.adminAccounts}</h2>
                        {adminAccounts.length === 0 ? (
                          <p className="mt-3 text-sm text-neutral-500">{t.admin.noAdmins}</p>
                        ) : (
                          <div className="mt-4 space-y-3">
                            {adminAccounts.map((profile) => (
                              <div key={profile.id} className="flex items-center gap-3">
                                <AdminAvatar profile={profile} size={36} />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-neutral-900">{profile.display_name}</p>
                                  <p className="truncate text-[11px] text-neutral-400">
                                    {profile.username ? `@${profile.username}` : profile.id.slice(0, 8)}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleAdmin(profile)}
                                  disabled={busy !== null || profile.id === user?.id}
                                  className={buttonBase}
                                >
                                  <PiCrown size={14} aria-hidden /> {t.admin.removeAdmin}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>

                      <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                        <h2 className="text-sm font-semibold text-neutral-950">{t.admin.bannedAccounts}</h2>
                        {bannedAccounts.length === 0 ? (
                          <p className="mt-3 text-sm text-neutral-500">{t.admin.noBanned}</p>
                        ) : (
                          <div className="mt-4 space-y-3">
                            {bannedAccounts.map((profile) => (
                              <div key={profile.id} className="flex items-center gap-3">
                                <AdminAvatar profile={profile} size={36} />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-neutral-900">{profile.display_name}</p>
                                  <p className="truncate text-[11px] text-neutral-400">{profile.banned_reason || '—'}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => unbanMember(profile)}
                                  disabled={busy !== null}
                                  className={buttonBase}
                                >
                                  <PiUserCheck size={14} aria-hidden /> {t.admin.unban}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>

                      <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                        <h2 className="text-sm font-semibold text-neutral-950">{t.admin.auditTitle}</h2>
                        {data.audit.length === 0 ? (
                          <p className="mt-3 text-sm text-neutral-500">{t.admin.noAudit}</p>
                        ) : (
                          <ol className="mt-4 space-y-4">
                            {data.audit.slice(0, 30).map((entry) => (
                              <li key={entry.id} className="flex items-start gap-3 border-b border-neutral-100 pb-4 last:border-0 last:pb-0">
                                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500">
                                  <PiShieldCheck size={14} aria-hidden />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium text-neutral-800">{auditActionLabel(entry)}</p>
                                  <p className="mt-0.5 truncate text-[11px] text-neutral-400">
                                    {auditTarget(entry.target_type)} · {auditActor(entry.actor_id)} · {dateLabel(entry.created_at)}
                                  </p>
                                </div>
                              </li>
                            ))}
                          </ol>
                        )}
                      </section>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {banTarget && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ban-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-900">
                <PiUserMinus size={18} aria-hidden />
              </span>
              <div>
                <h3 id="ban-title" className="text-lg font-bold tracking-tight text-neutral-950">
                  {t.admin.banTitle}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-neutral-500">{t.admin.banText}</p>
              </div>
            </div>
            <p className="mt-4 text-sm font-semibold text-neutral-900">{banTarget.display_name}</p>
            <label className={labelClass} htmlFor="ban-reason">
              {t.admin.banReason}
            </label>
            <textarea
              id="ban-reason"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              rows={3}
              placeholder={t.admin.banReasonPlaceholder}
              className={fieldClass}
            />
            {actionError && <p className="mt-2 text-xs text-neutral-600">{actionError}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setBanTarget(null);
                  setBanReason('');
                }}
                className={buttonBase}
              >
                {t.admin.cancel}
              </button>
              <button
                type="button"
                onClick={confirmBan}
                disabled={busy !== null}
                className={buttonPrimary}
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
