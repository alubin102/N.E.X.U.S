# Identités Marvel et DC : plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** donner à Marvel et à DC leur style et leurs animations, avec un nouveau démarrage.

**Architecture:** une classe `theme-marvel` / `theme-dc`, calculée depuis `hero.publisher`, pilote tout l'habillage en CSS. Les animations sont des classes posées en JS seulement si `isMotionFull()`. La logique testable (thème, choix et rythme des portraits) vit dans des modules `.mjs` sans DOM.

**Tech Stack:** JS natif (ES modules), webpack 5, CSS, `node --test` (Node 20), puppeteer-core 19.

**Spec:** `docs/superpowers/specs/2026-12-14-identites-marvel-dc-design.md`

## Global Constraints

- Branche `style-univers`. Aucun déploiement.
- Aucune bibliothèque d'animation, aucune nouvelle image ; effets en CSS et SVG, sans reprise des génériques officiels.
- Animations : `isMotionFull()` en JS, `html[data-motion="full"]` en CSS. Tout reste utilisable en `reduced`/`none`, au clavier et à 375 px.
- Couleurs fixes dans un thème ; ailleurs `var(--accent)` / `rgba(var(--accent-rgb), a)`.
- Les autres éditeurs gardent le style N.E.X.U.S. actuel. Données échappées avec `Utils.escapeHtml`.
- Polices ajoutées : Bangers (Marvel), Poiret One (DC), pour les titres de 1,4 rem au moins.
- CSS en fin de `assets/style.css`, sous `/* ══════ PHASE 10 : IDENTITÉS ══════ */`.
- Texte en français. Un commit par tâche, `dist/` reconstruit (`cd nexus-database && npm run build`), message terminé par `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Les chemins ci-dessous partent de `nexus-database/`.

## Review Focus

1. Héros d'un autre éditeur (Dark Horse, « Autre ») : aucun habillage, couleur tirée du portrait conservée (tâche 1).
2. Nom long à 375 px avec les nouveaux titres (`#/hero/488`) : aucun défilement horizontal (tâche 1).
3. Portraits lents, en échec ou hors ligne au démarrage : feuilletage sauté, démarrage pas plus long (tâche 4).
4. Clic, navigation ou saut pendant une animation : rien ne bloque, aucun calque ni classe ne reste (tâche 5).
5. Mouvement `reduced`/`none` : aucun calque, aucun élément resté invisible (tâche 5).

## Vérification navigateur (commune, dans le scratchpad, non versionnée)

`npm i puppeteer-core@19` dans le scratchpad. Serveur : `npx wrangler dev --port 8787 --local` à la racine. Chromium : commande de `CLAUDE.md`. La tâche 1 crée `check.mjs` :

`open(hash, { width = 1280, motion = 'full', boot = false }) → { page, errors }` : contexte incognito, `localStorage.nexus_prefs = {"motion": motion}`, `sessionStorage.nexus_boot_seen = '1'` sauf si `boot`, `errors` = erreurs de console et de page.

Chaque script `taskN.mjs` affirme avec `node:assert`, exige `errors.length === 0`, et prend des captures à regarder.

---

### Task 1: Base des thèmes et fiche héros

**Files:**
- Modify: `js/data/publishers.mjs`, `js/views/pages/HeroDetail.js`, `index.html` (lien Google Fonts), `assets/style.css`
- Test: `tests/themes.test.mjs` (créé)

**Interfaces:**
- Produces: `themeKey(publisher: string): 'marvel' | 'dc' | ''` et `themeClass(publisher: string): 'theme-marvel' | 'theme-dc' | ''`, exportés par `js/data/publishers.mjs`.

- [ ] **Step 1: Test qui échoue**

```js
test('éditeur → thème', () => {
    assert.equal(themeKey('Marvel Comics'), 'marvel');
    assert.equal(themeKey('DC Comics'), 'dc');
    for (const other of ['Dark Horse Comics', 'Autre', '', undefined]) assert.equal(themeKey(other), '');
    assert.equal(themeClass('DC Comics'), 'theme-dc');
    assert.equal(themeClass('Autre'), '');
});
```

