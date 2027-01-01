import type { Project } from './project';

type Question = {
  key: 'commune' | 'name' | 'guests';
  // Address of the screen.
  hash: string;
  title: string;
  ask: string;
  help: string;
  // Follows "Valider" and "Modifier".
  what: string;
  // Name of the answer on the home page.
  label: string;
  numeric?: boolean;
  missing: string;
};

// The first questions, in the order in which they are asked.
export const QUESTIONS: readonly Question[] = [
  {
    key: 'commune',
    hash: '#commune',
    title: 'Votre commune',
    ask: 'Dans quelle commune est votre location\u00a0?',
    help: 'Pour présenter les environs. Le micro de votre clavier permet de dicter.',
    what: 'la commune',
    label: 'Commune',
    missing: 'Pour continuer, écrivez le nom de la commune.',
  },
  {
    key: 'name',
    hash: '#nom',
    title: 'Le nom de votre location',
    ask: 'Quel est le nom de votre location\u00a0?',
    help: 'Il ouvrira votre site. N’y mettez pas votre adresse : elle ne doit pas être publiée.',
    what: 'le nom',
    label: 'Nom',
    missing: 'Pour continuer, écrivez un nom, même provisoire.',
  },
  {
    key: 'guests',
    hash: '#personnes',
    title: 'Le nombre de personnes',
    ask: 'Combien de personnes peuvent y dormir\u00a0?',
    help: 'Un lit double compte pour deux personnes.',
    what: 'le nombre',
    label: 'Personnes',
    numeric: true,
    missing: 'Pour continuer, écrivez un nombre en chiffres, par exemple 4.',
  },
];

// The answer as it is used, or nothing when it is missing or unusable.
export function answer({ key, numeric }: Question, project: Project): string {
  const value = project[key].trim();
  return numeric && !/^[1-9]\d?$/.test(value) ? '' : value;
}

export const nextQuestion = (project: Project) => QUESTIONS.find((q) => !answer(q, project));

// One person more or fewer, from 1 to 99. Without a usable number, starts at two.
export function step(value: string, by: 1 | -1): string {
  const now = value.trim();
  return /^[1-9]\d?$/.test(now) ? String(Math.min(99, Math.max(1, Number(now) + by))) : '2';
}

// The project in one line, to recognise it before replacing it.
export function summary(project: Project): string {
  const answers = QUESTIONS.map((q) => {
    const value = answer(q, project);
    return value && q.numeric ? `${value} ${value === '1' ? 'personne' : 'personnes'}` : value;
  });
  return answers.filter(Boolean).join(', ');
}
