import { useRef, useState } from 'preact/hooks';
import { useNewScreen } from './new-screen';
import { CropScreen, HideScreen } from './photo-edit';
import { isOld, takenAt } from './photo-date';
import { PhotoImage } from './photo-image';
import { type Flaw, flaws } from './photo-quality';
import { PhotoTips } from './photo-tips';
import { crop, edit, type Edits, hide, NO_EDITS, type Photo, prepare, type VIEWS } from './photos';

type Props = {
  view: (typeof VIEWS)[number];
  photo: Photo | undefined;
  // Without a photo, the one in place is removed.
  onChange: (photo?: Photo) => Promise<void>;
};

type Step = 'choose' | 'flaws' | 'old' | 'check' | 'unsure' | 'hide' | 'crop';

// What the photo looks like, and how to do better.
const ADVICE: Record<Flaw, { is: string; advice: string }> = {
  blurred: { is: 'floue', advice: 'Tenez le téléphone à deux mains, touchez l’écran sur la pièce, puis attendez une seconde.' },
  dark: { is: 'sombre', advice: 'Ouvrez les rideaux, allumez les lampes, et choisissez une heure où il fait jour.' },
  tilted: { is: 'penchée', advice: 'Alignez le bord d’une porte ou d’une fenêtre avec le bord de l’écran.' },
};