- [ ] **Step 2:** `node --test tests/` → FAIL (`themeKey` non exporté).
- [ ] **Step 3:** écrire les deux fonctions ; `node --test tests/` → PASS.
- [ ] **Step 4: Fiche.** La section `.hero-detail` reçoit `themeClass(hero.publisher)`. Avec un thème : pas de `--hero-accent` en ligne ni d'appel à `applyAccent` ; le CSS pose `--hero-accent: var(--accent)`.
- [ ] **Step 5: CSS.** Compléter `.theme-marvel` / `.theme-dc` (déjà définis en phase 9) avec `--text-main`, `--text-muted`, `--line-rgb` neutres, `--hero-accent` et une police de titre `--font-title`. Puis styler la fiche selon le tableau « Identités » de la spec : fond, cadres (`.photo-frame`, `.info-section`), titres (`h1`, `h2`), biographie. Marvel : trame, contour noir 3 px, inclinaison des cadres et titres seulement (±1° au plus), cartouches jaunes à texte sombre. DC : fond noir, grain, faisceau, double filet or et acier, coins taillés, capitales espacées.
- [ ] **Step 6: `task1.mjs`.** Sur `#/hero/620` la section a `theme-marvel`, sur `#/hero/70` `theme-dc`, sur `#/hero/2` aucune des deux et un `--hero-accent` en ligne. À 375 px, pour 620, 70 et 488 : `document.documentElement.scrollWidth <= 375`. Captures aux deux largeurs ; vérifier le contraste du texte à l'œil.
- [ ] **Step 7:** build, commit « feat(themes): identités Marvel et DC sur la fiche héros ».

### Task 2: Cartes, liste et tuiles d'accueil

**Files:**
- Modify: `js/components/heroCard.js`, `js/views/pages/Home.js` si le balisage l'exige, `assets/style.css`

**Interfaces:**
- Consumes: `themeClass(publisher)`, variables `--font-title`, `--accent`, `--accent-rgb` des thèmes (tâche 1).
- Produces: `<article class="hero-card align-… theme-marvel|theme-dc">` (liste, recherche, favoris).

- [ ] **Step 1: `task2.mjs` qui échoue.** Sur `#/heroes?universe=marvel` toutes les `.hero-card` ont `theme-marvel` ; sur `?universe=dc`, `theme-dc` ; sur `?universe=all`, chaque carte suit son `.hero-publisher` et les autres éditeurs n'ont pas de thème ; `scrollWidth <= 375` à 375 px.
- [ ] **Step 2:** lancer → FAIL.
- [ ] **Step 3:** ajouter la classe dans `renderHeroCard` ; styler cartes, bannière et section de liste, tuiles `.tile-marvel` / `.tile-dc`. Le focus clavier reste bien visible dans les deux thèmes.
- [ ] **Step 4:** lancer → PASS, captures accueil, liste Marvel, liste DC, liste mixte.
- [ ] **Step 5:** build, commit « feat(themes): cartes, liste et accueil aux identités Marvel et DC ».

### Task 3: Versus

**Files:**
- Modify: `js/views/pages/Versus.js`, `assets/style.css`

**Interfaces:**
- Consumes: `themeClass(publisher)`.
- Produces: `.versus-half.theme-marvel|theme-dc` ; `.versus-stage` sans classe d'animation (tâche 5).

- [ ] **Step 1: `task3.mjs` qui échoue.** `#/versus/620/70` : `.versus-a` a `theme-marvel`, `.versus-b` a `theme-dc`. `#/versus/70/620` : l'inverse. `#/versus/2/70` : `.versus-a` sans thème. `#/versus` : page de choix sans erreur. `scrollWidth <= 375`.
- [ ] **Step 2:** lancer → FAIL.
- [ ] **Step 3:** ajouter la classe dans `fighter()` ; chaque moitié prend fond, cadre du portrait et police de titre de son univers. Les couleurs de camp `SIDE_COLORS` restent pour le tableau, le verdict et le radar (deux héros du même univers restent distincts).
- [ ] **Step 4:** lancer → PASS, captures.
- [ ] **Step 5:** build, commit « feat(versus): chaque camp aux couleurs de son univers ».

### Task 4: Démarrage (feuilletage et portes blindées)

**Files:**
- Create: `js/boot/flip.mjs`, `tests/flip.test.mjs`
- Modify: `js/loader.js`

**Interfaces:**
- Produces:
  - `pickFlipPortraits(heroes, count = 8, random = Math.random): string[]` : URL `hero.image` non vides, héros Marvel et DC en priorité, sans doublon, au plus `count`.
  - `flipDelays(count, total = 1400): number[]` : `count` durées en ms, strictement croissantes, de somme ≤ `total`.

- [ ] **Step 1: Tests qui échouent**

```js
const hero = (i, publisher, image = `u${i}`) => ({ id: i, publisher, image });
test('portraits', () => {
    const list = [hero(1, 'Autre'), hero(2, 'Marvel Comics'), hero(3, 'DC Comics'), hero(4, 'DC Comics', '')];
    assert.deepEqual(pickFlipPortraits(list, 2, () => 0).sort(), ['u2', 'u3']);
    assert.equal(pickFlipPortraits(list, 8, () => 0).length, 3);
    assert.deepEqual(pickFlipPortraits([], 8), []);
});
test('rythme qui ralentit', () => {
    const d = flipDelays(8, 1400);
    assert.equal(d.length, 8);
    assert.ok(d.every((v, i) => i === 0 || v > d[i - 1]));
    assert.ok(d.reduce((a, b) => a + b, 0) <= 1400);
});
```

