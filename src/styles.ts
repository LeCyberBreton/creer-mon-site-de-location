// The look of the owner's site, worked out from three simple questions. All the
// combinations are written here: nothing is random, and nothing comes from
// elsewhere.
import { findMood, findScene, NO_ARRIVAL } from './arrivals';
import type { Project } from './project';

export const UNKNOWN = 'unknown';

type Choice = { value: string; name: string };
export type Criterion = {
  key: 'place' | 'character' | 'stays';
  hash: string;
  title: string;
  ask: string;
  help: string;
  most: number;
  choices: readonly Choice[];
};

export const CRITERIA: readonly Criterion[] = [
  {
    key: 'place',
    hash: '#style-lieu',
    title: 'Le lieu',
    ask: 'Où se trouve votre logement\u00a0?',
    help: 'Votre réponse choisit les couleurs. Elle ne sera pas écrite sur votre site.',
    most: 1,
    choices: [
      { value: 'sea', name: 'Bord de mer' },
      { value: 'coast', name: 'Port ou falaises' },
      { value: 'mountain', name: 'Montagne' },
      { value: 'snow', name: 'Station de ski' },
      { value: 'country', name: 'Campagne' },
      { value: 'vineyard', name: 'Vignes' },
      { value: 'village', name: 'Village' },
      { value: 'forest', name: 'Forêt' },
      { value: 'lake', name: 'Lac ou rivière' },
      { value: 'city', name: 'Ville' },
      { value: 'heritage', name: 'Vieille ville' },
    ],
  },
  {
    key: 'character',
    hash: '#style-caractere',
    title: 'Le caractère',
    ask: 'Quel est son caractère\u00a0?',
    help: 'Votre réponse choisit les lettres, les formes et la place des photos.',
    most: 1,
    choices: [
      { value: 'old', name: 'Ancien' },
      { value: 'modern', name: 'Contemporain' },
      { value: 'warm', name: 'Chaleureux' },
      { value: 'pure', name: 'Épuré' },
      { value: 'colourful', name: 'Coloré' },
      { value: 'unusual', name: 'Insolite' },
    ],
  },
  {
    key: 'stays',
    hash: '#style-sejours',
    title: 'Les séjours',
    ask: 'Pour quels séjours\u00a0?',
    help: 'Trois réponses au plus. Elles choisissent ce qui est montré en premier. Tout le monde reste bienvenu.',
    most: 3,
    choices: [
      { value: 'family', name: 'En famille' },
      { value: 'couple', name: 'En couple' },
      { value: 'friends', name: 'Entre amis' },
      { value: 'sport', name: 'Sport et nature' },
      { value: 'rest', name: 'Détente' },
      { value: 'culture', name: 'Culture' },
      { value: 'long', name: 'Long séjour' },
    ],
  },
];

// The answers that exist, without the unknown ones.
export function chosen({ key, most, choices }: Criterion, project: Project): string[] {
  const known = project[key].split(',').filter((v) => v === UNKNOWN || choices.some(({ value }) => value === v));
  return known.includes(UNKNOWN) ? [UNKNOWN] : [...new Set(known)].slice(0, most);
}

export const nextCriterion = (project: Project) => CRITERIA.find((c) => chosen(c, project).length === 0);

// "accent" is for titles, links and buttons; "on" is written over it.
export type Palette = { paper: string; surface: string; ink: string; accent: string; on: string };

const palette = (paper: string, surface: string, ink: string, accent: string, on = '#ffffff'): Palette => ({
  paper,
  surface,
  ink,
  accent,
  on,
});

export const TONES = ['light', 'vivid', 'dark', 'deep'] as const;
type Tone = (typeof TONES)[number];
const TONE_NAMES: Record<Tone, string> = {
  light: 'version claire',
  vivid: 'version colorée',
  dark: 'version sombre',
  deep: 'version sombre et colorée',
};
// The proposals show these. The last one comes from the settings only.
const PROPOSED = ['light', 'vivid', 'dark'] as const;

