import { useEffect, useState } from 'react';
import { mediaUrl } from '../lib/supabase';
import { isLocalMediaPath, resolveLocalMediaUrl } from '../lib/localMedia';
import type { Post } from '../lib/types';

function isVideoMedia(post: Post): boolean {
  if (post.media_type?.startsWith('video/')) return true;
  const path = post.media_path || '';
  if (path.startsWith('idb://video/')) return true;
  if (path.startsWith('data:video/')) return true;
  return /\.(mp4|mov|webm|3gp|m4v|ogv|avi)(\?|#|$)/i.test(path);
}

/**
 * Renders the post image or video. Remote Supabase media resolves through the
 * public bucket; guest/demo videos live in IndexedDB and resolve to a local
 * object URL that is revoked when the card unmounts.
 */
export default function PostMedia({ post }: { post: Post }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const video = isVideoMedia(post);

  useEffect(() => {
    let alive = true;
    let objectUrl: string | null = null;
    setUrl(null);
    setFailed(false);

    if (!post.media_path) return () => undefined;

    if (isLocalMediaPath(post.media_path)) {
      resolveLocalMediaUrl(post.media_path)
        .then((resolved) => {
          if (!alive) {
            if (resolved) URL.revokeObjectURL(resolved);
            return;
          }
          objectUrl = resolved;
          setUrl(resolved);
          if (!resolved) setFailed(true);
        })
        .catch(() => {
          if (alive) setFailed(true);
        });
    } else {
      setUrl(mediaUrl(post.media_path));
    }

    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [post.media_path]);

  if (!post.media_path || failed) return null;

  if (!url) {
    return (
      <div
        className={`mt-4 w-full animate-pulse rounded-none bg-brand-50 ${video ? 'aspect-video' : 'aspect-[16/10]'}`}
        aria-hidden
      />
    );
  }

  if (video) {
    return (
      <div className="mt-4" onClick={(event) => event.stopPropagation()}>
        <video
          src={url}
          controls
          playsInline
          preload="metadata"
          className="w-full max-h-[70vh] bg-black object-contain"
        />
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={post.body.slice(0, 120) || 'Image'}
      className="mt-4 w-full aspect-[16/10] object-cover bg-brand-50"
      loading="lazy"
    />
  );
}
