import { useEffect, useRef, useState } from 'preact/hooks';
import { useNewScreen } from './new-screen';
import { canRecord, duration, LONGEST_SECONDS, type Recording, record, type Voice } from './voice';
import { VoicePlayer } from './voice-player';

type Props = {
  voice: Voice | undefined;
  // The last message that was replaced or removed.
  previous: Voice | undefined;
  // Without a message, the one in place is removed.
  onChange: (voice?: Voice) => Promise<void>;
  onKept: () => void;
};

type Step = 'ready' | 'recording' | 'check';

const goToText = () => (location.hash = '#message-texte');

function explain(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError') {
    return 'Le micro n’est pas autorisé. Vous pouvez l’autoriser dans les réglages de votre navigateur, ou écrire votre message.';
  }
  if (name === 'NotFoundError') return 'Aucun micro n’a été trouvé. Vous pouvez écrire votre message.';
  return 'L’enregistrement n’a pas marché. Recommencez, ou écrivez votre message.';
}

export function VoiceScreen({ voice, previous, onChange, onKept }: Props) {
  const [step, setStep] = useState<Step>('ready');
  const [asking, setAsking] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [recorded, setRecorded] = useState<Voice>();
  const [problem, setProblem] = useState('');
  const recording = useRef<Recording | undefined>(undefined);
  const left = useRef(false);
  useNewScreen(step);

  // Leaving the screen gives the microphone back.
  useEffect(
    () => () => {
      left.current = true;
      recording.current?.stop();
    },
    [],
  );

  useEffect(() => {
    if (step !== 'recording') return;
    const start = performance.now();
    const timer = setInterval(() => {
      const elapsed = Math.floor((performance.now() - start) / 1000);
      setSeconds(elapsed);
      if (elapsed >= LONGEST_SECONDS) recording.current?.stop();
    }, 250);
    // A call or another application would record silence.
    const onHidden = () => document.hidden && recording.current?.stop();
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [step]);

  async function start() {
    setProblem('');
    setAsking(true);
    try {
      const started = await record();
      recording.current = started;
      setAsking(false);
      if (left.current) return started.stop();
      setSeconds(0);
      setStep('recording');
      setRecorded(await started.finished);
      setStep('check');
    } catch (error) {
      setAsking(false);
      setStep('ready');
      setProblem(explain(error));
    }
  }

  async function change(next: Voice | undefined, then?: () => void) {
    setProblem('');
    try {
      await onChange(next);
      then?.();
    } catch {
      setProblem(
        'Le message n’a pas pu être enregistré. Rien n’a changé. Vérifiez qu’il reste de la place sur cet appareil.',
      );
    }
  }

  return (
    <div class="screen">
      <main>
        <a href="#">← Retour</a>
        {step === 'ready' && (
          <>
            <h1 tabIndex={-1}>Votre message d’accueil</h1>
            <p>
              <span class="state">Facultatif</span> Entendre l’hôte met en confiance. Quinze à quarante-cinq secondes
              suffisent, par exemple&nbsp;: «&nbsp;Bienvenue, ici vous êtes dans…&nbsp;»
            </p>
            {voice && <VoicePlayer voice={voice} />}
            {voice && (
              <button type="button" class="quiet" onClick={() => change(undefined)}>
                Supprimer ce message
              </button>
            )}
            {previous && (
              <button type="button" class="quiet" onClick={() => change(previous)}>
                Reprendre le message précédent
              </button>
            )}
            {canRecord() ? (
              <>
                <p>
                  <a href="#message-texte">{voice ? 'Voir le texte du message' : 'Écrire un texte, sans la voix'}</a>
                </p>
                <p>
                  Votre voix reste sur cet appareil. Quand votre site sera ouvert, une personne pourra la copier&nbsp;: un
                  texte seul convient aussi.
                </p>
              </>
            ) : (
              <p>Cet appareil ne permet pas d’enregistrer la voix ici. Écrivez votre message&nbsp;: il suffit.</p>
            )}
          </>
        )}
        {step === 'recording' && (
          <>
            <h1 tabIndex={-1}>Parlez maintenant</h1>
            <p class="lead">{duration(seconds)}</p>
            <p>L’enregistrement s’arrête tout seul au bout d’une minute.</p>
          </>
        )}
        {step === 'check' && recorded && (
          <>
            <h1 tabIndex={-1}>Réécoutez votre message</h1>
            <VoicePlayer voice={recorded} />
            {recorded.seconds >= LONGEST_SECONDS && (
              <p class="note">
                Votre message dure une minute. Un message plus court est mieux écouté&nbsp;: gardez l’essentiel ici, vous
                raconterez le reste pièce par pièce dans la visite.
              </p>
            )}
            <p>
              Entend-on une adresse, un code, une période où le logement est vide, le nom d’un voisin ou d’un enfant, ou
              une personne qui n’a pas donné son accord&nbsp;?
            </p>
            <button type="button" class="quiet" onClick={() => setStep('ready')}>
              Oui, ou je veux recommencer
            </button>
          </>
        )}
        {problem && (
          <p class="problem" role="alert">
            {problem}
          </p>
        )}
      </main>
      <div class="action">
        {step === 'ready' &&
          (canRecord() ? (
            <button type="button" disabled={asking} onClick={start}>
              {voice ? 'Enregistrer à nouveau' : 'Enregistrer mon message'}
              <small>Le micro sert seulement pendant l’enregistrement</small>
            </button>
          ) : (
            <button type="button" onClick={goToText}>
              Écrire mon message
            </button>
          ))}
        {step === 'recording' && (
          <button type="button" onClick={() => recording.current?.stop()}>
            Arrêter
          </button>
        )}
        {step === 'check' && (
          <button type="button" onClick={() => change(recorded, onKept)}>
            Non, garder ce message
          </button>
        )}
      </div>
    </div>
  );
}
