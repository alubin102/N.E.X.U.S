# N.E.X.U.S. · Base de données des super-héros

Répertoire de 731 super-héros et vilains, habillé en terminal d'agence secrète : dossiers, statistiques, niveaux de menace, décors d'univers animés, mode Versus. Application monopage en JavaScript natif (sans framework), compilée avec webpack et servie par un Cloudflare Worker.

En ligne : https://n-e-x-u-s.antonin-lubin.workers.dev

## Démarrer

```bash
npm install                        # racine : wrangler
cd nexus-database && npm install   # webpack
npm run build                      # dist/ (fichiers versionnés, sw.js, manifeste)
cd .. && npx wrangler dev          # http://localhost:8787 (Worker + dist/)
```

Pour développer avec rechargement à chaud : `npx wrangler dev` à la racine (sert `/api`) et `npm start` dans `nexus-database` (http://localhost:8080, proxifie `/api` vers 8787).

La clé SuperHero API ne vit que côté Worker :

```bash
npx wrangler secret put SUPERHERO_API_KEY   # production
echo 'SUPERHERO_API_KEY=…' > .dev.vars        # local (fichier ignoré par git)
```

### Commandes (`nexus-database/`)

| Commande | Rôle |
|---|---|
| `npm run build` | Build de production puis `scripts/postbuild.mjs` (CSS versionnée, `index.html`, `_headers`, `sw.js`, `og-index.json`, copie de `public/`) |
| `npm start` | Serveur de développement webpack |
| `npm run fetch-heroes` | Régénère `data/heroes.json` depuis l'API (variable `SUPERHERO_API_KEY`) |
| `npm run normalize-heroes` | Normalise les éditeurs dans `data/heroes.json` |
| `npm run icons` | Régénère les icônes PNG de `public/icons/` |

`dist/` est versionné : le déploiement le sert tel quel, il faut donc reconstruire avant de commiter.

## Routes

| Route | Vue |
|---|---|
| `#/` | Accueil : trois entrées (Marvel, DC, tous) et derniers héros consultés |
| `#/heroes?universe=&alignment=&gender=&sort=&page=` | Liste filtrable (`universe` : `marvel`, `dc`, `marvel-dc`, `all`, dernier choix retenu), 24 par page + « Charger plus » |
| `#/search?q=` | Recherche (sans accents ni casse, nom, alias, nom complet) |
| `#/hero/:id` | Dossier du héros |
| `#/favorites` | Favoris |
| `#/versus/:idA/:idB` | Confrontation (`#/versus` pour choisir) |
| `/dossier/:id` | (Worker) aperçu Open Graph du héros, redirige vers `#/hero/:id` |
| `/api/hero/:id`, `/api/image?url=` | (Worker) relais SuperHero API et portraits |

Débogage des décors : ajouter `?scene=gotham` (ou toute clé de `js/scenes/assign.js`) à une URL de fiche.

## Fonctionnalités

- Recherche en combobox ARIA (raccourcis `/` et `Ctrl+K`), filtres et tri combinables dans l'URL.
- Dossier : radar hexagonal, niveau de menace ALPHA → OMÉGA, couleur d'accent tirée du portrait, liens entre héros, dossiers liés, avis 1–5.
- Décors d'univers fixes (aucune animation). Une image par univers peut être déposée dans `nexus-database/public/biomes/<clé>.webp` (ou `.jpg`, `.png`), clés de `js/scenes/assign.js` (`asgard`, `newyork`, `wakanda`, `gotham`, `cosmos`…) ; sans image, le décor SVG de repli est dessiné une fois. L'accueil utilise `newyork` (Marvel), `gotham` (DC) et `cosmos` (tous).
- Console opérateur : phosphore, lignes de balayage, niveau d'animation, décors, sons synthétisés (désactivés par défaut), export / import JSON des favoris et avis.
- PWA : manifeste, service worker (coquille + données en cache, portraits en stale-while-revalidate), fonctionne hors ligne.
- Accessibilité : focus visible, lien d'évitement, régions `aria-live`, `prefers-reduced-motion` respecté, contrastes AA.

## Stockage local

`hero_cache` (données), `hero_favorites`, `hero_ratings` (héros notés uniquement), `nexus_history` (10 derniers dossiers), `nexus_prefs` (console), `nexus_boot_seen` (sessionStorage).

## Sources

Données : [SuperHero API](https://www.superheroapi.com/). Opérateur : Antonin Lubin.
