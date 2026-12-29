import { useEffect, useState } from 'preact/hooks';
import { check, clear, PHOTOS, RECORDINGS, type Report, save, TOTAL, TOTAL_MB } from './store';

type State =
  | { step: 'ready' }
  | { step: 'working'; label: string; done: number }
  | { step: 'saved' }
  | { step: 'checked'; report: Report; protectedByBrowser: boolean }
  | { step: 'failed'; reason: string };

const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

function explain(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'QuotaExceededError') return 'Il n’y a pas assez de place sur cet appareil.';
  return `Le navigateur a refusé (${name || 'erreur inconnue'}).`;
}

function Result({ report, protectedByBrowser }: { report: Report; protectedByBrowser: boolean }) {
  const complete = report.photos === PHOTOS && report.recordings === RECORDINGS;
  return (
    <>
      <p class="lead">
        <strong>{complete ? 'Tout est là.' : 'Il manque des fichiers.'}</strong>
      </p>
      <ul>
        <li>Photos retrouvées : {report.photos} sur {PHOTOS}</li>
        <li>Enregistrements retrouvés : {report.recordings} sur {RECORDINGS}</li>
        <li>
          {report.run
            ? `Enregistrés le ${date.format(report.run.savedAt)}, en ${report.run.seconds} s`
            : 'L’enregistrement a été interrompu avant la fin'}
        </li>
        <li>Vérifiés le {date.format(new Date())}</li>
        <li>Protégés contre le nettoyage automatique : {protectedByBrowser ? 'oui' : 'non'}</li>
      </ul>
      <p>Faites une capture d’écran de cette page.</p>
    </>
  );
}

export function Trial() {
  const [state, setState] = useState<State>({ step: 'working', label: 'Vérification', done: 0 });

  function run(label: string, task: (progress: (done: number) => void) => Promise<State>) {
    const progress = (done: number) => setState({ step: 'working', label, done });
    progress(0);
    task(progress).then(setState, (e: unknown) => setState({ step: 'failed', reason: explain(e) }));
  }

  const verify = () =>
    run('Vérification', async (progress) => {
      const report = await check(progress);
      if (!report) return { step: 'ready' };
      return { step: 'checked', report, protectedByBrowser: await navigator.storage.persisted() };
    });

  const start = () =>
    run('Enregistrement', async (progress) => {
      await navigator.storage.persist();
      await save(progress);
      return { step: 'saved' };
    });

  const erase = () =>
    run('Effacement', async () => {
      await clear();
      return { step: 'ready' };
    });

  useEffect(verify, []);

  return (
    <main>
      <h1>Essai de stockage</h1>
      {state.step === 'ready' && (
        <>
          <p>
            Cet essai enregistre {PHOTOS} fausses photos et {RECORDINGS} faux enregistrements dans ce
            navigateur. Il occupe {TOTAL_MB} Mo, que vous pourrez effacer à la fin.
          </p>
          <p>Rien n’est envoyé sur internet.</p>
          <button type="button" onClick={start}>Lancer l’essai</button>
        </>
      )}
      {state.step === 'working' && (
        <>
          <p>
            {state.label} : {state.done} sur {TOTAL}
          </p>
          <progress max={TOTAL} value={state.done} aria-label={state.label} />
          <p>Gardez cette page ouverte.</p>
        </>
      )}
      {state.step === 'saved' && (
        <>
          <p class="lead">
            <strong>C’est enregistré.</strong>
          </p>
          <p>Fermez complètement le navigateur, puis rouvrez cette page. La vérification se fera seule.</p>
        </>
      )}
      {state.step === 'checked' && (
        <>
          <Result report={state.report} protectedByBrowser={state.protectedByBrowser} />
          <button type="button" onClick={verify}>Vérifier à nouveau</button>
          <button type="button" class="quiet" onClick={erase}>Effacer l’essai</button>
        </>
      )}
      {state.step === 'failed' && (
        <>
          <p class="lead">
            <strong>L’essai a échoué.</strong>
          </p>
          <p>{state.reason}</p>
          <button type="button" onClick={erase}>Effacer et recommencer</button>
        </>
      )}
    </main>
  );
}
