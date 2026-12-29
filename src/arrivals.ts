// The few seconds that open the owner's site: a landscape drawn for Sitoloc, or
// the owner's own photos, and the way it moves.
import type { Content, Project } from './project';

type Scene = { value: string; name: string; places?: readonly string[] };

export const NO_ARRIVAL = 'none';
export const OWN_PHOTOS = 'photos';
// Fewer photos would not make a sequence.
const FEWEST_PHOTOS = 2;

// "places" are the answers for which this one is suggested first.
export const SCENES: readonly Scene[] = [
  { value: 'sea', name: 'La mer et la plage', places: ['sea', 'coast'] },
  { value: 'mountain', name: 'Les sapins et le lac', places: ['mountain', 'forest', 'lake'] },
  { value: 'snow', name: 'La neige et le chalet', places: ['snow'] },
  { value: 'country', name: 'Les vignes et le village', places: ['country', 'vineyard', 'village'] },
  { value: 'city', name: 'La rue au crépuscule', places: ['city', 'heritage'] },
  { value: OWN_PHOTOS, name: 'Vos photos' },
  { value: NO_ARRIVAL, name: 'Aucune animation' },
];

export const MOODS = [
  { value: 'soft', name: 'Douce', detail: 'Une lumière claire, qui s’efface lentement' },
  { value: 'joyful', name: 'Joyeuse', detail: 'Des couleurs vives, qui s’ouvrent en rond' },
  { value: 'grand', name: 'Spectaculaire', detail: 'Un élan vers l’avant, jusqu’à votre photo' },
] as const;

export const ARRIVAL_HASH = '#arrivee';
export const MOOD_HASH = '#arrivee-ambiance';

export const findScene = (value: string) => SCENES.find((s) => s.value === value);
export const findMood = (value: string) => MOODS.find((m) => m.value === value);

// The one that goes with the place comes first. The owner's photos need photos.
export function scenesFor({ project, photos }: Content): { scenes: Scene[]; suggested: string } {
  const enough = Object.values(photos).filter(Boolean).length >= FEWEST_PHOTOS;
  const known = SCENES.filter((s) => s.value !== OWN_PHOTOS || enough || project.arrival === OWN_PHOTOS);
  const suggested = known.find((s) => s.places?.includes(project.place));
  return { scenes: suggested ? [suggested, ...known.filter((s) => s !== suggested)] : known, suggested: suggested?.value ?? '' };
}

// What opens the site, once both answers are known.
export function arrivalOf(project: Project) {
  const scene = findScene(project.arrival);
  const mood = findMood(project.mood);
  return scene && mood && scene.value !== NO_ARRIVAL ? { scene, mood } : undefined;
}

export const arrivalDone = (project: Project) => project.arrival === NO_ARRIVAL || !!arrivalOf(project);
