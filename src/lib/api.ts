import { supabase, supabaseConfigured } from './supabase';
import { demoPosts, demoProfiles } from './demo';
import { storeLocalMedia } from './localMedia';
import { mediaKind, mediaMime, mediaTooLarge, normalizedMediaFile } from './mediaLimits';
import type { AuditEntry, Post, Profile, Report } from './types';
import type { AlertItem } from './showcase';

/**
 * Guest mode: the app is fully open, browsing, liking and publishing work
 * with NO login and NO account. Guest activity is stored locally in the
 * browser (localStorage) and merged into the feed client-side; it is never
 * written to Supabase. Logged-in users use the real backend as before.
 */
export const GUEST_ID = '99999999-9999-4999-8999-999999999999';

export const guestProfile: Profile = {
  id: GUEST_ID,
  display_name: 'Invité',
  avatar_path: null,
  bio: 'Mode invité, aucun compte requis pour explorer et publier.',
  created_at: new Date().toISOString(),
};

const GUEST_POSTS_KEY = 'bv-guest-posts';
const GUEST_LIKES_KEY = 'bv-guest-likes';
const DEMO_LIKES_KEY = 'bv-demo-likes';
const LOCAL_REPORTS_KEY = 'bv-reports';
const LOCAL_ALERTS_KEY = 'bv-pushed-alerts';

function readIds(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function writeIds(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    /* storage unavailable (private mode), guests still work in-session */
  }
}

function readLocalReports(): Report[] {
  try {
    const value = JSON.parse(localStorage.getItem(LOCAL_REPORTS_KEY) || '[]');
    return Array.isArray(value) ? (value as Report[]) : [];
  } catch {
    return [];
  }
}

function saveLocalReports(reports: Report[]) {
  try {
    localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(reports));
  } catch {
    /* storage unavailable */
  }
}

function readLocalAlerts(): AlertItem[] {
  try {
    const value = JSON.parse(localStorage.getItem(LOCAL_ALERTS_KEY) || '[]');
    return Array.isArray(value) ? (value as AlertItem[]) : [];
  } catch {
    return [];
  }
}

function saveLocalAlerts(alerts: AlertItem[]) {
  try {
    localStorage.setItem(LOCAL_ALERTS_KEY, JSON.stringify(alerts));
  } catch {
    /* storage unavailable */
  }
}

function alertFromRow(row: any): AlertItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    verified: Boolean(row.verified),
    source: row.source,
    location: row.location,
    time: '',
    action: row.action || '',
    created_at: row.created_at,
    created_by: row.created_by ?? null,
  };
}

