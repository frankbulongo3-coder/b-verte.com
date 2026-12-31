import { supabase, supabaseConfigured } from './supabase';
import { demoPosts, demoProfiles } from './demo';
import type { Post, Profile } from './types';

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
    reader.onerror = () => reject(new Error("Impossible de lire l'image."));
    reader.readAsDataURL(file);
  });
}

export async function createPost(params: {
  authorId: string | null;
  body: string;
  file: File | null;
  category?: string;
}): Promise<Post> {
  const body = params.body.trim();
  if (!body) throw new Error('Le texte de la publication est requis.');

  // Logged-in users publish to Supabase; guests publish locally (no account).
  if (supabaseConfigured && supabase && params.authorId) {
    let mediaPath: string | null = null;
    if (params.file) {
      const ext = params.file.name.split('.').pop()?.toLowerCase() || 'jpg';
      mediaPath = `${params.authorId}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('media')
        .upload(mediaPath, params.file, { contentType: params.file.type || undefined });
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
      author: (profile as Profile) ?? { id: params.authorId, display_name: 'Vous', avatar_path: null, bio: '', created_at: (data as any).created_at },
      like_count: 0,
      liked_by_me: false,
    };
  }

  // Guest / demo-mode local publish, persisted in this browser only.
  const media_path = params.file ? await fileToDataUrl(params.file) : null;
  const author: Profile = params.authorId
    ? { id: params.authorId, display_name: 'Vous', avatar_path: null, bio: '', created_at: new Date().toISOString() }
    : guestProfile;
  const post: Post = {
    id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    author_id: author.id,
    body,
    media_path,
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
  /** True when the backend is configured but the admin migration is missing. */
  migrationRequired: boolean;
}

export async function fetchAdminData(): Promise<AdminData> {
  if (!supabaseConfigured || !supabase) {
    return {
      posts: sortDesc([...getGuestPosts(), ...demoPosts]),
      profiles: [...Object.values(demoProfiles), guestProfile],
      migrationRequired: false,
    };
  }

  const [postsRes, profilesRes] = await Promise.all([
    supabase
      .from('posts')
      .select('id, author_id, body, media_path, category, created_at, hidden, profiles:author_id(id, display_name, avatar_path, bio, created_at, verified, is_admin), likes(count)')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase.from('profiles').select('*').order('display_name').limit(200),
  ]);

  if (postsRes.error) throw postsRes.error;
  if (profilesRes.error) throw profilesRes.error;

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
    migrationRequired: false,
  };
}

export async function adminDeletePost(id: string): Promise<void> {
  if (!supabaseConfigured || !supabase) return;
  const { error } = await supabase.from('posts').delete().eq('id', id);
  if (error) throw error;
}

export async function adminSetPostHidden(id: string, hidden: boolean): Promise<void> {
  if (!supabaseConfigured || !supabase) return;
  const { error } = await supabase.from('posts').update({ hidden }).eq('id', id);
  if (error) throw error;
}

export async function adminSetProfileFlag(id: string, field: 'verified' | 'is_admin', value: boolean): Promise<void> {
  if (!supabaseConfigured || !supabase) return;
  const { error } = await supabase.from('profiles').update({ [field]: value }).eq('id', id);
  if (error) throw error;
}
