// Univers de la page affichée : le menu et le fond en prennent les couleurs (html[data-universe]).
export function universeOf(view) {
    const key = view?.universe;
    return key === 'marvel' || key === 'dc' ? key : '';
}
