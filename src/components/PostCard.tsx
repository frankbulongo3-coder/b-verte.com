import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PiCheckCircle, PiBookmarkFill, PiCheck, PiHeartbeat, PiLeaf, PiLightbulb, PiBookmark,
  PiChatTeardrop, PiFlag, PiPaperPlaneTilt, PiShareNetwork, PiSolarPanel, PiThumbsUp, PiThumbsUpFill,
} from 'react-icons/pi';
import Avatar from './Avatar';
import { mediaUrl } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { guestProfile, reportPost, toggleLike } from '../lib/api';
import { type Post, type Profile } from '../lib/types';
import { useLang, relativeTime, catLabel, localeOf } from '../lib/i18n';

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

interface CardComment { name: string; text: string; time: string }



const SEED_LIKES = [4, 2];

function loadUserComments(postId: string): CardComment[] {
  const v = readJson<unknown[]>(`bv-comments-${postId}`, []);
  return Array.isArray(v) ? (v as CardComment[]) : [];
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
  const { t, lang } = useLang();
  const SEED_COMMENTS: CardComment[] = [
    { name: 'Marie Ndala', text: t.postCard.seed1, time: lang === 'en' ? '2h ago' : 'il y a 2 h' },
    { name: 'Club RFI Beni', text: t.postCard.seed2, time: lang === 'en' ? '5h ago' : 'il y a 5 h' },
  ];
  const [post, setPost] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState<boolean>(() => readJson<string[]>('bv-bookmarks', []).includes(initial.id));
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<CardComment[]>(() => [
    ...SEED_COMMENTS,
    ...loadUserComments(initial.id),
  ]);
  const [draft, setDraft] = useState('');
  const [commentLiked, setCommentLiked] = useState<Record<number, boolean>>({});
  const [shares, setShares] = useState<number>(() => {
    const v = readJson<number>(`bv-shares-${initial.id}`, 0);
    return typeof v === 'number' && v > 0 ? v : 0;
  });
  const [showReport, setShowReport] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);
  const [reportMessage, setReportMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const img = mediaUrl(post.media_path);

  const me: Profile = user
    ? { id: user.id, display_name: (user.user_metadata?.display_name as string) || user.email?.split('@')[0] || t.common.you, avatar_path: null, bio: '', created_at: user.created_at }
    : guestProfile;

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
    const next = shares + 1;
    setShares(next);
    try { localStorage.setItem(`bv-shares-${post.id}`, JSON.stringify(next)); } catch { /* ignore */ }
    try {
      await navigator.clipboard.writeText(`${location.origin}/post/${post.id}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  const toggleComments = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !showComments;
    setShowComments(next);
    if (next) setTimeout(() => inputRef.current?.focus(), 60);
  };

  const onSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const ids = readJson<string[]>('bv-bookmarks', []).filter((x) => x !== post.id);
    if (!saved) ids.push(post.id);
    try { localStorage.setItem('bv-bookmarks', JSON.stringify(ids)); } catch { /* ignore */ }
    setSaved(!saved);
  };

  const toggleReport = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowReport((open) => !open);
    setReportMessage(null);
  };

  const sendReport = async (reason: string) => {
    if (reportBusy) return;
    setReportBusy(true);
    setReportMessage(null);
    try {
      await reportPost(post.id, reason, user?.id ?? null);
      setReportMessage(t.postCard.reportSent);
      setShowReport(false);
    } catch (err: any) {
      setReportMessage(err?.message === 'auth_required' ? t.postCard.reportLogin : t.postCard.reportFailed);
    } finally {
      setReportBusy(false);
    }
  };

  const submitComment = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const text = draft.trim();
    if (!text) return;
    const item: CardComment = {
      name: me.display_name,
      text,
      time: new Date().toLocaleDateString(localeOf(lang), { day: 'numeric', month: 'short' }),
    };
    const mine = [...loadUserComments(post.id), item];
    try { localStorage.setItem(`bv-comments-${post.id}`, JSON.stringify(mine)); } catch { /* ignore */ }
    setComments((cs) => [...cs, item]);
    setDraft('');
  };

  const toggleCommentLike = (idx: number) =>
    setCommentLiked((s) => ({ ...s, [idx]: !s[idx] }));

  const barBtn =
    'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[13px] font-semibold transition active:scale-[0.97]';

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
            {post.author.verified && <PiCheckCircle size={13} className="text-brand-600 shrink-0" aria-label={t.common.verifiedAccount} />}
          </Link>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted mt-0.5">
            {relativeTime(post.created_at, lang)}
            {post.author.username ? <span className="normal-case tracking-normal"> · @{post.author.username}</span> : null}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-brand-700 bg-brand-50 ring-1 ring-brand-600/15 rounded-full px-2.5 py-1 shrink-0">
          <CategoryIcon category={post.category || 'Vert'} />
          {catLabel(post.category || 'Vert', lang)}
        </span>
      </div>

      {img && (
        <img src={img} alt={post.body.slice(0, 120)} className="w-full aspect-[16/10] object-cover bg-brand-50 mt-4" loading="lazy" />
      )}

      <div className="px-5 py-4">
        {post.body && (
          <p className="text-[15px] leading-[1.65] text-neutral-800 whitespace-pre-wrap break-words">{renderBody(post.body)}</p>
        )}

        {/* Facebook-style counts row */}
        <div className="flex items-center justify-between gap-2 pt-2.5 text-[13px] text-neutral-500">
          {post.like_count > 0 ? (
            <button
              onClick={onLike}
              disabled={busy}
              aria-label={post.liked_by_me ? t.postCard.likeAriaRemove : t.postCard.likeAriaAdd}
              className="inline-flex items-center gap-1.5 hover:underline active:scale-[0.97] transition disabled:opacity-60"
            >
              <span className="w-[18px] h-[18px] rounded-full bg-brand-600 text-white flex items-center justify-center shadow-sm shadow-brand-700/30" aria-hidden>
                <PiThumbsUpFill size={10} />
              </span>
              <span className="font-medium">{post.like_count.toLocaleString(localeOf(lang))}</span>
            </button>
          ) : (
            <span aria-hidden />
          )}
          <span className="inline-flex items-center gap-2.5 shrink-0">
            <button onClick={toggleComments} aria-expanded={showComments} className="hover:underline active:scale-[0.97] transition">
              {t.postCard.commentsCount.replace('{n}', String(comments.length))}
            </button>
            {shares > 0 && <span>{t.postCard.sharesCount.replace('{n}', String(shares))}</span>}
          </span>
        </div>

        {/* Action bar, J’aime / Commenter / Partager, BVERTE colours */}
        <div className="flex items-center gap-1 mt-2 pt-1 border-t border-line">
          <button
            onClick={onLike}
            disabled={busy}
            aria-pressed={post.liked_by_me}
            aria-label={post.liked_by_me ? t.postCard.likeAriaRemove : t.postCard.likeAriaAdd}
            className={`${barBtn} disabled:opacity-60 ${
              post.liked_by_me ? 'text-brand-700 font-bold hover:bg-brand-50' : 'text-neutral-500 hover:bg-brand-50 hover:text-brand-700'
            }`}
          >
            <span key={post.liked_by_me ? 'liked' : 'unliked'} className="bv-pop inline-flex" aria-hidden>
              {post.liked_by_me ? (
                <PiThumbsUpFill size={17} className="text-brand-600" />
              ) : (
                <PiThumbsUp size={17} />
              )}
            </span>
            {post.liked_by_me ? t.postCard.liked : t.postCard.like}
          </button>

          <button
            onClick={toggleComments}
            aria-expanded={showComments}
            aria-label={t.postCard.comment}
            className={`${barBtn} ${showComments ? 'bg-brand-50 text-brand-700 font-bold' : 'text-neutral-500 hover:bg-brand-50 hover:text-brand-700'}`}
          >
            <PiChatTeardrop size={17} aria-hidden />
            {t.postCard.comment}
          </button>

          <button
            onClick={onShare}
            aria-label={t.postCard.shareAria}
            className={`${barBtn} ${copied ? 'text-brand-700 font-bold bg-brand-50' : 'text-neutral-500 hover:bg-brand-50 hover:text-brand-700'}`}
          >
            {copied ? <PiCheck size={16} aria-hidden /> : <PiShareNetwork size={16} aria-hidden />}
            {copied ? t.postCard.linkCopied : t.postCard.share}
          </button>

          <button
            onClick={onSave}
            aria-pressed={saved}
            aria-label={saved ? t.postCard.unsave : t.postCard.save}
            className={`ml-1 w-9 h-9 shrink-0 rounded-full flex items-center justify-center transition active:scale-90 ${
              saved ? 'bg-solar-400/20 text-amber-600' : 'text-neutral-400 hover:bg-brand-50 hover:text-brand-700'
            }`}
          >
            {saved ? <PiBookmarkFill size={16} aria-hidden /> : <PiBookmark size={16} aria-hidden />}
          </button>
          <button
            type="button"
            onClick={toggleReport}
            aria-expanded={showReport}
            aria-label={t.postCard.reportAria}
            className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center transition active:scale-90 ${
              showReport ? 'bg-red-50 text-red-600' : 'text-neutral-400 hover:bg-red-50 hover:text-red-600'
            }`}
          >
            <PiFlag size={16} aria-hidden />
          </button>
        </div>

        {showReport && (
          <div
            className="mt-2 rounded-2xl bg-appbg ring-1 ring-line p-3"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <p className="text-[12px] font-semibold text-neutral-700">{t.postCard.reportTitle}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {[t.postCard.reportSpam, t.postCard.reportHarassment, t.postCard.reportFalse, t.postCard.reportOther].map((reason) => (
                <button
                  key={reason}
                  type="button"
                  disabled={reportBusy}
                  onClick={() => void sendReport(reason)}
                  className="rounded-full bg-white ring-1 ring-line px-3 py-1.5 text-[12px] font-semibold text-neutral-600 transition hover:text-brand-800 hover:ring-brand-600/30 active:scale-95 disabled:opacity-50"
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
        )}
        {reportMessage && <p className="mt-2 px-1 text-[12px] text-muted">{reportMessage}</p>}

        {/* Inline comments (Facebook-style thread on the card) */}
        {showComments && (
          <div className="mt-2 border-t border-line pt-3" onClick={(e) => e.stopPropagation()}>
            <ul className="space-y-3">
              {comments.map((c, i) => {
                const liked = !!commentLiked[i];
                const count = (SEED_LIKES[i] ?? 0) + (liked ? 1 : 0);
                return (
                  <li key={i} className="flex gap-2.5">
                    <Avatar profile={{ id: c.name, display_name: c.name, avatar_path: null, bio: '', created_at: '' } as Profile} size={32} />
                    <div className="min-w-0 bg-appbg ring-1 ring-line/70 rounded-[1.1rem] rounded-tl-md px-3 py-2">
                      <p className="text-[13px] leading-snug text-neutral-800 whitespace-pre-wrap break-words">
                        <strong className="font-display font-bold text-[12px] tracking-tight text-ink">{c.name}</strong>{' '}
                        {c.text}{' '}
                        <button
                          type="button"
                          onClick={() => toggleCommentLike(i)}
                          aria-pressed={liked}
                          className={`inline-flex items-center gap-1 align-middle text-[11px] font-semibold transition active:scale-95 ${liked ? 'text-brand-700' : 'text-muted hover:text-brand-700'}`}
                        >
                          <PiThumbsUpFill size={11} aria-hidden />
                          {t.postCard.like}{count > 0 ? ` · ${count}` : ''}
                        </button>{' '}
                        <button
                          type="button"
                          onClick={() => inputRef.current?.focus()}
                          className="align-middle text-[11px] font-semibold text-muted hover:text-brand-700 transition active:scale-95"
                        >
                          {t.postCard.reply}
                        </button>{' '}
                        <span className="font-mono font-normal text-[10px] uppercase tracking-wider text-muted">{c.time}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <form onSubmit={submitComment} className="flex items-center gap-2 mt-3.5">
              <Avatar profile={me} size={32} />
              <input
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t.postCard.commentPlaceholder}
                aria-label={t.postCard.commentPlaceholder.replace('…', '')}
                className="flex-1 min-w-0 bg-appbg ring-1 ring-line rounded-full px-3.5 py-2 text-[13px] outline-none focus:ring-brand-600/40 placeholder:text-muted"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label={t.postCard.sendComment}
                className="w-9 h-9 rounded-full bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0 shadow shadow-brand-700/25 transition active:scale-90"
              >
                <PiPaperPlaneTilt size={14} aria-hidden />
              </button>
            </form>
          </div>
        )}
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
