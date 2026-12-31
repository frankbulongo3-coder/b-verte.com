import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PiArrowLeft, PiCamera, PiCheckCircle, PiGlobeHemisphereEast, PiFloppyDisk, PiHash, PiImage, PiLeaf, PiMapPin, PiWarning, PiUser, PiUsersThree, PiVideoCamera,
} from 'react-icons/pi';
import { useAuth } from '../context/AuthContext';
import { createPost } from '../lib/api';
import { useLang, catLabel } from '../lib/i18n';
import DrcMap from '../components/DrcMap';
import { DRC_CITIES } from '../lib/drc';

const TYPES = [
  { id: 'texte', label: 'Texte', icon: <PiLeaf size={13} aria-hidden /> },
  { id: 'image', label: 'Image', icon: <PiImage size={14} aria-hidden /> },
  { id: 'video', label: 'Vidéo', icon: <PiVideoCamera size={14} aria-hidden /> },
  { id: 'alerte', label: 'Alerte', icon: <PiWarning size={13} aria-hidden /> },
] as const;

const TOPICS = ['Climat', 'Énergie', 'Santé', 'Innovation', 'Agriculture', 'Environnement'];
const AUDIENCES = [
  { id: 'public', label: 'Public', icon: <PiGlobeHemisphereEast size={13} aria-hidden /> },
  { id: 'community', label: 'Communauté', icon: <PiUsersThree size={13} aria-hidden /> },
  { id: 'followers', label: 'Abonnés', icon: <PiUser size={12} aria-hidden /> },
];


interface Draft { body: string; topic: string; location: string; hashtags: string; type: string }

