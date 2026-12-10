import { STAT_KEYS, STAT_LABELS, hasStats, threatScore, totalPower } from './heroStats.js';

// Pronostic d'un duel. Score de chaque camp = même somme pondérée que le niveau de
// menace (sur 100), puis courbe logistique : 10 points d'écart ≈ 77 % / 23 %.
const STEEPNESS = 0.12;

export function duel(a, b) {
    const known = hasStats(a) && hasStats(b);
    const rows = STAT_KEYS.map(key => {
        const va = Number(a.stats?.[key]) || 0;
        const vb = Number(b.stats?.[key]) || 0;
        return { key, label: STAT_LABELS[key], a: va, b: vb, diff: va - vb, winner: va === vb ? null : (va > vb ? 'a' : 'b') };
    });

    if (!known) {
        return { known, rows, probA: 50, probB: 50, winsA: 0, winsB: 0, totalA: totalPower(a), totalB: totalPower(b) };
    }

    const scoreA = threatScore(a) * 100;
    const scoreB = threatScore(b) * 100;
    const raw = 1 / (1 + Math.exp(-STEEPNESS * (scoreA - scoreB)));
    const probA = Math.max(3, Math.min(97, Math.round(raw * 100)));

    return {
        known,
        rows,
        probA,
        probB: 100 - probA,
        winsA: rows.filter(r => r.winner === 'a').length,
        winsB: rows.filter(r => r.winner === 'b').length,
        totalA: totalPower(a),
        totalB: totalPower(b)
    };
}

function strengths(rows, side, count = 2) {
    return rows
        .filter(r => r.winner === side)
        .sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff))
        .slice(0, count)
        .map(r => `${r.label.toLowerCase()} (+${Math.abs(r.diff)})`);
}

// « de Batman », « d'Iron Man »
function de(name) {
    return /^[aeiouyhàâéèêëîïôöûü]/i.test(name) ? `d'${name}` : `de ${name}`;
}

function list(items) {
    if (items.length <= 1) return items.join('');
    return `${items.slice(0, -1).join(', ')} et ${items[items.length - 1]}`;
}

// Analyse rédigée, voix « rapport de renseignement »
export function analysis(a, b, result) {
    if (!result.known) {
        const missing = [a, b].filter(h => !hasStats(h)).map(h => h.name);
        return `Données de combat insuffisantes pour ${list(missing)}. Pronostic impossible : issue jugée incertaine.`;
    }
    const { probA, probB, rows } = result;
    const [fav, under, favSide, underSide, favProb] = probA >= probB
        ? [a, b, 'a', 'b', probA]
        : [b, a, 'b', 'a', probB];

    const margin = favProb >= 85 ? 'un avantage écrasant' : favProb >= 65 ? 'un net avantage' : 'un léger avantage';
    const parts = [];
    if (favProb <= 52) {
        parts.push(`Forces quasi équilibrées entre ${a.name} et ${b.name} : l'issue dépendra du terrain.`);
    } else {
        parts.push(`${fav.name} dispose d'${margin} sur ${under.name}.`);
    }
    const favStrengths = strengths(rows, favSide);
    const underStrengths = strengths(rows, underSide);
    if (favStrengths.length) parts.push(`Points forts ${de(fav.name)} : ${list(favStrengths)}.`);
    if (underStrengths.length) {
        parts.push(`${under.name} garde l'initiative en ${list(underStrengths)}${favProb >= 65 ? ', sans suffire à renverser le rapport de force' : ''}.`);
    } else if (favProb > 52) {
        parts.push(`${under.name} n'a l'avantage dans aucune catégorie.`);
    }
    return parts.join(' ');
}
