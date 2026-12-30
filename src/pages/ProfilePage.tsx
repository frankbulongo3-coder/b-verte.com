import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa6';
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

  return (
    <main className="max-w-xl mx-auto px-3 sm:px-4 py-4 pb-24 space-y-4">
      <Link to="/feed" className="text-sm text-green-800 font-medium hover:underline inline-block">
        <FaArrowLeft size={14} className="inline -mt-0.5" aria-hidden /> Retour au fil
      </Link>

      {data === undefined && <div className="bg-white rounded-2xl border border-green-100 h-40 animate-pulse" aria-busy="true" />}
      {data === null && (
        <div className="bg-white rounded-2xl border border-green-100 px-4 py-10 text-center">
          <p className="font-semibold">Profil introuvable</p>
        </div>
      )}

      {data && (
        <>
          <section className="bg-white rounded-2xl border border-green-100 px-4 py-5 flex items-center gap-4">
            <Avatar profile={data.profile} size={64} />
            <div className="min-w-0">
              <h1 className="font-bold text-lg leading-tight truncate">{data.profile.display_name}</h1>
              {data.profile.bio && <p className="text-sm text-neutral-600 mt-0.5">{data.profile.bio}</p>}
              <p className="text-xs text-neutral-400 mt-1">
                {data.posts.length} publication{data.posts.length > 1 ? 's' : ''} · Membre depuis{' '}
                {new Date(data.profile.created_at).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
              </p>
            </div>
          </section>

          {data.posts.length === 0 ? (
            <p className="bg-white rounded-2xl border border-green-100 px-4 py-8 text-center text-sm text-neutral-500">
              Aucune publication pour ce profil.
            </p>
          ) : (
            data.posts.map((post) => <PostCard key={post.id} post={post} />)
          )}
        </>
      )}
    </main>
  );
}
