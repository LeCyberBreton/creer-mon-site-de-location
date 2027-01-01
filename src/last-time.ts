// What the owner finished the last time, to remind them when they come back.
// Kept on the device only, and not in the backup.
const NAMES = {
  commune: 'la commune',
  name: 'le nom',
  guests: 'le nombre de personnes',
  photos: 'des photos',
  message: 'le message d’accueil',
  style: 'le style',
  arrival: 'l’arrivée',
  backup: 'une sauvegarde',
};

export type Done = keyof typeof NAMES;
export type LastTime = { at: Date; done: readonly Done[] };

// After a longer pause, it is another time.
const SAME_TIME_MS = 60 * 60 * 1000;

export function addDone(last: LastTime | undefined, done: Done, at = new Date()): LastTime {
  const same = last && at.getTime() - last.at.getTime() < SAME_TIME_MS;
  return { at, done: same ? [...last.done.filter((other) => other !== done), done] : [done] };
}

const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });
// The first day of a month is written "1er" in French.
export const longDate = (day: Date) => date.format(day).replace(/^1 /, '1er ');

export function reminder({ at, done }: LastTime, now = new Date()): string {
  const day = longDate(at);
  const names = done.map((key) => NAMES[key]);
  const list = [names.slice(0, -1).join(', '), names.at(-1)].filter(Boolean).join(' et ');
  return `${day === longDate(now) ? 'Plus tôt aujourd’hui' : `La dernière fois, le ${day}`}, vous avez fait\u00a0: ${list}.`;
}
