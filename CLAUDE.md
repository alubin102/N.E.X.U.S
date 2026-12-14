# CLAUDE.md : N.E.X.U.S.

SPA en JS natif (ES modules, webpack 5, aucun framework), servie par un Cloudflare Worker. Tout le texte est en français, réponses en français.

## Ne pas lire (gros ou généré)
- `nexus-database/data/heroes.json` (655 Ko) : utiliser `grep`/`node -e` pour un héros précis.
- `nexus-database/dist/`, `node_modules/` : générés.
- `assets/style.css` (~4100 lignes) : chercher par sélecteur avec `grep -n`. Sections ajoutées en fin de fichier, repérées par `/* ══════ PHASE 6 / 7 / 8 ══════ */` (PHASE 11 : identité DC « orage », animations).

## Commandes
- Build (obligatoire avant commit, `dist/` est versionné et déployé tel quel) : `cd nexus-database && npm run build`
- Serveur local complet (Worker + dist) : `npx wrangler dev --port 8787 --local` à la racine. La clé API va dans `.dev.vars` (ignoré).
- Ne jamais déployer (`wrangler deploy`) sans demande explicite.

## Carte du code (`nexus-database/js/`)
- `app.js` : résolution des routes, délégations globales (♥, Comparer, Partager), HUD, console, hors ligne, survol des cartes.
- `router.js` : routeur par hash, scroll mémorisé par entrée d'historique (`history.state.nexusKey`), View Transitions avec filet de 400 ms. Une vue = classe avec `render()`, puis `afterRender()`, `destroy()` et `static skeleton()` en option.
- `views/pages/` : Home (épuré : 3 tuiles d'univers + récents), HeroesList (liste + recherche), HeroDetail (dossier), Favorites, Versus, Error404.
- `services/` : universe (filtre Marvel/DC retenu dans prefs), HeroProvider (données, favoris, avis, export/import), heroStats (puissance, menace, tris), i18n (traductions, unités), prefs (console, `html[data-motion|phosphor|scenes]`), linker, accentColor, history, sound (WebAudio), versus (pronostic).
- `components/` : heroCard, searchBox (combobox + mode `pick()` pour le Versus), radar (SVG), operatorConsole (`addConsoleSection`), effects (scramble, countUp), hud, redAlert (Konami), toast (`toast`, `announce`).
- Animations : `components/storm.js` (pluie et foudre DC), `components/reveal.js` (dévoilement au défilement), `services/chrome.js` (`html[data-universe]`). Une vue expose `this.universe` pour colorer le menu, et arrête ses orages dans `destroy()`.
- `scenes/` : `assign.js` (règles mots-clés + `SCENE_OVERRIDES` par id), `index.js` (monte l'image fixe du lieu).
- `nexus-database/worker.js` : `/api/hero/:id` (secret `SUPERHERO_API_KEY`), `/api/image` (proxy superherodb), `/dossier/:id` (Open Graph via `og-index.json`).
- `scripts/postbuild.mjs` : CSS versionnée, `index.html`, `_headers`, `sw.js` (modèle `scripts/sw-template.js`), `og-index.json`, copie de `public/`.

## Conventions
- Échapper toute donnée injectée : `Utils.escapeHtml`.
- Animations : vérifier `isMotionFull()` en JS, `html[data-motion="full"]` en CSS ; tout doit rester utilisable en `reduced`/`none`.
- Couleurs d'accent : `var(--accent)` et `rgba(var(--accent-rgb), a)`, jamais `#7ccc5a` en dur (thèmes phosphore).
- Décors : une image comics fixe par lieu dans `public/biomes/<clé>.webp`, jamais animée. Images de maquette aux droits non vérifiés (liste dans `public/biomes/SOURCES.txt`), à remplacer avant toute mise en ligne publique.
- Un commit par lot cohérent, message en français, `dist/` reconstruit.

- Tests unitaires : `node --test tests/*.mjs` dans `nexus-database`.

## Tests navigateur (scratchpad, non versionnés)
puppeteer-core **19** (la 23 se bloque). Lancer Chromium à part puis `puppeteer.connect` :
`/usr/lib/chromium-browser/chromium-browser --headless=new --no-sandbox --disable-gpu --remote-debugging-port=9333 --user-data-dir=<tmp>`.
Une page = un contexte incognito. Ne pas faire `import()` du bundle dans `page.evaluate` (cela lance une 2ᵉ instance de l'app). Vérifier en 1280px, 375px, mouvement réduit et au clavier.
