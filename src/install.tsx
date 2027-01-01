import { useEffect, useState } from 'preact/hooks';
import { useNewScreen } from './new-screen';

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

// Worth asking before the first answer: not installed yet, and we know how.
export const shouldInstall = () => !isInstalled() && (!!offered || isPhone());

function useInstall() {
  const [prompt, setPrompt] = useState(offered);
  const [installed, setInstalled] = useState(isInstalled);

  useEffect(() => {
    const onOffer = () => setPrompt(offered);
    const onInstalled = () => setInstalled(true);
    changes.addEventListener('change', onOffer);
    window.addEventListener('appinstalled', onInstalled);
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
  return { installed, install: prompt && install };
}

export function Install() {
  const { installed, install } = useInstall();
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    navigator.serviceWorker?.ready.then(() => setOffline(true));
  }, []);

  return (
    <section>
      {installed && <p>« Mon site » est installé sur cet appareil.</p>}
      {!installed && install && (
        <button type="button" class="quiet" onClick={install}>Installer l’application</button>
      )}
      {!installed && !install && isPhone() && (
        <p>
          Pour l’installer, touchez {isApple() ? '« Partager »' : 'le menu du navigateur'}, puis
          {isApple() ? ' « Sur l’écran d’accueil ».' : ' « Ajouter à l’écran d’accueil ».'}
        </p>
      )}
      {offline && <p>Cette page s’ouvre aussi sans connexion.</p>}
    </section>
  );
}

// Before the first answer: what is entered in an installed application is less
// likely to be erased.
export function InstallScreen({ next }: { next: string }) {
  const { installed, install } = useInstall();
  useNewScreen(installed);
  const goOn = () => (location.hash = next);

  return (
    <div class="screen">
      <main>
        <a href="#">← Retour</a>
        {installed ? (
          <>
            <h1 tabIndex={-1}>L’application est installée</h1>
            <p>Vous la retrouverez avec vos autres applications, sous le nom «&nbsp;Mon site&nbsp;».</p>
          </>
        ) : (
          <>
            <h1 tabIndex={-1}>D’abord, installez l’application</h1>
            <p>
              Vos réponses restent sur cet appareil. Un navigateur peut effacer celles d’un site peu visité. Installée,
              l’application les garde mieux, et vous la retrouvez d’un geste.
            </p>
            {!install && (
              <>
                {isApple() ? (
                  <ol class="steps">
                    <li>Touchez «&nbsp;Partager&nbsp;». Si vous ne le voyez pas, touchez d’abord les trois points.</li>
                    <li>Descendez, puis touchez «&nbsp;Sur l’écran d’accueil&nbsp;».</li>
                    <li>Touchez «&nbsp;Ajouter&nbsp;».</li>
                    <li>
                      Ouvrez «&nbsp;Mon site&nbsp;» depuis l’écran d’accueil et commencez là-bas : ce que vous écrivez
                      ici n’y serait pas repris.
                    </li>
                  </ol>
                ) : (
                  <ol class="steps">
                    <li>Ouvrez le menu du navigateur, souvent trois points en haut de l’écran.</li>
                    <li>Touchez «&nbsp;Ajouter à l’écran d’accueil&nbsp;», puis «&nbsp;Installer&nbsp;».</li>
                    <li>Ouvrez «&nbsp;Mon site&nbsp;» depuis l’écran d’accueil.</li>
                  </ol>
                )}
              </>
            )}
            <p>Elle est gratuite. Elle ne passe par aucun magasin d’applications et ne demande aucun compte.</p>
            {install && (
              <button type="button" class="quiet" onClick={goOn}>
                Continuer sans l’installer
              </button>
            )}
          </>
        )}
      </main>
      <div class="action">
        {installed || !install ? (
          <button type="button" onClick={goOn}>
            {installed ? 'Commencer' : 'Continuer sans l’installer'}
          </button>
        ) : (
          <button type="button" onClick={install}>
            Installer l’application
          </button>
        )}
      </div>
    </div>
  );
}
