import { supabase, supabaseConfigured } from './supabase';
import { demoPosts, demoProfiles } from './demo';
import type { Post, Profile } from './types';

type PostRow = {
  id: string;
  author_id: string;
  body: string;
  media_path: string | null;
  category: string;
  created_at: string;
};

function withDemoLikes(post: Post): Post {
  let liked: string[] = [];
  try {
    liked = JSON.parse(localStorage.getItem('bv-demo-likes') || '[]');
  } catch {
    liked = [];
  }
  const isLiked = liked.includes(post.id);
  return { ...post, liked_by_me: isLiked, like_count: post.like_count + (isLiked ? 1 : 0) };
}

export async function fetchFeed(userId: string | null): Promise<Post[]> {
  if (!supabaseConfigured || !supabase) {
    return demoPosts.map(withDemoLikes);
  }
  const { data, error } = await supabase
    .from('posts')
    .select('id, author_id, body, media_path, category, created_at, profiles:author_id(id, display_name, avatar_path, bio, created_at), likes(count, user_id)')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []).map((row: any) => {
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
}

export async function fetchPost(id: string, userId: string | null): Promise<Post | null> {
  if (!supabaseConfigured || !supabase) {
    const p = demoPosts.find((x) => x.id === id);
    return p ? withDemoLikes(p) : null;
  }
  const feed = await fetchFeed(userId);
  return feed.find((p) => p.id === id) ?? null;
}

export async function fetchProfile(
  id: string,
): Promise<{ profile: Profile; posts: Post[] } | null> {
  if (!supabaseConfigured || !supabase) {
    const profile = demoProfiles[id];
    if (!profile) return null;
    return { profile, posts: demoPosts.filter((p) => p.author_id === id).map(withDemoLikes) };
  }
  const [{ data: profile, error }, posts] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).single(),
    fetchFeed(null),
  ]);
  if (error || !profile) return null;
  return { profile: profile as Profile, posts: posts.filter((p) => p.author_id === id) };
}

export async function toggleLike(post: Post, userId: string): Promise<Post> {
  if (!supabaseConfigured || !supabase) {
    let liked: string[] = [];
    try {
      liked = JSON.parse(localStorage.getItem('bv-demo-likes') || '[]');
    } catch {
      liked = [];
    }
    const next = post.liked_by_me ? liked.filter((x) => x !== post.id) : [...liked, post.id];
    localStorage.setItem('bv-demo-likes', JSON.stringify(next));
    const idx = demoPosts.findIndex((p) => p.id === post.id);
    if (idx >= 0) demoPosts[idx] = { ...demoPosts[idx], liked_by_me: !post.liked_by_me };
    return {
      ...post,
      liked_by_me: !post.liked_by_me,
      like_count: post.like_count + (post.liked_by_me ? -1 : 1),
    };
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

export async function createPost(params: {
  authorId: string;
  body: string;
  file: File | null;
}): Promise<Post> {
  const body = params.body.trim();
  if (!body) throw new Error('Le texte de la publication est requis.');

  if (!supabaseConfigured || !supabase) {
    const author: Profile = {
      id: params.authorId || '33333333-3333-4333-8333-333333333333',
      display_name: 'Vous',
      avatar_path: null,
      bio: '',
      created_at: new Date().toISOString(),
    };
    const post: Post = {
      id: `local-${Date.now()}`,
      author_id: author.id,
      body,
      media_path: params.file ? URL.createObjectURL(params.file) : null,
      category: 'Vert',
      created_at: new Date().toISOString(),
      author,
      like_count: 0,
      liked_by_me: false,
    };
    demoPosts.unshift(post);
    return post;
  }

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
    .insert({ author_id: params.authorId, body, media_path: mediaPath, category: 'Vert' })
    .select('id, author_id, body, media_path, category, created_at')
    .single();
  if (error) throw error;
  const row = data as PostRow;
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', params.authorId).single();
  return {
    ...row,
    author: (profile as Profile) ?? { id: params.authorId, display_name: 'Vous', avatar_path: null, bio: '', created_at: row.created_at },
    like_count: 0,
    liked_by_me: false,
  };
}
