// Trace d'apparition : l'année et le numéro de parution se lisent dans le champ texte
// « première apparition » ; rien n'est déduit ni ajouté quand ils n'y figurent pas.
const YEAR = /(?<!\d)(18\d\d|19\d\d|20[0-2]\d)(?!\d)/;
const ISSUE = /#\s*(\d{1,4})(?!\d)/;

export const TIMELINE_DECADES = [1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];

export function parseAppearance(text) {
    const raw = String(text || '').trim();
    const year = raw.match(YEAR)?.[1];
    const issue = raw.match(ISSUE)?.[1];
    const y = year ? Number(year) : null;
    return {
        raw: raw === '-' ? '' : raw,
        year: y,
        issue: issue ? Number(issue) : null,
        decade: y ? Math.floor(y / 10) * 10 : null
    };
}
