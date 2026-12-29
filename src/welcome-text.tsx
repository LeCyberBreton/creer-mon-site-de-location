import { useState } from 'preact/hooks';
import type { Saving } from './app';
import { LIMITS, type Project } from './project';
import { SavingNotice } from './saving-notice';
import type { Voice } from './voice';
import { VoicePlayer } from './voice-player';

type Props = {
  project: Project;
  voice: Voice | undefined;
  saving: Saving;
  onChange: (welcome: string) => void;
  onDone: () => void;
};

export function WelcomeText({ project, voice, saving, onChange, onDone }: Props) {
  const [missing, setMissing] = useState(false);

  function submit(event: Event) {
    event.preventDefault();
    // The message is optional, but a voice always comes with its text.
    if (!voice || project.welcome.trim()) return onDone();
    setMissing(true);
    document.getElementById('welcome')?.focus();
  }

  return (
    <form class="screen" onSubmit={submit} noValidate>
      <main>
        <a href="#message">← Retour</a>
        <h1 tabIndex={-1}>
          <label for="welcome">{voice ? 'Que dites-vous dans ce message\u00a0?' : 'Écrivez votre message d’accueil'}</label>
        </h1>
        <p id="help">
          {voice
            ? 'Ce texte sera affiché à côté de votre voix, pour les visiteurs qui n’entendent pas ou qui n’ont pas le son.'
            : 'Quelques phrases suffisent, par exemple : « Bienvenue, ici vous êtes dans… ». Laissez vide si vous n’en voulez pas.'}{' '}
          Vous pouvez le dicter avec le micro de votre clavier. N’y mettez ni adresse, ni code.
        </p>
        {voice && <VoicePlayer voice={voice} />}
        <textarea
          id="welcome"
          rows={6}
          maxLength={LIMITS.welcome}
          value={project.welcome}
          aria-invalid={missing}
          aria-describedby={missing ? 'missing help' : 'help'}
          onInput={(event) => {
            onChange(event.currentTarget.value);
            setMissing(false);
          }}
        />
        {missing && (
          <p id="missing" class="problem" role="alert">
            Pour continuer, écrivez en quelques mots ce que vous dites.
          </p>
        )}
        <SavingNotice saving={saving} />
      </main>
      <div class="action">
        <button type="submit">Valider le texte</button>
      </div>
    </form>
  );
}
