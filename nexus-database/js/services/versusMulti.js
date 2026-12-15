import { STAT_KEYS, STAT_LABELS, hasStats, threatScore, totalPower } from './heroStats.js';

// Confrontation à 3 ou 4 camps. Probabilité de victoire : softmax des scores de menace
// (même pondération et même pente que le duel à deux, voir versus.js), donc un duel
// réduit à deux camps redonne la courbe logistique du Versus classique.
const STEEPNESS = 0.12;
export const MAX_CAMPS = 4;

export function multiResult(heroes) {
    const known = heroes.every(hasStats);
    const scores = heroes.map(h => threatScore(h) * 100);
    const weights = scores.map(s => Math.exp(STEEPNESS * s));
    const sum = weights.reduce((a, b) => a + b, 0);
    let probs = known ? weights.map(w => Math.round((w / sum) * 100)) : heroes.map(() => Math.round(100 / heroes.length));
    // Les arrondis sont recalés sur 100 : l'écart va au favori
    const gap = 100 - probs.reduce((a, b) => a + b, 0);
    const top = probs.indexOf(Math.max(...probs));
    probs[top] += gap;

    const rows = STAT_KEYS.map(key => {
        const values = heroes.map(h => Number(h.stats?.[key]) || 0);
        const best = Math.max(...values);
        // égalité au sommet : tous les ex æquo sont « meilleurs »
        return { key, label: STAT_LABELS[key], values, best: values.map(v => v === best && best > 0) };
    });
    const totals = heroes.map(totalPower);
    const bestTotal = Math.max(...totals);
    return {
        known,
        probs,
        rows,
        totals,
        bestTotals: totals.map(t => t === bestTotal),
        favorite: top,
        wins: heroes.map((_, i) => rows.filter(r => r.best[i]).length)
    };
}

// « Favori : X (62 %), devant Y (21 %), Z (17 %). »
export function multiSummary(heroes, result) {
    if (!result.known) return 'Données de combat insuffisantes pour au moins un camp : pronostic incertain.';
    const order = heroes.map((h, i) => ({ h, p: result.probs[i] })).sort((a, b) => b.p - a.p);
    const [first, ...others] = order;
    return `Favori : ${first.h.name} (${first.p} %), devant ${others.map(o => `${o.h.name} (${o.p} %)`).join(', ')}.`;
}
