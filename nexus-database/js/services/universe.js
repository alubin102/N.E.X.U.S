// Univers éditoriaux : filtre rapide Marvel / DC de la liste des héros.
// Le choix est retenu (préférences) : la liste s'ouvre sur le dernier univers choisi.
import { getPrefs, setPref } from './prefs.js';

export const UNIVERSES = {
    'marvel-dc': { label: 'Marvel + DC', publishers: ['Marvel Comics', 'DC Comics'] },
    marvel: { label: 'Marvel', publishers: ['Marvel Comics'] },
    dc: { label: 'DC', publishers: ['DC Comics'] }
};

// Anciennes adresses (?publisher=Marvel Comics) ramenées à un univers
const LEGACY = { 'Marvel Comics': 'marvel', 'DC Comics': 'dc' };

export function universeKey(value) {
    if (UNIVERSES[value]) return value;
    return LEGACY[value] || '';
}

export function inUniverse(hero, key) {
    const universe = UNIVERSES[key];
    return !universe || universe.publishers.includes(hero.publisher);
}

export function storedUniverse() {
    return universeKey(getPrefs().universe);
}

export function rememberUniverse(key) {
    setPref('universe', universeKey(key));
}
