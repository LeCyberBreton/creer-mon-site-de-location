<p align="center">
  <img src="documentation/images/banner.svg" width="100%" alt="Créer mon site de location : le site de votre location, créé par vous. Gratuit, libre, sans compte. Une maison aux fenêtres allumées, et la même maison sur l’écran d’un téléphone.">
</p>

# Créer mon site de location

**Votre location mérite mieux qu’une annonce perdue dans une liste.** Cette application vous aide à
créer vous-même le site de votre location : week-end, vacances ou long séjour. Simple, pour tous.

**Gratuit · Libre · Sans compte · Sans publicité · Sans suivi**

> [!NOTE]
> **En préparation.** L’application n’est pas encore utilisable : elle n’a pour l’instant
> qu’un [accueil, les premières questions, les photos, le message d’accueil, le choix du style et l’aperçu du site](https://creer-mon-site-de-location.lecyberbreton.workers.dev).
> Ce qui suit décrit ce qu’elle fera.

## Votre site en quatre gestes

<table>
  <tr valign="top">
    <td width="50%"><strong>📸 1. Montrez</strong><br>Prenez quelques photos de votre logement avec votre téléphone.</td>
    <td width="50%"><strong>💬 2. Racontez</strong><br>Répondez à des questions simples, avec vos mots.</td>
  </tr>
  <tr valign="top">
    <td width="50%"><strong>🎨 3. Choisissez</strong><br>Un style qui ressemble à votre lieu, sans rien connaître au design.</td>
    <td width="50%"><strong>🌍 4. Publiez</strong><br>Quand vous êtes prêt, et seulement à ce moment-là.</td>
  </tr>
</table>

## Ce qui compte pour nous

- 📱 **Le téléphone d’abord** : grand texte, une seule action par écran, retour toujours possible.
- 🏡 **Votre site est à vous** : vous le publiez chez l’hébergeur de votre choix, à vos frais, et
  vous en êtes responsable. Il continue de fonctionner sans l’application.
- 🎁 **Une application vraiment gratuite** : ni abonnement, ni commission, ni publicité.

## 🔒 Rien ne part sans vous

Vos textes et vos photos restent **sur votre appareil** jusqu’à ce que vous décidiez de publier.
Pas de compte, pas de mesure d’audience. L’application ne demande **jamais** de mot de passe, de code
ni de moyen de paiement.

L’hébergeur de l’application, Cloudflare, voit passer les connexions, comme tout hébergeur. Si la page ne
s’ouvre pas, certains navigateurs peuvent lui signaler la panne. Ce signalement ne contient ni vos textes
ni vos photos.

## Sous le capot

TypeScript, Preact et Vite, avec très peu de dépendances, et des fichiers statiques sur l’offre gratuite de
Cloudflare Workers. Profils actifs : [Node.js](documentation/profils/node.md) et
[Cloudflare Workers](documentation/profils/cloudflare_workers.md).

<details>
<summary><strong>Travailler sur le projet</strong></summary>

Il faut Git et Node.js 22.19 ou plus.

```sh
git clone https://github.com/LeCyberBreton/creer-mon-site-de-location.git
cd creer-mon-site-de-location
npm run hooks:install  # une fois par clone
npm ci                 # installe les dépendances
npm run dev            # ouvre l’application en local
npm run check          # contrôles du dépôt
npm run test:app       # construit et teste l’application
```

Avant le premier `test:app`, installez les navigateurs de test :
`npx playwright install chromium webkit`.

Les hooks n’acceptent que l’identité Git du mainteneur.

</details>

Les règles de sécurité, de confidentialité et de travail sont dans
[les spécifications](documentation/specs/0_index.md).

## Participer

Lisez d’abord le [guide de contribution](CONTRIBUTING.md). Pour une faille, suivez la
[politique de sécurité](SECURITY.md).

Tout ce qui est publié ici est visible de tous : **n’envoyez aucune donnée personnelle**, ni
adresse, ni photo d’un vrai logement, y compris dans un ticket.

## Licence

[GNU Affero General Public License v3.0](LICENSE), version 3 uniquement.

[Une exception](EXCEPTION.md) couvre le code recopié dans les sites créés :
chacun dispose librement de son site, sans obligation de licence.
