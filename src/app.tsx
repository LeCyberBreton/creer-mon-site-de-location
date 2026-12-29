import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Commune } from './commune';
import { Home } from './home';
import { EMPTY, load, type Project, protect, save } from './project';
import { useNewVersion } from './update';

const COMMUNE = '#commune';
// Says "saved" once the person pauses, not at every letter.
const PAUSE_MS = 500;

// "unread": what is on the device could not be read, so it must not be replaced.
export type Saving = 'idle' | 'saved' | 'failed' | 'unread';

// The address changes with the screen, so the phone's own "back" works.
export function App() {
  const [screen, setScreen] = useState(location.hash);
  const [project, setProject] = useState<Project>();
  const [saving, setSaving] = useState<Saving>('idle');
  const opened = useRef(false);
  const latest = useRef<Project | undefined>(undefined);
  useNewVersion(screen === COMMUNE || saving === 'failed' || saving === 'unread');

  useEffect(() => {
    load().then(setProject, () => {
      setProject(EMPTY);
      setSaving('unread');
    });
    const onChange = () => setScreen(location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  // Screen readers announce the new screen, which starts at its top. Done while
  // the screen is drawn: later, it would take the focus away from the answer.
  useLayoutEffect(() => {
    document.title = screen === COMMUNE ? 'Votre commune : Sitoloc' : 'Sitoloc : créez le site de votre location';
    if (opened.current) {
      scrollTo(0, 0);
      document.querySelector('h1')?.focus();
    }
    opened.current = true;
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

  if (!project) return null;
  if (screen === COMMUNE) {
    return (
      <Commune
        value={project.commune}
        saving={saving}
        onChange={(commune) => change({ ...project, commune })}
        onDone={() => {
          change({ ...project, commune: project.commune.trim() });
          protect().catch(() => {
            // The answer is saved all the same.
          });
          location.hash = '';
        }}
      />
    );
  }
  return (
    <Home
      done={0}
      commune={project.commune.trim()}
      saving={saving}
      onStart={() => (location.hash = COMMUNE)}
    />
  );
}
