// The look of the owner's site, worked out from three simple questions. All the
// combinations are written here: nothing is random, and nothing comes from
// elsewhere.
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
      { value: 'mountain', name: 'Montagne' },
      { value: 'country', name: 'Campagne' },
      { value: 'forest', name: 'Forêt' },
      { value: 'lake', name: 'Lac ou rivière' },
      { value: 'city', name: 'Ville' },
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

export const TONES = ['light', 'vivid', 'dark'] as const;
type Tone = (typeof TONES)[number];
const TONE_NAMES: Record<Tone, string> = { light: 'version claire', vivid: 'version colorée', dark: 'version sombre' };

export const PALETTES: Record<string, Record<Tone, Palette>> = {
  sea: {
    light: palette('#f6fafc', '#e0eef5', '#16303d', '#0b5f86'),
    vivid: palette('#fff7ec', '#ffe6c7', '#1c2f3a', '#a83c1a'),
    dark: palette('#0f2a38', '#1a3c4e', '#eef6f9', '#8fd0e8', '#0f2a38'),
  },
  mountain: {
    light: palette('#f7f8fa', '#e6eaf0', '#1f2933', '#3a5570'),
    vivid: palette('#fbf3ee', '#f3dccf', '#2c2320', '#8f3619'),
    dark: palette('#1c2530', '#2b3846', '#f1f4f7', '#f0b98a', '#1c2530'),
  },
  country: {
    light: palette('#faf8ef', '#ece7cf', '#2b2f1c', '#4b5c17'),
    vivid: palette('#fff8e1', '#fbe6a3', '#33290f', '#7c4205'),
    dark: palette('#25301c', '#354428', '#f5f4e6', '#e3c766', '#25301c'),
  },
  forest: {
    light: palette('#f5f8f4', '#dfeade', '#1b2b20', '#2a6340'),
    vivid: palette('#f8f1e7', '#e9d6bd', '#2b2118', '#703d14'),
    dark: palette('#14251b', '#21392a', '#edf5ee', '#9fd3a5', '#14251b'),
  },
  lake: {
    light: palette('#f3f9f8', '#d9ece9', '#17302f', '#125c56'),
    vivid: palette('#f2f4fc', '#d8def5', '#1d2340', '#3b4a9c'),
    dark: palette('#102b2c', '#1c4041', '#e9f6f5', '#86d6cb', '#102b2c'),
  },
  city: {
    light: palette('#f8f8f8', '#e8e6ea', '#222226', '#5a3e6b'),
    vivid: palette('#fff4f2', '#ffd9d2', '#2b1a18', '#9c2424'),
    dark: palette('#1d1d22', '#2e2e36', '#f4f4f6', '#f2c14e', '#1d1d22'),
  },
  [UNKNOWN]: {
    light: palette('#fbf8f2', '#ece6da', '#1d2b2a', '#1f5c57'),
    vivid: palette('#fdf4ec', '#f6dcc6', '#2c211b', '#8a3c1a'),
    dark: palette('#20282b', '#2f3a3e', '#f3f5f5', '#9ccfc4', '#20282b'),
  },
};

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

export type Design = { id: string; name: string; place: string; shape: string; colours: Palette };

function design(place: string, tone: Tone, shape: string): Design | undefined {
  const colours = PALETTES[place]?.[tone];
  const found = SHAPES[shape];
  if (!colours || !found) return undefined;
  return { id: `${place}-${tone}-${shape}`, name: `${found.name}, ${TONE_NAMES[tone]}`, place, shape, colours };
}

export const DESIGNS: readonly Design[] = Object.keys(PALETTES).flatMap((place) =>
  TONES.flatMap((tone) => Object.keys(SHAPES).flatMap((shape) => design(place, tone, shape) ?? [])),
);

export const findDesign = (id: string) => DESIGNS.find((d) => d.id === id);

export const PER_PAGE = 3;

// Six proposals: three, then three others. The same answers always give the same.
export function proposals(project: Project): Design[] {
  const answer = (key: Criterion['key']) => {
    const criterion = CRITERIA.find((c) => c.key === key);
    return (criterion && chosen(criterion, project)[0]) || UNKNOWN;
  };
  const place = answer('place');
  const character = answer('character');
  const first = character === UNKNOWN ? 'pure' : character;
  return [first, ...(SHAPES[first]?.others ?? [])].flatMap(
    (shape, i) => design(place, TONES[i % TONES.length] ?? 'light', shape) ?? [],
  );
}

// What the first kind of stay puts forward.
export function welcomeFirst(project: Project): boolean {
  const stays = CRITERIA.find((c) => c.key === 'stays');
  const first = stays && chosen(stays, project)[0];
  return !!first && ['couple', 'rest', 'long'].includes(first);
}

const isKnown = (project: Project) =>
  CRITERIA.every((c) => project[c.key] === chosen(c, project).join()) &&
  (!project.design || !!findDesign(project.design));

// A backup may hold a look that this version does not know: it becomes neutral.
export function onlyKnownStyles(project: Project): { project: Project; ignored: boolean } {
  if (isKnown(project)) return { project, ignored: false };
  const cleaned = { ...project };
  for (const c of CRITERIA) {
    if (project[c.key]) cleaned[c.key] = chosen(c, project).join() || UNKNOWN;
  }
  if (project.design && !findDesign(project.design)) cleaned.design = `${UNKNOWN}-light-pure`;
  return { project: cleaned, ignored: true };
}