- [ ] **Step 2:** `node --test tests/` → FAIL. **Step 3:** écrire `flip.mjs` → PASS.
- [ ] **Step 4: Loader, mouvement complet.**
  - Feuilletage en parallèle de la barre, dans un cadre `.nb-hero-image` (CSS déjà présent) : images passées par `getImageUrl`, attente des images 800 ms au plus après les données ; moins de 4 prêtes → pas de feuilletage. Puis le titre N.E.X.U.S. « s'imprime ».
  - Fin : sceau SVG qui tourne (400 ms), puis deux portes `.nb-door-left` / `.nb-door-right` qui s'écartent (600 ms) ; elles portent le fond, `pointer-events: none` pendant l'ouverture.
  - 3,5 s au plus hors attente des données. Échap, Entrée et clic passent tout de suite (fondu 0,2 s, comme aujourd'hui). `reduced` : état final actuel, ni feuilletage ni portes.
  - Remplacer `#4a9632`, `#3a7828`, `#9de87a` par `var(--accent-strong)` et `var(--accent)`.
- [ ] **Step 5: `task4.mjs`** (`boot: true`). `#nexus-boot` disparaît en moins de 5 s ; avec toutes les requêtes `/api/image` abandonnées, pareil et aucun `.nb-hero-image` visible ; Échap à 300 ms → disparu en moins de 600 ms ; en `reduced`, aucune porte ni feuilletage ; `grep -cE "#4a9632|#3a7828|#9de87a" js/loader.js` → 0. Captures à 0,5 s, 1,5 s et pendant l'ouverture.
- [ ] **Step 6:** build, commit « feat(boot): feuilletage de portraits et portes blindées ».

### Task 5: Animations d'entrée, de survol, d'ouverture et de duel

**Files:**
- Create: `js/components/universeIntro.js`
- Modify: `js/views/pages/Home.js`, `HeroesList.js`, `HeroDetail.js` (`playIntro`), `Versus.js` (`afterRender`), `assets/style.css`

**Interfaces:**
- Consumes: `isMotionFull()`, `themeKey(publisher)`, les classes de thème.
- Produces: `playUniverseIntro(key: string, event: MouseEvent): void`. Sans effet si `key` n'est pas `marvel`/`dc`, si le mouvement n'est pas complet, ou si le clic est modifié (ctrl, méta, maj, bouton ≠ 0). Sinon ajoute à `body` un `.universe-intro.theme-<key>` (`aria-hidden`, `pointer-events: none`), un seul à la fois, retiré à la fin ou après 900 ms.

- [ ] **Step 1: `task5.mjs` qui échoue.**
  - Clic sur `.tile-marvel` : un `.universe-intro.theme-marvel` apparaît, aucun après 1 s ; une carte reste cliquable pendant l'effet. Retour arrière puis avant : aucun calque. Clic sur le choix déjà actif : aucun.
  - `#/hero/620` : `h1` a `is-stamped`. `#/hero/70` : `.photo-frame` a `is-emerging`.
  - `#/versus/620/70` : `.versus-stage` a `is-clash` ; quitter la page aussitôt ne laisse ni erreur ni calque.
  - En `reduced` et `none` : aucune de ces classes ni calque, `h1`, portrait et moitiés du Versus à `opacity: 1`.
- [ ] **Step 2:** lancer → FAIL.
- [ ] **Step 3: Entrée.** Appeler `playUniverseIntro` depuis les clics `[data-universe]` de l'accueil et `.universe-chip` de la liste (pas si `aria-current`). Marvel : cases qui claquent puis s'écartent ; DC : projecteur qui balaie puis iris. `view-transition-name: universe-intro` pour ne pas figer le calque pendant la transition de page.
- [ ] **Step 4: Survol et focus** (CSS, `:hover` et `:focus-within`). Marvel : la carte penche (propriété `rotate`, pour ne pas écraser les `transform` existants), la trame apparaît. DC : un reflet métallique traverse le portrait.
- [ ] **Step 5: Fiche.** Marvel : `is-stamped` sur le `h1`, secousse courte de `.dossier-sheet`, déchiffrement du portrait conservé. DC : `is-emerging` à la place du déchiffrement.
- [ ] **Step 6: Versus.** `is-clash` quand les deux héros sont là : ligne diagonale qui se trace sur le séparateur, un seul flash (opacité ≤ 0,35), secousse de 250 ms. Les moitiés ne sont pas rognées.
- [ ] **Step 7:** `node --test tests/` et `task1.mjs` à `task5.mjs` → PASS. Parcours au clavier (Tab, Entrée) de l'accueil à une fiche.
- [ ] **Step 8:** build, commit « feat(animations): entrée d'univers, survol, ouverture de fiche et duel ».
