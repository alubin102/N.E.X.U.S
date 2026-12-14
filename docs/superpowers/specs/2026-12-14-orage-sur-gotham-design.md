# Design : « Orage sur Gotham » et animations poussées

## Intention
La partie DC manque de poids (police fine, dorures, animations jugées bizarres). La refaire, et pousser
design et animations sur tout le site. Marvel garde son identité.

## Objectifs
- DC : noir profond, bleu électrique, blanc froid, aucun doré. Titres en Big Shoulders Display (900, capitales).
- Entrée DC : écran noir, éclair, apparition de la ville et du logo (remplace l'iris et le projecteur).
- Accueil : tuiles en relief suivant la souris ; pluie côté DC, cases qui sautent côté Marvel.
- Liste : cartes en cascade, réorganisation glissée au filtrage.
- Fiche : décor moins haut, logo jamais masqué, nom révélé par l'éclair, sections dévoilées au défilement,
  jauges et radar qui se chargent.
- Versus : percussion des deux camps, onde de choc, puis bascule de la barre de probabilité.
- Menu : accent de l'univers visité ; vert sur les pages neutres.

## Non-objectifs et contraintes
- Pas de bibliothèque. JS natif.
- Images de décor fixes : pluie et lumière passent par-dessus.
- Tout coupé hors `html[data-motion="full"]`, et utilisable au clavier et à 375 px.
- Éclairs : brefs, doux, jamais plus de 3 par seconde (photosensibilité).

## Approches
1. Orage sur Gotham (retenue) : contraste net avec Marvel ; très sombre.
2. Acier et vitesse (écartée) : plus héroïque, mais trop proche de l'énergie Marvel.

## Laissé au réalisateur
Durées, courbes, densité de pluie, découpage des modules.
