import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const TAGLINE_WORDS = ['Connecter', 'Vérifier', 'Alerter', 'Former', 'Agir'];
const BRAND_LETTERS = ['B', '-', 'V', 'E', 'R', 'T', 'E'];

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const from = params.get('from') || '/feed';
  const [activeWord, setActiveWord] = useState(0);

  // Cycle the tagline spotlight: Connecter -> Vérifier -> Alerter -> Former -> Agir
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setActiveWord((i) => (i + 1) % TAGLINE_WORDS.length), 1400);
    return () => clearInterval(id);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!supabase) {
      setError('Backend non configuré : renseigne VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY (voir .env.example).');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name.trim() || email.split('@')[0] } },
        });
        if (error) throw error;
        if (!data.session) {
          setInfo("Compte créé. Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.");
          setMode('login');
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate(from.startsWith('/') ? from : '/feed', { replace: true });
    } catch (err: any) {
      setError(err?.message || "Échec de l'authentification");
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-[15px] focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600';

  return (
    <main className="max-w-xl mx-auto px-4 py-10 pb-24">
      <div className="bg-white rounded-3xl border border-green-100 shadow-sm px-6 py-8 text-center">
        <img src="/logo.svg" alt="B-Verte" className="w-16 h-16 mx-auto rounded-2xl bv-pop" />
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-green-900 mt-3" aria-label="B-VERTE">
          {BRAND_LETTERS.map((ch, i) => (
            <span
              key={i}
              aria-hidden
              className={`inline-block bv-pop ${ch === '-' ? 'text-green-500' : ''}`}
              style={{ animationDelay: `${i * 80}ms` }}
            >
              {ch}
            </span>
          ))}
        </h1>
        <p className="text-[15px] mt-2" aria-label="Connecter, Vérifier, Alerter, Former, Agir">
          {TAGLINE_WORDS.map((word, i) => (
            <span key={word} aria-hidden>
              <span
                className={`inline-block transition-all duration-500 ${
                  i === activeWord
                    ? 'text-green-700 font-bold scale-110 -translate-y-0.5'
                    : 'text-neutral-400 font-medium scale-100'
                }`}
              >
                {word}
              </span>
              {i < TAGLINE_WORDS.length - 1 && <span className="text-neutral-300 mx-1.5">·</span>}
            </span>
          ))}
        </p>

        <div className="flex bg-green-50 rounded-full p-1 mt-6" role="tablist" aria-label="Connexion ou inscription">
          {(['login', 'signup'] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`flex-1 rounded-full py-2 text-sm font-semibold ${mode === m ? 'bg-green-600 text-white' : 'text-green-900'}`}
            >
              {m === 'login' ? 'Connexion' : 'Inscription'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-5 space-y-3 text-left">
          {mode === 'signup' && (
            <div>
              <label htmlFor="name" className="text-sm font-medium text-neutral-700">Nom affiché</label>
              <input id="name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Ex. Nicole BAHATI" />
            </div>
          )}
          <div>
            <label htmlFor="email" className="text-sm font-medium text-neutral-700">Adresse e-mail</label>
            <input id="email" type="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="vous@exemple.org" />
          </div>
          <div>
            <label htmlFor="password" className="text-sm font-medium text-neutral-700">Mot de passe</label>
            <input id="password" type="password" required minLength={6} className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          </div>

          {error && <p className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-3 py-2 text-sm">{error}</p>}
          {info && <p className="bg-green-50 border border-green-200 text-green-800 rounded-xl px-3 py-2 text-sm">{info}</p>}

          <button disabled={busy} className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-semibold rounded-full py-3">
            {busy ? '…' : mode === 'login' ? 'Se connecter' : "Créer mon compte"}
          </button>
        </form>
      </div>
    </main>
  );
}