export const PALETTES: Record<string, Record<Tone, Palette>> = {
  sea: {
    light: palette('#f5f6f4', '#e6ebea', '#1d2529', '#2b4a57'),
    vivid: palette('#f7f3ea', '#d9e6e8', '#14262e', '#0f5a73'),
    dark: palette('#14222a', '#1e303a', '#eef2f2', '#b9d3da', '#14222a'),
    deep: palette('#0b3d4f', '#124e63', '#f1f6f7', '#f0d9b5', '#0b3d4f'),
  },
  coast: {
    light: palette('#f4f5f7', '#e4e8ee', '#1b2230', '#2c4166'),
    vivid: palette('#f8f3ec', '#dfe5ee', '#182238', '#1d4a8a'),
    dark: palette('#161e2c', '#222c3e', '#eef1f6', '#e3c9a4', '#161e2c'),
    deep: palette('#15356b', '#1f427d', '#f1f5fb', '#f6cfa4', '#15356b'),
  },
  mountain: {
    light: palette('#f5f5f3', '#e7e8e6', '#22262a', '#3d4a55'),
    vivid: palette('#f6f1ea', '#ead9c9', '#2a221d', '#7d3d20'),
    dark: palette('#1d2226', '#2a3136', '#f1f1ee', '#dcc3a5', '#1d2226'),
    deep: palette('#4b2416', '#5e3223', '#faf1ea', '#f2c9a5', '#4b2416'),
  },
  snow: {
    light: palette('#f6f8fa', '#e5ebf1', '#1b242d', '#34506b'),
    vivid: palette('#f4f7fb', '#d5e3f0', '#14222f', '#a32638'),
    dark: palette('#18222d', '#24313e', '#f0f5f9', '#c3d9ec', '#18222d'),
    deep: palette('#1c4160', '#285070', '#f2f7fb', '#ffd0c2', '#1c4160'),
  },
  country: {
    light: palette('#f6f3ec', '#e9e4d6', '#26241f', '#3f4430'),
    vivid: palette('#f8f2e1', '#ece0c6', '#2b2413', '#684714'),
    dark: palette('#23261d', '#31352a', '#f3efe5', '#d8cda4', '#23261d'),
    deep: palette('#45300c', '#583f17', '#fbf4e2', '#ecd28a', '#45300c'),
  },
  vineyard: {
    light: palette('#f7f4f1', '#ebe4de', '#271f20', '#5a3440'),
    vivid: palette('#f9f3e8', '#eed9d3', '#2b1a1e', '#8a2545'),
    dark: palette('#241a1d', '#33262a', '#f5efec', '#e0c49a', '#241a1d'),
    deep: palette('#55152c', '#69243c', '#fbf0f1', '#f0d29c', '#55152c'),
  },
  village: {
    light: palette('#f7f4ee', '#ebe5d9', '#26221c', '#47535c'),
    vivid: palette('#faf4e8', '#f0dcc2', '#2a2018', '#9a3f1c'),
    dark: palette('#25221e', '#34302a', '#f5f1ea', '#e6bf94', '#25221e'),
    deep: palette('#2f4a5c', '#3a586b', '#f3f7f9', '#fad7ae', '#2f4a5c'),
  },
  forest: {
    light: palette('#f3f4ef', '#e2e7dc', '#1f2620', '#2f4636'),
    vivid: palette('#f4f1e6', '#d5e0c9', '#18261b', '#1f5c3a'),
    dark: palette('#18211b', '#243028', '#eef2ec', '#bccfb5', '#18211b'),
    deep: palette('#123d27', '#1b4e34', '#f0f6ee', '#e3d59c', '#123d27'),
  },
  lake: {
    light: palette('#f3f6f5', '#e0e8e7', '#1b2628', '#2a4d50'),
    vivid: palette('#f1f4f3', '#cfe3df', '#10292b', '#0d5659'),
    dark: palette('#132427', '#1d3337', '#ecf3f2', '#aed2cd', '#132427'),
    deep: palette('#0a3f42', '#135254', '#eef7f6', '#f0d7ad', '#0a3f42'),
  },
  city: {
    light: palette('#f7f7f6', '#e9e9e7', '#17181a', '#2e3033'),
    vivid: palette('#f7f3f1', '#ecd8d1', '#251a18', '#852c23'),
    dark: palette('#17181a', '#242629', '#f3f3f2', '#d9cdbb', '#17181a'),
    deep: palette('#4d1a16', '#612723', '#fbf0ed', '#f1cdb4', '#4d1a16'),
  },
  heritage: {
    light: palette('#f6f4f0', '#e8e4dc', '#23211e', '#54483a'),
    vivid: palette('#f8f3e8', '#e6dcc8', '#241f17', '#2f4f6e'),
    dark: palette('#201d1a', '#2f2b26', '#f4f0e9', '#d9bd86', '#201d1a'),
    deep: palette('#263f58', '#324d68', '#f2f6fa', '#edd3a0', '#263f58'),
  },
  [UNKNOWN]: {
    light: palette('#f7f5f0', '#eae6dd', '#24231f', '#4a4337'),
    vivid: palette('#f8f2ec', '#edd9cb', '#2a1f1a', '#7d3b27'),
    dark: palette('#1f2022', '#2c2e30', '#f3f1ed', '#d6c7b2', '#1f2022'),
    deep: palette('#46241a', '#593327', '#faf1ec', '#efcfae', '#46241a'),
  },
};

