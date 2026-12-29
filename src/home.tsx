import type { Saving } from './app';
import { House } from './house';
import { Install } from './install';
import type { Project } from './project';
import { answer, nextQuestion, QUESTIONS } from './questions';
import { SavingNotice } from './saving-notice';
import { remaining, STEPS } from './steps';

const SOURCE_URL = 'https://github.com/LeCyberBreton/sitoloc';

const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });

type Props = {
  done: number;
  project: Project;
  saving: Saving;
  backedUpAt: Date | undefined;
  changed: boolean;
};

export function Home({ done, project, saving, backedUpAt, changed }: Props) {
  const answered = QUESTIONS.filter((q) => answer(q, project));
  const next = nextQuestion(project);
  return (
    <div class="screen">
      <main>
        <h1 tabIndex={-1}>Sitoloc</h1>
        <p class="lead">Créez vous-même le site de votre location.</p>
        <House lit={done} />
        <p>
          <strong>{remaining(done)}</strong>
        </p>
        {(saving === 'failed' || saving === 'unread') && <SavingNotice saving={saving} />}
        <p class="note">
          <strong>L’application est en préparation.</strong> Seules les trois premières questions sont
          prêtes. Vos réponses restent sur cet appareil : elles ne sont envoyées nulle part.
        </p>
        {answered.length > 0 && (
          <>
            <h2>Vos réponses</h2>
            <ul class="answers">
              {answered.map((q) => (
                <li key={q.key}>
                  {q.label} : <strong>{answer(q, project)}</strong>
                  <br />
                  <a href={q.hash}>Modifier {q.what}</a>
                </li>
              ))}
            </ul>
          </>
        )}
        <h2>Les étapes</h2>
        <ol class="steps">
          {STEPS.map(({ name, purpose }, i) => (
            <li key={name}>
              <strong>{name}</strong> <span class="state">{i < done ? 'Fait' : 'À faire'}</span>
              <br />
              {purpose}
            </li>
          ))}
        </ol>
        {saving !== 'unread' && (
          <>
            <h2>Vos sauvegardes</h2>
            <p>
              {backedUpAt
                ? `Dernière sauvegarde : ${date.format(backedUpAt)}.${changed ? ' Votre projet a changé depuis : pensez à le sauvegarder.' : ''}`
                : 'Vous n’avez pas encore de sauvegarde. Si cet appareil est perdu, votre projet l’est aussi.'}
            </p>
            {answered.length > 0 && (
              <p>
                <a href="#sauvegarde">Sauvegarder votre projet</a>
              </p>
            )}
            <p>
              <a href="#restauration">Restaurer une sauvegarde</a>
            </p>
          </>
        )}
        <h2>Sur votre appareil</h2>
        <Install />
      </main>
      <footer>
        <p>
          Sitoloc est gratuit, sans compte et sans publicité. Il ne demande jamais de mot de passe, de code ni
          de carte bancaire.
        </p>
        <p>Sa seule adresse officielle : sitoloc.lecyberbreton.workers.dev</p>
        {/* The AGPL (section 13) requires offering the source code to users. */}
        <a href={SOURCE_URL}>Voir le code source</a>
        <p>Logiciel libre, licence AGPL v3.</p>
      </footer>
      <div class="action">
        <button type="button" onClick={() => (location.hash = next?.hash ?? '#sauvegarde')}>
          {!next && 'Sauvegarder votre projet'}
          {next && (answered.length ? 'Continuer le premier aperçu' : 'Commencer le premier aperçu')}
          <small>
            {!next && 'Un fichier à garder, une minute'}
            {next && (answered.length ? `Prochaine question : ${next.what}` : 'Trois questions, deux minutes')}
          </small>
        </button>
      </div>
    </div>
  );
}
