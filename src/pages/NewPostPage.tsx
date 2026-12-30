import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FaArrowLeft, FaCamera, FaCircleCheck, FaEarthAfrica, FaFloppyDisk, FaHashtag, FaImage, FaLeaf, FaLocationDot,
  FaTriangleExclamation, FaUser, FaUserGroup, FaVideo,
} from 'react-icons/fa6';
import { useAuth } from '../context/AuthContext';
import { createPost } from '../lib/api';

const TYPES = [
  { id: 'texte', label: 'Texte', icon: <FaLeaf size={13} aria-hidden /> },
  { id: 'image', label: 'Image', icon: <FaImage size={14} aria-hidden /> },
  { id: 'video', label: 'Vidéo', icon: <FaVideo size={14} aria-hidden /> },
  { id: 'alerte', label: 'Alerte', icon: <FaTriangleExclamation size={13} aria-hidden /> },
] as const;

const TOPICS = ['Climat', 'Énergie', 'Santé', 'Innovation', 'Agriculture', 'Environnement'];
const AUDIENCES = [
  { id: 'public', label: 'Public', icon: <FaEarthAfrica size={13} aria-hidden /> },
  { id: 'community', label: 'Communauté', icon: <FaUserGroup size={13} aria-hidden /> },
  { id: 'followers', label: 'Abonnés', icon: <FaUser size={12} aria-hidden /> },
];


interface Draft { body: string; topic: string; location: string; hashtags: string; type: string }

