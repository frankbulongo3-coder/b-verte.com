import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaArrowLeft, FaCalendarDays, FaHashtag, FaHeart, FaNewspaper } from 'react-icons/fa6';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import { fetchProfile } from '../lib/api';
import type { Post, Profile } from '../lib/types';

export default function ProfilePage() {
  const { id } = useParams();
  const [data, setData] = useState<{ profile: Profile; posts: Post[] } | null | undefined>(undefined);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    fetchProfile(id)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null));
    return () => {
      alive = false;
    };
  }, [id]);

  const totalLikes = useMemo(() => (data?.posts ?? []).reduce((s, p) => s + p.like_count, 0), [data]);

  const topTag = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of data?.posts ?? []) {
      for (const m of p.body.toLowerCase().match(/#[\p{L}\p{N}_]+/gu) ?? []) {
        counts.set(m, (counts.get(m) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }, [data]);

  return (
    <main className="max-w-xl mx-auto px-3 sm:px-4 py-4 pb-28 space-y-4">
      <Link to="/feed" className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-800 hover:underline">
        <FaArrowLeft size={13} aria-hidden /> Retour au fil
      </Link>

      {data === undefined && <div className="bg-white rounded-[1.4rem] ring-1 ring-green-950/[0.06] h-44 animate-pulse" aria-busy="true" />}
      {data === null && (
        <div className="bg-white rounded-[1.4rem] ring-1 ring-green-950/[0.06] px-4 py-10 text-center">
          <p className="font-display font-bold tracking-tight">Profil introuvable</p>
        </div>
      )}

      {data && (
        <>
          <section className="bg-white rounded-[1.4rem] ring-1 ring-green-950/[0.06] shadow-[0_1px_2px_rgba(20,40,28,0.05)] px-5 py-5">
            <div className="flex items-center gap-4">
              <span className="rounded-full ring-[3px] ring-green-600/15 shrink-0">
                <Avatar profile={data.profile} size={68} />
              </span>
              <div className="min-w-0">
                <h1 className="font-display font-extrabold tracking-tight text-[1.35rem] leading-tight truncate">
                  {data.profile.display_name}
                </h1>
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-neutral-400 mt-1">
                  <FaCalendarDays size={10} aria-hidden />
                  Membre depuis{' '}
                  {new Date(data.profile.created_at).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                </p>
              </div>
            </div>
            {data.profile.bio && (
              <p className="text-[15px] leading-relaxed text-neutral-700 mt-4">{data.profile.bio}</p>
            )}

            {/* Profile infographic stats */}
            <dl className="grid grid-cols-3 divide-x divide-neutral-100 bg-green-50/70 ring-1 ring-green-600/10 rounded-2xl mt-5 py-3.5">
              <div className="px-2 text-center">
                <dd className="font-display font-extrabold text-lg leading-none flex items-center justify-center gap-1.5 text-green-950">
                  <FaNewspaper size={13} className="text-green-600" aria-hidden />
                  {data.posts.length}
                </dd>
                <dt className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-neutral-500 mt-1.5">
                  Publications
                </dt>
              </div>
              <div className="px-2 text-center">
                <dd className="font-display font-extrabold text-lg leading-none flex items-center justify-center gap-1.5 text-green-950">
                  <FaHeart size={13} className="text-green-600" aria-hidden />
                  {totalLikes.toLocaleString('fr-FR')}
                </dd>
                <dt className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-neutral-500 mt-1.5">
                  Mentions reçues
                </dt>
              </div>
              <div className="px-2 text-center">
                <dd className="font-display font-extrabold text-[15px] leading-none flex items-center justify-center gap-1 text-green-950 truncate">
                  <FaHashtag size={11} className="text-green-600 shrink-0" aria-hidden />
                  <span className="truncate">{topTag ? topTag.slice(1) : '—'}</span>
                </dd>
                <dt className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-neutral-500 mt-1.5">
                  Thème favori
                </dt>
              </div>
            </dl>
          </section>

          {data.posts.length === 0 ? (
            <p className="bg-white rounded-[1.4rem] ring-1 ring-green-950/[0.06] px-4 py-8 text-center text-sm text-neutral-500">
              Aucune publication pour ce profil.
            </p>
          ) : (
            <div className="space-y-4">
              {data.posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
