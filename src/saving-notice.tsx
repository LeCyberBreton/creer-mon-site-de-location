import type { Saving } from './app';

export function SavingNotice({ saving }: { saving: Saving }) {
  return (
    <>
      <p role="status">{saving === 'saved' && 'Votre réponse est enregistrée sur cet appareil.'}</p>
      {saving === 'failed' && (
        <p class="problem" role="alert">
          Votre réponse n’est pas enregistrée. Vérifiez qu’il reste de la place sur cet appareil et que vous
          n’êtes pas en navigation privée, puis écrivez-la à nouveau.
        </p>
      )}
      {saving === 'unread' && (
        <p class="problem" role="alert">
          Vos réponses n’ont pas pu être lues. Elles ne sont pas effacées. Fermez l’application, puis ouvrez-la à
          nouveau.
        </p>
      )}
    </>
  );
}
