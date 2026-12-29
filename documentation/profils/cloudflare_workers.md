# Profil Cloudflare Workers

Règles complémentaires pour un projet hébergé sur **Cloudflare Workers**,
un service qui exécute du code sur les serveurs de Cloudflare sans serveur
à gérer. Elles précisent [la spec déploiement](../specs/8_deploiement.md).
Ce profil suppose aussi le [profil Node.js](node.md).

## Gratuité

- **CFW-001** Seule l'offre gratuite est utilisée (DEP-001). Les limites à
  jour sont sur
  [la page de tarifs de Workers](https://developers.cloudflare.com/workers/platform/pricing/).

## Configuration

- **CFW-010** Le fichier `wrangler.toml` (ou `wrangler.jsonc`) NE DOIT PAS
  contenir `account_id`. L'identifiant est fourni par la variable
  d'environnement `CLOUDFLARE_ACCOUNT_ID` (DEP-010). Le contrôle
  `privacy / files` le vérifie.
- **CFW-011** Les secrets de l'application sont créés avec
  `wrangler secret put NOM`, jamais écrits dans `wrangler.toml` (DEP-011).
- **CFW-012** Les secrets locaux vont dans `.dev.vars`, ignoré par Git. Un
  `.dev.vars.example` avec des valeurs fictives PEUT être versionné
  (DEP-012).

## Déploiement

- **CFW-020** La CI reçoit `CLOUDFLARE_API_TOKEN` et
  `CLOUDFLARE_ACCOUNT_ID` comme secrets de l'environnement `production`
  (GH-051).
- **CFW-021** Le jeton d'API est créé à partir du modèle
  *Edit Cloudflare Workers*, limité au seul compte concerné (DEP-021).
- **CFW-022** L'adresse `*.workers.dev` utilise le pseudonyme
  `LeCyberBreton` comme sous-domaine de compte (CONF-032).
- **CFW-023** L'option `upload_source_maps` reste désactivée (DEP-030).
- **CFW-024** L'application est faite de fichiers statiques, sans code
  exécuté chez l'hébergeur. `observability` et `send_metrics` restent à
  `false` : le projet ne garde aucun journal d'accès. Wrangler se lance
  toujours par `npm run wrangler`, qui lit `wrangler.env` : sans ce fichier,
  il contacte son serveur de statistiques malgré `send_metrics`.
- **CFW-025** Après chaque publication, `npm run test:live` DOIT vérifier que
  tous les fichiers en ligne sont ceux qui viennent d'être construits, avec
  leurs en-têtes de sécurité
  ([SEC-030 et SEC-031](../specs/4_securite.md#en-têtes-http)). Un seul octet
  différent empêcherait aussi l'ouverture sans connexion.
- **CFW-026** *Exception à CONF-053.* Cloudflare ajoute de lui-même les
  en-têtes `NEL` et `Report-To` : pendant 7 jours après une visite, un
  navigateur qui les prend en charge lui signale les échecs de connexion au
  site, jamais les visites réussies. Un en-tête `NEL` envoyé par l'application
  est remplacé (essai du 28 décembre 2026), et le réglage prévu pour les couper
  dépend d'un nom de domaine. Le README DOIT le dire. `npm run test:live`
  affiche les valeurs reçues.
