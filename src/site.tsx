import { PhotoImage } from './photo-image';
import { VIEWS } from './photos';
import type { Content } from './project';
import { Emblem, Frieze, Ornament, Scenery, Stars } from './scenery';
import { type Design, welcomeFirst } from './styles';
import { VoicePlayer } from './voice-player';
import './site.css';

type Props = { content: Content; design: Design };

// The owner's site, with their own words and photos only. The place chosen gives
// colours and a drawing: it is never written as a fact.
export function Site({ content: { project, photos, voice }, design }: Props) {
  const { paper, surface, ink, accent, on } = design.colours;
  const [first, ...others] = VIEWS.filter(({ slot }) => photos[slot]);
  const cover = first && photos[first.slot];
  const name = project.name.trim() || 'Votre location';
  const commune = project.commune.trim();
  const guests = project.guests.trim();
  const welcome = project.welcome.trim();

  const message = (welcome || voice) && (
    <section key="welcome" class="site-welcome">
      <div class="site-inside">
        <Emblem place={design.place} />
        <h3>Un mot de votre hôte</h3>
        {welcome && <blockquote>{welcome}</blockquote>}
        {voice && <VoicePlayer voice={voice} />}
      </div>
    </section>
  );
  const gallery = others.length > 0 && (
    <section key="photos" class="site-gallery">
      <div class="site-inside">
        <h3>En images</h3>
        <div class="site-photos">
          {others.map(({ slot, caption: view }) => {
            const photo = photos[slot];
            return (
              photo && (
                <figure key={slot}>
                  <PhotoImage photo={photo} alt={view} />
                  <figcaption aria-hidden="true">{view}</figcaption>
                </figure>
              )
            );
          })}
        </div>
      </div>
    </section>
  );

  return (
    <article
      class={`site site-${design.shape}`}
      style={{ '--paper': paper, '--surface': surface, '--ink': ink, '--accent': accent, '--on': on }}
    >
      <header>
        <div class="site-title">
          <Emblem place={design.place} />
          {commune && <p class="site-place">{commune}</p>}
          <h2>{name}</h2>
          <Ornament shape={design.shape} />
          {guests && (
            <p class="site-guests">
              Jusqu’à {guests} {guests === '1' ? 'personne' : 'personnes'}
            </p>
          )}
        </div>
        {cover && (
          <div class="site-cover">
            <PhotoImage photo={cover} alt={first.caption} />
            <Emblem place={design.place} />
            {design.shape === 'unusual' && <Stars />}
          </div>
        )}
      </header>
      <Frieze place={design.place} />
      {welcomeFirst(project) ? [message, gallery] : [gallery, message]}
      <footer>
        <Scenery place={design.place} />
        <div class="site-end">
          <Emblem place={design.place} />
          <p class="site-name">{name}</p>
          {commune && <p>{commune}</p>}
        </div>
      </footer>
    </article>
  );
}
