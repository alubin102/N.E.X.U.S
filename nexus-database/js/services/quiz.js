import { totalPower, threatLevel, hasStats, THREAT_LEVELS } from './heroStats.js';

// Quiz de 10 questions tirées de la base : « qui est le plus fort ? » (écart net entre
// les deux) et « quel niveau de menace ? ». Le générateur d'aléa est injectable (tests).
export const QUESTIONS = 10;
const MIN_GAP = 80; // écart de puissance totale qui rend la réponse sans ambiguïté
const STORAGE = 'nexus_quiz_best';

export function buildQuiz(heroes, random = Math.random, count = QUESTIONS) {
    const pool = heroes.filter(h => hasStats(h) && h.image);
    const pick = () => pool[Math.floor(random() * pool.length)];
    const questions = [];
    let guard = 0;
    while (questions.length < count && guard++ < 2000) {
        if (questions.length % 2 === 0) {
            const a = pick();
            const b = pick();
            if (a.id === b.id || Math.abs(totalPower(a) - totalPower(b)) < MIN_GAP) continue;
            if (questions.some(q => q.heroes?.some(h => h.id === a.id || h.id === b.id))) continue;
            questions.push({ type: 'strongest', heroes: [a, b], answer: totalPower(a) > totalPower(b) ? a.id : b.id });
        } else {
            const h = pick();
            if (questions.some(q => q.hero?.id === h.id || q.heroes?.some(x => x.id === h.id))) continue;
            questions.push({ type: 'threat', hero: h, answer: threatLevel(h).key });
        }
    }
    return questions;
}

export const THREAT_CHOICES = THREAT_LEVELS.map(l => ({ key: l.key, label: l.label })).reverse();

export function readBest(storage = globalThis.localStorage) {
    try { return Math.max(0, parseInt(storage.getItem(STORAGE), 10) || 0); } catch { return 0; }
}

export function saveBest(score, storage = globalThis.localStorage) {
    const best = readBest(storage);
    if (score > best) {
        try { storage.setItem(STORAGE, String(score)); } catch { /* stockage interdit */ }
        return { best: score, isNew: true };
    }
    return { best, isNew: false };
}
