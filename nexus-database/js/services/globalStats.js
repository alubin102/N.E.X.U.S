import { totalPower, hasStats } from './heroStats.js';

// Chiffres globaux de l'archive, calculés côté client à partir des données chargées.
// « Héros » et « vilains » suivent le champ alignement (good / bad) ; les neutres et
// les alignements inconnus ne sont comptés dans aucun des deux.
export function computeGlobalStats(heroes, { inUniverse }) {
    const mean = (list) => (list.length
        ? Math.round(list.reduce((sum, h) => sum + totalPower(h), 0) / list.length)
        : 0);
    const withStats = heroes.filter(hasStats);
    const marvel = withStats.filter(h => inUniverse(h, 'marvel'));
    const dc = withStats.filter(h => inUniverse(h, 'dc'));
    let top = null;
    for (const hero of withStats) {
        if (!top || totalPower(hero) > totalPower(top)) top = hero;
    }
    return {
        total: heroes.length,
        good: heroes.filter(h => h.biography?.alignment === 'good').length,
        bad: heroes.filter(h => h.biography?.alignment === 'bad').length,
        avgMarvel: mean(marvel),
        avgDc: mean(dc),
        top,
        topPower: top ? totalPower(top) : 0,
        others: heroes.filter(h => !inUniverse(h, 'marvel') && !inUniverse(h, 'dc')).length
    };
}
