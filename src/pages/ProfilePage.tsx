import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  FaArrowLeft, FaCircleCheck, FaBriefcase, FaCalendarDays, FaCheck, FaCommentDots, FaHashtag,
  FaHeart, FaLocationDot, FaNewspaper, FaShareNodes, FaUsers,
} from 'react-icons/fa6';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import { fetchProfile, GUEST_ID } from '../lib/api';
import { conversations, projects } from '../lib/showcase';
import { useAuth } from '../context/AuthContext';
import type { Post, Profile } from '../lib/types';

const DEMO_META: Record<string, Partial<Profile>> = {
  '11111111-1111-4111-8111-111111111111': { location: 'Beni, Nord-Kivu', organization: 'Club RFI', occupation: 'Éducation environnementale', interests: ['Climat', 'Assainissement', 'Jeunesse'] },
  '55555555-5555-4555-8555-555555555555': { location: 'Bukavu, Sud-Kivu', organization: 'Club RFI', occupation: 'Actions communautaires', interests: ['Climat', 'Santé'] },
  '22222222-2222-4222-8222-222222222222': { location: 'Bukavu, Sud-Kivu', organization: 'Fondation Save Life', occupation: 'Bénévolat & santé', interests: ['Santé', 'Éducation des enfants'] },
  '66666666-6666-4666-8666-666666666666': { location: 'Bukavu, Sud-Kivu', occupation: 'Reboisement', interests: ['Climat', 'Agriculture'] },
};

