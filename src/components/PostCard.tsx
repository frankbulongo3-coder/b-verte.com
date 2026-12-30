import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaCheck, FaHeart, FaLeaf, FaRegHeart, FaShareNodes } from 'react-icons/fa6';
import Avatar from './Avatar';
import { mediaUrl } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { toggleLike } from '../lib/api';
import { relativeTimeFr, type Post } from '../lib/types';

function renderBody(body: string) {
  const parts = body.split(/(\s+)/);
  return parts.map((part, i) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a key={i} href={part} target="_blank" rel="noreferrer" className="text-green-700 font-medium underline decoration-green-300 underline-offset-2 break-all" onClick={(e) => e.stopPropagation()}>
          {part}
        </a>
      );
    }
    if (part.startsWith('#')) {
      return (
        <span key={i} className="text-green-700 font-semibold">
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
  const [copied, setCopied] = useState(false);
  const { user } = useAuth();
  const img = mediaUrl(post.media_path);

  const onLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      setPost(await toggleLike(post, user?.id ?? null));
    } catch {
      /* keep previous state on error */
    } finally {
      setBusy(false);
    }
  };

  const onShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(`${location.origin}/post/${post.id}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  const inner = (
    <>
      <div className="flex items-center gap-3 px-5 pt-4">
        <Link to={`/profile/${post.author.id}`} onClick={(e) => e.stopPropagation()} className="shrink-0 rounded-full ring-2 ring-green-600/10">
          <Avatar profile={post.author} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            to={`/profile/${post.author.id}`}
            onClick={(e) => e.stopPropagation()}
            className="block font-display font-bold text-[15px] leading-tight tracking-tight text-neutral-900 truncate hover:text-green-800"
          >
            {post.author.display_name}
          </Link>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-400 mt-0.5">
            {relativeTimeFr(post.created_at)}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-green-700 bg-green-50 ring-1 ring-green-600/15 rounded-full px-2.5 py-1">
          <FaLeaf size={10} aria-hidden />
          {post.category || 'Vert'}
        </span>
      </div>

      {img && (
        <img src={img} alt={post.body.slice(0, 120)} className="w-full aspect-[16/10] object-cover bg-green-100 mt-4" loading="lazy" />
      )}

      <div className="px-5 py-4">
        {post.body && (
          <p className="text-[15px] leading-[1.65] text-neutral-800 whitespace-pre-wrap break-words">{renderBody(post.body)}</p>
        )}
        <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-neutral-100">
          <button
            onClick={onLike}
            disabled={busy}
            aria-pressed={post.liked_by_me}
            aria-label={post.liked_by_me ? 'Retirer la mention' : 'Mentionner'}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition active:scale-95 ${
              post.liked_by_me
                ? 'bg-green-700 text-white shadow-sm shadow-green-700/25'
                : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:ring-green-600/30 hover:text-green-800'
            }`}
          >
            {post.liked_by_me ? <FaHeart size={14} aria-hidden /> : <FaRegHeart size={14} aria-hidden />}
            {post.like_count > 0 ? post.like_count : ''}
          </button>
          <button
            onClick={onShare}
            aria-label="Copier le lien de la publication"
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 transition active:scale-95 ${
              copied
                ? 'bg-green-50 text-green-800 ring-green-600/25'
                : 'bg-white text-neutral-500 ring-neutral-200 hover:ring-green-600/30 hover:text-green-800'
            }`}
          >
            {copied ? <FaCheck size={12} aria-hidden /> : <FaShareNodes size={12} aria-hidden />}
            {copied ? 'Lien copié' : 'Partager'}
          </button>
          <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-300">Publication</span>
        </div>
      </div>
    </>
  );

  const cls =
    'block bg-white rounded-[1.4rem] ring-1 ring-green-950/[0.06] shadow-[0_1px_2px_rgba(20,40,28,0.05),0_10px_30px_-14px_rgba(20,60,35,0.18)] overflow-hidden hover:shadow-[0_2px_4px_rgba(20,40,28,0.06),0_18px_40px_-16px_rgba(20,60,35,0.28)] transition-shadow';
  return linkCard ? (
    <Link to={`/post/${post.id}`} className={cls}>
      {inner}
    </Link>
  ) : (
    <article className={cls}>{inner}</article>
  );
}
