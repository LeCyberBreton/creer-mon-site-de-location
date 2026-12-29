import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Arrival, calm } from './arrival';
import { ARRIVAL_HASH, arrivalOf } from './arrivals';
import type { Content, Project } from './project';
import { Site } from './site';
import { CRITERIA, findDesign, isOn, nextCriterion, proposals, SETTINGS, toggle } from './styles';

type Props = { content: Content; adjusting: boolean; onChange: (project: Project) => void };

// The arrival plays once by itself, then only when the owner asks for it.
let played = false;
export const playAgain = () => (played = false);

// The whole site, as visitors will see it. The settings open under it, so that
// each one shows at once.
export function PreviewScreen({ content, adjusting, onChange }: Props) {
  const { project } = content;
  const kept = findDesign(project.design);
  const design = kept ?? proposals(project)[0];
  const open = adjusting && !!kept;
  const settings = useRef<HTMLHeadingElement>(null);
  const drawn = useRef(open);
  const arrival = arrivalOf(project);
  const [arriving, setArriving] = useState(() => !played && !adjusting && !!kept && !!arrival && !calm());

  // The page stays where it is, unless a photo fills all that can be seen: the
  // colours would then change without showing.
  useLayoutEffect(() => {
    if (open && !drawn.current) {
      settings.current?.focus({ preventScroll: true });
      const end = document.querySelector('.site header:not(.no-cover)')?.getBoundingClientRect().bottom ?? 0;
      const seen = settings.current?.parentElement?.getBoundingClientRect().top ?? 0;
      if (end > seen) scrollBy(0, end - seen / 2);
    }
    drawn.current = open;
  }, [open]);

  if (!design) return null;
  return (
    <div class="screen">
      <main class="wide">
        <div class="bar">
          <a href={open ? '#apercu' : '#'}>← Retour</a>
          <h1 tabIndex={-1}>Votre site</h1>
          <p>Vous seul le voyez, sur cet appareil. Rien n’est en ligne.</p>
          {kept && (
            <p class="links">
              <a href="#propositions">Changer de style</a>
              <a href={ARRIVAL_HASH}>{arrival ? 'Changer l’arrivée' : 'Choisir une arrivée animée'}</a>
              {arrival && !calm() && (
                <button type="button" class="quiet" onClick={() => setArriving(true)}>
                  Revoir l’arrivée
                </button>
              )}
            </p>
          )}
        </div>
        <Site content={content} design={design} />
        {arriving && arrival && (
          <Arrival
            arrival={arrival}
            content={content}
            onEnd={() => {
              played = true;
              setArriving(false);
            }}
          />
        )}
      </main>
      {open ? (
        <div class="action settings">
          <h2 ref={settings} tabIndex={-1} id="settings">
            Touchez pour essayer, retouchez pour annuler
          </h2>
          <div role="group" aria-labelledby="settings">
            {SETTINGS.map(({ key, name }) => (
              <label key={key} class="choice">
                <input type="checkbox" checked={isOn(key, project)} onChange={() => onChange(toggle(key, project))} />
                <span>{name}</span>
              </label>
            ))}
          </div>
          <button type="button" onClick={() => (location.hash = '#apercu')}>
            Terminé
          </button>
        </div>
      ) : (
        <div class="action">
          <button
            type="button"
            onClick={() =>
              (location.hash = kept ? '#reglages' : (nextCriterion(project) ?? CRITERIA[0])?.hash ?? '')
            }
          >
            {kept ? 'Régler l’apparence' : 'Choisir un style'}
          </button>
        </div>
      )}
    </div>
  );
}
