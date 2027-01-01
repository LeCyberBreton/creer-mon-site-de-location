import { useState } from 'preact/hooks';
import type { Saving } from './app';
import { PhotoImage } from './photo-image';
import { captionOf, type Photo, type VIEWS } from './photos';
import { LIMITS, type Project } from './project';
import { SavingNotice } from './saving-notice';

type Props = {
  view: (typeof VIEWS)[number];
  photo: Photo;
  project: Project;
  saving: Saving;
  onChange: (caption: string) => void;
};

export function PhotoCaption({ view, photo, project, saving, onChange }: Props) {
  const key = `caption-${view.slot}` as const;
  // Starts with the prepared words, which can then be erased.
  const [words, setWords] = useState(project[key] || captionOf(view, project));

  return (
    <form
      class="screen"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        location.hash = '#photos';
      }}
    >
      <main>
        <a href="#photos">← Retour</a>
        <h1 tabIndex={-1}>
          <label for="caption">Comment décrire cette photo&nbsp;?</label>
        </h1>
        <p id="help">
          Quelques mots sur ce que l’on voit. Ils sont écrits sur votre site, et lus à voix haute aux personnes qui ne
          voient pas la photo. N’y mettez ni adresse, ni code.
        </p>
        <input
          id="caption"
          type="text"
          autocomplete="off"
          maxLength={LIMITS[key]}
          value={words}
          aria-describedby="help"
          onInput={(event) => {
            setWords(event.currentTarget.value);
            onChange(event.currentTarget.value);
          }}
        />
        <p>Laissez vide pour reprendre «&nbsp;{view.caption}&nbsp;».</p>
        <SavingNotice saving={saving} />
        <PhotoImage photo={photo} alt={`Votre photo : ${view.what}`} />
      </main>
      <div class="action">
        <button type="submit">Valider la description</button>
      </div>
    </form>
  );
}
