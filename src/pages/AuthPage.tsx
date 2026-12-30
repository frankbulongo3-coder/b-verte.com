import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';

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
        <img src="/logo.svg" alt="B-Verte" className="w-16 h-16 mx-auto rounded-2xl" />
        <h1 className="text-2xl font-bold text-green-900 mt-3">B-Verte</h1>
        <p className="text-sm text-neutral-500 mt-1">Connecter, Vérifier, Alerter, Former, Agir</p>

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
