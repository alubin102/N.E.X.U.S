// Calculs dérivés des statistiques : puissance totale, niveau de menace, tri.

export const STAT_KEYS = ['intelligence', 'strength', 'speed', 'durability', 'power', 'combat'];

export const STAT_LABELS = {
    intelligence: 'Intelligence',
    strength: 'Force',
    speed: 'Vitesse',
    durability: 'Durabilité',
    power: 'Pouvoir',
    combat: 'Combat'
};

export const STAT_SHORT = {
    intelligence: 'INT',
    strength: 'FOR',
    speed: 'VIT',
    durability: 'DUR',
    power: 'POU',
    combat: 'COM'
};

export function totalPower(hero) {
    const stats = hero?.stats || {};
    return STAT_KEYS.reduce((sum, key) => sum + (Number(stats[key]) || 0), 0);
}

export function hasStats(hero) {
    return totalPower(hero) > 0;
}

// Somme pondérée : la puissance brute (force, pouvoir, durabilité) compte plus
// que l'intelligence ou la vitesse pour juger de la menace.
const THREAT_WEIGHTS = {
    intelligence: 0.8,
    strength: 1.2,
    speed: 0.8,
    durability: 1.1,
    power: 1.4,
    combat: 0.7
};

const THREAT_MAX = STAT_KEYS.reduce((sum, key) => sum + 100 * THREAT_WEIGHTS[key], 0);

export const THREAT_LEVELS = [
    { key: 'omega', label: 'OMÉGA', min: 0.75, description: 'Menace existentielle' },
    { key: 'gamma', label: 'GAMMA', min: 0.55, description: 'Menace majeure' },
    { key: 'beta', label: 'BÊTA', min: 0.35, description: 'Menace modérée' },
    { key: 'alpha', label: 'ALPHA', min: 0, description: 'Menace contenue' }
];

export function threatScore(hero) {
    const stats = hero?.stats || {};
    const weighted = STAT_KEYS.reduce((sum, key) => sum + (Number(stats[key]) || 0) * THREAT_WEIGHTS[key], 0);
    return weighted / THREAT_MAX;
}

export function threatLevel(hero) {
    if (!hasStats(hero)) return { key: 'unknown', label: 'INCONNU', min: 0, description: 'Données insuffisantes', score: 0 };
    const score = threatScore(hero);
    const level = THREAT_LEVELS.find(l => score >= l.min);
    return { ...level, score };
}

export const SORTS = {
    name: { label: 'Nom (A → Z)', compare: (a, b) => a.name.localeCompare(b.name, 'fr') },
    total: { label: 'Puissance totale', compare: (a, b) => totalPower(b) - totalPower(a) || a.name.localeCompare(b.name, 'fr') },
    ...Object.fromEntries(STAT_KEYS.map(key => [key, {
        label: STAT_LABELS[key],
        compare: (a, b) => (b.stats?.[key] || 0) - (a.stats?.[key] || 0) || a.name.localeCompare(b.name, 'fr')
    }]))
};
