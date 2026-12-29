import { STEPS } from './steps';

// From the ground floor up to the attic. One window for each step.
const WINDOWS = [
  { x: 50, y: 142 },
  { x: 126, y: 142 },
  { x: 50, y: 98 },
  { x: 126, y: 98 },
  { x: 88, y: 50 },
];

export function House({ lit }: { lit: number }) {
  const label = `Maison : ${lit} ${lit > 1 ? 'fenêtres allumées' : 'fenêtre allumée'} sur ${STEPS.length}`;
  return (
    <svg class="house" viewBox="0 0 200 190" role="img" aria-label={label}>
      <path class="walls" d="M34 80h132v104H34z" />
      <path class="roof" d="M100 6 184 86H16z" />
      {WINDOWS.map(({ x, y }, i) => (
        <rect key={i} class={i < lit ? 'window lit' : 'window'} x={x} y={y} width="24" height="26" rx="2" />
      ))}
      <path class="door" d="M88 184v-40h24v40z" />
      <path class="ground" d="M8 184h184" />
    </svg>
  );
}
