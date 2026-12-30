import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Avatar from './Avatar';
import { mediaUrl } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { toggleLike } from '../lib/api';
import { relativeTimeFr, type Post } from '../lib/types';

function renderBody(body: string) {
  // Linkify URLs and #hashtags, plain text otherwise.
  const parts = body.split(/(\s+)/);
  return parts.map((part, i) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a key={i} href={part} target="_blank" rel="noreferrer" className="text-green-700 underline break-all" onClick={(e) => e.stopPropagation()}>
          {part}
        </a>
      );
    }
    if (part.startsWith('#')) {
      return (
        <span key={i} className="text-green-700 font-medium">
          {part}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export default function PostCard({ post: initial, linkCard = true }: { post: Post; linkCard?: boolean }) {
  const [post, setPost] = useState(initial);
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const img = mediaUrl(post.media_path);

  const onLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    if (!user) {
      navigate(`/auth?reason=auth_required&from=${encodeURIComponent(location.pathname)}`);
      return;
    }
    setBusy(true);
    try {
      setPost(await toggleLike(post, user.id));
    } catch {
      /* keep previous state on error */
    } finally {
      setBusy(false);
    }
  };

  const inner = (
    <>
      <div className="flex items-center gap-3 px-4 pt-4">
        <Link to={`/profile/${post.author.id}`} onClick={(e) => e.stopPropagation()} className="shrink-0">
          <Avatar profile={post.author} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            to={`/profile/${post.author.id}`}
            onClick={(e) => e.stopPropagation()}
            className="block font-semibold text-[15px] leading-tight truncate hover:underline"
          >
            {post.author.display_name}
          </Link>
          <p className="text-xs text-neutral-500">{relativeTimeFr(post.created_at)}</p>
        </div>
        <span className="text-xs font-semibold text-green-800 bg-green-100 border border-green-200 rounded-full px-2.5 py-1">
          {post.category || 'Vert'}
        </span>
      </div>

      {img && (
        <img src={img} alt={post.body.slice(0, 120)} className="w-full aspect-[4/3] object-cover bg-green-100 mt-3" loading="lazy" />
      )}

      <div className="px-4 py-3">
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">{renderBody(post.body)}</p>
        <div className="flex items-center gap-2 mt-3 pt-1">
          <button
            onClick={onLike}
            disabled={busy}
            aria-pressed={post.liked_by_me}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
              post.liked_by_me ? 'bg-green-600 text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-green-50'
            }`}
          >
            <span aria-hidden>{post.liked_by_me ? '💚' : '🤍'}</span>
            {post.like_count > 0 ? post.like_count : ''}
          </button>
          <span className="text-xs text-neutral-400 ml-auto">Voir la publication</span>
        </div>
      </div>
    </>
  );

  const cls = 'block bg-white rounded-2xl border border-green-100 shadow-sm overflow-hidden hover:shadow transition';
  return linkCard ? (
    <Link to={`/post/${post.id}`} className={cls}>
      {inner}
    </Link>
  ) : (
    <article className={cls}>{inner}</article>
  );
}