function hashOf(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export default function ProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState<{ profile: Profile; posts: Post[] } | null | undefined>(undefined);
  const [tab, setTab] = useState<'Publications' | 'Projets' | 'Médias' | 'À propos'>('Publications');
  const [following, setFollowing] = useState<boolean>(() => {
    try { return JSON.parse(localStorage.getItem('bv-following') || '[]').includes(id); } catch { return false; }
  });
  const [copied, setCopied] = useState(false);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // 0 when at the top of the profile, 1 once scrolled ~180px (picture has "moved" to top-right)
  const progress = Math.min(1, Math.max(0, scrollY / 180));

  useEffect(() => {
    if (!id) return;
    let alive = true;
    fetchProfile(id)
      .then((d) => alive && setData(d ? { ...d, profile: { ...d.profile, ...(DEMO_META[d.profile.id] ?? {}) } } : d))
      .catch(() => alive && setData(null));
    return () => {
      alive = false;
    };
  }, [id]);

  const totalLikes = useMemo(() => (data?.posts ?? []).reduce((s, p) => s + p.like_count, 0), [data]);
  const topTag = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of data?.posts ?? []) {
      for (const m of p.body.toLowerCase().match(/#[\p{L}\p{N}_]+/gu) ?? []) counts.set(m, (counts.get(m) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }, [data]);

  if (data === undefined) {
    return (
      <main className="max-w-xl lg:max-w-3xl mx-auto px-3 sm:px-4 py-4 pb-28">
        <div className="bg-white rounded-[1.4rem] ring-1 ring-line h-52 animate-pulse" aria-busy="true" />
      </main>
    );
  }
  if (data === null) {
    return (
      <main className="max-w-xl mx-auto px-4 py-10 pb-28 text-center">
        <p className="font-display font-bold tracking-tight">Profil introuvable</p>
        <Link to="/feed" className="inline-block mt-3 text-brand-700 font-bold text-sm hover:underline">← Retour au fil</Link>
      </main>
    );
  }

  const { profile, posts } = data;
  const isSelf = (user && user.id === profile.id) || profile.id === GUEST_ID;
  const followers = 120 + (hashOf(profile.id) % 1400);
  const followingCount = 40 + (hashOf(profile.id + 'f') % 400);
  const username = `@${profile.display_name.trim().split(/\s+/).join('')}`;
  const conv = conversations.find((c) => c.name === profile.display_name);
  const media = posts.map((p) => p.media_path).filter((m): m is string => Boolean(m && m.startsWith('/')));
  const toggleFollow = () => {
    const next = !following;
    setFollowing(next);
    try {
      const ids: string[] = JSON.parse(localStorage.getItem('bv-following') || '[]');
      localStorage.setItem('bv-following', JSON.stringify(next ? [...new Set([...ids, profile.id])] : ids.filter((x) => x !== profile.id)));
    } catch { /* ignore */ }
  };
  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}/profile/${profile.id}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  };

  return (
    <main className="max-w-xl lg:max-w-3xl mx-auto pb-28">
      {/* Scroll-linked mini profile picture — animates in at the top-right as you scroll */}
      <div
        aria-hidden
        className="fixed top-[76px] z-40 pointer-events-none transition-opacity duration-150"
        style={{
          right: 'max(1rem, calc((100vw - 48rem) / 2 + 1rem))',
          opacity: progress,
          transform: `translateY(${((1 - progress) * -14).toFixed(1)}px) scale(${(0.75 + progress * 0.25).toFixed(3)})`,
        }}
      >
        <span className="block rounded-full bg-white p-0.5 shadow-[0_10px_28px_-8px_rgba(7,91,54,0.45)] ring-1 ring-brand-600/20">
          <Avatar profile={profile} size={42} />
        </span>
      </div>
      <div className="relative">
        <img src="/demo/earth-hands.jpg" alt="" className="h-40 sm:h-48 w-full object-cover sm:rounded-b-[1.6rem]" />
        <Link to="/feed" aria-label="Retour" className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/85 backdrop-blur flex items-center justify-center text-brand-900 shadow active:scale-95 transition">
          <FaArrowLeft size={14} aria-hidden />
        </Link>
        <button onClick={share} aria-label="Partager le profil" className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/85 backdrop-blur flex items-center justify-center text-brand-900 shadow active:scale-95 transition">
          {copied ? <FaCheck size={13} aria-hidden /> : <FaShareNodes size={13} aria-hidden />}
        </button>
      </div>

      <div className="px-4 -mt-12 relative">
        <div className="flex items-end gap-3">
          <span
            className="rounded-full ring-4 ring-white shadow-lg shrink-0 bg-white origin-bottom-left"
            style={{
              transform: `translateX(${(progress * 26).toFixed(1)}px) translateY(${(progress * 8).toFixed(1)}px) scale(${(1 - progress * 0.22).toFixed(3)})`,
              opacity: 1 - progress * 0.3,
            }}
          >
            <Avatar profile={profile} size={84} />
          </span>
          <span className="flex-1" />
          {isSelf ? (
            <Link to="/settings" className="bg-brand-600 hover:bg-brand-700 text-white font-display font-bold text-[13px] rounded-full px-4 py-2.5 shadow-sm shadow-brand-700/25 active:scale-95 transition mb-1">
              Modifier le profil
            </Link>
          ) : (
            <span className="flex gap-2 mb-1">
              <button onClick={toggleFollow} aria-pressed={following} className={`font-display font-bold text-[13px] rounded-full px-4 py-2.5 transition active:scale-95 ${following ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-600/25' : 'bg-brand-600 text-white shadow-sm shadow-brand-700/25 hover:bg-brand-700'}`}>
                {following ? '✓ Suivi' : 'Suivre'}
              </button>
              <Link to={conv ? `/messages/${conv.id}` : '/messages'} aria-label={`Message à ${profile.display_name}`} className="w-10 h-10 rounded-full bg-white ring-1 ring-line text-brand-800 flex items-center justify-center active:scale-95 transition">
                <FaCommentDots size={15} aria-hidden />
              </Link>
            </span>
          )}
        </div>

        <h1 className="font-display font-extrabold tracking-tight text-[1.45rem] leading-tight mt-3 flex items-center gap-1.5">
          <span className="truncate">{profile.display_name}</span>
          {profile.verified && <FaCircleCheck size={18} className="text-brand-600 shrink-0" aria-label="Compte vérifié" />}
        </h1>
        <p className="text-sm text-muted">{username}</p>
        {profile.bio && <p className="text-[15px] leading-relaxed text-neutral-700 mt-2">{profile.bio}</p>}

        <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2.5 text-[13px] text-neutral-600">
          {profile.location && <span className="inline-flex items-center gap-1.5"><FaLocationDot size={12} className="text-brand-600" aria-hidden /> {profile.location}</span>}
          {profile.occupation && <span className="inline-flex items-center gap-1.5"><FaBriefcase size={12} className="text-brand-600" aria-hidden /> {profile.occupation}{profile.organization ? ` · ${profile.organization}` : ''}</span>}
          <span className="inline-flex items-center gap-1.5">
            <FaCalendarDays size={12} className="text-brand-600" aria-hidden />
            Membre depuis {new Date(profile.created_at).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
          </span>
        </div>

        {profile.interests && profile.interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {profile.interests.map((i) => (
              <span key={i} className="inline-flex items-center gap-1 bg-brand-50 ring-1 ring-brand-600/15 text-brand-800 text-[12px] font-semibold rounded-full px-2.5 py-1">
                <FaHashtag size={9} aria-hidden /> {i}
              </span>
            ))}
          </div>
        )}

        {/* Stats infographic */}
        <dl className="grid grid-cols-4 divide-x divide-line bg-white ring-1 ring-line rounded-[1.2rem] mt-4 py-3.5 shadow-[0_1px_2px_rgba(23,37,29,0.05)]">
          {[
            { icon: <FaUsers size={12} className="text-brand-600" aria-hidden />, value: followers.toLocaleString('fr-FR'), label: 'Abonnés' },
            { icon: <FaUsers size={12} className="text-brand-600" aria-hidden />, value: followingCount.toLocaleString('fr-FR'), label: 'Abonnements' },
            { icon: <FaNewspaper size={12} className="text-brand-600" aria-hidden />, value: String(posts.length), label: 'Publications' },
            { icon: <FaHeart size={12} className="text-brand-600" aria-hidden />, value: totalLikes.toLocaleString('fr-FR'), label: 'Mentions' },
          ].map((s) => (
            <div key={s.label} className="px-1.5 text-center min-w-0">
              <dd className="font-display font-extrabold text-[17px] leading-none flex items-center justify-center gap-1 text-brand-950">{s.icon}{s.value}</dd>
              <dt className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.14em] text-muted mt-1.5 truncate">{s.label}</dt>
            </div>
          ))}
        </dl>
        {topTag && (
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted mt-2.5 px-1">
            Thème favori : <span className="text-brand-700 font-bold">{topTag}</span>
          </p>
        )}

        <div className="flex gap-5 mt-5 border-b border-line" role="tablist" aria-label="Sections du profil">
          {(['Publications', 'Projets', 'Médias', 'À propos'] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`pb-2.5 text-sm font-display font-bold transition ${tab === t ? 'text-brand-700 border-b-[3px] border-brand-600 -mb-px' : 'text-neutral-500 hover:text-brand-800'}`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="py-4 space-y-4">
          {tab === 'Publications' && (
            posts.length === 0 ? (
              <p className="bg-white rounded-[1.3rem] ring-1 ring-line px-4 py-8 text-center text-sm text-muted">Aucune publication pour ce profil.</p>
            ) : (
              posts.map((post) => <PostCard key={post.id} post={post} />)
            )
          )}
          {tab === 'Projets' && (
            <div className="grid sm:grid-cols-2 gap-3">
              {projects.slice(0, 2).map((p) => (
                <Link key={p.id} to="/projects" className="bg-white rounded-[1.2rem] ring-1 ring-line overflow-hidden hover:ring-brand-600/25 transition group">
                  <img src={p.image} alt="" className="h-28 w-full object-cover" loading="lazy" />
                  <div className="px-4 py-3">
                    <p className="font-display font-bold tracking-tight truncate group-hover:text-brand-800">{p.title}</p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-muted mt-0.5">{p.location} · {p.progress}%</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
          {tab === 'Médias' && (
            media.length === 0 ? (
              <p className="bg-white rounded-[1.3rem] ring-1 ring-line px-4 py-8 text-center text-sm text-muted">Aucun média partagé pour le moment.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {media.map((m, i) => (
                  <img key={i} src={m} alt="" className="aspect-square w-full object-cover rounded-xl bg-brand-50" loading="lazy" />
                ))}
              </div>
            )
          )}
          {tab === 'À propos' && (
            <div className="bg-white rounded-[1.3rem] ring-1 ring-line px-4 py-4 space-y-2.5 text-[14px] text-neutral-700">
              {profile.bio && <p className="leading-relaxed">{profile.bio}</p>}
              {profile.location && <p><strong className="text-ink">Localisation :</strong> {profile.location}</p>}
              {profile.organization && <p><strong className="text-ink">Organisation :</strong> {profile.organization}</p>}
              {profile.occupation && <p><strong className="text-ink">Occupation :</strong> {profile.occupation}</p>}
              <p><strong className="text-ink">Membre depuis :</strong> {new Date(profile.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p><strong className="text-ink">Publications :</strong> {posts.length} · <strong className="text-ink">Mentions reçues :</strong> {totalLikes.toLocaleString('fr-FR')}</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
