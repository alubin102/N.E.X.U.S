// Tirages du jour : mêmes personnage et duel pour tout le monde à date égale.
import { hasStats, threatScore } from './heroStats.js';

const MAJORS = ['Marvel Comics', 'DC Comics'];
// Écart de menace maximal entre les deux camps du duel du jour
const BALANCE = 0.08;

export function dayKey(date = new Date()) {
    const pad = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// FNV-1a avec brassage final : des dates voisines donnent des tirages éloignés
function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
        h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
}

// Héros connus du grand public, avec statistiques et portrait ; ordre stable
function candidates(heroes) {
    return heroes
        .filter(h => MAJORS.includes(h.publisher) && h.image && hasStats(h))
        .sort((a, b) => a.id - b.id);
}

const pick = (list, seed) => list[hash(seed) % list.length];

export function dailyHero(heroes, day = dayKey()) {
    const pool = candidates(heroes);
    return pool.length ? pick(pool, `hero:${day}`) : null;
}

export function dailyDuel(heroes, day = dayKey()) {
    const pool = candidates(heroes);
    if (pool.length < 2) return null;
    const featured = dailyHero(heroes, day);
    const rest = pool.filter(h => h !== featured);
    const first = pick(rest.length > 1 ? rest : pool, `duel-a:${day}`);
    const others = pool.filter(h => h !== first);
    const close = others.filter(h => Math.abs(threatScore(h) - threatScore(first)) <= BALANCE);
    return [first, pick(close.length ? close : others, `duel-b:${day}`)];
}
