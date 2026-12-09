// Affichage d'une note sur 5 (lecture seule), partagé par les cartes, la fiche et les avis.
// Deux rangées superposées : la rangée pleine est rognée à la valeur exacte.
export function renderStars(rating, { withValue = false, size = '' } = {}) {
    const value = Math.max(0, Math.min(5, Number(rating) || 0));
    const label = `Note : ${value.toFixed(1).replace('.', ',')} sur 5`;
    const percent = (value / 5) * 100;

    return `<span class="stars ${size ? `stars-${size}` : ''}" role="img" aria-label="${label}">`
        + `<span class="stars-base" aria-hidden="true">★★★★★</span>`
        + `<span class="stars-fill" aria-hidden="true" style="width:${percent}%">★★★★★</span>`
        + `</span>${withValue ? `<span class="rating-value" aria-hidden="true">${value.toFixed(1)}/5</span>` : ''}`;
}
