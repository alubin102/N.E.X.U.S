// Univers de la page affichée : tout le design system en prend les couleurs
// (html[data-universe] = core | marvel | dc). Hors Marvel et DC : « core ».
export function universeOf(view) {
    const key = view?.universe;
    return key === 'marvel' || key === 'dc' ? key : 'core';
}
