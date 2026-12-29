import { useState } from 'preact/hooks';
import type { Saving } from './app';
import { SavingNotice } from './saving-notice';

type Props = { value: string; saving: Saving; onChange: (commune: string) => void; onDone: () => void };

export function Commune({ value, saving, onChange, onDone }: Props) {
  const [missing, setMissing] = useState(false);

  function submit(event: Event) {
    event.preventDefault();
    if (value.trim()) return onDone();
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
          value={value}
          aria-invalid={missing}
          aria-describedby={missing ? 'commune-missing commune-help' : 'commune-help'}
          onInput={(event) => {
            onChange(event.currentTarget.value);
            setMissing(false);
          }}
        />
        {missing && (
          <p id="commune-missing" class="problem" role="alert">
            Pour continuer, écrivez le nom de la commune.
          </p>
        )}
        <SavingNotice saving={saving} />
      </main>
      <div class="action">
        <button type="submit">Valider la commune</button>
      </div>
    </form>
  );
}
