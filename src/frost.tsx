import { useEffect, useRef } from 'preact/hooks';
import { calm } from './arrival';
import ICE from './frost.webp';

const WIDEST = 620;

// A round and soft trace, as a warm finger leaves on a cold window.
function trace(): HTMLCanvasElement {
  const dab = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const drawing = dab.getContext('2d');
  const shade = drawing?.createRadialGradient(64, 64, 0, 64, 64, 64);
  if (!drawing || !shade) return dab;
  for (const [at, colour] of [[0, '#000'], [0.6, '#000c'], [1, '#0000']] as const) shade.addColorStop(at, colour);
  drawing.fillStyle = shade;
  drawing.fillRect(0, 0, 128, 128);
  return dab;
}

// Frost on the window, over a photo. It melts by itself once seen, in four seconds,
// or under the finger. The photo is there from the start for a screen reader.
export function Frost() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const surface = canvas.current;
    const pane = surface?.parentElement;
    const drawing = surface?.getContext('2d');
    if (!surface || !pane || !drawing) return;
    // No frost at all where nothing should move.
    if (calm() || pane.closest('[inert], .still')) return;
    const stop = new AbortController();
    const { signal } = stop;
    const dab = trace();
    const ice = new Image();
    let [wide, high, frame, wait, drops] = [0, 0, 0, 0, 0];
    let was: readonly [number, number] | undefined;

    const clear = (x: number, y: number, size: number) => drawing.drawImage(dab, x - size, y - size, size * 2, size * 2);
    const wipe = (event: PointerEvent) => {
      const { left, top, width, height } = surface.getBoundingClientRect();
      const to = [((event.clientX - left) * wide) / width, ((event.clientY - top) * high) / height] as const;
      const from = was ?? to;
      for (let i = 0; i <= 4; i++) {
        clear(from[0] + ((to[0] - from[0]) * i) / 4, from[1] + ((to[1] - from[1]) * i) / 4, wide * 0.13);
      }
      was = to;
    };
    // From the middle to the edges, where some frost stays.
    const melt = (from: number) => {
      const step = (now: number) => {
        for (const most = Math.min(120, (now - from) / 25); drops < most; drops++) {
          const turn = Math.random() * 2 * Math.PI;
          const far = Math.sqrt(Math.random()) * Math.min(1, drops / 75) * 0.36;
          clear(wide / 2 + Math.cos(turn) * far * wide, high / 2 + Math.sin(turn) * far * high, wide * (0.1 + Math.random() * 0.09));
        }
        if (drops < 120) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.disconnect();
        wait = window.setTimeout(() => melt(performance.now()), 900);
      },
      { threshold: 0.5 },
    );
    ice.onload = () => {
      if (signal.aborted) return;
      wide = surface.width = Math.min(WIDEST, pane.clientWidth);
      high = surface.height = Math.round((wide * pane.clientHeight) / (pane.clientWidth || 1));
      const zoom = Math.max(wide / ice.width, high / ice.height);
      const [w, h] = [ice.width * zoom, ice.height * zoom];
      drawing.drawImage(ice, (wide - w) / 2, (high - h) / 2, w, h);
      drawing.globalCompositeOperation = 'destination-out';
      seen.observe(pane);
    };
    ice.src = ICE;
    surface.addEventListener('pointerdown', (event) => { was = undefined; wipe(event); }, { signal });
    surface.addEventListener('pointermove', (event) => (event.buttons || event.pointerType === 'mouse') && wipe(event), { signal });
    surface.addEventListener('pointerleave', () => (was = undefined), { signal });
    return () => {
      stop.abort();
      seen.disconnect();
      clearTimeout(wait);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvas} class="frost" aria-hidden="true" />;
}
