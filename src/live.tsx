import './live.css';
import { PhotoImage } from './photo-image';
import { coverFirst } from './photos';
import type { Content } from './project';

// The top of the site, which changes at each letter. Only a picture of what is
// being written: screen readers already have the field.
export function Live({ content: { project, photos } }: { content: Content }) {
  const first = coverFirst(project.cover, photos)[0];
  const cover = first && photos[first.slot];
  const commune = project.commune.trim();
  const guests = project.guests.trim();
  return (
    <div class={cover ? 'live live-photo' : 'live'} inert aria-hidden="true">
      {cover ? <PhotoImage photo={cover} alt="" /> : <Draft />}
      <div class="live-words">
        <p class="live-name">{project.name.trim() || 'Votre location'}</p>
        <p class="live-facts">
          <span>{commune || 'Votre commune'}</span>
          {guests && <span>{`Jusqu’à ${guests} ${guests === '1' ? 'personne' : 'personnes'}`}</span>}
        </p>
      </div>
    </div>
  );
}

// Before the first photo: a drawing that nobody can take for a real place.
function Draft() {
  return (
    <svg viewBox="0 0 400 222" preserveAspectRatio="xMidYMax slice">
      <path d="M0 0h400v330H0z" fill="#9fdcf0" />
      <circle cx="318" cy="62" r="32" fill="#fff3b8" />
      <path d="M40 70q6-22 28-14 16-18 32 2 24-2 20 18H44z" fill="#fff" />
      <path d="M0 190Q90 130 200 172T400 150v180H0z" fill="#6fc3a4" />
      <path d="M0 222Q160 168 400 214v116H0z" fill="#f6dc9c" />
      <path d="M142 190v-62l58-46 58 46v62z" fill="#fff" fill-opacity="0.7" />
      <path
        d="M142 190v-62l58-46 58 46v62zM188 190v-34h26v34M156 138h20v18h-20zM226 138h20v18h-20z"
        fill="none"
        stroke="#2340d9"
        stroke-width="4"
        stroke-dasharray="9 8"
      />
    </svg>
  );
}
