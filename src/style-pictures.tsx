// One drawing for each answer, always next to its name.
const PATHS: Record<string, string> = {
  sea: 'M4 26c5 0 5-4 10-4s5 4 10 4 5-4 10-4 5 4 10 4M4 36c5 0 5-4 10-4s5 4 10 4 5-4 10-4 5 4 10 4M24 5a6 6 0 1 0 .1 0',
  mountain: 'M4 40 18 14l9 16 6-10 11 20zM14 22l4 4 4-4',
  country: 'M4 38c10-10 20-10 40 0M4 30c8-6 16-6 24-2M36 12v16M30 14l6 6 6-6M30 21l6 6 6-6',
  forest: 'M16 6 6 24h20zM16 14 4 34h24zM16 34v8M36 16l-7 14h14zM36 30v12',
  lake: 'M6 30h36M10 36h28M16 42h16M8 24l8-12 7 9 5-6 12 9',
  city: 'M6 42V20h12v22M18 42V8h14v34M32 42V24h10v18M23 15h4M23 22h4M23 29h4M10 27h4M10 34h4M36 31h2',
  old: 'M8 42V20L24 8l16 12v22zM18 42V30a6 6 0 0 1 12 0v12M8 26h6M34 26h6',
  modern: 'M6 40V18h24v22M30 40V26h12v14M4 40h40M11 24h14v8H11z',
  warm: 'M24 6c2 8 12 12 12 22a12 12 0 0 1-24 0c0-5 3-8 5-11 1 4 3 5 4 5 1-6 0-10 3-16z',
  pure: 'M24 8a16 16 0 1 0 .1 0M8 44h32',
  colourful: 'M24 6a18 18 0 1 0 0 36c4 0 4-4 2-6s0-6 4-6h6c4 0 6-3 6-7C42 13 34 6 24 6zM15 18h1M24 13h1M33 18h1M13 27h1',
  unusual: 'M24 4 6 24h36zM10 24v10M38 24v10M14 34h20M24 34v10M18 44h12M24 12v6',
  family: 'M14 18a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM34 18a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM6 42V30c0-10 16-10 16 0v12M26 42V30c0-10 16-10 16 0v12M24 34v8',
  couple: 'M24 42C8 30 6 22 8 16c3-8 13-8 16 0 3-8 13-8 16 0 2 6 0 14-16 26z',
  friends: 'M10 10h12v12a6 6 0 0 1-12 0zM16 28v12M10 40h12M26 10h12v12a6 6 0 0 1-12 0zM32 28v12M26 40h12',
  sport: 'M12 42l8-16-8-6 10-8 6 8h10M20 26l10 6-2 10M30 8a3 3 0 1 0 .1 0',
  rest: 'M6 12v24M42 12v24M6 18c12 16 24 16 36 0M12 24c8 10 16 10 24 0',
  culture: 'M6 18 24 8l18 10zM10 18v18M20 18v18M28 18v18M38 18v18M6 40h36',
  long: 'M8 12h32v30H8zM8 20h32M16 8v8M32 8v8M15 28h2M23 28h2M31 28h2M15 35h2M23 35h2',
  unknown: 'M17 18c0-10 14-10 14 0 0 6-7 6-7 13M24 38h.1',
};

export function StylePicture({ value }: { value: string }) {
  return (
    <svg class="picture" viewBox="0 0 48 48" aria-hidden="true">
      <path d={PATHS[value]} />
    </svg>
  );
}
