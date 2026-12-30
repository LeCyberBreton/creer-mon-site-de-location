import { useRef, useState } from 'preact/hooks';
import { BackupError, checkFile, MAX_BYTES, openBackup, type Opened, type Problem, readKey } from './backup';
import { useNewScreen } from './new-screen';
import { count, mediaIds } from './photos';
import type { BackupState, Content } from './project';
import { summary } from './questions';

type Props = {
  content: Content;
  backup: BackupState;
  onRestore: (content: Content, backup: BackupState) => Promise<void>;
};

type Step = 'file' | 'key' | 'confirm' | 'done';

const PROBLEMS: Record<Problem | 'other', string> = {
  'not-a-backup': 'Ce fichier n’est pas une sauvegarde de votre projet. Choisissez un fichier qui se termine par « .monsite » ou « .sitoloc ».',
  newer: 'Cette sauvegarde vient d’une version plus récente de l’application. Ouvrez-la avec une connexion, puis recommencez.',
  'mistyped-key': 'Il y a une erreur dans la clé. Comparez-la avec votre feuille : elle a 24 lettres et chiffres.',
  'not-opened': 'Cette clé n’ouvre pas ce fichier, ou le fichier est abîmé. Essayez avec une autre sauvegarde.',
  invalid: 'Le contenu de ce fichier est abîmé. Essayez avec une autre sauvegarde.',
  other: 'La sauvegarde n’a pas pu être restaurée. Vérifiez qu’il reste de la place sur cet appareil.',
};

const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

function describe({ project, photos, voice }: Content): string {
  const n = count(photos);
  const welcome = (voice || project.welcome.trim()) && 'un message d’accueil';
  return [summary(project), n > 0 && `${n} ${n === 1 ? 'photo' : 'photos'}`, welcome].filter(Boolean).join(', ');
}

export function RestoreScreen({ content, backup, onRestore }: Props) {
  const [step, setStep] = useState<Step>('file');
  const [file, setFile] = useState<Uint8Array<ArrayBuffer>>();
  const [typed, setTyped] = useState('');
  const [opened, setOpened] = useState<Opened>();
  const [before] = useState({ content, backup });
  const current = describe(before.content);
  const [problem, setProblem] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  useNewScreen(step);

  async function attempt(action: () => Promise<Step>) {
    setProblem('');
    try {
      setStep(await action());
    } catch (e) {
      setProblem(PROBLEMS[e instanceof BackupError ? e.problem : 'other']);
    }
  }

  const choose = (chosen: File | undefined) =>
    attempt(async () => {
      if (!chosen) return 'file';
      if (chosen.size > MAX_BYTES) throw new BackupError('not-a-backup');
      const content = new Uint8Array(await chosen.arrayBuffer());
      checkFile(content);
      setFile(content);
      return 'key';
    });

  async function replace(found: Opened): Promise<Step> {
    // The key that opened the file is on the owner's paper: the next backups use it.
    const { project, photos, voice } = found.content;
    const last = { at: found.savedAt, project, photos: mediaIds(photos, voice) };
    await onRestore(found.content, { key: readKey(typed), noted: true, last });
    return 'done';
  }

  const open = () =>
    attempt(async () => {
      if (!file) return 'file';
      const found = await openBackup(file, typed);
      setOpened(found);
      return current ? 'confirm' : replace(found);
    });

  return (
    <form
      class="screen"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (step === 'file') picker.current?.click();
        else if (step === 'key') void open();
        else if (step === 'confirm' && opened) void attempt(() => replace(opened));
        else location.hash = '';
      }}
    >
      <main>
        <a href="#">← Retour</a>
        {step === 'file' && (
          <>
            <h1 tabIndex={-1}>Quelle sauvegarde voulez-vous restaurer&nbsp;?</h1>
            <p>
              Elle vous rend votre projet, sur cet appareil ou sur un autre. Choisissez le fichier qui se termine
              par « .monsite », ou par « .sitoloc » s’il est plus ancien.
            </p>
            <input
              ref={picker}
              type="file"
              hidden
              onChange={(event) => {
                void choose(event.currentTarget.files?.[0]);
                // Allows choosing the same file again.
                event.currentTarget.value = '';
              }}
            />
          </>
        )}
        {step === 'key' && (
          <>
            <h1 tabIndex={-1}>
              <label for="key">Quelle est la clé de vos sauvegardes&nbsp;?</label>
            </h1>
            <p id="key-help">
              Elle est sur votre feuille : 24 lettres et chiffres. Les espaces et les majuscules ne comptent pas.
              Ce n’est le mot de passe d’aucun compte.
            </p>
            <input
              id="key"
              type="text"
              class="key-field"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck={false}
              value={typed}
              aria-describedby="key-help"
              aria-invalid={problem !== ''}
              onInput={(event) => {
                setTyped(event.currentTarget.value);
                setProblem('');
              }}
            />
          </>
        )}
        {step === 'confirm' && opened && (
          <>
            <h1 tabIndex={-1}>Remplacer votre projet actuel&nbsp;?</h1>
            <p>Votre projet actuel : {current}.</p>
            <p>
              La sauvegarde du {date.format(opened.savedAt)} :{' '}
              {describe(opened.content) || 'aucune réponse'}.
            </p>
            <p>Vous pourrez annuler juste après.</p>
          </>
        )}
        {step === 'done' && opened && (
          <>
            <h1 tabIndex={-1}>Votre projet est restauré</h1>
            <p role="status">
              Vous retrouvez votre projet du {date.format(opened.savedAt)}. Votre clé reste la même pour les
              prochaines sauvegardes.
            </p>
            {opened.ignored && (
              <p class="note">
                Le style de ce projet n’existe pas dans cette version de l’application. Un style neutre le remplace&nbsp;: vous
                pouvez en choisir un autre.
              </p>
            )}
            {current && (
              <button
                type="button"
                class="quiet"
                onClick={() =>
                  attempt(async () => {
                    await onRestore(before.content, before.backup);
                    location.hash = '';
                    return 'done';
                  })
                }
              >
                Annuler et reprendre le projet précédent
              </button>
            )}
          </>
        )}
        {problem && (
          <p class="problem" role="alert">
            {problem} Votre projet actuel n’a pas changé.
          </p>
        )}
      </main>
      <div class="action">
        <button type="submit">
          {step === 'file' && 'Choisir le fichier'}
          {step === 'key' && 'Ouvrir la sauvegarde'}
          {step === 'confirm' && 'Remplacer mon projet'}
          {step === 'done' && 'Voir mon projet'}
        </button>
      </div>
    </form>
  );
}
