import { ARRIVAL_HASH, arrivalDone, arrivalOf } from './arrivals';
import type { Saving } from './app';
import { House } from './house';
import { Install, shouldInstall } from './install';
import { type LastTime, longDate, reminder } from './last-time';
import { count, type Photos, VIEWS } from './photos';
import type { Project } from './project';
import { answer, nextQuestion, QUESTIONS } from './questions';
import { SavingNotice } from './saving-notice';
import { remaining, STEPS } from './steps';
import { findDesign, nextCriterion } from './styles';
import { duration, type Voice } from './voice';

const SOURCE_URL = 'https://github.com/LeCyberBreton/creer-mon-site-de-location';

type Props = {
  project: Project;
  photos: Photos;
  voice: Voice | undefined;
  saving: Saving;
  // What was finished before the application was opened.
  lastTime: LastTime | undefined;
  backedUpAt: Date | undefined;
  changed: boolean;
};

export function Home({ project, photos, voice, saving, lastTime, backedUpAt, changed }: Props) {
  const answered = QUESTIONS.filter((q) => answer(q, project));
  const next = nextQuestion(project);
  const added = count(photos);
  const text = project.welcome.trim();
  const design = findDesign(project.design);
  const criterion = nextCriterion(project);
  const arrival = arrivalOf(project);
  // The first of the five steps: everything that the first preview needs.
  const ready = !next && added === VIEWS.length && !(voice && !text) && !!design;
  const done = ready ? 1 : 0;
  const main = next
    ? {
        hash: next.hash,
        name: answered.length ? 'Continuer le premier aperçu' : 'Commencer le premier aperçu',
        detail: answered.length ? `Prochaine question : ${next.what}` : 'Trois questions, deux minutes',
      }
    : added < VIEWS.length
      ? {
          hash: '#photos',
          name: added ? 'Continuer vos photos' : 'Ajouter vos photos',
          detail: added ? `${added} sur ${VIEWS.length}` : 'Cinq photos, dix minutes',
        }
      : voice && !text
        ? { hash: '#message-texte', name: 'Écrire le texte du message', detail: 'Ce que vous dites, une minute' }
        : !design
          ? {
              hash: criterion?.hash ?? '#propositions',
              name: 'Choisir le style de votre site',
              detail: criterion ? 'Trois questions, trois minutes' : 'Trois propositions à comparer',
            }
          : !arrivalDone(project)
            ? { hash: ARRIVAL_HASH, name: 'Choisir l’arrivée sur votre site', detail: 'Facultatif, une minute' }
            : changed
              ? { hash: '#sauvegarde', name: 'Sauvegarder votre projet', detail: 'Un fichier à garder, une minute' }
              : { hash: '#apercu', name: 'Voir votre site', detail: 'Sur cet appareil' };
  return (
    <div class="screen">
      <main>
        <h1 tabIndex={-1}>Créer mon site de location</h1>
        <p class="lead">Vous-même, pas à pas.</p>
        <House lit={done} />
        <p>
          <strong>{remaining(done)}</strong>
        </p>
        {lastTime && (
          <p>
            {reminder(lastTime)} Pour la suite, touchez «&nbsp;{main.name}&nbsp;».
          </p>
        )}
        {(saving === 'failed' || saving === 'unread') && <SavingNotice saving={saving} />}
        <p class="note">
          <strong>L’application est en préparation.</strong> Seul le premier aperçu est prêt. Tout reste sur cet appareil : rien n’est envoyé.
        </p>
        {design && (
          <p>
            <a href="#apercu">Voir l’aperçu de votre site</a>
          </p>
        )}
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
        {!next && (
          <>
            <h2>Vos photos</h2>
            <p>
              {added} sur {VIEWS.length}
              <br />
              <a href="#photos">Voir vos photos</a>
            </p>
            <h2>Votre message d’accueil</h2>
            <p>
              <span class="state">{voice && !text ? 'Texte à faire' : voice || text ? 'Fait' : 'Facultatif'}</span>{' '}
              {voice && `Votre voix, ${duration(voice.seconds)}.`} {text && !voice && 'Un texte, sans la voix.'}
              <br />
              <a href="#message">{voice || text ? 'Voir votre message' : 'Ajouter un message'}</a>
            </p>
            <h2>Le style de votre site</h2>
            <p>
              <span class="state">{design ? 'Fait' : 'À faire'}</span> {design && `${design.name}.`}
              <br />
              <a href={criterion?.hash ?? '#propositions'}>{design ? 'Changer de style' : 'Choisir un style'}</a>
            </p>
          </>
        )}
        {design && (
          <>
            <h2>L’arrivée sur votre site</h2>
            <p>
              <span class="state">{arrivalDone(project) ? 'Fait' : 'Facultatif'}</span>{' '}
              {arrival ? `${arrival.scene.name}, ambiance ${arrival.mood.name.toLowerCase()}.` : arrivalDone(project) && 'Sans animation.'}
              <br />
              <a href={ARRIVAL_HASH}>{arrivalDone(project) ? 'Changer l’arrivée' : 'Choisir une arrivée animée'}</a>
            </p>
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
                ? `Dernière sauvegarde : ${longDate(backedUpAt)}.${changed ? ' Votre projet a changé depuis : pensez à le sauvegarder.' : ''}`
                : 'Vous n’avez pas encore de sauvegarde. Si cet appareil est perdu, votre projet l’est aussi.'}
            </p>
            {(answered.length > 0 || added > 0 || voice || text) && (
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
          Cette application est gratuite, sans compte et sans publicité. Elle ne demande jamais de mot de passe, de code ni
          de carte bancaire.
        </p>
        <p>Sa seule adresse officielle : creer-mon-site-de-location.lecyberbreton.workers.dev</p>
        {/* The AGPL (section 13) requires offering the source code to users. */}
        <a href={SOURCE_URL}>Voir le code source</a>
        <p>Logiciel libre, licence AGPL v3.</p>
      </footer>
      <div class="action">
        <button type="button" onClick={() => (location.hash = next && !answered.length && shouldInstall() ? '#installer' : main.hash)}>
          {main.name}
          <small>{main.detail}</small>
        </button>
      </div>
    </div>
  );
}
