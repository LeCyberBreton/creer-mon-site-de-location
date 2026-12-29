// Three tips at most, each with its picture. The words say everything: the
// drawings are only a reminder.
const TIPS = [
  {
    text: 'Rangez la pièce : ni clé, ni papiers, ni objet de valeur.',
    drawing: <path d="M8 40V22h32v18M8 32h32M14 22v-6h8v6M30 27h4M30 36h4" />,
  },
  {
    text: 'Ouvrez les rideaux, sauf si la vue permet de reconnaître l’endroit.',
    drawing: <path d="M6 8h36M10 8c0 14-1 24-4 32h10c2-10 2-20 2-32M38 8c0 14 1 24 4 32H32c-2-10-2-20-2-32" />,
  },
  {
    text: 'Placez-vous dans un coin, le téléphone droit et à l’horizontale.',
    drawing: <path d="M6 14h36v20H6zM36 24h1M11 24h16" />,
  },
];

const OUTSIDE_TIPS = [
  {
    text: 'Évitez la façade, la rue, une plaque ou une vue connue : elles suffisent à retrouver l’endroit.',
    drawing: <path d="M8 22 24 8l16 14v18H8zM6 42 42 6" />,
  },
  {
    text: 'Préférez un coin de jardin, une terrasse ou un détail qui a du charme.',
    drawing: <path d="M24 42V22M24 26c-10 0-14-6-14-14 8 0 14 4 14 14zM24 30c8 0 12-5 12-12-7 0-12 4-12 12z" />,
  },
];

export function PhotoTips({ outside }: { outside: boolean }) {
  return (
    <ul class="tips">
      {(outside ? OUTSIDE_TIPS : TIPS).map(({ text, drawing }) => (
        <li key={text}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            {drawing}
          </svg>
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}
