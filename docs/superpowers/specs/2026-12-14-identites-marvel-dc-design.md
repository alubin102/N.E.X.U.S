# Identités Marvel et DC, nouveau démarrage et animations

## Intention
Les côtés Marvel et DC ne se distinguent aujourd'hui que par une couleur et une image de
décor (tuiles d'accueil, bannière de liste). Ils doivent avoir chacun un style et des
animations reconnaissables au premier coup d'œil, et l'écran de démarrage doit être plus
spectaculaire.

## Objectifs
- Deux identités complètes : fiche héros, cartes, liste, tuiles d'accueil, Versus.
- Nouveau démarrage : feuilletage de portraits puis portes blindées.
- Animations d'entrée dans un univers, de survol, d'ouverture de fiche et de duel.

## Hors périmètre
- Aucune nouvelle image de décor, aucune reprise des génériques ou habillages officiels :
  les effets sont dessinés en CSS et SVG.
- Pas de nouvelle donnée ni de nouvelle page.
- Les autres éditeurs gardent le style N.E.X.U.S. actuel.

## Ce qui ferait échouer
Deux côtés qui se ressemblent ; une animation qui retarde l'accès au contenu ; un texte
moins lisible qu'aujourd'hui.

## Contraintes
- JS natif, aucune bibliothèque d'animation.
- Animations seulement en `data-motion="full"` ; tout reste utilisable en `reduced`/`none`,
  au clavier et à 375 px.
- Couleurs d'éditeur fixes dans un univers ; ailleurs `var(--accent)`. La barre de
  démarrage, aujourd'hui en vert codé en dur, suit le thème de la console.
- Données échappées avec `Utils.escapeHtml` ; `dist/` reconstruit à chaque commit.

## Approches
- **A. Deux identités complètes** (retenue) : le plus de travail, le contraste voulu.
- B. Un style comics commun, deux palettes : moins cher, côtés trop semblables.
- C. Terminal actuel avec tampons et filigranes : léger, peu spectaculaire.

## Identités
Une classe `theme-marvel` / `theme-dc` sur le conteneur, déduite de `hero.publisher` par
`services/universe.js`, utilisée partout.

| | Marvel, « planche qui claque » | DC, « nuit art déco » |
|---|---|---|
| Fond | trame de points d'impression | noir profond, grain, faisceau de projecteur |
| Cadres | cases à gros contour noir, inclinées | filets géométriques doubles, dorés et acier |
| Titres | condensés, penchés, sur blocs rouges | capitales très espacées, centrées sur filet |
| Biographie | cartouches jaunes de narration | panneaux sombres à coins taillés |
| Couleurs | rouge, noir, jaune | bleu, acier, or |

Proposition : une police Google en plus par univers pour les titres (Bangers pour Marvel,
Poiret One pour DC) ; le texte courant ne change pas. L'inclinaison ne touche que les
cadres et les titres.

En Versus, chaque moitié prend le style de son combattant.

## Démarrage
1. Environ 1,5 s : des portraits de la base défilent comme des pages, ralentissent, le logo
   N.E.X.U.S. s'imprime.
2. La barre atteint 100 %, un sceau tourne, deux portes s'ouvrent sur l'accueil.

Les messages liés aux vraies données et le compteur restent. Toujours passable (Échap,
Entrée, clic), une fois par session, 3,5 s au plus hors attente des données. Si les
portraits ne sont pas chargés à temps, le feuilletage est sauté. En mouvement réduit :
état final et fondu, comme aujourd'hui.

## Autres animations
| Moment | Marvel | DC |
|---|---|---|
| Entrée dans l'univers (clic sur une tuile ou un choix d'univers) | des cases claquent puis s'écartent | un projecteur balaie, ouverture en iris |
| Survol ou focus d'une carte | la case penche, la trame apparaît | un reflet métallique traverse |
| Ouverture d'une fiche | le nom arrive en tampon, secousse courte | le portrait sort de l'ombre |

Versus : écran coupé en diagonale, un seul flash doux au « VS », courte secousse.

L'entrée dans un univers dure moins d'une seconde, ne bloque pas les clics et ne se rejoue
pas au retour arrière.

## Livraison, un commit par lot
1. Base des thèmes et fiche héros.
2. Cartes, liste, tuiles d'accueil.
3. Versus.
4. Démarrage.
5. Animations d'entrée, de survol et d'ouverture.

Chaque lot est vérifié à 1280 px, 375 px, en mouvement réduit et au clavier.

## Laissé à la réalisation
Dosage des effets, durées exactes, découpage des feuilles de style et des modules.
