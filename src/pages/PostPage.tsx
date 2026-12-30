import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PiArrowLeft, PiPaperPlaneTilt } from 'react-icons/pi';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import { fetchPost, guestProfile } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useLang, localeOf } from '../lib/i18n';
import type { Post, Profile } from '../lib/types';

interface CommentItem { name: string; text: string; time: string }

function loadUserComments(postId: string): CommentItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(`bv-comments-${postId}`) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export default function PostPage() {
  const { t, lang } = useLang();
  const SEED_COMMENTS_LOCAL: CommentItem[] = [
    { name: 'Marie Ndala', text: t.postCard.seed1, time: lang === 'en' ? '2h ago' : 'il y a 2 h' },
    { name: 'Club RFI Beni', text: t.postCard.seed2, time: lang === 'en' ? '5h ago' : 'il y a 5 h' },
  ];
  const { id } = useParams();
  const { user, loading } = useAuth();
  const [post, setPost] = useState<Post | null | undefined>(undefined);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [draft, setDraft] = useState('');

  const me: Profile = user
    ? { id: user.id, display_name: (user.user_metadata?.display_name as string) || user.email?.split('@')[0] || t.common.you, avatar_path: null, bio: '', created_at: user.created_at }
    : guestProfile;

  useEffect(() => {
    if (!id || loading) return;
    let alive = true;
    fetchPost(id, user?.id ?? null)
      .then((p) => {
        if (!alive) return;
        setPost(p);
        setComments([...SEED_COMMENTS_LOCAL, ...loadUserComments(id)]);
        if (location.hash === '#comments') {
          setTimeout(() => document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth' }), 150);
        }
      })
      .catch(() => alive && setPost(null));
    return () => {
      alive = false;
    };
  }, [id, user?.id, loading]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !id) return;
    const item: CommentItem = {
      name: me.display_name,
      text,
      time: new Date().toLocaleDateString(localeOf(lang), { day: 'numeric', month: 'short' }),
    };
    const mine = [...loadUserComments(id), item];
    try { localStorage.setItem(`bv-comments-${id}`, JSON.stringify(mine)); } catch { /* ignore */ }
    setComments((c) => [...c, item]);
    setDraft('');
  };

  return (
    <main className="max-w-xl lg:max-w-2xl mx-auto px-3 sm:px-4 py-4 pb-28 space-y-4">
      <Link to="/feed" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-800 hover:underline">
        <PiArrowLeft size={13} aria-hidden /> {t.common.backToFeed}
      </Link>

      {post === undefined && <div className="bg-white rounded-[1.4rem] ring-1 ring-line h-64 animate-pulse" aria-busy="true" />}
      {post === null && (
        <div className="bg-white rounded-[1.4rem] ring-1 ring-line px-4 py-10 text-center">
          <p className="font-display font-bold tracking-tight">{t.postPage.notFoundTitle}</p>
          <p className="text-sm text-muted mt-1">{t.postPage.notFoundText}</p>
        </div>
      )}
      {post && <PostCard post={post} linkCard={false} />}

      {post && (
        <section id="comments" className="bg-white rounded-[1.4rem] ring-1 ring-line px-5 py-4 scroll-mt-24" aria-label={t.postPage.comments}>
          <h2 className="font-display font-bold tracking-tight text-[15px]">
            {t.postPage.comments} <span className="font-mono text-[11px] text-muted font-medium">({comments.length})</span>
          </h2>

          <ul className="mt-4 space-y-4">
            {comments.map((c, i) => (
              <li key={i} className="flex gap-3">
                <Avatar profile={{ id: c.name, display_name: c.name, avatar_path: null, bio: '', created_at: '' }} size={36} />
                <div className="min-w-0">
                  <p className="text-[13px]">
                    <strong className="font-display font-bold">{c.name}</strong>{' '}
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted">{c.time}</span>
                  </p>
                  <p className="text-[14px] leading-relaxed text-neutral-700 mt-0.5 whitespace-pre-wrap break-words">{c.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <form onSubmit={submit} className="flex items-center gap-2.5 mt-5 pt-4 border-t border-line">
            <Avatar profile={me} size={38} />
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={user ? t.postPage.addCommentUser : t.postPage.addCommentGuest}
              aria-label={t.postPage.addCommentAria}
              className="flex-1 min-w-0 bg-appbg ring-1 ring-line rounded-full px-4 py-2.5 text-[14px] outline-none focus:ring-brand-600/40 placeholder:text-muted"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label={t.postPage.sendCommentAria}
              className="w-10 h-10 rounded-full bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0 shadow shadow-brand-700/25 transition active:scale-95"
            >
              <PiPaperPlaneTilt size={14} aria-hidden />
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