export function getGuestPosts(): Post[] {
  try {
    const v = JSON.parse(localStorage.getItem(GUEST_POSTS_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function saveGuestPosts(posts: Post[]) {
  try {
    localStorage.setItem(GUEST_POSTS_KEY, JSON.stringify(posts));
  } catch {
    /* quota exceeded etc., post still shows for this session via merge below */
  }
}

function withLocalLikes(post: Post, likedIds: string[]): Post {
  // Source posts arrive with liked_by_me=false for guests; apply the local set.
  const isLiked = likedIds.includes(post.id);
  return {
    ...post,
    liked_by_me: isLiked,
    like_count: post.like_count + (isLiked && !post.liked_by_me ? 1 : 0),
  };
}

function sortDesc(posts: Post[]): Post[] {
  return [...posts].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
}

function mergeGuestPosts(base: Post[], userId: string | null): Post[] {
  const guest = getGuestPosts();
  const guestIds = new Set(guest.map((p) => p.id));
  let merged = base.filter((p) => !guestIds.has(p.id));
  if (!userId) {
    const likes = readIds(GUEST_LIKES_KEY);
    merged = merged.map((p) => withLocalLikes(p, likes));
  }
  return sortDesc([...guest, ...merged]);
}

export async function fetchProfiles(): Promise<Profile[]> {
  const mark = (p: Profile): Profile => ({
    ...p,
    verified: p.verified ?? p.display_name.startsWith('Club RFI'),
  });
  if (!supabaseConfigured || !supabase) {
    return [...Object.values(demoProfiles), guestProfile].map(mark);
  }
  const { data, error } = await supabase.from('profiles').select('*').order('display_name').limit(50);
  if (error) throw error;
  return ((data ?? []) as Profile[]).map(mark);
}

export async function fetchFeed(userId: string | null): Promise<Post[]> {
  if (!supabaseConfigured || !supabase) {
    const demoLikes = readIds(DEMO_LIKES_KEY);
    const base = demoPosts.map((p) => withLocalLikes(p, demoLikes));
    return mergeGuestPosts(base, userId);
  }
  const { data, error } = await supabase
    .from('posts')
    .select('id, author_id, body, media_path, category, created_at, profiles:author_id(id, display_name, avatar_path, bio, created_at), likes(count, user_id)')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  const posts = (data ?? []).map((row: any) => {
    const likes: any[] = row.likes ?? [];
    return {
      id: row.id,
      author_id: row.author_id,
      body: row.body,
      media_path: row.media_path,
      category: row.category,
      created_at: row.created_at,
      author: row.profiles as Profile,
      like_count: likes.length,
      liked_by_me: userId ? likes.some((l: any) => l.user_id === userId) : false,
    } as Post;
  });
  return mergeGuestPosts(posts, userId);
}

export async function fetchPost(id: string, userId: string | null): Promise<Post | null> {
  const guest = getGuestPosts().find((p) => p.id === id);
  if (guest) return guest;
  const feed = await fetchFeed(userId);
  return feed.find((p) => p.id === id) ?? null;
}

export async function fetchProfile(
  id: string,
): Promise<{ profile: Profile; posts: Post[] } | null> {
  if (id === GUEST_ID) {
    return { profile: guestProfile, posts: getGuestPosts() };
  }
  if (!supabaseConfigured || !supabase) {
    const profile = demoProfiles[id];
    if (!profile) return null;
    const demoLikes = readIds(DEMO_LIKES_KEY);
    return {
      profile,
      posts: sortDesc([
        ...getGuestPosts().filter((p) => p.author_id === id),
        ...demoPosts.filter((p) => p.author_id === id).map((p) => withLocalLikes(p, demoLikes)),
      ]),
    };
  }
  const [{ data: profile, error }, posts] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).single(),
    fetchFeed(null),
  ]);
  if (error || !profile) return null;
  return { profile: profile as Profile, posts: posts.filter((p) => p.author_id === id) };
}

export async function toggleLike(post: Post, userId: string | null): Promise<Post> {
  // Guests (and demo mode): like locally, no account, no backend write.
  if (!userId || !supabaseConfigured || !supabase) {
    const key = supabaseConfigured ? GUEST_LIKES_KEY : DEMO_LIKES_KEY;
    const liked = readIds(key).filter((x) => x !== post.id);
    if (!post.liked_by_me) liked.push(post.id);
    writeIds(key, liked);
    const updated: Post = {
      ...post,
      liked_by_me: !post.liked_by_me,
      like_count: Math.max(0, post.like_count + (post.liked_by_me ? -1 : 1)),
    };
    // Keep a guest post's stored liked state in sync.
    const guests = getGuestPosts();
    const idx = guests.findIndex((p) => p.id === post.id);
    if (idx >= 0) {
      guests[idx] = updated;
      saveGuestPosts(guests);
    }
    return updated;
  }
  if (post.liked_by_me) {
    const { error } = await supabase.from('likes').delete().eq('post_id', post.id).eq('user_id', userId);
    if (error) throw error;
    return { ...post, liked_by_me: false, like_count: Math.max(0, post.like_count - 1) };
  }
  const { error } = await supabase.from('likes').insert({ post_id: post.id, user_id: userId });
  if (error) throw error;
  return { ...post, liked_by_me: true, like_count: post.like_count + 1 };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Impossible de lire le fichier.'));
    reader.readAsDataURL(file);
  });
}

