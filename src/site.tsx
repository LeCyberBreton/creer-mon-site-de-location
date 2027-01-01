import { arrivalOf } from './arrivals';
import { Frost } from './frost';
import { PhotoImage } from './photo-image';
import { coverFirst } from './photos';
import type { Content } from './project';
import { Scenery } from './scenery';
import { type Design, isOn, SCENIC, welcomeFirst } from './styles';
import { VoicePlayer } from './voice-player';
import './site.css';
import './scenery.css';
import './flakes.css';
import './meadow.css';
import './peaks.css';
import './waves.css';
import './windows.css';

type Props = { content: Content; design: Design };

// The owner's site, with their own words and photos only. The place chosen gives
// the colours: it is never written as a fact.
export function Site({ content: { project, photos, voice }, design }: Props) {
  const { paper, surface, ink, accent, on } = design.colours;
  const [first, ...others] = coverFirst(project.cover, photos);
  const cover = first && photos[first.slot];
  const name = project.name.trim() || 'Votre location';
  const commune = project.commune.trim();
  const guests = project.guests.trim();
  const people = guests && `${guests} ${guests === '1' ? 'personne' : 'personnes'}`;
  const welcome = project.welcome.trim();
  // The longest word gives the size of a name written across the screen.
  const longest = Math.max(6, ...name.split(/[\s-]+/).map((word) => word.length));
  // Around the photos that fill the screen, the scenery comes over their edges.
  const scenic = design.shape in SCENIC;
  const windows = design.shape === 'windows';
  const fills = (i: number) => scenic && (isOn('photos', project) || (!windows && i === others.length - 1));

  const message = (welcome || voice) && (
    <section key="welcome" class="site-welcome">
      <div class="site-inside">
        <h3>Le mot de votre hôte</h3>
        <div>
          {welcome && <blockquote>{welcome}</blockquote>}
          {voice && <VoicePlayer voice={voice} />}
        </div>
      </div>
    </section>
  );
  const gallery = others.length > 0 && (
    <div key="photos" class="site-photos">
      {others.map(({ slot, caption }, i) => {
        const photo = photos[slot];
        return (
          photo && (
            <figure key={slot} class={`${photo.height > photo.width ? 'tall' : 'wide'}${fills(i) ? ' full' : ''}`}>
              {design.shape === 'flakes' && i === 0 && !fills(i) ? (
                <div class="pane">
                  <PhotoImage photo={photo} alt={caption} />
                  <Frost />
                </div>
              ) : (
                <PhotoImage photo={photo} alt={caption} />
              )}
              <figcaption aria-hidden="true">{caption}</figcaption>
            </figure>
          )
        );
      })}
    </div>
  );

  const sizes = `${isOn('photos', project) ? ' site-large-photos' : ''}${isOn('text', project) ? ' site-large-text' : ''}`;

  return (
    <article
      class={`site${scenic ? ' site-scenic' : ''} site-${design.shape}${sizes}`}
      style={{ '--paper': paper, '--surface': surface, '--ink': ink, '--accent': accent, '--on': on, '--longest': longest }}
    >
      {scenic && <Scenery design={design} />}
      {/* After an animated arrival, the photo fills the whole screen too. */}
      <header class={!cover ? 'no-cover' : arrivalOf(project) && !scenic ? 'site-full' : ''}>
        {cover && (
          <div class="site-cover">
            <PhotoImage photo={cover} alt={first.caption} />
          </div>
        )}
        <div class="site-title">
          <h2>{name}</h2>
          {(commune || people) && (
            <p class="site-facts">
              {commune && <span>{commune}</span>}
              {people && <span>Jusqu’à {people}</span>}
            </p>
          )}
        </div>
      </header>
      {windows && cover && (
        <div class="wet" aria-hidden="true">
          <PhotoImage photo={cover} alt="" />
        </div>
      )}
      {welcomeFirst(project) ? [message, gallery] : [gallery, message]}
      <footer>
        <p class="site-name">{name}</p>
        <dl>
          {commune && (
            <div>
              <dt>Commune</dt>
              <dd>{commune}</dd>
            </div>
          )}
          {people && (
            <div>
              <dt>Capacité</dt>
              <dd>{people}</dd>
            </div>
          )}
        </dl>
        {scenic && <p class="site-drawn">Décor dessiné</p>}
      </footer>
    </article>
  );
}
