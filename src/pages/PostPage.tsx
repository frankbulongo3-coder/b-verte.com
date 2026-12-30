import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa6';
import PostCard from '../components/PostCard';
import { fetchPost } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Post } from '../lib/types';

export default function PostPage() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const [post, setPost] = useState<Post | null | undefined>(undefined);

  useEffect(() => {
    if (!id || loading) return;
    let alive = true;
    fetchPost(id, user?.id ?? null)
      .then((p) => alive && setPost(p))
      .catch(() => alive && setPost(null));
    return () => {
      alive = false;
    };
  }, [id, user?.id, loading]);

  return (
    <main className="max-w-xl mx-auto px-3 sm:px-4 py-4 pb-24">
      <Link to="/feed" className="text-sm text-green-800 font-medium hover:underline inline-block mb-3">
        <FaArrowLeft size={14} className="inline -mt-0.5" aria-hidden /> Retour au fil
      </Link>
      {post === undefined && <div className="bg-white rounded-2xl border border-green-100 h-64 animate-pulse" aria-busy="true" />}
      {post === null && (
        <div className="bg-white rounded-2xl border border-green-100 px-4 py-10 text-center">
          <p className="font-semibold">Publication introuvable</p>
          <p className="text-sm text-neutral-500 mt-1">Ce lien n'existe plus ou a été déplacé.</p>
        </div>
      )}
      {post && <PostCard post={post} linkCard={false} />}
    </main>
  );
}
