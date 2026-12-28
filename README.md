# Sitoloc

Sitoloc aide un propriétaire à créer lui-même le site de sa location :
week-end, vacances ou long séjour. Simple, pour tous.

**État : en préparation.** L'application n'est pas encore utilisable. Ce dépôt
contient pour l'instant ses règles et ses contrôles automatiques.

## Ce que Sitoloc veut offrir

- **Gratuit et libre** : sans compte, sans publicité, sans mesure d'audience.
- **Rien n'est envoyé sans vous** : textes et photos restent sur votre
  appareil jusqu'à ce que vous décidiez de publier.
- **Le téléphone d'abord** : tout doit pouvoir se faire sur un téléphone.
- **Votre site est à vous** : vous le publiez chez l'hébergeur de votre choix,
  à vos frais, et vous en êtes responsable. Il continue de fonctionner sans
  Sitoloc.

Sitoloc ne demande jamais de mot de passe, de code ni de moyen de paiement.

## Technologies

- TypeScript, avec très peu de dépendances
  ([profil Node.js](documentation/profils/node.md)).
- Fichiers statiques sur l'offre gratuite de Cloudflare Workers
  ([profil Cloudflare Workers](documentation/profils/cloudflare_workers.md)).

## Travailler sur le projet

Il faut Node.js 22 ou plus.

```sh
npm run hooks:install  # une fois par clone
npm run check          # tous les contrôles
```

Les règles de sécurité, de confidentialité et de travail sont dans
[les spécifications](documentation/specs/0_index.md).

## Contribuer et signaler une faille

- [Guide de contribution](CONTRIBUTING.md)
- [Politique de sécurité](SECURITY.md)

## Licence

[GNU Affero General Public License v3.0](LICENSE), version 3 uniquement.

[Une exception](EXCEPTION.md) couvre le code recopié dans les sites créés :
chacun dispose librement de son site, sans obligation de licence.
