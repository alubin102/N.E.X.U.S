import { STAT_KEYS } from './heroStats.js';

// Rang d'un héros pour une statistique parmi toute la base (1 = le plus fort, égalités partagées)
// et moyennes par groupe. Les tableaux triés sont calculés une fois par jeu de données.
let cache = null;

function build(heroes) {
    const sorted = {};
    for (const key of STAT_KEYS) {
        sorted[key] = heroes.map(h => Number(h.stats?.[key]) || 0).sort((a, b) => b - a);
    }
    cache = { heroes, size: heroes.length, sorted };
    return cache;
}

export function statRank(heroes, hero, key) {
    const data = cache && cache.heroes === heroes && cache.size === heroes.length ? cache : build(heroes);
    const value = Number(hero.stats?.[key]) || 0;
    const list = data.sorted[key];
    // première position dont la valeur est <= value (recherche dichotomique)
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (list[mid] > value) lo = mid + 1; else hi = mid;
    }
    return { rank: lo + 1, total: list.length };
}

export function averageStats(heroes) {
    const out = {};
    for (const key of STAT_KEYS) {
        out[key] = heroes.length
            ? Math.round(heroes.reduce((sum, h) => sum + (Number(h.stats?.[key]) || 0), 0) / heroes.length)
            : 0;
    }
    return out;
}