// A page with its own moving scenery, for the places that it suits. The scenery
// sets its own colours: these are the ones written on, or under the words.
export const SCENIC: Record<string, { name: string; places: readonly string[]; colours: Record<Tone, Palette> }> = {
  waves: {
    name: 'Vagues',
    places: ['sea', 'coast'],
    colours: {
      light: palette('#efe3cc', '#c9e2dd', '#2b2a26', '#14495a'),
      vivid: palette('#f5dfb2', '#a5e5da', '#33261a', '#0a4a60'),
      dark: palette('#2c3a45', '#1c3f4c', '#f2f5f5', '#cfe6e6', '#12232c'),
      deep: palette('#2b3850', '#0d4257', '#f3f7f9', '#ffd9b0', '#0d2a3c'),
    },
  },
  peaks: {
    name: 'Sommets',
    places: ['mountain', 'forest', 'lake'],
    colours: {
      light: palette('#2b4247', '#33494e', '#ffffff', '#f0dccd', '#2b1f1a'),
      vivid: palette('#143c44', '#1b4a52', '#ffffff', '#ffd9b8', '#2b1420'),
      dark: palette('#16212c', '#1e2b38', '#f3f5f8', '#d5dceb', '#16212c'),
      deep: palette('#0a1f2e', '#112b42', '#f3f7fb', '#ffcfae', '#0a1f2e'),
    },
  },
  flakes: {
    name: 'Flocons',
    places: ['snow'],
    colours: {
      light: palette('#26364d', '#2f4058', '#ffffff', '#ecdccb', '#2a1f14'),
      vivid: palette('#12294d', '#1a3560', '#ffffff', '#ffc98a', '#331a05'),
      dark: palette('#101a28', '#182536', '#f2f5f9', '#d3dded', '#101a28'),
      deep: palette('#0a1734', '#102148', '#f2f7fd', '#ffd3a1', '#0a1734'),
    },
  },
  meadow: {
    name: 'Prairie',
    places: ['country', 'vineyard', 'village'],
    colours: {
      light: palette('#f6edd3', '#eedcb4', '#35283f', '#54405f'),
      vivid: palette('#ffe9a8', '#fcd082', '#38204d', '#5c2a6b'),
      dark: palette('#2a2133', '#392d43', '#f7f2ea', '#e4d3ae', '#2a2133'),
      deep: palette('#34204a', '#472a5c', '#fff6e4', '#ffd257', '#34204a'),
    },
  },
  windows: {
    name: 'Lumières',
    places: ['city', 'heritage'],
    colours: {
      light: palette('#2c2631', '#3a323e', '#faf4f0', '#ecd3c2', '#2a1a20'),
      vivid: palette('#241030', '#351a42', '#fff3ec', '#ffb98a', '#2a0714'),
      dark: palette('#16121a', '#221c27', '#f5f1ee', '#decbbd', '#16121a'),
      deep: palette('#180824', '#291036', '#fff1e9', '#ffb07f', '#180824'),
    },
  },
};
const scenicOf = (place: string) => Object.keys(SCENIC).find((shape) => SCENIC[shape]?.places.includes(place));

// Letters, shapes and place of the photos: see "site.css". Next to each one, the
// others from the nearest to the furthest, so that three in a row differ.
const SHAPES: Record<string, { name: string; others: readonly string[] }> = {
  old: { name: 'Tradition', others: ['warm', 'pure', 'unusual', 'modern', 'colourful'] },
  modern: { name: 'Moderne', others: ['pure', 'colourful', 'warm', 'unusual', 'old'] },
  warm: { name: 'Cocon', others: ['old', 'colourful', 'pure', 'unusual', 'modern'] },
  pure: { name: 'Épure', others: ['modern', 'old', 'warm', 'unusual', 'colourful'] },
  colourful: { name: 'Éclat', others: ['unusual', 'modern', 'warm', 'old', 'pure'] },
  unusual: { name: 'Fantaisie', others: ['colourful', 'old', 'modern', 'warm', 'pure'] },
};

export type Design = { id: string; name: string; place: string; tone: Tone; shape: string; colours: Palette };

