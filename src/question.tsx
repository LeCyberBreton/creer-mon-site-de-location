import { useState } from 'preact/hooks';
import type { Saving } from './app';
import { Live } from './live';
import { type Content, LIMITS } from './project';
import { answer, QUESTIONS, step } from './questions';
import { SavingNotice } from './saving-notice';

type Props = {
  question: (typeof QUESTIONS)[number];
  content: Content;
  saving: Saving;
  onChange: (value: string) => void;
  onDone: () => void;
};

export function Question({ question, content, saving, onChange, onDone }: Props) {
  const [missing, setMissing] = useState(false);
  const { project } = content;
  const { key, ask, help, what, numeric } = question;
  const index = QUESTIONS.indexOf(question);
  const previous = QUESTIONS[index - 1];

  function change(value: string) {
    onChange(value);
    setMissing(false);
  }

  function submit(event: Event) {
    event.preventDefault();
    if (answer(question, project)) return onDone();
    setMissing(true);
    document.getElementById(key)?.focus();
  }

  const field = (
    <input
      id={key}
      type="text"
      inputMode={numeric ? 'numeric' : 'text'}
      autocomplete="off"
      maxLength={LIMITS[key]}
      value={project[key]}
      aria-invalid={missing}
      aria-describedby={missing ? 'missing help' : 'help'}
      onInput={(event) => change(event.currentTarget.value)}
    />
  );

  return (
    <form class="screen asking" onSubmit={submit} noValidate>
      <Live content={content} />
      <main>
        <div class="asking-top">
          <a href={previous?.hash ?? '#'}>← Retour</a>
          <span>
            Question {index + 1} sur {QUESTIONS.length}
          </span>
        </div>
        <h1 tabIndex={-1}>
          <label for={key}>{ask}</label>
        </h1>
        <p id="help">{help}</p>
        {numeric ? (
          <div class="counter">
            <button type="button" class="quiet" aria-label="Une personne de moins" onClick={() => change(step(project[key], -1))}>
              −
            </button>
            {field}
            <button type="button" class="quiet" aria-label="Une personne de plus" onClick={() => change(step(project[key], 1))}>
              +
            </button>
          </div>
        ) : (
          field
        )}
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
