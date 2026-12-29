import type { Content } from './project';
import { Site } from './site';
import { PER_PAGE, proposals } from './styles';

type Props = { content: Content; index: number; onKeep: (design: string) => void };

export function ProposalScreen({ content, index, onKeep }: Props) {
  const design = proposals(content.project)[index];
  if (!design) return null;
  const last = index % PER_PAGE === PER_PAGE - 1;

  return (
    <div class="screen">
      <main class="wide">
        <div class="bar">
          <a href={index < PER_PAGE ? '#propositions' : '#propositions-2'}>← Retour</a>
          <h1 tabIndex={-1}>{design.name}</h1>
          {!last && <a href={`#proposition-${index + 2}`}>Voir la suivante</a>}
        </div>
        <Site content={content} design={design} />
      </main>
      <div class="action">
        <button type="button" onClick={() => onKeep(design.id)}>
          Garder ce style
        </button>
      </div>
    </div>
  );
}
