import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import PostCard from '../components/PostCard';
import { fetchFeed } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Post } from '../lib/types';

export default function FeedPage() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    let alive = true;
    fetchFeed(user?.id ?? null)
      .then((p) => alive && setPosts(p))
      .catch((e) => alive && setError(e.message || 'Erreur de chargement'));
    return () => {
      alive = false;
    };
  }, [user?.id, loading]);

  return (
    <main className="max-w-xl mx-auto px-3 sm:px-4 py-4 space-y-4 pb-24">
      <div className="flex items-end justify-between px-1">
        <div>
          <h1 className="text-xl font-bold text-green-900">Fil d'actualité</h1>
          <p className="text-xs text-neutral-500">Connecter · Vérifier · Alerter · Former · Agir</p>
        </div>
        <Link to="/new" className="bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-full px-4 py-2">
          + Publier
        </Link>
      </div>

      {error && (
        <p className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
          Impossible de charger le fil pour le moment. ({error})
        </p>
      )}

      {posts === null && !error && (
        <div className="space-y-4" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-green-100 h-64 animate-pulse" />
          ))}
        </div>
      )}

      {posts !== null && posts.length === 0 && (
        <div className="bg-white rounded-2xl border border-green-100 px-4 py-10 text-center">
          <Sprout size={40} strokeWidth={1.6} className="mx-auto mb-2 text-green-600" aria-hidden />
          <p className="font-semibold">Aucune publication pour le moment</p>
          <p className="text-sm text-neutral-500 mt-1">Le fil se remplira dès les premières publications.</p>
          <Link to="/new" className="inline-block mt-4 bg-green-600 text-white font-semibold rounded-full px-5 py-2 text-sm">
            Publier la première action
          </Link>
        </div>
      )}

      {posts?.map((post) => <PostCard key={post.id} post={post} />)}
    </main>
  );
}
