import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { createKey } from './backup';
import { BackupScreen } from './backup-screen';
import { Home } from './home';
import { PhotoScreen } from './photo-screen';
import { type Photo, photoIds, type Photos, type Slot, VIEWS } from './photos';
import { PhotosScreen } from './photos-screen';
import {
  type BackupState,
  EMPTY,
  load,
  loadBackupState,
  loadPhotos,
  type Project,
  protect,
  replaceAll,
  same,
  save,
  saveBackupState,
  savePhoto,
} from './project';
import { useNewScreen } from './new-screen';
import { Question } from './question';
import { nextQuestion, QUESTIONS } from './questions';
import { RestoreScreen } from './restore-screen';
import { useNewVersion } from './update';

const TITLES: Record<string, string> = {
  ...Object.fromEntries(QUESTIONS.map(({ hash, title }) => [hash, `${title} : Sitoloc`])),
  '#photos': 'Vos photos : Sitoloc',
  ...Object.fromEntries(VIEWS.map(({ hash, name }) => [hash, `${name} : Sitoloc`])),
  '#sauvegarde': 'Sauvegarder : Sitoloc',
  '#restauration': 'Restaurer : Sitoloc',
};
// Says "saved" once the person pauses, not at every letter.
const PAUSE_MS = 500;

// "unread": what is on the device could not be read, so it must not be replaced.
export type Saving = 'idle' | 'saved' | 'failed' | 'unread';

// The address changes with the screen, so the phone's own "back" works.
export function App() {
  const [screen, setScreen] = useState(location.hash);
  const [project, setProject] = useState<Project>();
  const [photos, setPhotos] = useState<Photos>({});
  const [previous, setPrevious] = useState<{ slot: Slot; photo: Photo }>();
  const [backup, setBackup] = useState<BackupState>({ key: '', noted: false });
  const [saving, setSaving] = useState<Saving>('idle');
  const latest = useRef<Project | undefined>(undefined);
  useNewVersion(screen in TITLES || saving === 'failed' || saving === 'unread');

  useEffect(() => {
    Promise.all([load(), loadPhotos(), loadBackupState()]).then(
      ([storedProject, storedPhotos, storedBackup]) => {
        setPhotos(storedPhotos);
        const state = storedBackup ?? { key: createKey(), noted: false };
        // Kept at once: the key written on paper must still be the right one
        // if the page closes before the owner says so.
        if (!storedBackup) {
          saveBackupState(state).catch(() => {
            // Saved again, and checked, before any backup is made.
          });
        }
        setBackup(state);
        setProject(storedProject);
      },
      () => {
        setProject(EMPTY);
        setSaving('unread');
      },
    );
    const onChange = () => setScreen(location.hash);
    window.addEventListener('hashchange', onChange);
    // The address may have changed since the first drawing.
    onChange();
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  useNewScreen(screen);
  useLayoutEffect(() => {
    document.title = TITLES[screen] ?? 'Sitoloc : créez le site de votre location';
  }, [screen]);

  // Every change is saved at once: there is nothing to press.
  function change(next: Project) {
    setProject(next);
    if (saving === 'unread') return;
    latest.current = next;
    setSaving('idle');
    const say = (outcome: Saving) => {
      if (latest.current === next) setSaving(outcome);
    };
    save(next).then(
      () => setTimeout(say, PAUSE_MS, 'saved'),
      () => say('failed'),
    );
  }

  async function changeBackup(state: BackupState) {
    await saveBackupState(state);
    setBackup(state);
  }

  // The project on the screen changes only once the restored one is saved.
  // Shown only once it is saved. The one it replaces can be taken back.
  async function changePhoto(slot: Slot, photo: Photo | undefined) {
    await savePhoto(slot, photo);
    const replaced = photos[slot];
    const { [slot]: _, ...others } = photos;
    setPhotos(photo ? { ...others, [slot]: photo } : others);
    setPrevious(replaced && { slot, photo: replaced });
    protect().catch(() => {
      // The photo is saved all the same.
    });
  }

  async function restore(next: Project, nextPhotos: Photos, state: BackupState) {
    await replaceAll(next, nextPhotos, state);
    setPhotos(nextPhotos);
    setPrevious(undefined);
    latest.current = next;
    setProject(next);
    setBackup(state);
    setSaving('idle');
  }

  if (!project) return null;
  const question = QUESTIONS.find(({ hash }) => hash === screen);
  if (question) {
    const { key } = question;
    return (
      <Question
        key={key}
        question={question}
        project={project}
        saving={saving}
        onChange={(value) => change({ ...project, [key]: value })}
        onDone={() => {
          const next = { ...project, [key]: project[key].trim() };
          change(next);
          protect().catch(() => {
            // The answer is saved all the same.
          });
          // Goes on with what is missing: changing one answer asks nothing else.
          location.hash = nextQuestion(next)?.hash ?? '';
        }}
      />
    );
  }
  if (saving !== 'unread') {
    const view = VIEWS.find(({ hash }) => hash === screen);
    if (view) {
      return (
        <PhotoScreen
          key={view.slot}
          view={view}
          photo={photos[view.slot]}
          onChange={async (photo) => {
            await changePhoto(view.slot, photo);
            location.hash = '#photos';
          }}
        />
      );
    }
    if (screen === '#photos') {
      return (
        <PhotosScreen
          photos={photos}
          previous={previous}
          onUndo={async () => {
            if (!previous) return;
            await changePhoto(previous.slot, previous.photo);
            setPrevious(undefined);
          }}
        />
      );
    }
    const all = { project, photos, backup };
    if (screen === '#sauvegarde') return <BackupScreen {...all} onChange={changeBackup} />;
    if (screen === '#restauration') return <RestoreScreen {...all} onRestore={restore} />;
  }
  return (
    <Home
      done={0}
      project={project}
      saving={saving}
      backedUpAt={backup.last?.at}
      photos={photos}
      changed={!same(project, backup.last?.project) || photoIds(photos) !== (backup.last?.photos ?? photoIds({}))}
    />
  );
}
