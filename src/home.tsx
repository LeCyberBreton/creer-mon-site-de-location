import type { Saving } from './app';
import { House } from './house';
import { Install } from './install';
import { SavingNotice } from './saving-notice';
import { remaining, STEPS } from './steps';

const SOURCE_URL = 'https://github.com/LeCyberBreton/sitoloc';

const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });

type Props = {
  done: number;
  commune: string;
  saving: Saving;
  backedUpAt: Date | undefined;
  changed: boolean;
  onStart: () => void;
};

export function Home({ done, commune, saving, backedUpAt, changed, onStart }: Props) {
  return (
    <div class="screen">
      <main>
        <h1 tabIndex={-1}>Sitoloc</h1>
        <p class="lead">Créez vous-même le site de votre location.</p>
        <House lit={done} />
        <p>
          <strong>{remaining(done)}</strong>
        </p>
        {commune && <p>Votre dernière réponse : votre location est à {commune}.</p>}
        {(saving === 'failed' || saving === 'unread') && <SavingNotice saving={saving} />}
        <p class="note">
          <strong>L’application est en préparation.</strong> Seule la première question est prête. Votre
          réponse reste sur cet appareil : elle n’est envoyée nulle part.
        </p>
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
            {commune && (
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
        <button type="button" onClick={onStart}>
          {commune ? 'Modifier la commune' : 'Commencer le premier aperçu'}
          <small>Une question, une minute</small>
        </button>
      </div>
    </div>
  );
}
