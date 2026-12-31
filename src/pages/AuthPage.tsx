import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import {
  PiEnvelope, PiGlobe, PiGoogleLogo, PiLeaf, PiMapPin, PiLock, PiPhone, PiUser,
} from 'react-icons/pi';
import { supabase } from '../lib/supabase';
import { useLang } from '../lib/i18n';

const BRAND_LETTERS = ['B', 'V', 'E', 'R', 'T', 'E'];

type View = 'login' | 'signup' | 'forgot';

export default function AuthPage() {
  const { t } = useLang();
  const TAGLINE_WORDS = t.auth.taglineWords;
  const INTERESTS = t.auth.interestsList;
  const [params] = useSearchParams();
  const [view, setView] = useState<View>(() => (params.get('mode') === 'signup' ? 'signup' : 'login'));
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
  const navigate = useNavigate();
  const from = params.get('from') || '/feed';
  const [activeWord, setActiveWord] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setActiveWord((i) => (i + 1) % TAGLINE_WORDS.length), 1400);
    return () => clearInterval(id);
  }, []);

  // Surface OAuth errors that Supabase appends to the redirect URL.
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const message = hash.get('error_description') || params.get('error_description');
    if (message) setError(message.replace(/\+/g, ' '));
  }, []);

  // Android: the Google sign-in tab redirects to bverte://login, which the
  // Capacitor App plugin delivers here. Exchange the PKCE code for a session.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let alive = true;
    let browserHandle: { remove: () => Promise<void> } | undefined;
    let urlHandle: { remove: () => Promise<void> } | undefined;

    const onUrlOpen = async ({ url }: { url: string }) => {
      if (!url.startsWith('bverte://login')) return;
      try {
        const parsed = new URL(url);
        const hash = new URLSearchParams(parsed.hash.replace(/^#/, ''));
        const oauthError = parsed.searchParams.get('error_description') || hash.get('error_description');
        if (oauthError) throw new Error(oauthError.replace(/\+/g, ' '));
        if (!supabase) throw new Error(t.auth.googleUnavailable);
        const code = parsed.searchParams.get('code');
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else {
          const accessToken = hash.get('access_token');
          const refreshToken = hash.get('refresh_token');
          if (!accessToken || !refreshToken) throw new Error(t.auth.authFailed);
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) throw error;
        }
        await Browser.close().catch(() => undefined);
        navigate(from.startsWith('/') ? from : '/feed', { replace: true });
      } catch (err: any) {
        await Browser.close().catch(() => undefined);
        setError(err?.message || t.auth.authFailed);
      } finally {
        setBusy(false);
      }
    };

    const setup = async () => {
      const browserListener = await Browser.addListener('browserFinished', () => setBusy(false));
      if (!alive) {
        await browserListener.remove();
        return;
      }
      browserHandle = browserListener;
      const urlListener = await App.addListener('appUrlOpen', onUrlOpen);
      if (!alive) {
        await urlListener.remove();
        return;
      }
      urlHandle = urlListener;
    };
    void setup();

    return () => {
      alive = false;
      if (browserHandle) void browserHandle.remove();
      if (urlHandle) void urlHandle.remove();
    };
  }, [from]);

  const toggleInterest = (i: string) =>
    setInterests((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!supabase) {
      setError(t.auth.backendMissing);
      return;
    }
    setBusy(true);
    try {
      if (view === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email);
        if (error) throw error;
        setInfo(t.auth.resetSent);
        setView('login');
        return;
      }
      if (view === 'signup') {
        if (password !== confirm) throw new Error(t.auth.passwordMismatch);
        if (!terms) throw new Error(t.auth.termsRequired);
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
          setInfo(t.auth.accountCreated);
          setView('login');
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate(from.startsWith('/') ? from : '/feed', { replace: true });
    } catch (err: any) {
      setError(err?.message || t.auth.authFailed);
    } finally {
      setBusy(false);
    }
  };

  const googleAuth = async () => {
    setError(null);
    setInfo(null);
    if (!supabase) {
      setError(t.auth.googleUnavailable);
      return;
    }
    setBusy(true);
    try {
      const native = Capacitor.isNativePlatform();
      const redirectTo = native
        ? 'bverte://login'
        : `${location.origin}${from.startsWith('/') ? from : '/feed'}`;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: native,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) throw error;
      if (native && data?.url) {
        await Browser.open({ url: data.url, presentationStyle: 'fullscreen', toolbarColor: '#075b36' });
      }
    } catch (err: any) {
      setError(err?.message || t.auth.authFailed);
      setBusy(false);
    }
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
          <img src="/logo.svg" alt="BVERTE" className="w-16 h-16 mx-auto rounded-2xl bv-pop" />
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-brand-900 mt-3" aria-label="BVERTE">
            {BRAND_LETTERS.map((ch, i) => (
              <span key={i} aria-hidden className="inline-block bv-pop" style={{ animationDelay: `${i * 80}ms` }}>
                {ch}
              </span>
            ))}
          </h1>
          <p className="text-[15px] mt-2" aria-label={TAGLINE_WORDS.join(', ')}>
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
            {view === 'login' && t.auth.subLogin}
            {view === 'signup' && t.auth.subSignup}
            {view === 'forgot' && t.auth.subForgot}
          </p>

          {view !== 'forgot' && (
            <div className="flex bg-brand-50 rounded-full p-1 mt-6" role="tablist" aria-label={t.auth.tabsAria}>
              {([['login', t.auth.login], ['signup', t.auth.register]] as [View, string][]).map(([m, label]) => (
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

          {view !== 'forgot' && (
            <div className="mt-5">
              <button
                type="button"
                onClick={googleAuth}
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-white ring-1 ring-line py-3 font-semibold text-[14px] text-neutral-700 hover:ring-brand-600/40 hover:bg-brand-50/40 transition active:scale-[0.98] disabled:opacity-60"
                aria-label={view === 'signup' ? t.auth.googleSignup : t.auth.googleLogin}
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-line">
                  <PiGoogleLogo size={17} className="text-[#4285F4]" aria-hidden />
                </span>
                {view === 'signup' ? t.auth.googleSignup : t.auth.googleLogin}
              </button>
              <p className="text-[11px] leading-relaxed text-muted mt-2">
                {view === 'signup' ? t.auth.googleSignupTerms : t.auth.googleHint}
              </p>
            </div>
          )}

          {view !== 'forgot' && (
            <div className="flex items-center gap-3 my-4" aria-hidden>
              <span className="flex-1 h-px bg-line" />
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">{t.auth.or}</span>
              <span className="flex-1 h-px bg-line" />
            </div>
          )}

          <form onSubmit={submit} className="mt-5 space-y-3 text-left">
            {view === 'signup' && (
              <>
                <Field id="name" icon={<PiUser size={14} aria-hidden />}>
                  <input id="name" required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder={t.auth.fullName} />
                </Field>
                <Field id="username" icon={<PiUser size={13} aria-hidden />}>
                  <input id="username" className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" placeholder={t.auth.username} />
                </Field>
                <div className="grid grid-cols-2 gap-2.5">
                  <Field id="phone" icon={<PiPhone size={13} aria-hidden />}>
                    <input id="phone" type="tel" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder={t.auth.phone} />
                  </Field>
                  <Field id="country" icon={<PiGlobe size={14} aria-hidden />}>
                    <input id="country" className={inputCls} value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country-name" placeholder={t.auth.country} />
                  </Field>
                </div>
                <Field id="city" icon={<PiMapPin size={14} aria-hidden />}>
                  <input id="city" className={inputCls} value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" placeholder={t.auth.city} />
                </Field>
              </>
            )}
            <Field id="email" icon={<PiEnvelope size={14} aria-hidden />}>
              <input id="email" type="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder={t.auth.email} />
            </Field>

            {view !== 'forgot' && (
              <>
                <Field id="password" icon={<PiLock size={14} aria-hidden />}>
                  <input id="password" type="password" required minLength={6} className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={view === 'login' ? 'current-password' : 'new-password'} placeholder={t.auth.password} />
                </Field>
                {view === 'signup' && (
                  <Field id="confirm" icon={<PiLock size={13} aria-hidden />}>
                    <input id="confirm" type="password" required minLength={6} className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" placeholder={t.auth.confirmPassword} />
                  </Field>
                )}
              </>
            )}

            {view === 'login' && (
              <div className="flex items-center justify-between text-[13px] pt-0.5">
                <label className="inline-flex items-center gap-1.5 text-neutral-600 cursor-pointer">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-green-700 w-4 h-4" />
                  {t.auth.remember}
                </label>
                <button type="button" onClick={() => { setView('forgot'); setError(null); setInfo(null); }} className="font-semibold text-brand-700 hover:underline">
                  {t.auth.forgot}
                </button>
              </div>
            )}

            {view === 'signup' && (
              <>
                <fieldset>
                  <legend className="text-[13px] font-semibold text-neutral-600 mb-1.5">{t.auth.interestsLegend}</legend>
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
                  <span>{t.auth.termsPre}<span className="font-semibold text-brand-800">{t.auth.termsUse}</span>{t.auth.termsMid}<span className="font-semibold text-brand-800">{t.auth.termsPrivacy}</span>{t.auth.termsPost}</span>
                </label>
              </>
            )}

            {error && <p className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-3 py-2 text-sm">{error}</p>}
            {info && <p className="bg-brand-50 border border-brand-600/20 text-brand-800 rounded-xl px-3 py-2 text-sm">{info}</p>}

            <button disabled={busy} className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-display font-bold rounded-full py-3 shadow-lg shadow-brand-700/25 transition active:scale-[0.98]">
              {busy ? '…' : view === 'login' ? t.auth.loginBtn : view === 'signup' ? t.auth.signupBtn : t.auth.resetBtn}
            </button>
            {view === 'forgot' && (
              <button type="button" onClick={() => setView('login')} className="w-full text-center text-sm font-semibold text-brand-800 hover:underline py-1">
                {t.auth.backToLogin}
              </button>
            )}
          </form>

          {view !== 'forgot' && (
            <>
              <p className="text-[13px] text-muted mt-4">
                {view === 'login' ? t.auth.noAccount : t.auth.hasAccount}
                <button onClick={() => setView(view === 'login' ? 'signup' : 'login')} className="font-bold text-brand-700 hover:underline">
                  {view === 'login' ? t.auth.register : t.auth.login}
                </button>
              </p>
              <p className="text-[11px] text-muted mt-2">{t.auth.guestTip}</p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
