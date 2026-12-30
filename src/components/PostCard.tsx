import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PiCheckCircle, PiBookmarkFill, PiCheck, PiHeartFill, PiHeartbeat, PiLeaf, PiLightbulb, PiBookmark, PiChatTeardrop, PiHeart, PiShareNetwork, PiSolarPanel,
} from 'react-icons/pi';
import Avatar from './Avatar';
import { mediaUrl } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { toggleLike } from '../lib/api';
import { relativeTimeFr, type Post } from '../lib/types';

function CategoryIcon({ category }: { category: string }) {
  const c = category.toLowerCase();
  if (c.includes('énergie') || c.includes('energie')) return <PiSolarPanel size={10} aria-hidden />;
  if (c.includes('santé') || c.includes('sante')) return <PiHeartbeat size={10} aria-hidden />;
  if (c.includes('innovation')) return <PiLightbulb size={10} aria-hidden />;
  return <PiLeaf size={10} aria-hidden />;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '');
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

function renderBody(body: string) {
  const parts = body.split(/(\s+)/);
  return parts.map((part, i) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a key={i} href={part} target="_blank" rel="noreferrer" className="text-brand-700 font-medium underline decoration-brand-600/30 underline-offset-2 break-all" onClick={(e) => e.stopPropagation()}>
          {part}
        </a>
      );
    }
    if (part.startsWith('#')) {
      return (
        <span key={i} className="text-brand-700 font-semibold">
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
  const [saved, setSaved] = useState<boolean>(() => readJson<string[]>('bv-bookmarks', []).includes(initial.id));
  const commentCount = 2 + readJson<unknown[]>(`bv-comments-${initial.id}`, []).length;
  const { user } = useAuth();
  const navigate = useNavigate();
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

  const onComment = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/post/${post.id}#comments`);
  };

  const onSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const ids = readJson<string[]>('bv-bookmarks', []).filter((x) => x !== post.id);
    if (!saved) ids.push(post.id);
    try { localStorage.setItem('bv-bookmarks', JSON.stringify(ids)); } catch { /* ignore */ }
    setSaved(!saved);
  };

  const actionCls =
    'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold ring-1 transition active:scale-95 bg-white text-neutral-600 ring-neutral-200 hover:ring-brand-600/30 hover:text-brand-800';

  const inner = (
    <>
      <div className="flex items-center gap-3 px-5 pt-4">
        <Link to={`/profile/${post.author.id}`} onClick={(e) => e.stopPropagation()} className="shrink-0 rounded-full ring-2 ring-brand-600/10">
          <Avatar profile={post.author} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            to={`/profile/${post.author.id}`}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 font-display font-bold text-[15px] leading-tight tracking-tight text-ink truncate hover:text-brand-800"
          >
            <span className="truncate">{post.author.display_name}</span>
            {post.author.verified && <PiCheckCircle size={13} className="text-brand-600 shrink-0" aria-label="Compte vérifié" />}
          </Link>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted mt-0.5">
            {relativeTimeFr(post.created_at)}
            {post.author.username ? <span className="normal-case tracking-normal"> · @{post.author.username}</span> : null}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-brand-700 bg-brand-50 ring-1 ring-brand-600/15 rounded-full px-2.5 py-1 shrink-0">
          <CategoryIcon category={post.category || 'Vert'} />
          {post.category || 'Vert'}
        </span>
      </div>

      {img && (
        <img src={img} alt={post.body.slice(0, 120)} className="w-full aspect-[16/10] object-cover bg-brand-50 mt-4" loading="lazy" />
      )}

      <div className="px-5 py-4">
        {post.body && (
          <p className="text-[15px] leading-[1.65] text-neutral-800 whitespace-pre-wrap break-words">{renderBody(post.body)}</p>
        )}
        <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-line">
          <button
            onClick={onLike}
            disabled={busy}
            aria-pressed={post.liked_by_me}
            aria-label={post.liked_by_me ? 'Retirer la mention' : 'Mentionner'}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold transition active:scale-95 ${
              post.liked_by_me
                ? 'bg-brand-700 text-white shadow-sm shadow-brand-700/25'
                : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:ring-brand-600/30 hover:text-brand-800'
            }`}
          >
            {post.liked_by_me ? <PiHeartFill size={14} aria-hidden /> : <PiHeart size={14} aria-hidden />}
            {post.like_count > 0 ? post.like_count : ''}
          </button>
          <button onClick={onComment} aria-label="Commenter" className={actionCls}>
            <PiChatTeardrop size={14} aria-hidden />
            <span className="font-mono text-[11px]">{commentCount}</span>
          </button>
          <button
            onClick={onShare}
            aria-label="Copier le lien de la publication"
            className={`${actionCls} ${copied ? 'text-brand-800 ring-brand-600/30 bg-brand-50' : ''}`}
          >
            {copied ? <PiCheck size={12} aria-hidden /> : <PiShareNetwork size={12} aria-hidden />}
            <span className="hidden sm:inline">{copied ? 'Lien copié' : 'Partager'}</span>
          </button>
          <button
            onClick={onSave}
            aria-pressed={saved}
            aria-label={saved ? 'Retirer des favoris' : 'Enregistrer'}
            className={`ml-auto w-8 h-8 rounded-full flex items-center justify-center ring-1 transition active:scale-95 ${
              saved ? 'bg-solar-400/20 text-amber-600 ring-solar-400/50' : 'bg-white text-neutral-500 ring-neutral-200 hover:text-brand-800 hover:ring-brand-600/30'
            }`}
          >
            {saved ? <PiBookmarkFill size={13} aria-hidden /> : <PiBookmark size={13} aria-hidden />}
          </button>
        </div>
      </div>
    </>
  );

  const cls =
    'block bg-white rounded-[1.4rem] ring-1 ring-line shadow-[0_1px_2px_rgba(23,37,29,0.05),0_10px_30px_-14px_rgba(7,91,54,0.18)] overflow-hidden hover:shadow-[0_2px_4px_rgba(23,37,29,0.06),0_18px_40px_-16px_rgba(7,91,54,0.28)] transition-shadow';
  return linkCard ? (
    <Link to={`/post/${post.id}`} className={cls}>
      {inner}
    </Link>
  ) : (
    <article className={cls}>{inner}</article>
  );
}
