import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { createKey } from './backup';
import { BackupScreen } from './backup-screen';
import { Home } from './home';
import {
  type BackupState,
  EMPTY,
  load,
  loadBackupState,
  type Project,
  protect,
  replaceAll,
  same,
  save,
  saveBackupState,
} from './project';
import { useNewScreen } from './new-screen';
import { Question } from './question';
import { nextQuestion, QUESTIONS } from './questions';
import { RestoreScreen } from './restore-screen';
import { useNewVersion } from './update';

const TITLES: Record<string, string> = {
  ...Object.fromEntries(QUESTIONS.map(({ hash, title }) => [hash, `${title} : Sitoloc`])),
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
  const [backup, setBackup] = useState<BackupState>({ key: '', noted: false });
  const [saving, setSaving] = useState<Saving>('idle');
  const latest = useRef<Project | undefined>(undefined);
  useNewVersion(screen in TITLES || saving === 'failed' || saving === 'unread');

  useEffect(() => {
    Promise.all([load(), loadBackupState()]).then(
      ([storedProject, storedBackup]) => {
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
  async function restore(next: Project, state: BackupState) {
    await replaceAll(next, state);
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
    if (screen === '#sauvegarde') {
      return <BackupScreen project={project} backup={backup} onChange={changeBackup} />;
    }
    if (screen === '#restauration') return <RestoreScreen project={project} backup={backup} onRestore={restore} />;
  }
  return (
    <Home
      done={0}
      project={project}
      saving={saving}
      backedUpAt={backup.last?.at}
      changed={!same(project, backup.last?.project)}
    />
  );
}
