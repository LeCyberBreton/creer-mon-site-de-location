import { useState } from 'preact/hooks';
import { PhotoImage } from './photo-image';
import type { Area, Photo } from './photos';
import './photo-edit.css';

type Props = { photo: Photo; problem: string; working: boolean; onBack: () => void; onDone: (part: Area) => void };

const percent = (n: number) => `${n * 100}%`;
const between = (least: number, n: number, most: number) => Math.min(most, Math.max(least, n));

const Frame = ({ area, left }: { area: Area; left?: boolean }) => (
  <div
    class={left ? 'frame left' : 'frame'}
    style={{ left: percent(area.x), top: percent(area.y), width: percent(area.width), height: percent(area.height) }}
  />
);

const SMALLEST = 0.06;
const LARGEST = 1;
const MOVE = 0.04;

// A square to put over what must not be seen. A tap on the photo places it, and
// the buttons do the same without a tap on the photo.
export function HideScreen({ photo, problem, working, onBack, onDone }: Props) {
  const longest = Math.max(photo.width, photo.height);
  const [size, setSize] = useState(0.2);
  const [at, setAt] = useState({ x: 0.5, y: 0.5 });
  const width = Math.min(1, (size * longest) / photo.width);
  const height = Math.min(1, (size * longest) / photo.height);
  const area = {
    x: between(0, at.x - width / 2, 1 - width),
    y: between(0, at.y - height / 2, 1 - height),
    width,
    height,
  };
  // From where the square is seen, which the edges of the photo may have stopped.
  const move = (x: number, y: number) => setAt({ x: area.x + width / 2 + x, y: area.y + height / 2 + y });

  return (
    <>
      <main>
        <button type="button" class="quiet back" onClick={onBack}>
          ← Retour
        </button>
        <h1 tabIndex={-1}>Que faut-il cacher&nbsp;?</h1>
        <p id="help">Touchez la photo à l’endroit à cacher. Le carré doit le couvrir en entier.</p>
        <div
          class="editing placing"
          style={{ '--ratio': photo.width / photo.height }}
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            setAt({ x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height });
          }}
        >
          <PhotoImage photo={photo} alt="Votre photo, avec le carré qui cache" />
          <Frame area={area} />
        </div>
        <div class="moves" role="group" aria-label="Régler le carré" aria-describedby="help">
          <button type="button" class="quiet" onClick={() => setSize(between(SMALLEST, size * 1.3, LARGEST))}>
            Plus grand
          </button>
          <button type="button" class="quiet" onClick={() => setSize(between(SMALLEST, size / 1.3, LARGEST))}>
            Plus petit
          </button>
          <button type="button" class="quiet" onClick={() => move(-MOVE, 0)}>
            ← À gauche
          </button>
          <button type="button" class="quiet" onClick={() => move(MOVE, 0)}>
            À droite →
          </button>
          <button type="button" class="quiet" onClick={() => move(0, -MOVE)}>
            ↑ Plus haut
          </button>
          <button type="button" class="quiet" onClick={() => move(0, MOVE)}>
            ↓ Plus bas
          </button>
        </div>
        {problem && (
          <p class="problem" role="alert">
            {problem}
          </p>
        )}
      </main>
      <div class="action">
        <button type="button" disabled={working} onClick={() => onDone(area)}>
          Cacher cet endroit
          <small>Il sera effacé de la photo du site</small>
        </button>
      </div>
    </>
  );
}

const CUT = 0.05;
// Less would not show a room any more.
const LEAST_LEFT = 0.3;

const SIDES = [
  { side: 'left', name: 'Couper à gauche' },
  { side: 'right', name: 'Couper à droite' },
  { side: 'top', name: 'Couper en haut' },
  { side: 'bottom', name: 'Couper en bas' },
] as const;
type Cuts = Record<(typeof SIDES)[number]['side'], number>;
const NO_CUTS: Cuts = { left: 0, right: 0, top: 0, bottom: 0 };
const cutSide = (cuts: Cuts, side: keyof Cuts) => {
  const next = { ...cuts, [side]: cuts[side] + CUT };
  const left = Math.min(1 - next.left - next.right, 1 - next.top - next.bottom);
  return left >= LEAST_LEFT - 0.001 ? next : undefined;
};

export function CropScreen({ photo, problem, working, onBack, onDone }: Props) {
  const [cuts, setCuts] = useState(NO_CUTS);
  const area = { x: cuts.left, y: cuts.top, width: 1 - cuts.left - cuts.right, height: 1 - cuts.top - cuts.bottom };
  const uncut = Object.values(cuts).every((cut) => cut === 0);

  return (
    <>
      <main>
        <button type="button" class="quiet back" onClick={onBack}>
          ← Retour
        </button>
        <h1 tabIndex={-1}>Quel bord faut-il couper&nbsp;?</h1>
        <p>Chaque toucher coupe un peu plus. Ce qui est sombre disparaîtra.</p>
        <div class="editing cutting" style={{ '--ratio': photo.width / photo.height }}>
          <PhotoImage photo={photo} alt="Votre photo, avec ce qui sera coupé en sombre" />
          <Frame area={area} left />
        </div>
        <div class="moves" role="group" aria-label="Couper un bord">
          {SIDES.map(({ side, name }) => {
            const next = cutSide(cuts, side);
            return (
              <button key={side} type="button" class="quiet" aria-disabled={!next} onClick={() => next && setCuts(next)}>
                {name}
              </button>
            );
          })}
        </div>
        <button type="button" class="quiet" onClick={() => setCuts(NO_CUTS)}>
          Remettre la photo entière
        </button>
        {problem && (
          <p class="problem" role="alert">
            {problem}
          </p>
        )}
      </main>
      <div class="action">
        <button type="button" disabled={working || uncut} onClick={() => onDone(area)}>
          Couper la photo
        </button>
      </div>
    </>
  );
}