export default function NewPostPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [type, setType] = useState<string>('texte');
  const [topic, setTopic] = useState('Climat');
  const [audience, setAudience] = useState('public');
  const [body, setBody] = useState('');
  const [location, setLocation] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('bv-draft');
      if (raw) {
        const d = JSON.parse(raw) as Draft;
        setBody(d.body || '');
        setTopic(d.topic || 'Climat');
        setLocation(d.location || '');
        setHashtags(d.hashtags || '');
        setType(d.type || 'texte');
        setDraftRestored(true);
      }
    } catch { /* ignore */ }
  }, []);

  const onFile = (f: File | null) => {
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  const saveDraft = () => {
    try {
      localStorage.setItem('bv-draft', JSON.stringify({ body, topic, location, hashtags, type } satisfies Draft));
      setDraftSaved(true);
      setTimeout(() => setDraftSaved(false), 1800);
    } catch { /* ignore */ }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parts = [body.trim()];
    if (location.trim()) parts.push(`Lieu : ${location.trim()}`);
    const tags = hashtags.split(/\s+/).map((t) => t.trim()).filter(Boolean).map((t) => (t.startsWith('#') ? t : `#${t}`));
    if (tags.length) parts.push(tags.join(' '));
    const finalBody = parts.join('\n');
    setBusy(true);
    try {
      await createPost({ authorId: user?.id ?? null, body: finalBody, file, category: topic });
      try { localStorage.removeItem('bv-draft'); } catch { /* ignore */ }
      navigate('/feed');
    } catch (err: any) {
      setError(err?.message || 'Échec de la publication');
    } finally {
      setBusy(false);
    }
  };

  const accept = type === 'video' ? 'video/*' : type === 'image' ? 'image/*' : 'image/*,video/*';
  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold transition active:scale-95 ${
      active ? 'bg-brand-700 text-white shadow-sm shadow-brand-700/25' : 'bg-white text-neutral-600 ring-1 ring-line hover:text-brand-800 hover:ring-brand-600/30'
    }`;

  return (
    <main className="max-w-xl lg:max-w-2xl mx-auto px-3 sm:px-4 py-4 pb-28">
      <Link to="/feed" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-800 hover:underline mb-3">
        <FaArrowLeft size={13} aria-hidden /> Retour au fil
      </Link>

      <section className="bg-white rounded-[1.4rem] ring-1 ring-line shadow-[0_1px_2px_rgba(23,37,29,0.05)] px-5 py-5">
        <h1 className="font-display font-extrabold tracking-tight text-xl text-brand-950">Créer une publication</h1>
        {!user && (
          <p className="text-xs bg-brand-50 border border-brand-600/15 text-brand-800 rounded-xl px-3 py-2 mt-3">
            👤 Mode invité : aucun compte requis. Ta publication s’affiche dans le fil (elle reste sur cet appareil).
          </p>
        )}
        {draftRestored && (
          <p className="flex items-center justify-between gap-2 text-xs bg-solar-400/15 border border-solar-400/40 text-amber-800 rounded-xl px-3 py-2 mt-3">
            <span>Brouillon restauré depuis ta dernière visite.</span>
            <button onClick={() => setDraftRestored(false)} className="font-bold shrink-0 hover:underline">Fermer</button>
          </p>
        )}

        <form onSubmit={submit} className="mt-4 space-y-4">
          <fieldset>
            <legend className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted mb-2">Type de publication</legend>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <button key={t.id} type="button" onClick={() => setType(t.id)} aria-pressed={type === t.id} className={chip(type === t.id)}>
                  {t.icon} {t.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted mb-2">Sujet</legend>
            <div className="flex flex-wrap gap-2">
              {TOPICS.map((t) => (
                <button key={t} type="button" onClick={() => setTopic(t)} aria-pressed={topic === t} className={chip(topic === t)}>
                  {t}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="body" className="sr-only">Texte de la publication</label>
            <textarea
              id="body"
              required
              rows={5}
              maxLength={2000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Agissons ensemble pour protéger l’environnement…"
              className="w-full rounded-2xl bg-appbg ring-1 ring-line px-4 py-3 text-[15px] leading-relaxed outline-none focus:ring-2 focus:ring-brand-600/50 resize-y placeholder:text-muted"
            />
            <p className="font-mono text-[10px] text-muted text-right mt-1">{body.length}/2000</p>
          </div>

          {preview && (
            file?.type.startsWith('video') ? (
              <video src={preview} controls className="w-full aspect-video object-cover rounded-2xl bg-brand-50" />
            ) : (
              <img src={preview} alt="Aperçu" className="w-full aspect-[16/10] object-cover rounded-2xl bg-brand-50" />
            )
          )}

          <div className="grid sm:grid-cols-2 gap-2.5">
            <div className="relative">
              <FaLocationDot size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden />
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Lieu (ex. Beni, Nord-Kivu)"
                aria-label="Lieu de la publication"
                className="w-full rounded-full bg-appbg ring-1 ring-line pl-10 pr-3 py-2.5 text-[14px] outline-none focus:ring-brand-600/40 placeholder:text-muted"
              />
            </div>
            <div className="relative">
              <FaHashtag size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden />
              <input
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                placeholder="Hashtags (ex. ClimateAction)"
                aria-label="Hashtags"
                className="w-full rounded-full bg-appbg ring-1 ring-line pl-10 pr-3 py-2.5 text-[14px] outline-none focus:ring-brand-600/40 placeholder:text-muted"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex cursor-pointer items-center gap-2 bg-brand-50 hover:bg-brand-100 ring-1 ring-brand-600/15 text-brand-800 text-sm font-semibold rounded-full px-4 py-2 transition active:scale-95">
              <FaCamera size={15} aria-hidden /> {type === 'video' ? 'Ajouter une vidéo' : 'Ajouter un média'}
              <input type="file" accept={accept} className="sr-only" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
            </label>
            {file && <span className="text-xs text-muted truncate max-w-[45%]">{file.name}</span>}
          </div>

          <fieldset>
            <legend className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted mb-2">Audience</legend>
            <div className="flex flex-wrap gap-2">
              {AUDIENCES.map((a) => (
                <button key={a.id} type="button" onClick={() => setAudience(a.id)} aria-pressed={audience === a.id} className={chip(audience === a.id)}>
                  {a.icon} {a.label}
                </button>
              ))}
            </div>
          </fieldset>

          {error && <p className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-3 py-2 text-sm">{error}</p>}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={saveDraft}
              className="inline-flex items-center gap-2 bg-white text-brand-800 font-display font-bold text-sm rounded-full px-5 py-3 ring-1 ring-brand-600/25 hover:bg-brand-50 transition active:scale-95"
            >
              {draftSaved ? <FaCircleCheck size={14} aria-hidden /> : <FaFloppyDisk size={14} aria-hidden />}
              {draftSaved ? 'Brouillon enregistré' : 'Enregistrer'}
            </button>
            <button disabled={busy || !body.trim()} className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-display font-bold rounded-full py-3 shadow-lg shadow-brand-700/25 transition active:scale-[0.98]">
              {busy ? 'Publication…' : 'Publier'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
