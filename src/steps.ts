// The five steps that lead to an open site. Each one lights a window of the house.
export const STEPS = [
  { name: 'Le premier aperçu', purpose: 'Voir à quoi ressemblera votre site.' },
  { name: 'La visite', purpose: 'Montrer et raconter chaque pièce.' },
  { name: 'Les informations utiles', purpose: 'Donner les tarifs et rassurer vos visiteurs.' },
  { name: 'La répétition', purpose: 'Essayer votre site en ligne, avant de l’annoncer.' },
  { name: 'L’ouverture', purpose: 'Ouvrir votre site à tous.' },
] as const;

export function remaining(done: number): string {
  const left = STEPS.length - done;
  if (left <= 0) return 'Votre site est ouvert.';
  return left === 1
    ? 'Il reste une étape avant l’ouverture de votre site.'
    : `Il reste ${left} étapes avant l’ouverture de votre site.`;
}
