import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  PiAppleLogo, PiEnvelope, PiFacebookLogo, PiGlobe, PiLeaf, PiMapPin, PiLock, PiPhone, PiUser,
} from 'react-icons/pi';
import { supabase } from '../lib/supabase';

const TAGLINE_WORDS = ['Connecter', 'Vérifier', 'Alerter', 'Former', 'Agir'];
const BRAND_LETTERS = ['B', '-', 'V', 'E', 'R', 'T', 'E'];
const INTERESTS = ['Climat', 'Énergie renouvelable', 'Santé', 'Agriculture durable', 'Protection de l’environnement', 'Innovation verte'];

type View = 'login' | 'signup' | 'forgot';

export default function AuthPage() {
  const [view, setView] = useState<View>('login');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [terms, setTerms] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const from = params.get('from') || '/feed';
  const [activeWord, setActiveWord] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setActiveWord((i) => (i + 1) % TAGLINE_WORDS.length), 1400);
    return () => clearInterval(id);
  }, []);

  const toggleInterest = (i: string) =>
    setInterests((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));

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
      if (view === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email);
        if (error) throw error;
        setInfo('Si un compte existe pour cette adresse, un e-mail de réinitialisation vient d’être envoyé.');
        setView('login');
        return;
      }
      if (view === 'signup') {
        if (password !== confirm) throw new Error('Les mots de passe ne correspondent pas.');
        if (!terms) throw new Error('Merci d’accepter les conditions d’utilisation.');
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: name.trim() || email.split('@')[0],
              username: username.trim(),
              phone: phone.trim(),
              country: country.trim(),
              city: city.trim(),
              interests: interests.join(', '),
            },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setInfo('Compte créé. Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.');
          setView('login');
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

  const social = async (provider: 'google' | 'facebook' | 'apple') => {
    setError(null);
    setInfo(null);
    if (provider !== 'google') {
      setInfo('Connexion sociale bientôt disponible pour ce fournisseur.');
      return;
    }
    if (!supabase) {
      setError('Backend non configuré : la connexion Google est indisponible.');
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/feed` } });
    if (error) setError(error.message);
  };

  const inputCls =
    'w-full rounded-xl bg-appbg ring-1 ring-line pl-10 pr-3 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-brand-600/50 placeholder:text-muted';
  const iconCls = 'absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none';
  const Field = ({ icon, children, id }: { icon: React.ReactNode; id: string; children: React.ReactNode }) => (
    <div className="relative">
      <label htmlFor={id} className="sr-only">{id}</label>
      <span className={iconCls}>{icon}</span>
      {children}
    </div>
  );

  return (
    <main className="max-w-xl mx-auto px-4 py-8 pb-28">
      <div className="bg-white rounded-[1.8rem] ring-1 ring-line shadow-[0_20px_50px_-20px_rgba(7,91,54,0.25)] px-6 py-8 text-center overflow-hidden relative">
        <div aria-hidden className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-brand-50 blur-xl" />
        <div className="relative">
          <img src="/logo.svg" alt="B-Verte" className="w-16 h-16 mx-auto rounded-2xl bv-pop" />
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-brand-900 mt-3" aria-label="B-VERTE">
            {BRAND_LETTERS.map((ch, i) => (
              <span key={i} aria-hidden className={`inline-block bv-pop ${ch === '-' ? 'text-brand-500' : ''}`} style={{ animationDelay: `${i * 80}ms` }}>
                {ch}
              </span>
            ))}
          </h1>
          <p className="text-[15px] mt-2" aria-label="Connecter, Vérifier, Alerter, Former, Agir">
            {TAGLINE_WORDS.map((word, i) => (
              <span key={word} aria-hidden>
                <span className={`inline-block transition-all duration-500 ${i === activeWord ? 'text-brand-700 font-bold scale-110 -translate-y-0.5' : 'text-neutral-400 font-medium scale-100'}`}>
                  {word}
                </span>
                {i < TAGLINE_WORDS.length - 1 && <span className="text-neutral-300 mx-1.5">·</span>}
              </span>
            ))}
          </p>
          <p className="text-sm text-muted mt-1.5">
            {view === 'login' && 'Accédez à votre compte'}
            {view === 'signup' && 'Rejoignez la communauté B-VERTE'}
            {view === 'forgot' && 'Réinitialisez votre mot de passe'}
          </p>

          {view !== 'forgot' && (
            <div className="flex bg-brand-50 rounded-full p-1 mt-6" role="tablist" aria-label="Connexion ou inscription">
              {([['login', 'Connexion'], ['signup', 'Inscription']] as [View, string][]).map(([m, label]) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={view === m}
                  onClick={() => { setView(m); setError(null); setInfo(null); }}
                  className={`flex-1 rounded-full py-2 text-sm font-semibold transition active:scale-95 ${view === m ? 'bg-brand-700 text-white shadow' : 'text-brand-900'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={submit} className="mt-5 space-y-3 text-left">
            {view === 'signup' && (
              <>
                <Field id="name" icon={<PiUser size={14} aria-hidden />}>
                  <input id="name" required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Nom complet" />
                </Field>
                <Field id="username" icon={<PiUser size={13} aria-hidden />}>
                  <input id="username" className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" placeholder="Nom d’utilisateur (optionnel)" />
                </Field>
                <div className="grid grid-cols-2 gap-2.5">
                  <Field id="phone" icon={<PiPhone size={13} aria-hidden />}>
                    <input id="phone" type="tel" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="Téléphone" />
                  </Field>
                  <Field id="country" icon={<PiGlobe size={14} aria-hidden />}>
                    <input id="country" className={inputCls} value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country-name" placeholder="Pays" />
                  </Field>
                </div>
                <Field id="city" icon={<PiMapPin size={14} aria-hidden />}>
                  <input id="city" className={inputCls} value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" placeholder="Ville" />
                </Field>
              </>
            )}
            <Field id="email" icon={<PiEnvelope size={14} aria-hidden />}>
              <input id="email" type="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="Adresse e-mail" />
            </Field>

            {view !== 'forgot' && (
              <>
                <Field id="password" icon={<PiLock size={14} aria-hidden />}>
                  <input id="password" type="password" required minLength={6} className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={view === 'login' ? 'current-password' : 'new-password'} placeholder="Mot de passe" />
                </Field>
                {view === 'signup' && (
                  <Field id="confirm" icon={<PiLock size={13} aria-hidden />}>
                    <input id="confirm" type="password" required minLength={6} className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" placeholder="Confirmer le mot de passe" />
                  </Field>
                )}
              </>
            )}

            {view === 'login' && (
              <div className="flex items-center justify-between text-[13px] pt-0.5">
                <label className="inline-flex items-center gap-1.5 text-neutral-600 cursor-pointer">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-green-700 w-4 h-4" />
                  Se souvenir de moi
                </label>
                <button type="button" onClick={() => { setView('forgot'); setError(null); setInfo(null); }} className="font-semibold text-brand-700 hover:underline">
                  Mot de passe oublié ?
                </button>
              </div>
            )}

            {view === 'signup' && (
              <>
                <fieldset>
                  <legend className="text-[13px] font-semibold text-neutral-600 mb-1.5">Centres d’intérêt (optionnel)</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {INTERESTS.map((i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => toggleInterest(i)}
                        aria-pressed={interests.includes(i)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-semibold transition active:scale-95 ${
                          interests.includes(i) ? 'bg-brand-700 text-white shadow-sm' : 'bg-brand-50 text-brand-800 ring-1 ring-brand-600/15 hover:ring-brand-600/30'
                        }`}
                      >
                        <PiLeaf size={10} aria-hidden /> {i}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="flex items-start gap-2 text-[13px] text-neutral-600 cursor-pointer">
                  <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="accent-green-700 w-4 h-4 mt-0.5 shrink-0" required />
                  <span>J’accepte les <span className="font-semibold text-brand-800">conditions d’utilisation</span> et la <span className="font-semibold text-brand-800">politique de confidentialité</span> de B-VERTE.</span>
                </label>
              </>
            )}

            {error && <p className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-3 py-2 text-sm">{error}</p>}
            {info && <p className="bg-brand-50 border border-brand-600/20 text-brand-800 rounded-xl px-3 py-2 text-sm">{info}</p>}

            <button disabled={busy} className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-display font-bold rounded-full py-3 shadow-lg shadow-brand-700/25 transition active:scale-[0.98]">
              {busy ? '…' : view === 'login' ? 'Se connecter' : view === 'signup' ? 'Créer mon compte' : 'Envoyer le lien de réinitialisation'}
            </button>
            {view === 'forgot' && (
              <button type="button" onClick={() => setView('login')} className="w-full text-center text-sm font-semibold text-brand-800 hover:underline py-1">
                ← Retour à la connexion
              </button>
            )}
          </form>

          {view !== 'forgot' && (
            <>
              <div className="flex items-center gap-3 my-5" aria-hidden>
                <span className="flex-1 h-px bg-line" />
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">ou</span>
                <span className="flex-1 h-px bg-line" />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <button onClick={() => social('google')} className="inline-flex items-center justify-center gap-2 ring-1 ring-line rounded-full py-2.5 font-semibold text-sm hover:ring-brand-600/30 transition active:scale-95" aria-label="Continuer avec Google">
                  <span className="font-display font-extrabold text-[16px]"><span className="text-[#4285F4]">G</span></span> Google
                </button>
                <button onClick={() => social('facebook')} className="inline-flex items-center justify-center gap-2 ring-1 ring-line rounded-full py-2.5 font-semibold text-sm hover:ring-brand-600/30 transition active:scale-95 text-[#1877F2]" aria-label="Continuer avec Facebook">
                  <PiFacebookLogo size={16} aria-hidden /> <span className="text-neutral-700">Facebook</span>
                </button>
                <button onClick={() => social('apple')} className="inline-flex items-center justify-center gap-2 ring-1 ring-line rounded-full py-2.5 font-semibold text-sm hover:ring-brand-600/30 transition active:scale-95" aria-label="Continuer avec Apple">
                  <PiAppleLogo size={17} aria-hidden /> Apple
                </button>
              </div>
              <p className="text-[13px] text-muted mt-4">
                {view === 'login' ? 'Pas encore de compte ? ' : 'Déjà membre ? '}
                <button onClick={() => setView(view === 'login' ? 'signup' : 'login')} className="font-bold text-brand-700 hover:underline">
                  {view === 'login' ? 'Inscription' : 'Connexion'}
                </button>
              </p>
              <p className="text-[11px] text-muted mt-2">Astuce : l’app est ouverte en invité — la connexion est optionnelle.</p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
