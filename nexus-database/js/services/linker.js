import HeroProvider from './HeroProvider.js';
import Utils from './Utils.js';
import { totalPower } from './heroStats.js';

const esc = Utils.escapeHtml;

// Noms trop courts ou trop génériques pour être liés sans faux positifs
const IGNORED_NAMES = new Set(['Man', 'Thing', 'Angel', 'Sauron', 'Rambo', 'Toad', 'Bird', 'Atlas', 'Spectre', 'Hope', 'Jack', 'Gamora']);

let index = null;

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Index noms → héros. Un nom porté par plusieurs héros mène à une recherche.
function buildIndex() {
    const byName = new Map();
    const add = (name, hero) => {
        if (!name || name.length < 4 || IGNORED_NAMES.has(name)) return;
        if (!byName.has(name)) byName.set(name, new Set());
        byName.get(name).add(hero);
    };

    const heroes = HeroProvider.getAllHeroes();
    heroes.forEach(hero => add(hero.name, hero));

    // Noms complets (« Peter Parker ») seulement s'ils contiennent un espace et sont uniques
    const fullNames = new Map();
    heroes.forEach(hero => {
        const full = hero.biography?.fullName;
        if (!full || full === '-' || !full.includes(' ') || full.length < 8) return;
        fullNames.set(full, fullNames.has(full) ? null : hero);
    });
    fullNames.forEach((hero, full) => {
        if (hero && !byName.has(full)) add(full, hero);
    });

    const names = [...byName.keys()].sort((a, b) => b.length - a.length);
    const pattern = new RegExp(`(?<![\\w-])(${names.map(escapeRegExp).join('|')})(?![\\w-])`, 'g');
    return { byName, pattern, size: heroes.length };
}

function getIndex() {
    if (!index || index.size !== HeroProvider.getAllHeroes().length) index = buildIndex();
    return index;
}

// Texte libre → HTML échappé où les noms connus de la base deviennent des liens
export function linkifyHeroes(text, { excludeId = null } = {}) {
    if (!text || text === '-') return esc(text || '-');
    const { byName, pattern } = getIndex();
    let html = '';
    let last = 0;
    pattern.lastIndex = 0;
    for (const match of text.matchAll(pattern)) {
        const name = match[1];
        // Un nom d'un seul mot suivi d'un mot en majuscule fait partie d'un autre nom
        // (« Justice League », « Hulk Family ») : on ne le lie pas
        const after = text.slice(match.index + name.length);
        if (!name.includes(' ') && /^ [A-Z]/.test(after)) continue;
        const heroes = [...byName.get(name)].filter(h => h.id !== excludeId);
        if (heroes.length === 0) continue;
        html += esc(text.slice(last, match.index));
        const href = heroes.length === 1
            ? `#/hero/${heroes[0].id}`
            : `#/search?q=${encodeURIComponent(name)}`;
        const title = heroes.length === 1 ? `Dossier de ${heroes[0].name}` : `${heroes.length} dossiers portent ce nom`;
        html += `<a class="dossier-link" href="${href}" title="${esc(title)}">${esc(name)}</a>`;
        last = match.index + name.length;
    }
    return html + esc(text.slice(last));
}

// Une équipe normalisée (« formerly X-Men » → « x-men »)
export function teamToken(part) {
    return Utils.normalizeText(part)
        .replace(/\([^)]*\)/g, '')
        .replace(/\b(formerly|former|member of|leader of|currently|ally of|partner of|the|of|and|a|an)\b/g, ' ')
        .replace(/[^a-z0-9-' ]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

// Groupes d'affiliation normalisés
export function groupTokens(hero) {
    const raw = hero?.connections?.groupAffiliation || '';
    return new Set(
        raw.split(/[,;]/)
            .map(teamToken)
            .filter(token => token.length >= 3 && token !== 'none')
    );
}

// Nombre de dossiers de la base qui portent cette équipe
let teamCounts = null;
export function teamSize(text) {
    const heroes = HeroProvider.getAllHeroes();
    if (!teamCounts || teamCounts.size !== heroes.length) {
        const counts = new Map();
        heroes.forEach(h => groupTokens(h).forEach(t => counts.set(t, (counts.get(t) || 0) + 1)));
        teamCounts = { size: heroes.length, counts };
    }
    return teamCounts.counts.get(teamToken(text)) || 0;
}

// Dossiers liés : même groupe d'abord, puis même univers (scène), même éditeur,
// puissance proche. Déterministe pour un héros donné.
export function relatedHeroes(hero, { count = 6, sceneOf = null } = {}) {
    const groups = groupTokens(hero);
    const scene = sceneOf ? sceneOf(hero) : null;
    const power = totalPower(hero);

    return HeroProvider.getAllHeroes()
        .filter(other => other.id !== hero.id)
        .map(other => {
            let score = 0;
            const otherGroups = groupTokens(other);
            groups.forEach(g => {
                if (otherGroups.has(g)) score += 3;
            });
            if (scene && sceneOf(other) === scene) score += 4;
            if (other.publisher === hero.publisher) score += 1;
            score -= Math.abs(totalPower(other) - power) / 600;
            return { other, score };
        })
        .filter(entry => entry.score > 0.5)
        .sort((a, b) => b.score - a.score || a.other.id - b.other.id)
        .slice(0, count)
        .map(entry => entry.other);
}
