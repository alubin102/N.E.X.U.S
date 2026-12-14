# Orage sur Gotham : plan d'implémentation

**Goal:** refaire l'identité DC (orage) et enrichir les animations de tout le site.
**Architecture:** modules isolés (`storm.js`, `reveal.js`, `chrome.js`) branchés sur les vues ; CSS en section PHASE 11, anciennes règles DC supprimées.
**Tech Stack:** JS natif, canvas 2D, IntersectionObserver, View Transitions.
**Spec:** docs/superpowers/specs/2026-12-14-orage-sur-gotham-design.md

## Global Constraints
Aucune bibliothèque ; effets seulement si `data-motion="full"` ; images de décor fixes ; éclairs doux, au plus 3/s ;
`var(--accent)` ; texte français ; `npm run build` avant commit.

## Review Focus
- Changement de mouvement en cours de route : la pluie s'arrête.
- Navigation : aucune boucle ni minuterie orpheline.
- Contenu jamais laissé invisible (sans IntersectionObserver, focus clavier).
- 375 px : aucun débordement horizontal.
- Clics rapides : une seule intro à la fois, aucun clic bloqué.

## Tâches
1. **Orage** — `js/components/storm.js`, `tests/storm.test.mjs` (`node --test`).
   `makeDrops(count,w,h,rng)`, `stepDrop(drop,dt,w,h)`, `boltPath(from,to,rng,depth)`, `mountStorm(host,{density,lightning}) -> unmount`.
2. **Habillage par univers** — `js/services/chrome.js` : `universeOf(view) -> 'marvel'|'dc'|''`, posé sur `html[data-universe]` par `app.js`. Test dans `tests/chrome.test.mjs`.
3. **Identité DC** — Big Shoulders Display (index.html), nouvelles règles DC (fiche, cartes, bannière, tuile, versus), suppression doré/Poiret.
4. **Intro DC** — `universeIntro.js` : noir, foudre, ville, logo (1100 ms).
5. **Dévoilements** — `js/components/reveal.js` : `revealOnScroll(elements,{skipVisible}) -> disconnect`.
6. **Accueil, liste** — relief des tuiles, cases Marvel, cascade et glissement au filtrage.
7. **Fiche, versus** — décor réduit et logo hors champ, nom frappé par l'éclair, jauges et radar au dévoilement, percussion et bascule.
8. **Vérification** — build, navigateur 1280 et 375 px, mouvement réduit, clavier, console.
