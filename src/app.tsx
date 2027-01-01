import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ArrivalScreen, MoodScreen } from './arrival-screen';
import { ARRIVAL_HASH, MOOD_HASH, NO_ARRIVAL } from './arrivals';
import { createKey } from './backup';
import { BackupScreen } from './backup-screen';
import { CriterionScreen } from './criterion-screen';
import { Home } from './home';
import { PhotoScreen } from './photo-screen';
import { type Photo, mediaIds, type Photos, type Slot, VIEWS } from './photos';
import { PhotosScreen } from './photos-screen';
import {
  type BackupState,
  type Content,
  EMPTY,
  load,
  loadBackupState,
  loadLastTime,
  loadPhotos,
  loadVoice,
  type Project,
  protect,
  replaceAll,
  same,
  save,
  saveBackupState,
  saveLastTime,
  savePhoto,
  saveVoice,
} from './project';
import { playAgain, PreviewScreen } from './preview-screen';
import { ProposalScreen } from './proposal-screen';
import { ProposalsScreen } from './proposals-screen';
import { useNewScreen } from './new-screen';
import { InstallScreen } from './install';
import { addDone, type Done, type LastTime } from './last-time';
import { Question } from './question';
import { nextQuestion, QUESTIONS } from './questions';
import { RestoreScreen } from './restore-screen';
import { CRITERIA, nextCriterion } from './styles';
import { useNewVersion } from './update';
import type { Voice } from './voice';
import { VoiceScreen } from './voice-screen';
import { WelcomeText } from './welcome-text';

