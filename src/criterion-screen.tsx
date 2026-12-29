import { useState } from 'preact/hooks';
import type { Saving } from './app';
import type { Project } from './project';
import { SavingNotice } from './saving-notice';
import { StylePicture } from './style-pictures';
import { chosen, CRITERIA, type Criterion, UNKNOWN } from './styles';

type Props = {
  criterion: Criterion;
  project: Project;
  saving: Saving;
  onChange: (value: string) => void;
  onDone: () => void;
};

export function CriterionScreen({ criterion, project, saving, onChange, onDone }: Props) {
  const [problem, setProblem] = useState('');
  const { key, ask, help, most, choices } = criterion;
  const values = chosen(criterion, project);
  const previous = CRITERIA[CRITERIA.indexOf(criterion) - 1];

  function choose(input: HTMLInputElement) {
    const { value, checked } = input;
    const others = values.filter((v) => v !== value && v !== UNKNOWN);
    setProblem('');
    if (most === 1 || value === UNKNOWN) return onChange(checked ? value : '');
    if (checked && others.length >= most) {
      // The page stays the one that decides what is ticked.
      input.checked = false;
      return setProblem('Trois réponses au plus : retirez-en une pour en choisir une autre.');
    }
    onChange([...others, ...(checked ? [value] : [])].join());
  }

  function submit(event: Event) {
    event.preventDefault();
    if (values.length) return onDone();
    setProblem('Pour continuer, touchez une réponse. « Je ne sais pas » convient aussi.');
  }

  return (
    <form class="screen" onSubmit={submit} noValidate>
      <main>
        <a href={previous?.hash ?? '#'}>← Retour</a>
        <h1 tabIndex={-1} id="ask">
          {ask}
        </h1>
        <p id="help">{help}</p>
        <div class="choices" role={most === 1 ? 'radiogroup' : 'group'} aria-labelledby="ask" aria-describedby="help">
          {[...choices, { value: UNKNOWN, name: 'Je ne sais pas' }].map(({ value, name }) => (
            <label key={value} class="choice">
              <StylePicture value={value} />
              <span>{name}</span>
              <input
                type={most === 1 ? 'radio' : 'checkbox'}
                name={key}
                value={value}
                checked={values.includes(value)}
                onChange={(event) => choose(event.currentTarget)}
              />
            </label>
          ))}
        </div>
        {problem && (
          <p class="problem" role="alert">
            {problem}
          </p>
        )}
        <SavingNotice saving={saving} />
      </main>
      <div class="action">
        <button type="submit">Valider</button>
      </div>
    </form>
  );
}
