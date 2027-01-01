import { useEffect, useRef, useState } from 'preact/hooks';
import { calm } from './arrival';
import { type Picture, Painter } from './painter';
import type { Design } from './styles';

// Where the drawing is stopped: one where the waves are well spread.
const STILL_AT = 12;

// The moving scenery between the photos that fill the screen, under it, and the
// words, above it. Without it, the page keeps the plain colours of its style.
export function Scenery({ design }: { design: Design }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tone = useRef(design.tone);
  const refresh = useRef(() => {});
  const [stopped, setStopped] = useState(calm);
  tone.current = design.tone;

  useEffect(() => {
    const surface = canvas.current;
    const site = surface?.closest<HTMLElement>('.site');
    if (!surface || !site) return;
    const painter = Painter.on(surface, design.shape);
    if (!painter) return;
    site.classList.add('painted');
    // The small pictures of the proposals do not move.
    const still = stopped || !!site.closest('[inert]');
    site.classList.toggle('still', still);
    const started = performance.now();
    let frame = 0;
    let turn = 0;
    let last = NaN;

    function look(now: number) {
      frame = 0;
      if (!surface || !site || !painter) return;
      const { top, bottom } = surface.getBoundingClientRect();
      const seen = bottom > 0 && top < innerHeight;
      // Half the pictures are enough while the page does not move.
      const moved = top !== last || scrollY !== turn;
      if (seen && (still || moved || Math.round((now - started) / 16) % 2 === 0)) {
        const seconds = still ? 0 : (now - started) / 1000;
        painter.paint(measure(site, surface, STILL_AT + seconds, tone.current));
      }
      last = top;
      turn = scrollY;
      if (!still) {
        painter.keepUp(now);
        ask();
      }
    }
    const ask = () => (frame ||= requestAnimationFrame(look));
    refresh.current = ask;
    const size = new ResizeObserver(ask);
    size.observe(site);
    size.observe(surface);
    // The browser may take the drawing back, for example in the background.
    const lost = (event: Event) => {
      event.preventDefault();
      site.classList.remove('painted');
    };
    const back = () => {
      if (painter.prepare()) site.classList.add('painted');
      ask();
    };
    surface.addEventListener('webglcontextlost', lost);
    surface.addEventListener('webglcontextrestored', back);
    addEventListener('scroll', ask, { passive: true });
    ask();
    return () => {
      cancelAnimationFrame(frame);
      refresh.current = () => {};
      size.disconnect();
      surface.removeEventListener('webglcontextlost', lost);
      surface.removeEventListener('webglcontextrestored', back);
      removeEventListener('scroll', ask);
    };
  }, [stopped, design.shape]);

  useEffect(() => refresh.current(), [design]);

  return (
    <>
      <div class="scenery" aria-hidden="true">
        <canvas ref={canvas} />
      </div>
      <button
        type="button"
        class="scenery-stop"
        aria-label={stopped ? 'Animer le décor' : 'Arrêter l’animation du décor'}
        onClick={() => setStopped(!stopped)}
      />
    </>
  );
}

// Everything is measured from the top of the drawing, in its own pixels.
function measure(site: HTMLElement, surface: HTMLCanvasElement, time: number, tone: Design['tone']): Picture {
  const frame = surface.getBoundingClientRect();
  // The small pictures are zoomed out.
  const zoom = frame.width / (surface.clientWidth || 1) || 1;
  const at = (y: number) => (y - frame.top) / zoom;
  const edges = (e: Element | null) => {
    const box = e?.getBoundingClientRect();
    return box && { top: at(box.top), bottom: at(box.bottom) };
  };
  const cover = edges(site.querySelector('header:not(.no-cover)'));
  const photos = [...site.querySelectorAll('.full')].flatMap((e) => edges(e) ?? []);
  const words = site.querySelector('.site-welcome');
  const whole = site.getBoundingClientRect();
  return {
    time,
    dark: tone === 'dark' || tone === 'deep',
    vivid: tone === 'vivid' || tone === 'deep',
    top: at(whole.top),
    bottom: at(whole.bottom),
    cover,
    photos,
    words: edges(words),
    foot: edges(site.querySelector('footer'))?.top ?? at(whole.bottom),
    ending: !!words?.nextElementSibling?.matches('footer'),
  };
}