const TITLES: Record<string, string> = {
  ...Object.fromEntries(QUESTIONS.map(({ hash, title }) => [hash, `${title} : Mon site`])),
  '#installer': 'Installer l’application : Mon site',
  '#photos': 'Vos photos : Mon site',
  ...Object.fromEntries(VIEWS.map(({ hash, name }) => [hash, `${name} : Mon site`])),
  '#message': 'Votre message d’accueil : Mon site',
  '#message-texte': 'Le texte de votre message : Mon site',
  ...Object.fromEntries(CRITERIA.map(({ hash, title }) => [hash, `${title} : Mon site`])),
  '#propositions': 'Trois propositions : Mon site',
  '#propositions-2': 'Trois autres propositions : Mon site',
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`#proposition-${n}`, `Proposition ${n} : Mon site`])),
  [ARRIVAL_HASH]: 'L’arrivée : Mon site',
  [MOOD_HASH]: 'L’ambiance : Mon site',
  '#apercu': 'Votre site : Mon site',
  '#reglages': 'Régler l’apparence : Mon site',
  '#sauvegarde': 'Sauvegarder : Mon site',
  '#restauration': 'Restaurer : Mon site',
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
  const [voice, setVoice] = useState<Voice>();
  const [previousVoice, setPreviousVoice] = useState<Voice>();
  const [backup, setBackup] = useState<BackupState>({ key: '', noted: false });
  const [lastTime, setLastTime] = useState<LastTime>();
  // Something was finished since the application was opened: no reminder.
  const [active, setActive] = useState(false);
  const [saving, setSaving] = useState<Saving>('idle');
  const latest = useRef<Project | undefined>(undefined);
  useNewVersion(screen in TITLES || saving === 'failed' || saving === 'unread');

  useEffect(() => {
    Promise.all([load(), loadPhotos(), loadVoice(), loadBackupState(), loadLastTime()]).then(
      ([storedProject, storedPhotos, storedVoice, storedBackup, storedLastTime]) => {
        setPhotos(storedPhotos);
        setVoice(storedVoice);
        setLastTime(storedLastTime);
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

  // The settings open under the preview, which stays where it is.
  useNewScreen(screen === '#reglages' ? '#apercu' : screen);
  useLayoutEffect(() => {
    document.title = TITLES[screen] ?? 'Créer mon site de location';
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

  function finished(done: Done) {
    const next = addDone(lastTime, done);
    setLastTime(next);
    setActive(true);
    saveLastTime(next).catch(() => {
      // Only the reminder is lost.
    });
  }

  async function changeBackup(state: BackupState) {
    await saveBackupState(state);
    if (state.last && state.last !== backup.last) finished('backup');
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
    if (photo) finished('photos');
    protect().catch(() => {
      // The photo is saved all the same.
    });
  }

  async function changeVoice(next: Voice | undefined) {
    await saveVoice(next);
    setVoice(next);
    setPreviousVoice(voice);
    protect().catch(() => {
      // The message is saved all the same.
    });
  }

  async function restore(next: Content, state: BackupState) {
    await replaceAll(next, state);
    setPhotos(next.photos);
    setPrevious(undefined);
    setVoice(next.voice);
    setPreviousVoice(undefined);
    latest.current = next.project;
    setProject(next.project);
    setBackup(state);
    setLastTime(undefined);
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
          finished(key);
          protect().catch(() => {
            // The answer is saved all the same.
          });
          // Goes on with what is missing: changing one answer asks nothing else.
          location.hash = nextQuestion(next)?.hash ?? '';
        }}
      />
    );
  }
  if (screen === '#installer') return <InstallScreen next={nextQuestion(project)?.hash ?? '#'} />;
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
          cover={project.cover}
          previous={previous}
          onCover={(cover) => change({ ...project, cover })}
          onUndo={async () => {
            if (!previous) return;
            await changePhoto(previous.slot, previous.photo);
            setPrevious(undefined);
          }}
        />
      );
    }
    if (screen === '#message') {
      return (
        <VoiceScreen
          voice={voice}
          previous={previousVoice}
          onChange={changeVoice}
          onKept={() => (location.hash = '#message-texte')}
        />
      );
    }
    if (screen === '#message-texte') {
      return (
        <WelcomeText
          project={project}
          voice={voice}
          saving={saving}
          onChange={(welcome) => change({ ...project, welcome })}
          onDone={() => {
            const welcome = project.welcome.trim();
            change({ ...project, welcome });
            if (welcome) finished('message');
            location.hash = '';
          }}
        />
      );
    }
    const criterion = CRITERIA.find(({ hash }) => hash === screen);
    if (criterion) {
      return (
        <CriterionScreen
          key={criterion.key}
          criterion={criterion}
          project={project}
          saving={saving}
          onChange={(value) => change({ ...project, [criterion.key]: value })}
          onDone={() => (location.hash = nextCriterion(project)?.hash ?? '#propositions')}
        />
      );
    }
    const content = { project, photos, voice };
    if (screen === ARRIVAL_HASH) {
      return (
        <ArrivalScreen
          key="arrival"
          content={content}
          saving={saving}
          onChange={(arrival) => change({ ...project, arrival })}
          onDone={() => {
            const none = project.arrival === NO_ARRIVAL;
            if (none) finished('arrival');
            location.hash = none ? '#apercu' : MOOD_HASH;
          }}
        />
      );
    }
    if (screen === MOOD_HASH) {
      return (
        <MoodScreen
          key="mood"
          content={content}
          saving={saving}
          onChange={(mood) => change({ ...project, mood })}
          onDone={() => {
            finished('arrival');
            playAgain();
            location.hash = '#apercu';
          }}
        />
      );
    }
    if (screen === '#propositions') return <ProposalsScreen content={content} page={0} />;
    if (screen === '#propositions-2') return <ProposalsScreen content={content} page={1} />;
    const proposal = /^#proposition-([1-6])$/.exec(screen);
    if (proposal) {
      return (
        <ProposalScreen
          content={content}
          index={Number(proposal[1]) - 1}
          onKeep={(design) => {
            change({ ...project, design });
            finished('style');
            location.hash = '#apercu';
          }}
        />
      );
    }
    if (screen === '#apercu' || screen === '#reglages') {
      return <PreviewScreen content={content} adjusting={screen === '#reglages'} onChange={change} />;
    }
    const all = { content, backup };
    if (screen === '#sauvegarde') return <BackupScreen {...all} onChange={changeBackup} />;
    if (screen === '#restauration') return <RestoreScreen {...all} onRestore={restore} />;
  }
  return (
    <Home
      project={project}
      saving={saving}
      lastTime={active ? undefined : lastTime}
      backedUpAt={backup.last?.at}
      photos={photos}
      voice={voice}
      changed={!same(project, backup.last?.project) || mediaIds(photos, voice) !== (backup.last?.photos ?? mediaIds({}))}
    />
  );
}
