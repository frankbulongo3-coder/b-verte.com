import { useEffect, useState } from 'react';
import { PiX } from 'react-icons/pi';
import { useLang } from '../lib/i18n';
import { isNativeApp } from '../lib/native';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

/** PWA install banner, mirroring the live site's "Installer BVERTE" prompt. */
export default function InstallPrompt() {
  const { t } = useLang();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('bv-install-dismissed') === '1');
  const [showFallback, setShowFallback] = useState(false);
  const secure = typeof window === 'undefined' ? true : window.isSecureContext;
  const standalone = typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches;

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const installed = () => {
      try { localStorage.setItem('bv-install-dismissed', '1'); } catch { /* ignore */ }
      setDismissed(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installed);
    const t = setTimeout(() => setShowFallback(true), 4000);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installed);
      clearTimeout(t);
    };
  }, []);

  const dismiss = () => {
    localStorage.setItem('bv-install-dismissed', '1');
    setDismissed(true);
  };

  if (dismissed || isNativeApp() || standalone) return null;

  const install = async () => {
    if (deferred) {
      await deferred.prompt();
      await deferred.userChoice;
      setDeferred(null);
      dismiss();
    } else {
      setShowFallback(true);
    }
  };

  return (
    <div className="bv-drop fixed inset-x-0 top-0 z-[60] flex justify-center px-3 pt-[calc(env(safe-area-inset-top)+10px)] pointer-events-none" style={{ animationDelay: '600ms' }}>
      <div className="pointer-events-auto w-full max-w-xl bg-green-800 text-white rounded-2xl shadow-[0_16px_40px_-12px_rgba(6,63,39,0.55)] px-4 py-3 flex items-center gap-3">
        <img src="/logo.svg" alt="" className="w-10 h-10 rounded-xl shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">{t.install.title}</p>
          {!secure ? (
            <p className="text-xs text-green-100">{t.install.httpsRequired}</p>
          ) : showFallback && !deferred ? (
            <p className="text-xs text-green-100">{t.install.fallbackHint}</p>
          ) : (
            <p className="text-xs text-green-100">{t.install.appText}</p>
          )}
        </div>
        {secure && (
          <button onClick={install} className="bg-white text-green-800 font-semibold text-sm rounded-full px-4 py-2 shrink-0">
            {t.install.installBtn}
          </button>
        )}
        <button onClick={dismiss} aria-label={t.install.closeAria} className="text-green-200 hover:text-white text-xl leading-none px-1 shrink-0">
          <PiX size={17} aria-hidden />
        </button>
      </div>
    </div>
  );
}
