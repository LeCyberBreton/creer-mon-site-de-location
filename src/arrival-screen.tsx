import { useState } from 'preact/hooks';
import { calm } from './arrival';
import { FILES } from './arrival-files';
import { ARRIVAL_HASH, findMood, findScene, MOODS, NO_ARRIVAL, scenesFor } from './arrivals';
import type { Saving } from './app';
import type { Content } from './project';
import { SavingNotice } from './saving-notice';

type Props = { content: Content; saving: Saving; onChange: (value: string) => void; onDone: () => void };

function Choices(props: {
  back: string;
  ask: string;
  help: string;
  chosen: string;
  saving: Saving;
  choices: readonly { value: string; name: string; detail?: string; still?: string | undefined }[];
  onChange: (value: string) => void;
  onDone: () => void;
}) {
  const [problem, setProblem] = useState(false);
  return (
    <form
      class="screen"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (props.chosen) props.onDone();
        else setProblem(true);
      }}
    >
      <main>
        <a href={props.back}>← Retour</a>
        <h1 tabIndex={-1} id="ask">
          {props.ask}
        </h1>
        <p id="help">{props.help}</p>
        {calm() && (
          <p class="note">
            Votre appareil demande moins de mouvement : l’arrivée ne se joue pas ici. Vos visiteurs qui font ce choix ne la verront pas non plus.
          </p>
        )}
        <div class="choices" role="radiogroup" aria-labelledby="ask" aria-describedby="help">
          {props.choices.map(({ value, name, detail, still }) => (
            <label key={value} class={still ? 'choice landscape-choice' : 'choice'}>
              {still && <img src={still} alt="" width="270" height="342" />}
              <span>
                {name}
                {detail && <small>{detail}</small>}
              </span>
              <input
                type="radio"
                name="arrival"
                value={value}
                checked={props.chosen === value}
                onChange={() => {
                  setProblem(false);
                  props.onChange(value);
                }}
              />
            </label>
          ))}
        </div>
        {problem && (
          <p class="problem" role="alert">
            Pour continuer, touchez une réponse.
          </p>
        )}
        <SavingNotice saving={props.saving} />
      </main>
      <div class="action">
        <button type="submit">Valider</button>
      </div>
    </form>
  );
}

export function ArrivalScreen({ content, ...props }: Props) {
  const { scenes, suggested } = scenesFor(content);
  const { arrival } = content.project;
  return (
    <Choices
      {...props}
      back="#apercu"
      ask="Comment s’ouvre votre site&nbsp;?"
      help="Trois secondes animées, avant votre photo. Un toucher les passe."
      chosen={findScene(arrival) ? arrival : ''}
      choices={scenes.map((scene) => ({
        ...scene,
        still: FILES[scene.value]?.still,
        ...(scene.value === suggested && { detail: 'Proposée pour votre lieu' }),
        ...(scene.value === NO_ARRIVAL && { detail: 'Votre photo s’affiche tout de suite' }),
      }))}
    />
  );
}

export function MoodScreen({ content, ...props }: Props) {
  const { mood } = content.project;
  return (
    <Choices
      {...props}
      back={ARRIVAL_HASH}
      ask="Quelle ambiance&nbsp;?"
      help="Elle change les couleurs de l’arrivée, et la façon dont votre photo apparaît."
      chosen={findMood(mood) ? mood : ''}
      choices={MOODS}
    />
  );
}
