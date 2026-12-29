import { useState } from 'preact/hooks';
import { createBackup, showKey } from './backup';
import { useNewScreen } from './new-screen';
import { mediaIds } from './photos';
import type { BackupState, Content } from './project';

type Props = {
  content: Content;
  backup: BackupState;
  onChange: (state: BackupState) => Promise<void>;
};

function download(content: Uint8Array<ArrayBuffer>, name: string): void {
  const address = URL.createObjectURL(new Blob([content], { type: 'application/octet-stream' }));
  const link = document.createElement('a');
  link.href = address;
  link.download = name;
  link.click();
  // Some browsers read the file a little later.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}

export function BackupScreen({ content, backup, onChange }: Props) {
  const [showing, setShowing] = useState(!backup.noted);
  const [file, setFile] = useState('');
  const [failed, setFailed] = useState(false);

  useNewScreen(showing);

  async function keyNoted() {
    try {
      await onChange({ ...backup, noted: true });
      setFailed(false);
      setShowing(false);
    } catch {
      setFailed(true);
    }
  }

  async function backUp() {
    try {
      const now = new Date();
      const name = `sauvegarde-${now.toISOString().slice(0, 10)}.sitoloc`;
      const file = await createBackup(content, backup.key, now);
      const { project, photos, voice } = content;
      await onChange({ ...backup, last: { at: now, project, photos: mediaIds(photos, voice) } });
      download(file, name);
      setFile(name);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div class="screen">
      <main>
        <a href="#">← Retour</a>
        {showing ? (
          <>
            <h1 tabIndex={-1}>Notez votre clé sur papier</h1>
            <p>
              Elle ouvre vos sauvegardes, et elle seule. Sans elle, personne ne peut les lire, pas même vous.
              C’est toujours la même.
            </p>
            <p class="key">{showKey(backup.key)}</p>
            <p>Rangez la feuille en lieu sûr. Ne donnez cette clé à personne.</p>
          </>
        ) : (
          <>
            <h1 tabIndex={-1}>Sauvegarder votre projet</h1>
            <p>
              Vous recevez un fichier chiffré : il est illisible sans votre clé. Vos photos et votre voix y sont aussi. Il permet de retrouver votre
              projet sur un autre appareil.
            </p>
            <div role="status">
              {file && (
                <p class="note">
                  <strong>Le fichier est prêt : {file}.</strong> Vous le trouverez dans vos téléchargements.
                  Gardez-en une copie ailleurs que sur cet appareil.
                </p>
              )}
            </div>
            <button type="button" class="quiet" onClick={() => setShowing(true)}>
              Revoir ma clé
            </button>
          </>
        )}
        {failed && (
          <p class="problem" role="alert">
            Cela n’a pas marché. Votre projet n’a pas changé. Vérifiez qu’il reste de la place sur cet
            appareil, puis recommencez.
          </p>
        )}
      </main>
      <div class="action">
        {showing ? (
          <button type="button" onClick={keyNoted}>J’ai noté ma clé</button>
        ) : (
          <button type="button" onClick={backUp}>Télécharger la sauvegarde</button>
        )}
      </div>
    </div>
  );
}
