import { useLayoutEffect, useRef } from 'preact/hooks';

// Screen readers announce the new screen, which starts at its top. Done while
// the screen is drawn: later, it would take the focus away from the answer.
export function useNewScreen(screen: unknown): void {
  const drawn = useRef(screen);
  useLayoutEffect(() => {
    if (drawn.current === screen) return;
    drawn.current = screen;
    scrollTo(0, 0);
    document.querySelector('h1')?.focus();
  }, [screen]);
}
