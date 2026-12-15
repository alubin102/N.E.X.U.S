// Type de révélation lors d'un changement d'univers : cercle (Marvel, core) ou balayage (DC).
// Chaîne vide si l'univers ne change pas.
export function morphKind(previous, next) {
    if (!previous || !next || previous === next) return '';
    return next === 'dc' ? 'dc' : 'circle';
}

// Univers de la page affichée : tout le design system en prend les couleurs
// (html[data-universe] = core | marvel | dc). Hors Marvel et DC : « core ».
export function universeOf(view) {
    const key = view?.universe;
    return key === 'marvel' || key === 'dc' ? key : 'core';
}
