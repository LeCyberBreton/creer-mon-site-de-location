import type { Content } from './project';
import { Site } from './site';
import { CRITERIA, findDesign, PER_PAGE, proposals } from './styles';

type Props = { content: Content; page: number };

export function ProposalsScreen({ content, page }: Props) {
  const all = proposals(content.project);
  const start = page * PER_PAGE;
  const shown = all.slice(start, start + PER_PAGE);
  const kept = findDesign(content.project.design);

  return (
    <div class="screen">
      <main>
        <a href="#">← Retour</a>
        <h1 tabIndex={-1}>{page ? 'Trois autres propositions' : 'Trois propositions pour votre site'}</h1>
        <p>
          Avec vos photos et vos mots. Regardez-les en grand, puis gardez votre préférée. Vous pourrez changer d’avis à
          tout moment.
        </p>
        {kept && (
          <p class="note">
            Votre style actuel : <strong>{kept.name}</strong>.
          </p>
        )}
        <ol class="proposals">
          {shown.map((design, i) => (
            <li key={design.id}>
              <h2>{design.name}</h2>
              {/* A picture of the site: the link below leads to the real one. */}
              <div class="mini" inert aria-hidden="true">
                <Site content={{ ...content, project: { ...content.project, settings: '', arrival: '' }, voice: undefined }} design={design} />
              </div>
              <a href={`#proposition-${start + i + 1}`}>Voir en grand : {design.name}</a>
            </li>
          ))}
        </ol>
        <p>
          Aucune ne vous plaît&nbsp;?
          <br />
          <a href={page ? '#propositions' : '#propositions-2'}>
            {page ? 'Revoir les trois premières' : 'En voir trois autres'}
          </a>
          <br />
          <a href={CRITERIA[0]?.hash}>Modifier mes réponses</a>
        </p>
      </main>
      <div class="action">
        <button type="button" onClick={() => (location.hash = `#proposition-${start + 1}`)}>
          Voir en grand
          <small>{shown[0]?.name}</small>
        </button>
      </div>
    </div>
  );
}