function fileExtension(file: File): string {
  const kind = mediaKind(file);
  const fromName = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() : '';
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  const type = file.type.toLowerCase();
  if (type === 'video/mp4') return 'mp4';
  if (type === 'video/quicktime') return 'mov';
  if (type === 'video/webm') return 'webm';
  if (type === 'video/3gpp') return '3gp';
  if (type === 'video/x-m4v') return 'm4v';
  if (type === 'image/png') return 'png';
  if (type === 'image/webp') return 'webp';
  if (type === 'image/gif') return 'gif';
  if (type === 'image/heic' || type === 'image/heif') return 'heic';
  return kind === 'video' ? 'mp4' : 'jpg';
}

export async function createPost(params: {
  authorId: string | null;
  body: string;
  file: File | null;
  category?: string;
}): Promise<Post> {
  const body = params.body.trim();
  const file = params.file ? normalizedMediaFile(params.file) : null;
  if (!body && !file) throw new Error('Ajoute un texte ou un média pour publier.');
  if (file) {
    const tooLarge = mediaTooLarge(file);
    if (tooLarge === 'video') throw new Error('La vidéo est trop volumineuse.');
    if (tooLarge === 'image') throw new Error("L'image est trop volumineuse.");
  }
  const media_type = file
    ? mediaMime(file) || (mediaKind(file) === 'video' ? 'video/mp4' : 'image/jpeg')
    : null;

  // Logged-in users publish to Supabase; guests publish locally (no account).
  if (supabaseConfigured && supabase && params.authorId) {
    let mediaPath: string | null = null;
    if (file) {
      const ext = fileExtension(file);
      mediaPath = `${params.authorId}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('media')
        .upload(mediaPath, file, { contentType: media_type || undefined });
      if (upErr) throw upErr;
    }
    const { data, error } = await supabase
      .from('posts')
      .insert({ author_id: params.authorId, body, media_path: mediaPath, category: params.category ?? 'Vert' })
      .select('id, author_id, body, media_path, category, created_at')
      .single();
    if (error) throw error;
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', params.authorId).single();
    return {
      ...(data as any),
      media_type,
      author: (profile as Profile) ?? { id: params.authorId, display_name: 'Vous', avatar_path: null, bio: '', created_at: (data as any).created_at },
      like_count: 0,
      liked_by_me: false,
    };
  }

  // Guest / demo-mode local publish, persisted in this browser only.
  const media_path = file
    ? mediaKind(file) === 'video'
      ? await storeLocalMedia(file)
      : await fileToDataUrl(file)
    : null;
  const author: Profile = params.authorId
    ? { id: params.authorId, display_name: 'Vous', avatar_path: null, bio: '', created_at: new Date().toISOString() }
    : guestProfile;
  const post: Post = {
    id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    author_id: author.id,
    body,
    media_path,
    media_type,
    category: params.category ?? 'Vert',
    created_at: new Date().toISOString(),
    author,
    like_count: 0,
    liked_by_me: false,
  };
  saveGuestPosts([post, ...getGuestPosts()]);
  return post;
}

/* ------------------------------------------------------------------ */
/* Admin / moderation                                                  */
/* ------------------------------------------------------------------ */

export interface AdminData {
  posts: Post[];
  profiles: Profile[];
  reports: Report[];
  audit: AuditEntry[];
  alerts: AlertItem[];
  /** True when the backend is configured but the admin migration is missing. */
  migrationRequired: boolean;
}

export async function fetchAdminData(): Promise<AdminData> {
  if (!supabaseConfigured || !supabase) {
    const now = Date.now();
    const demoReports: Report[] = [
      {
        id: 'demo-report-1',
        post_id: 'topic000-0000-4000-8000-000000000001',
        reporter_id: '22222222-2222-4222-8222-222222222222',
        reason: 'Contenu trompeur',
        status: 'open',
        created_at: new Date(now - 3600000).toISOString(),
      },
      {
        id: 'demo-report-2',
        post_id: 'topic000-0000-4000-8000-000000000004',
        reporter_id: '66666666-6666-4666-8666-666666666666',
        reason: 'Spam',
        status: 'open',
        created_at: new Date(now - 86400000).toISOString(),
      },
    ];
    const demoAudit: AuditEntry[] = [
      {
        id: 2,
        actor_id: '11111111-1111-4111-8111-111111111111',
        action: 'hide_post',
        target_type: 'post',
        target_id: 'topic000-0000-4000-8000-000000000005',
        details: { hidden: true },
        created_at: new Date(now - 7200000).toISOString(),
      },
      {
        id: 1,
        actor_id: '11111111-1111-4111-8111-111111111111',
        action: 'verify_user',
        target_type: 'profile',
        target_id: '55555555-5555-4555-8555-555555555555',
        details: { verified: true },
        created_at: new Date(now - 10800000).toISOString(),
      },
    ];
    return {
      posts: sortDesc([...getGuestPosts(), ...demoPosts]),
      profiles: [
        ...Object.values(demoProfiles).map((profile, index) => ({
          ...profile,
          is_admin: index === 0 ? true : profile.is_admin,
          verified: index === 0 ? true : profile.verified,
        })),
        guestProfile,
      ],
      reports: [...readLocalReports(), ...demoReports],
      audit: demoAudit,
      alerts: readLocalAlerts(),
      migrationRequired: false,
    };
  }

  const [postsRes, profilesRes, reportsRes, auditRes, alertsRes] = await Promise.all([
    supabase
      .from('posts')
      .select('id, author_id, body, media_path, category, created_at, hidden, profiles:author_id(id, display_name, avatar_path, bio, created_at, verified, is_admin, banned), likes(count)')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase.from('profiles').select('*').order('display_name').limit(200),
    supabase.from('reports').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('admin_audit_log').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('alerts').select('*').order('created_at', { ascending: false }).limit(100),
  ]);

  if (postsRes.error) throw postsRes.error;
  if (profilesRes.error) throw profilesRes.error;
  if (reportsRes.error) throw reportsRes.error;
  if (auditRes.error) throw auditRes.error;
  if (alertsRes.error) throw alertsRes.error;

  const posts = ((postsRes.data ?? []) as any[]).map((row) => {
    const likes: any[] = row.likes ?? [];
    return {
      id: row.id,
      author_id: row.author_id,
      body: row.body,
      media_path: row.media_path,
      category: row.category,
      created_at: row.created_at,
      hidden: row.hidden ?? false,
      author: row.profiles as Profile,
      like_count: likes.length,
      liked_by_me: false,
    } as Post;
  });

  return {
    posts,
    profiles: (profilesRes.data ?? []) as Profile[],
    reports: (reportsRes.data ?? []) as Report[],
    audit: (auditRes.data ?? []) as AuditEntry[],
    alerts: ((alertsRes.data ?? []) as any[]).map(alertFromRow),
    migrationRequired: false,
  };
}

export async function adminDeletePost(id: string): Promise<void> {
  if (!supabaseConfigured || !supabase) return;
  const { error } = await supabase.rpc('admin_delete_post', { p_post_id: id });
  if (error) throw error;
}

export async function adminSetPostHidden(id: string, hidden: boolean): Promise<void> {
  if (!supabaseConfigured || !supabase) return;
  const { error } = await supabase.rpc('admin_set_post_hidden', { p_post_id: id, p_hidden: hidden });
  if (error) throw error;
}

export async function adminSetProfileFlag(id: string, field: 'verified' | 'is_admin', value: boolean): Promise<void> {
  if (!supabaseConfigured || !supabase) return;
  const { error } = field === 'verified'
    ? await supabase.rpc('admin_set_profile_verified', { p_profile_id: id, p_verified: value })
    : await supabase.rpc('admin_set_profile_admin', { p_profile_id: id, p_is_admin: value });
  if (error) throw error;
}

export async function adminSetProfileBanned(id: string, banned: boolean, reason: string): Promise<void> {
  if (!supabaseConfigured || !supabase) return;
  const { error } = await supabase.rpc('admin_set_profile_banned', {
    p_profile_id: id,
    p_banned: banned,
    p_reason: reason,
  });
  if (error) throw error;
}

export async function adminSetReportStatus(id: string, status: 'resolved' | 'dismissed'): Promise<void> {
  if (!supabaseConfigured || !supabase) {
    const reports = readLocalReports();
    const report = reports.find((item) => item.id === id);
    if (report) {
      report.status = status;
      report.resolved_at = new Date().toISOString();
      saveLocalReports(reports);
    }
    return;
  }
  const { error } = await supabase.rpc('admin_set_report_status', { p_report_id: id, p_status: status });
  if (error) throw error;
}

export async function reportPost(postId: string, reason: string, userId: string | null): Promise<void> {
  if (!supabaseConfigured || !supabase) {
    const reports = readLocalReports();
    const existing = reports.find(
      (item) => item.post_id === postId && item.reporter_id === (userId ?? 'guest') && item.status === 'open',
    );
    if (existing) {
      existing.reason = reason;
      existing.created_at = new Date().toISOString();
    } else {
      reports.unshift({
        id: `local-report-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        post_id: postId,
        reporter_id: userId ?? 'guest',
        reason,
        status: 'open',
        created_at: new Date().toISOString(),
      });
    }
    saveLocalReports(reports);
    return;
  }
  if (!userId) throw new Error('auth_required');
  const { error } = await supabase.rpc('report_post', {
    p_post_id: postId,
    p_reason: reason.slice(0, 500),
  });
  if (error) throw error;
}