export function PhotoScreen({ view, photo, onChange }: Props) {
  const [step, setStep] = useState<Step>('choose');
  // The photo as it was chosen, and what each change left of it.
  const [whole, setWhole] = useState<Photo>();
  const [changes, setChanges] = useState<{ edits: Edits; photo: Photo }[]>([]);
  const chosen = changes.at(-1)?.photo ?? whole;
  const edits = changes.at(-1)?.edits ?? NO_EDITS;
  const [found, setFound] = useState<Flaw[]>([]);
  const [old, setOld] = useState(false);
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  // A second photo with the same remark is a new screen too.
  useNewScreen(`${step} ${whole?.id}`);

  async function choose(file: File | undefined) {
    if (!file) return;
    setProblem('');
    setWorking(true);
    try {
      const next = await prepare(file);
      // Only a hint: a photo that cannot be judged is simply shown.
      const seen = await flaws(next).catch(() => []);
      const aged = isOld(await takenAt(file).catch(() => undefined));
      start(next);
      setFound(seen);
      setOld(aged);
      setStep(seen.length ? 'flaws' : aged ? 'old' : 'check');
    } catch {
      setStep('choose');
      setProblem('Ce fichier n’a pas pu être lu comme une photo. Choisissez-en une autre, ou prenez-la maintenant.');
    }
    setWorking(false);
  }

  function start(next: Photo) {
    setWhole(next);
    setChanges([]);
  }

  async function apply(next: Edits) {
    if (!whole) return;
    setProblem('');
    setWorking(true);
    try {
      const edited = { edits: next, photo: await edit(whole, next) };
      setChanges([...changes, edited]);
      setStep('check');
    } catch {
      setProblem('La photo n’a pas pu être modifiée. Rien n’a changé. Recommencez, ou choisissez une autre photo.');
    }
    setWorking(false);
  }

  function goTo(next: Step) {
    setProblem('');
    setStep(next);
  }

  async function change(next?: Photo) {
    try {
      await onChange(next);
    } catch {
      setProblem(
        'La photo n’a pas pu être enregistrée. Rien n’a changé. Vérifiez qu’il reste de la place sur cet appareil.',
      );
    }
  }

  if (chosen && (step === 'hide' || step === 'crop')) {
    const Edit = step === 'hide' ? HideScreen : CropScreen;
    return (
      <div class="screen">
        <Edit
          photo={chosen}
          problem={problem}
          working={working}
          onBack={() => goTo('unsure')}
          onDone={(part) => apply(step === 'hide' ? hide(edits, part) : crop(edits, part))}
        />
      </div>
    );
  }

  return (
    <div class="screen">
      <main>
        <a href="#photos">← Retour</a>
        {step === 'choose' && (
          <>
            <h1 tabIndex={-1}>{view.name}</h1>
            {photo && <PhotoImage photo={photo} alt={`Votre photo : ${view.what}`} />}
            <PhotoTips outside={view.slot === 'outside'} />
            <p>
              Choisissez une photo que vous avez prise vous-même. L’application en garde une copie sur cet appareil, sans le
              lieu ni la date. Elle n’est envoyée nulle part.
            </p>
            {photo && (
              <button
                type="button"
                class="quiet"
                onClick={() => {
                  start(photo);
                  goTo('unsure');
                }}
              >
                Cacher ou couper une partie
              </button>
            )}
            {photo && (
              <button type="button" class="quiet" onClick={() => change()}>
                Retirer cette photo
              </button>
            )}
          </>
        )}
        {step === 'flaws' && chosen && (
          <>
            <h1 tabIndex={-1}>Cette photo semble {found.map((flaw) => ADVICE[flaw].is).join(' et ')}</h1>
            <PhotoImage photo={chosen} alt="La photo que vous venez de choisir" />
            {found.map((flaw) => (
              <p key={flaw}>{ADVICE[flaw].advice}</p>
            ))}
            <p>L’application peut se tromper. Si la photo vous plaît, gardez-la.</p>
            <button type="button" class="quiet" onClick={() => goTo(old ? 'old' : 'check')}>
              Continuer avec cette photo
            </button>
          </>
        )}
        {step === 'old' && chosen && (
          <>
            <h1 tabIndex={-1}>Cette photo a plus de deux ans</h1>
            <p>
              Montre-t-elle encore l’endroit tel qu’il est aujourd’hui&nbsp;? Pensez aux meubles, aux couleurs, à la vue.
              Vos visiteurs s’attendent à trouver ce qu’ils ont vu.
            </p>
            <button type="button" class="quiet" onClick={() => goTo('check')}>
              Oui, elle est toujours fidèle
            </button>
            <PhotoImage photo={chosen} alt="La photo que vous venez de choisir" />
          </>
        )}
        {step === 'check' && chosen && (
          <>
            <h1 tabIndex={-1}>Que voit-on sur cette photo&nbsp;?</h1>
            <PhotoImage photo={chosen} alt="La photo que vous venez de choisir" />
            <p>
              Regardez jusque dans les bords, les miroirs et les reflets. Voit-on une clé, une serrure, un code, une
              alarme, un objet de valeur, un document ou une personne&nbsp;?
            </p>
            <button type="button" class="quiet" onClick={() => goTo('unsure')}>
              Oui, ou je ne sais pas
            </button>
            {changes.length > 0 && (
              <button type="button" class="quiet" onClick={() => setChanges(changes.slice(0, -1))}>
                Annuler le dernier changement
              </button>
            )}
          </>
        )}
        {step === 'unsure' && (
          <>
            <h1 tabIndex={-1}>Mieux vaut une autre photo</h1>
            <p>
              Ces détails peuvent aider une personne malveillante à entrer chez vous. Le plus sûr&nbsp;: rangez, puis
              reprenez la photo.
            </p>
            <p>Vous préférez garder celle-ci&nbsp;? Cachez ce qui ne doit pas être vu, ou coupez un bord.</p>
            <button type="button" class="quiet" onClick={() => goTo('hide')}>
              Cacher un endroit
            </button>
            <button type="button" class="quiet" onClick={() => goTo('crop')}>
              Couper un bord
            </button>
            <button type="button" class="quiet" onClick={() => goTo('check')}>
              Revoir la photo
            </button>
          </>
        )}
        <p role="status">{working && 'Préparation de la photo…'}</p>
        {problem && (
          <p class="problem" role="alert">
            {problem}
          </p>
        )}
        <input
          ref={picker}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            void choose(event.currentTarget.files?.[0]);
            // Allows choosing the same file again.
            event.currentTarget.value = '';
          }}
        />
      </main>
      <div class="action">
        {step === 'check' ? (
          <button type="button" onClick={() => change(chosen)}>
            Non, garder cette photo
          </button>
        ) : (
          <button type="button" disabled={working} onClick={() => picker.current?.click()}>
            {step === 'flaws' || step === 'old' ? 'Refaire ou choisir une autre photo' : photo || step === 'unsure' ? 'Choisir une autre photo' : 'Choisir ou prendre une photo'}
          </button>
        )}
      </div>
    </div>
  );
}
