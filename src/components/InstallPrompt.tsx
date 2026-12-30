import { useEffect, useState } from 'react';
import { PiDownloadSimple, PiDotsThreeVertical, PiX } from 'react-icons/pi';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

/** PWA install banner, mirroring the live site's "Installer B-Verte" prompt. */
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('bv-install-dismissed') === '1');
  const [showFallback, setShowFallback] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    const t = setTimeout(() => setShowFallback(true), 4000);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      clearTimeout(t);
    };
  }, []);

  const dismiss = () => {
    localStorage.setItem('bv-install-dismissed', '1');
    setDismissed(true);
  };

  if (dismissed) return null;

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
    <div className="fixed bottom-24 inset-x-4 z-50 max-w-xl mx-auto">
      <div className="bg-green-800 text-white rounded-2xl shadow-lg px-4 py-3 flex items-center gap-3">
        <img src="/logo.svg" alt="" className="w-10 h-10 rounded-xl shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">Installer B-Verte</p>
          {showFallback && !deferred ? (
            <p className="text-xs text-green-100">
              Clique sur <PiDownloadSimple size={12} className="inline -mt-0.5" aria-hidden />/<PiDotsThreeVertical size={12} className="inline -mt-0.5" aria-hidden /> dans la barre d'adresse, puis « Installer B-Verte ».
            </p>
          ) : (
            <p className="text-xs text-green-100">Accède au fil B-Verte comme une application.</p>
          )}
        </div>
        <button onClick={install} className="bg-white text-green-800 font-semibold text-sm rounded-full px-4 py-2 shrink-0">
          Installer
        </button>
        <button onClick={dismiss} aria-label="Fermer" className="text-green-200 hover:text-white text-xl leading-none px-1 shrink-0">
          <PiX size={17} aria-hidden />
        </button>
      </div>
    </div>
  );
}
