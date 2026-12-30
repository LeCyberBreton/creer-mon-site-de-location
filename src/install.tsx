import { useEffect, useState } from 'preact/hooks';

// Not in the standard types: only some browsers offer it.
type InstallPrompt = Event & { prompt(): Promise<unknown> };

// The browser can offer the installation before the page is drawn.
let offered: InstallPrompt | undefined;
const changes = new EventTarget();
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  offered = event as InstallPrompt;
  changes.dispatchEvent(new Event('change'));
});

const isInstalled = () => matchMedia('(display-mode: standalone)').matches;
const isPhone = () => matchMedia('(pointer: coarse)').matches;
// Only Safari on iPhone and iPad has this property.
const isApple = () => 'standalone' in navigator;

export function Install() {
  const [prompt, setPrompt] = useState(offered);
  const [installed, setInstalled] = useState(isInstalled);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const onOffer = () => setPrompt(offered);
    const onInstalled = () => setInstalled(true);
    changes.addEventListener('change', onOffer);
    window.addEventListener('appinstalled', onInstalled);
    navigator.serviceWorker?.ready.then(() => setOffline(true));
    onOffer();
    return () => {
      changes.removeEventListener('change', onOffer);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function install() {
    await prompt?.prompt();
    // A browser accepts this only once for each offer.
    offered = undefined;
    setPrompt(undefined);
  }

  return (
    <section>
      {installed && <p>« Mon site » est installé sur cet appareil.</p>}
      {!installed && prompt && (
        <button type="button" class="quiet" onClick={install}>Installer l’application</button>
      )}
      {!installed && !prompt && isPhone() && (
        <p>
          Pour l’installer, touchez {isApple() ? '« Partager »' : 'le menu du navigateur'}, puis
          {isApple() ? ' « Sur l’écran d’accueil ».' : ' « Ajouter à l’écran d’accueil ».'}
        </p>
      )}
      {offline && <p>Cette page s’ouvre aussi sans connexion.</p>}
    </section>
  );
}
