import { useEffect, useState } from 'react';

const DISMISS_KEY = 'odv:install-dismissed';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  const iOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const webkit = /WebKit/i.test(ua);
  const crios = /CriOS|FxiOS|EdgiOS/i.test(ua);
  return iOS && webkit && !crios;
}

export default function InstallHint() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios] = useState(() => typeof navigator !== 'undefined' && isIosSafari());
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;
    try {
      if (localStorage.getItem(DISMISS_KEY) === '1') return;
    } catch {
      /* armazenamento indisponível */
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    if (ios) {
      const t = window.setTimeout(() => setVisible(true), 2400);
      return () => {
        window.clearTimeout(t);
        window.removeEventListener('beforeinstallprompt', onPrompt);
      };
    }

    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, [ios]);

  function dismiss() {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* armazenamento indisponível */
    }
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    try {
      await deferred.userChoice;
    } catch {
      /* escolha indisponível */
    }
    setDeferred(null);
    dismiss();
  }

  if (!visible) return null;

  return (
    <aside className="install-hint no-print" role="status" data-testid="install-hint">
      <div className="install-hint-copy">
        <strong>Instalar o app</strong>
        {ios ? (
          <p>No Safari: toque em Compartilhar e depois em Adicionar à Tela de Início.</p>
        ) : (
          <p>Acesso rápido na tela inicial, como um aplicativo.</p>
        )}
      </div>
      <div className="install-hint-actions">
        {!ios && deferred && (
          <button type="button" className="install-hint-go" onClick={() => void install()} data-testid="install-hint-go">
            Instalar
          </button>
        )}
        <button type="button" className="install-hint-close" onClick={dismiss} aria-label="Dispensar dica de instalação" data-testid="install-hint-close">
          Agora não
        </button>
      </div>
    </aside>
  );
}
