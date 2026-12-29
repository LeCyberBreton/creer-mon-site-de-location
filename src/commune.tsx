import { useState } from 'preact/hooks';

type Props = { value: string; onAnswer: (commune: string) => void };

export function Commune({ value, onAnswer }: Props) {
  const [text, setText] = useState(value);
  const [missing, setMissing] = useState(false);

  function submit(event: Event) {
    event.preventDefault();
    const commune = text.trim();
    if (commune) return onAnswer(commune);
    setMissing(true);
    document.getElementById('commune')?.focus();
  }

  return (
    <form class="screen" onSubmit={submit} noValidate>
      <main>
        <a href="#">← Retour</a>
        <h1 tabIndex={-1}>
          <label for="commune">Dans quelle commune est votre location ?</label>
        </h1>
        <p id="commune-help">
          Votre site s’en servira pour présenter les environs. Vous pouvez aussi dicter le nom avec le micro
          de votre clavier.
        </p>
        <input
          id="commune"
          type="text"
          autocomplete="off"
          maxLength={100}
          value={text}
          aria-invalid={missing}
          aria-describedby={missing ? 'commune-missing commune-help' : 'commune-help'}
          onInput={(event) => {
            setText(event.currentTarget.value);
            setMissing(false);
          }}
        />
        {missing && (
          <p id="commune-missing" class="problem" role="alert">
            Pour continuer, écrivez le nom de la commune.
          </p>
        )}
      </main>
      <div class="action">
        <button type="submit">Valider la commune</button>
      </div>
    </form>
  );
}