export default function NewPostPage() {
  const { t, lang } = useLang();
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
  const [showMap, setShowMap] = useState(false);
  const selectedCity = DRC_CITIES.find((city) => location.trim().toLowerCase().startsWith(city.name.toLowerCase()));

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
    if (location.trim()) parts.push(`${t.newPost.locationPrefix}${location.trim()}`);
    const tags = hashtags.split(/\s+/).map((t) => t.trim()).filter(Boolean).map((t) => (t.startsWith('#') ? t : `#${t}`));
    if (tags.length) parts.push(tags.join(' '));
    const finalBody = parts.join('\n');
    setBusy(true);
    try {
      await createPost({ authorId: user?.id ?? null, body: finalBody, file, category: topic });
      try { localStorage.removeItem('bv-draft'); } catch { /* ignore */ }
      navigate('/feed');
    } catch (err: any) {
      setError(err?.message || t.newPost.publishFailed);
    } finally {
      setBusy(false);
    }
  };

  const typeLabel = (id: string) => ({ texte: t.newPost.typeText, image: t.newPost.typeImage, video: t.newPost.typeVideo, alerte: t.newPost.typeAlert } as Record<string, string>)[id] ?? id;
  const audLabel = (id: string) => ({ public: t.newPost.audPublic, community: t.newPost.audCommunity, followers: t.newPost.audFollowers } as Record<string, string>)[id] ?? id;
  const accept = type === 'video' ? 'video/*' : type === 'image' ? 'image/*' : 'image/*,video/*';
  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold transition active:scale-95 ${
      active ? 'bg-brand-700 text-white shadow-sm shadow-brand-700/25' : 'bg-white text-neutral-600 ring-1 ring-line hover:text-brand-800 hover:ring-brand-600/30'
    }`;

  return (
    <main className="max-w-xl lg:max-w-2xl mx-auto px-3 sm:px-4 py-4 pb-28">
      <Link to="/feed" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-800 hover:underline mb-3">
        <PiArrowLeft size={13} aria-hidden /> {t.common.backToFeed}
      </Link>

      <section className="bg-white rounded-[1.4rem] ring-1 ring-line shadow-[0_1px_2px_rgba(23,37,29,0.05)] px-5 py-5">
        <h1 className="font-display font-extrabold tracking-tight text-xl text-brand-950">{t.newPost.title}</h1>
        {!user && (
          <p className="text-xs text-brand-800 mt-3">
            {t.newPost.guestNote}
          </p>
        )}
        {draftRestored && (
          <p className="flex items-center justify-between gap-2 text-xs bg-solar-400/15 border border-solar-400/40 text-amber-800 rounded-xl px-3 py-2 mt-3">
            <span>{t.newPost.draftRestored}</span>
            <button onClick={() => setDraftRestored(false)} className="font-bold shrink-0 hover:underline">{t.newPost.close}</button>
          </p>
        )}

        <form onSubmit={submit} className="mt-4 space-y-4">
          <fieldset>
            <legend className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted mb-2">{t.newPost.typeLabel}</legend>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <button key={t.id} type="button" onClick={() => setType(t.id)} aria-pressed={type === t.id} className={chip(type === t.id)}>
                  {t.icon} {typeLabel(t.id)}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted mb-2">{t.newPost.topicLabel}</legend>
            <div className="flex flex-wrap gap-2">
              {TOPICS.map((t) => (
                <button key={t} type="button" onClick={() => setTopic(t)} aria-pressed={topic === t} className={chip(topic === t)}>
                  {catLabel(t, lang)}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="body" className="sr-only">{t.newPost.bodyLabel}</label>
            <textarea
              id="body"
              required
              rows={5}
              maxLength={2000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t.newPost.bodyPlaceholder}
              className="w-full rounded-2xl bg-appbg ring-1 ring-line px-4 py-3 text-[15px] leading-relaxed outline-none focus:ring-2 focus:ring-brand-600/50 resize-y placeholder:text-muted"
            />
            <p className="font-mono text-[10px] text-muted text-right mt-1">{body.length}/2000</p>
          </div>

          {preview && (
            file?.type.startsWith('video') ? (
              <video src={preview} controls className="w-full aspect-video object-cover rounded-2xl bg-brand-50" />
            ) : (
              <img src={preview} alt={t.newPost.previewAlt} className="w-full aspect-[16/10] object-cover rounded-2xl bg-brand-50" />
            )
          )}

          <div className="grid sm:grid-cols-2 gap-2.5">
            <div className="relative">
              <PiMapPin size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden />
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t.newPost.locationPlaceholder}
                aria-label={t.newPost.locationAria}
                className="w-full rounded-full bg-appbg ring-1 ring-line pl-10 pr-3 py-2.5 text-[14px] outline-none focus:ring-brand-600/40 placeholder:text-muted"
              />
            </div>
            <div className="relative">
              <PiHash size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden />
              <input
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                placeholder={t.newPost.hashtagsPlaceholder}
                aria-label={t.newPost.hashtagsAria}
                className="w-full rounded-full bg-appbg ring-1 ring-line pl-10 pr-3 py-2.5 text-[14px] outline-none focus:ring-brand-600/40 placeholder:text-muted"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMap((open) => !open)}
                aria-expanded={showMap}
                className="inline-flex items-center gap-2 rounded-full bg-brand-50 ring-1 ring-brand-600/15 px-4 py-2 text-[13px] font-semibold text-brand-800 transition hover:bg-brand-100 active:scale-95"
              >
                <PiMapPin size={13} aria-hidden /> {showMap ? t.newPost.mapHide : t.newPost.mapChoose}
              </button>
              {selectedCity && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-3 py-1.5 text-[12px] font-semibold text-white">
                  <PiMapPin size={11} aria-hidden /> {selectedCity.name}, {selectedCity.province}
                </span>
              )}
            </div>
            {showMap && (
              <div className="space-y-2.5">
                <DrcMap
                  selected={selectedCity?.name}
                  onSelect={(city) => setLocation(`${city.name}, ${city.province}`)}
                  height={300}
                  ariaLabel={t.newPost.mapAria}
                />
                <div className="flex flex-wrap gap-1.5">
                  {DRC_CITIES.map((city) => {
                    const active = selectedCity?.name === city.name;
                    return (
                      <button
                        key={city.name}
                        type="button"
                        onClick={() => setLocation(`${city.name}, ${city.province}`)}
                        aria-pressed={active}
                        className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition active:scale-95 ${
                          active
                            ? 'bg-brand-700 text-white shadow-sm'
                            : 'bg-white text-neutral-600 ring-1 ring-line hover:text-brand-800'
                        }`}
                      >
                        {city.name}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted">{t.newPost.mapHint}</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex cursor-pointer items-center gap-2 bg-brand-50 hover:bg-brand-100 ring-1 ring-brand-600/15 text-brand-800 text-sm font-semibold rounded-full px-4 py-2 transition active:scale-95">
              <PiCamera size={15} aria-hidden /> {type === 'video' ? t.newPost.addVideo : t.newPost.addMedia}
              <input type="file" accept={accept} className="sr-only" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
            </label>
            {file && <span className="text-xs text-muted truncate max-w-[45%]">{file.name}</span>}
          </div>

          <fieldset>
            <legend className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted mb-2">{t.newPost.audienceLabel}</legend>
            <div className="flex flex-wrap gap-2">
              {AUDIENCES.map((a) => (
                <button key={a.id} type="button" onClick={() => setAudience(a.id)} aria-pressed={audience === a.id} className={chip(audience === a.id)}>
                  {a.icon} {audLabel(a.id)}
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
              {draftSaved ? <PiCheckCircle size={14} aria-hidden /> : <PiFloppyDisk size={14} aria-hidden />}
              {draftSaved ? t.newPost.draftSaved : t.newPost.save}
            </button>
            <button disabled={busy || !body.trim()} className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-display font-bold rounded-full py-3 shadow-lg shadow-brand-700/25 transition active:scale-[0.98]">
              {busy ? t.newPost.publishing : t.common.publish}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
