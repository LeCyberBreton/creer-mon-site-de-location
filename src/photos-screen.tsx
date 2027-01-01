import { useState } from 'preact/hooks';
import { PhotoImage } from './photo-image';
import { captionOf, count, coverFirst, type Photo, type Photos, type Slot, VIEWS } from './photos';
import type { Project } from './project';

type Props = {
  photos: Photos;
  project: Project;
  // The last photo that was replaced or removed.
  previous: { slot: Slot; photo: Photo } | undefined;
  onUndo: () => Promise<void>;
  onCover: (slot: Slot) => void;
};

export function PhotosScreen({ photos, project, previous, onUndo, onCover }: Props) {
  const [failed, setFailed] = useState(false);
  const next = VIEWS.find(({ slot }) => !photos[slot]);
  const main = coverFirst(project.cover, photos, project)[0]?.slot;
  const changed = VIEWS.find(({ slot }) => slot === previous?.slot);

  return (
    <div class="screen">
      <main>
        <a href="#">← Retour</a>
        <h1 tabIndex={-1}>Vos photos</h1>
        <p>
          <strong>
            {count(photos)} sur {VIEWS.length}.
          </strong>{' '}
          Elles donneront envie de venir. Il manque une pièce chez vous&nbsp;? Montrez à la place un endroit que vous
          aimez.
        </p>
        {changed && (
          <div class="note">
            La photo a été {photos[changed.slot] ? 'remplacée' : 'retirée'} : {changed.what}.
            <button type="button" class="quiet" onClick={() => onUndo().catch(() => setFailed(true))}>
              Reprendre la photo précédente
            </button>
          </div>
        )}
        {failed && (
          <p class="problem" role="alert">
            La photo précédente n’a pas pu être reprise. Vérifiez qu’il reste de la place sur cet appareil.
          </p>
        )}
        <ul class="photos">
          {VIEWS.map((view) => {
            const { slot, hash, name, what } = view;
            const photo = photos[slot];
            return (
              <li key={slot}>
                <strong>{name}</strong> <span class="state">{photo ? 'Fait' : 'À faire'}</span>
                {photo && <PhotoImage photo={photo} alt={`Votre photo : ${what}`} />}
                <br />
                <a href={hash}>
                  {photo ? 'Changer' : 'Ajouter'} : {what}
                </a>
                {photo && (
                  <p>
                    Description&nbsp;: «&nbsp;{captionOf(view, project)}&nbsp;»
                    <br />
                    <a href={view.captionHash}>Changer la description : {what}</a>
                  </p>
                )}
                {photo && slot === main && (
                  <p>
                    <strong>Photo principale</strong> : elle ouvre votre site.
                  </p>
                )}
                {photo && slot !== main && (
                  <button type="button" class="quiet" onClick={() => onCover(slot)}>
                    Ouvrir le site avec {what}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </main>
      <div class="action">
        <button type="button" onClick={() => (location.hash = next?.hash ?? '')}>
          {next ? 'Ajouter la photo suivante' : 'Revenir à l’accueil'}
          {next && <small>{next.name}</small>}
        </button>
      </div>
    </div>
  );
}
