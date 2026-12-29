import { Install } from './install';

const SOURCE_URL = 'https://github.com/LeCyberBreton/sitoloc';

export function Home() {
  return (
    <>
      <main>
        <h1>Sitoloc</h1>
        <p class="lead">Créez vous-même le site de votre location.</p>
        <p>
          <strong>L’application est en préparation.</strong> Vous ne pouvez pas encore l’utiliser.
        </p>
        <p>Elle sera gratuite, sans compte et sans publicité.</p>
        <p>Sitoloc ne demande jamais de mot de passe, de code ni de carte bancaire.</p>
        <Install />
      </main>
      <footer>
        {/* The AGPL (section 13) requires offering the source code to users. */}
        <a href={SOURCE_URL}>Voir le code source</a>
        <p>Logiciel libre, licence AGPL v3.</p>
      </footer>
    </>
  );
}