export interface AlertInput {
  title: string;
  description: string;
  category: string;
  priority: 'Haute' | 'Moyenne' | 'Info';
  verified: boolean;
  source: string;
  location: string;
  action: string;
}

export async function fetchAlerts(): Promise<AlertItem[]> {
  if (!supabaseConfigured || !supabase) return readLocalAlerts();
  const { data, error } = await supabase
    .from('alerts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return ((data ?? []) as any[]).map(alertFromRow);
}

export async function adminPushAlert(input: AlertInput): Promise<AlertItem> {
  if (!supabaseConfigured || !supabase) {
    const alert: AlertItem = {
      id: `local-alert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: input.title,
      description: input.description,
      category: input.category,
      priority: input.priority,
      verified: input.verified,
      source: input.source,
      location: input.location,
      time: '',
      action: input.action,
      created_at: new Date().toISOString(),
    };
    saveLocalAlerts([alert, ...readLocalAlerts()]);
    window.dispatchEvent(new Event('bv-alerts-updated'));
    return alert;
  }

  const { data, error } = await supabase.rpc('admin_push_alert', {
    p_title: input.title,
    p_description: input.description,
    p_category: input.category,
    p_priority: input.priority,
    p_verified: input.verified,
    p_source: input.source,
    p_location: input.location,
    p_action: input.action,
  });
  if (error) throw error;
  const { data: row, error: fetchError } = await supabase
    .from('alerts')
    .select('*')
    .eq('id', data)
    .single();
  if (fetchError) throw fetchError;
  return alertFromRow(row);
}

export async function adminDeleteAlert(id: string): Promise<void> {
  if (!supabaseConfigured || !supabase) {
    saveLocalAlerts(readLocalAlerts().filter((alert) => alert.id !== id));
    window.dispatchEvent(new Event('bv-alerts-updated'));
    return;
  }
  const { error } = await supabase.rpc('admin_delete_alert', { p_alert_id: id });
  if (error) throw error;
}

export function subscribeToAlerts(onAlert: (alert: AlertItem) => void): () => void {
  if (!supabaseConfigured || !supabase) {
    let known = new Set(readLocalAlerts().map((alert) => alert.id));
    const emitNew = () => {
      const list = [...readLocalAlerts()].reverse();
      for (const alert of list) {
        if (!known.has(alert.id)) {
          known.add(alert.id);
          onAlert(alert);
        }
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === LOCAL_ALERTS_KEY) emitNew();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('bv-alerts-updated', emitNew);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('bv-alerts-updated', emitNew);
    };
  }

  const client = supabase;
  const channel = client
    .channel('bverte-alerts-realtime')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'alerts' },
      (payload: any) => {
        if (payload?.new) onAlert(alertFromRow(payload.new));
      },
    )
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}
