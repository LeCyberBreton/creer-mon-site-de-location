import { useId } from 'preact/hooks';
import { StylePicture } from './style-pictures';

// A landscape in three layers, drawn with the colours of the site. It recalls the
// place without looking like a photo of it.
const LAYERS: Record<string, readonly [string, string, string]> = {
  sea: [
    'M0 58c34-14 66-14 100 0s66 14 100 0 66-14 100 0 66 14 100 0v62H0z',
    'M0 80c25-11 50-11 75 0s50 11 75 0 50-11 75 0 50 11 75 0 50-11 100 0v40H0z',
    'M0 100c20-8 40-8 60 0s40 8 60 0 40-8 60 0 40 8 60 0 40-8 60 0 40 8 60 0 25-6 40-4v24H0z',
  ],
  mountain: [
    'M0 82 52 34l26 24 46-46 48 50 34-28 44 40 42-52 58 58 50-26v84H0z',
    'M0 98 44 66l30 20 54-40 46 42 40-24 52 34 46-38 44 34 44-20v46H0z',
    'M0 112c60-26 120-24 190-8s140 4 210-14v30H0z',
  ],
  country: [
    'M0 74c70-40 150-34 220-8s120 14 180-14v68H0z',
    'M0 96c50-26 120-30 190-6s140 14 210-10v40H0z',
    'M0 108c90-16 170-10 240 0s110 4 160-4v16H0zM60 92V66m0 8-8-8m8 8 8-8m-8 18-8-8m8 8 8-8M78 94V74m0 8-6-6m6 6 6-6M322 98V70m0 8-8-8m8 8 8-8m-8 18-8-8m8 8 8-8',
  ],
  forest: [
    'M0 120V74l14-30 14 30 12-42 16 42 14-28 14 28 16-50 18 50 12-32 14 32 16-46 16 46 14-28 14 28 18-54 18 54 12-30 14 30 16-44 16 44 14-28 14 28 16-48 16 48 12-26 12 26v46z',
    'M0 120V92l12-24 12 24 14-34 14 34 12-22 12 22 16-40 16 40 14-26 14 26 14-36 14 36 14-24 14 24 18-42 18 42 14-26 14 26 14-34 14 34 14-24 14 24 16-38 16 38 12-22 12 22 10-16v44z',
    'M0 108c80-10 150-8 220 0s120 4 180-4v16H0z',
  ],
  lake: [
    'M0 70c40-30 74-36 110-14s60-28 104-24 70 34 104 18 54-14 82 4v66H0z',
    'M0 82h400v38H0z',
    'M30 94h90M170 92h120M320 96h60M70 104h140M250 106h100M10 112h80M150 114h110',
  ],
  city: [
    'M0 120V62h22V44h26v18h16V30l14-12 14 12v32h20V48h30v20h18V36h24v32h22V52l16-14 16 14v16h24V40h26v28h20V26l12-14 12 14v42h22V50h26v16h20V44h20v76z',
    'M0 120V84h30V70h24v14h26V64l16-10 16 10v24h34V74h28v14h30V66h24v22h32V72l14-10 14 10v16h34V70h26v18h26V76h26v44z',
    'M0 106h400v14H0z',
  ],
  unknown: [
    'M0 66c70-34 130-34 200 0s130 34 200 0v54H0z',
    'M0 88c70-24 130-24 200 0s130 24 200 0v32H0z',
    'M0 108c70-12 130-12 200 0s130 12 200 0v12H0z',
  ],
};

export function Scenery({ place }: { place: string }) {
  return (
    <svg class="scenery" viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {LAYERS[place]?.map((path, i) => <path key={path} class={`layer-${i}`} d={path} />)}
    </svg>
  );
}

// Small drawings repeated along a band, one for each place.
const MOTIFS: Record<string, string> = {
  sea: 'M0 10q6-8 12 0t12 0M0 18q6-8 12 0t12 0',
  mountain: 'M0 18 12 6l12 12M6 20l6-6 6 6',
  country: 'M12 22V4M12 10 7 5M12 10l5-5M12 16l-5-5M12 16l5-5M0 22h24',
  forest: 'M12 2 6 11h12zM12 8l-8 11h16zM12 19v4M0 23h24',
  lake: 'M3 8h10M17 8h4M0 14h6M10 14h12M4 20h12',
  city: 'M4 22V10a8 8 0 0 1 16 0v12M9 22V12a3 3 0 0 1 6 0v10M0 22h24',
  unknown: 'M12 4l8 8-8 8-8-8zM12 9l3 3-3 3-3-3zM0 12h4M20 12h4',
};

export function Frieze({ place }: { place: string }) {
  const id = useId();
  return (
    <svg class="frieze" aria-hidden="true">
      <pattern id={id} width="24" height="24" patternUnits="userSpaceOnUse">
        <path d={MOTIFS[place]} />
      </pattern>
      <rect width="100%" height="24" fill={`url(#${id})`} />
    </svg>
  );
}

// The place, as a seal. A house when the place is not known.
export function Emblem({ place }: { place: string }) {
  return (
    <span class="emblem" aria-hidden="true">
      <StylePicture value={place === 'unknown' ? 'old' : place} />
    </span>
  );
}

const STAR = 'c1 8 3 10 11 11-8 1-10 3-11 11-1-8-3-10-11-11 8-1 10-3 11-11z';

export function Stars() {
  return (
    <svg class="stars" viewBox="0 0 320 300" aria-hidden="true">
      <path d={`M24 40${STAR}M296 96${STAR}M16 190${STAR}M304 230${STAR}`} />
      <path d="M306 170a3 3 0 1 0 .1 0M10 140a3 3 0 1 0 .1 0" />
    </svg>
  );
}

// A line under the name: its drawing follows the shape of the site.
const LINES: Record<string, string> = {
  warm: 'M4 14c40-10 90-10 130-5 20 2 40 3 62-1M40 20c36-6 70-6 104-2',
  colourful: 'M4 18l12-12 12 12 12-12 12 12 12-12 12 12 12-12 12 12 12-12 12 12 12-12 12 12 12-12 12 12 12-12 12 12',
};

export function Ornament({ shape }: { shape: string }) {
  return (
    <svg class="ornament" viewBox="0 0 200 24" aria-hidden="true">
      <path
        d={
          LINES[shape] ??
          'M4 12h66c8 0 10-8 18-8 5 0 8 4 12 8-4 4-7 8-12 8-8 0-10-8-18-8M196 12h-66c-8 0-10-8-18-8-5 0-8 4-12 8 4 4 7 8 12 8 8 0 10-8 18-8M4 9v6M196 9v6'
        }
      />
    </svg>
  );
}