function design(place: string, tone: Tone, shape: string): Design | undefined {
  const scenic = scenicOf(place) === shape ? SCENIC[shape] : undefined;
  const colours = (scenic?.colours ?? PALETTES[place])?.[tone];
  const found = scenic ?? SHAPES[shape];
  if (!colours || !found) return undefined;
  return { id: `${place}-${tone}-${shape}`, name: `${found.name}, ${TONE_NAMES[tone]}`, place, tone, shape, colours };
}

export const DESIGNS: readonly Design[] = Object.keys(PALETTES).flatMap((place) =>
  TONES.flatMap((tone) =>
    [...Object.keys(SHAPES), ...Object.keys(SCENIC)].flatMap((shape) => design(place, tone, shape) ?? []),
  ),
);

export const findDesign = (id: string) => DESIGNS.find((d) => d.id === id);

// Four settings, on or off, once a style is kept. The first two change its
// colours, the others are kept beside it.
export const SETTINGS = [
  { key: 'dark', name: 'Fond sombre' },
  { key: 'vivid', name: 'Plus de couleur' },
  { key: 'photos', name: 'Grandes photos' },
  { key: 'text', name: 'Grand texte' },
] as const;
type Setting = (typeof SETTINGS)[number]['key'];

const isDark = (tone: Tone) => tone === 'dark' || tone === 'deep';
const isVivid = (tone: Tone) => tone === 'vivid' || tone === 'deep';

const sizes = (project: Project) =>
  (['photos', 'text'] as const).filter((size) => project.settings.split(',').includes(size));

export function isOn(setting: Setting, project: Project): boolean {
  if (setting === 'photos' || setting === 'text') return sizes(project).includes(setting);
  const tone = findDesign(project.design)?.tone ?? 'light';
  return setting === 'dark' ? isDark(tone) : isVivid(tone);
}

// The same project with this setting changed: doing it twice changes nothing.
export function toggle(setting: Setting, project: Project): Project {
  if (setting === 'photos' || setting === 'text') {
    const on = sizes(project);
    const next = on.includes(setting) ? on.filter((s) => s !== setting) : [...on, setting].sort();
    return { ...project, settings: next.join() };
  }
  const current = findDesign(project.design);
  if (!current) return project;
  const dark = isDark(current.tone) !== (setting === 'dark');
  const vivid = isVivid(current.tone) !== (setting === 'vivid');
  const tone = dark ? (vivid ? 'deep' : 'dark') : vivid ? 'vivid' : 'light';
  return { ...project, design: design(current.place, tone, current.shape)?.id ?? project.design };
}

export const PER_PAGE = 3;

// Six proposals: three, then three others. The same answers always give the same.
// The page made for the place comes first, when there is one.
export function proposals(project: Project): Design[] {
  const answer = (key: Criterion['key']) => {
    const criterion = CRITERIA.find((c) => c.key === key);
    return (criterion && chosen(criterion, project)[0]) || UNKNOWN;
  };
  const place = answer('place');
  const character = answer('character');
  const first = character === UNKNOWN ? 'pure' : character;
  const simple = [first, ...(SHAPES[first]?.others ?? [])].flatMap(
    (shape, i) => design(place, PROPOSED[i % PROPOSED.length] ?? 'light', shape) ?? [],
  );
  const scenic = design(place, 'vivid', scenicOf(place) ?? '');
  return scenic ? [scenic, ...simple.slice(0, -1)] : simple;
}

// What the first kind of stay puts forward.
export function welcomeFirst(project: Project): boolean {
  const stays = CRITERIA.find((c) => c.key === 'stays');
  const first = stays && chosen(stays, project)[0];
  return !!first && ['couple', 'rest', 'long'].includes(first);
}

const isKnown = (project: Project) =>
  CRITERIA.every((c) => project[c.key] === chosen(c, project).join()) &&
  (!project.design || !!findDesign(project.design)) &&
  project.settings === sizes(project).join() &&
  (!project.arrival || !!findScene(project.arrival)) &&
  (!project.mood || !!findMood(project.mood));

// A backup may hold a look that this version does not know: it becomes neutral.
export function onlyKnownStyles(project: Project): { project: Project; ignored: boolean } {
  if (isKnown(project)) return { project, ignored: false };
  const cleaned = { ...project };
  for (const c of CRITERIA) {
    if (project[c.key]) cleaned[c.key] = chosen(c, project).join() || UNKNOWN;
  }
  if (project.design && !findDesign(project.design)) cleaned.design = `${UNKNOWN}-light-pure`;
  cleaned.settings = sizes(project).join();
  if (project.arrival && !findScene(project.arrival)) cleaned.arrival = NO_ARRIVAL;
  if (!findMood(project.mood)) cleaned.mood = '';
  return { project: cleaned, ignored: true };
}
