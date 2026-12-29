import { useRef, useState } from 'preact/hooks';
import { useNewScreen } from './new-screen';
import { PhotoImage } from './photo-image';
import { PhotoTips } from './photo-tips';
import { type Photo, prepare, type VIEWS } from './photos';

type Props = {
  view: (typeof VIEWS)[number];
  photo: Photo | undefined;
  // Without a photo, the one in place is removed.
  onChange: (photo?: Photo) => Promise<void>;
};

type Step = 'choose' | 'check' | 'unsure';

export function PhotoScreen({ view, photo, onChange }: Props) {
  const [step, setStep] = useState<Step>('choose');
  const [chosen, setChosen] = useState<Photo>();
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  useNewScreen(step);

  async function choose(file: File | undefined) {
    if (!file) return;
    setProblem('');
    setWorking(true);
    try {
      setChosen(await prepare(file));
      setStep('check');
    } catch {
      setStep('choose');
      setProblem('Ce fichier n’a pas pu être lu comme une photo. Choisissez-en une autre, ou prenez-la maintenant.');
    }
    setWorking(false);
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
              Choisissez une photo que vous avez prise vous-même. Sitoloc en garde une copie sur cet appareil, sans le
              lieu ni la date. Elle n’est envoyée nulle part.
            </p>
            {photo && (
              <button type="button" class="quiet" onClick={() => change()}>
                Retirer cette photo
              </button>
            )}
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
            <button type="button" class="quiet" onClick={() => setStep('unsure')}>
              Oui, ou je ne sais pas
            </button>
          </>
        )}
        {step === 'unsure' && (
          <>
            <h1 tabIndex={-1}>Mieux vaut une autre photo</h1>
            <p>
              Ces détails peuvent aider une personne malveillante à entrer chez vous. Rangez, puis reprenez la
              photo, ou choisissez-en une autre. Celle-ci n’a pas été gardée par Sitoloc.
            </p>
            <button type="button" class="quiet" onClick={() => setStep('check')}>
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
            {photo || step === 'unsure' ? 'Choisir une autre photo' : 'Choisir ou prendre une photo'}
          </button>
        )}
      </div>
    </div>
  );
}
