import { useState } from 'preact/hooks';
import type { Saving } from './app';
import { LIMITS, type Project } from './project';
import { answer, QUESTIONS } from './questions';
import { SavingNotice } from './saving-notice';

type Props = {
  question: (typeof QUESTIONS)[number];
  project: Project;
  saving: Saving;
  onChange: (value: string) => void;
  onDone: () => void;
};

export function Question({ question, project, saving, onChange, onDone }: Props) {
  const [missing, setMissing] = useState(false);
  const { key, ask, help, what, numeric } = question;
  const previous = QUESTIONS[QUESTIONS.indexOf(question) - 1];

  function submit(event: Event) {
    event.preventDefault();
    if (answer(question, project)) return onDone();
    setMissing(true);
    document.getElementById(key)?.focus();
  }

  return (
    <form class="screen" onSubmit={submit} noValidate>
      <main>
        <a href={previous?.hash ?? '#'}>← Retour</a>
        <h1 tabIndex={-1}>
          <label for={key}>{ask}</label>
        </h1>
        <p id="help">{help}</p>
        <input
          id={key}
          type="text"
          inputMode={numeric ? 'numeric' : 'text'}
          autocomplete="off"
          maxLength={LIMITS[key]}
          value={project[key]}
          aria-invalid={missing}
          aria-describedby={missing ? 'missing help' : 'help'}
          onInput={(event) => {
            onChange(event.currentTarget.value);
            setMissing(false);
          }}
        />
        {missing && (
          <p id="missing" class="problem" role="alert">
            {question.missing}
          </p>
        )}
        <SavingNotice saving={saving} />
      </main>
      <div class="action">
        <button type="submit">Valider {what}</button>
      </div>
    </form>
  );
}
