// Filtres avancés du catalogue : éditeur, menace, espèce, plage de puissance, équipe.
// Fonctions pures ; l'état vit dans l'URL (voir HeroesList).
import { totalPower, threatLevel } from './heroStats.js';

export const POWER_MAX = 600;
export const THREAT_OPTIONS = { alpha: 'Alpha', beta: 'Bêta', gamma: 'Gamma', omega: 'Oméga' };

const clampPower = (value, fallback) => {
    const n = parseInt(value, 10);
    return Number.isFinite(n) ? Math.max(0, Math.min(POWER_MAX, n)) : fallback;
};

// params : paramètres d'URL ; publishers / races : valeurs existantes dans les données
export function parseAdvanced(params, { publishers = [], races = [] } = {}) {
    let min = clampPower(params.min, 0);
    let max = clampPower(params.max, POWER_MAX);
    if (min > max) [min, max] = [max, min];
    return {
        editor: publishers.includes(params.editor) ? params.editor : '',
        threat: THREAT_OPTIONS[params.threat] ? params.threat : '',
        race: races.includes(params.race) ? params.race : '',
        min,
        max,
        team: String(params.team || '').slice(0, 80)
    };
}

export function isPowerFiltered(f) {
    return f.min > 0 || f.max < POWER_MAX;
}

// teamTokens(hero) → Set de groupes normalisés ; teamToken : le même traitement pour le texte du filtre
export function applyAdvanced(heroes, f, { teamTokens, teamToken } = {}) {
    const wanted = f.team && teamToken ? teamToken(f.team) : '';
    return heroes.filter((h) => {
        if (f.editor && h.publisher !== f.editor) return false;
        if (f.threat && threatLevel(h).key !== f.threat) return false;
        if (f.race && h.appearance?.race !== f.race) return false;
        if (isPowerFiltered(f)) {
            const power = totalPower(h);
            if (power < f.min || power > f.max) return false;
        }
        if (wanted && !(teamTokens(h).has(wanted))) return false;
        return true;
    });
}

// Valeurs distinctes triées par fréquence (les plus courantes d'abord)
export function distinctValues(heroes, pick, { limit = 40 } = {}) {
    const counts = new Map();
    for (const hero of heroes) {
        const value = pick(hero);
        if (!value || value === '-') continue;
        counts.set(value, (counts.get(value) || 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr')).slice(0, limit).map(([v]) => v);
}
