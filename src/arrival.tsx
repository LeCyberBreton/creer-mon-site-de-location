import { useEffect, useRef, useState } from 'preact/hooks';
import { FILES } from './arrival-files';
import { type arrivalOf, OWN_PHOTOS } from './arrivals';
import { PhotoImage } from './photo-image';
import { coverFirst } from './photos';
import type { Content } from './project';
import './arrival.css';

type Props = { arrival: NonNullable<ReturnType<typeof arrivalOf>>; content: Content; onEnd: () => void };

// Three seconds in all: the landscape, then the site that shows behind it.
const LANDSCAPE_MS = 2000;
const OPENING_MS = 1000;
// A visitor never waits longer for the film: the site is shown without it.
const PATIENCE_MS = 2500;

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Plays by itself, above the site. A tap anywhere ends it.
export function Arrival({ arrival: { scene, mood }, content: { project, photos }, onEnd }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const [step, setStep] = useState<'waiting' | 'playing' | 'opening'>('waiting');
  const end = useRef(onEnd);
  end.current = onEnd;
  const files = FILES[scene.value];
  const own = coverFirst(project.cover, photos).slice(0, 4).reverse();

  useEffect(() => {
    const stop = new AbortController();
    const timers: number[] = [];
    let address = '';
    const later = (action: () => void, ms: number) => timers.push(window.setTimeout(action, ms));
    dialog.current?.showModal();
    document.querySelector('.site')?.scrollIntoView();

    // The whole film first, so that it never stops on its way.
    async function start() {
      if (files && film.current) {
        later(() => stop.abort(), PATIENCE_MS);
        const response = await fetch(innerWidth > innerHeight ? files.wide : files.film, { signal: stop.signal });
        if (!response.ok) throw new Error('no film');
        address = URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: 'video/mp4' }));
        film.current.src = address;
        await film.current.play();
        timers.splice(0).forEach(clearTimeout);
      }
      if (stop.signal.aborted) return;
      setStep('playing');
      later(() => setStep('opening'), LANDSCAPE_MS);
      later(() => end.current(), LANDSCAPE_MS + OPENING_MS);
    }
    let left = false;
    start().catch(() => {
      if (!left) end.current();
    });
    return () => {
      left = true;
      stop.abort();
      timers.forEach(clearTimeout);
      URL.revokeObjectURL(address);
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      class={`arrival arrival-${mood.value} ${step}`}
      aria-label="L’arrivée sur votre site"
      onClick={onEnd}
      onCancel={onEnd}
    >
      <div class="landscape" aria-hidden="true">
        {scene.value === OWN_PHOTOS ? (
          own.map(({ slot, caption }, i) => {
            const photo = photos[slot];
            return (
              photo && (
                <div key={slot} class="passing" style={{ '--at': i / own.length }}>
                  <PhotoImage photo={photo} alt={caption} />
                </div>
              )
            );
          })
        ) : (
          <video ref={film} muted playsInline disablePictureInPicture />
        )}
      </div>
      {/* Never taken for a view from the rental. */}
      {files && <p>Paysage dessiné</p>}
      <button type="button">Passer</button>
    </dialog>
  );
}
