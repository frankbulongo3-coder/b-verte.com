import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaCamera, FaUser } from 'react-icons/fa6';
import { useAuth } from '../context/AuthContext';
import { createPost } from '../lib/api';

export default function NewPostPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [body, setBody] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Open to guests too — no login, no account creation required.

  const onFile = (f: File | null) => {
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await createPost({ authorId: user?.id ?? null, body, file });
      navigate('/feed');
    } catch (err: any) {
      setError(err?.message || 'Échec de la publication');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="max-w-xl mx-auto px-3 sm:px-4 py-4 pb-24">
      <Link to="/feed" className="text-sm text-green-800 font-medium hover:underline inline-block mb-3">
        <FaArrowLeft size={14} className="inline -mt-0.5" aria-hidden /> Retour au fil
      </Link>
      <section className="bg-white rounded-2xl border border-green-100 px-4 py-5">
        <h1 className="font-bold text-lg text-green-900">Nouvelle publication</h1>
        <p className="text-xs text-neutral-500 mt-0.5">Partage une action, une alerte ou un moment fort de ton engagement.</p>
        {!user && (
          <p className="text-xs bg-green-50 border border-green-200 text-green-800 rounded-xl px-3 py-2 mt-3">
            <FaUser size={12} className="inline -mt-0.5" aria-hidden /> Mode invité : aucun compte requis. Ta publication s'affiche immédiatement dans le fil
            (elle reste sur cet appareil — crée un compte seulement si tu veux la partager durablement).
          </p>
        )}
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label htmlFor="body" className="sr-only">Texte de la publication</label>
          <textarea
            id="body"
            required
            rows={5}
            maxLength={2000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Agissons ensemble pour protéger l'environnement…"
            className="w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-[15px] focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600 resize-y"
          />
          <p className="text-xs text-neutral-400 text-right">{body.length}/2000</p>

          {preview && <img src={preview} alt="Aperçu" className="w-full aspect-[4/3] object-cover rounded-xl bg-green-50" />}

          <div className="flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 bg-green-50 hover:bg-green-100 border border-green-200 text-green-900 text-sm font-medium rounded-full px-4 py-2">
              <FaCamera size={15} aria-hidden /> Ajouter une image
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
            </label>
            {file && <span className="text-xs text-neutral-500 truncate">{file.name}</span>}
          </div>

          {error && <p className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-3 py-2 text-sm">{error}</p>}

          <button disabled={busy || !body.trim()} className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-semibold rounded-full py-3">
            {busy ? 'Publication…' : 'Publier'}
          </button>
        </form>
      </section>
    </main>
  );
}
