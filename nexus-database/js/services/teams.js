import { STAT_KEYS, totalPower } from './heroStats.js';

// Créateur d'équipe : plusieurs équipes nommées dans le stockage local (clé versionnée),
// 3 à 6 membres chacune. Les fonctions de calcul sont pures ; le stockage est injectable.

export const TEAM_KEY = 'nexus_teams_v1';
export const MIN_MEMBERS = 3;
export const MAX_MEMBERS = 6;
export const MAX_TEAMS = 12;

export function createTeamStore(storage = globalThis.localStorage) {
    const read = () => {
        try {
            const data = JSON.parse(storage.getItem(TEAM_KEY) || 'null');
            if (data && Array.isArray(data.teams)) return data;
        } catch { /* stockage illisible : on repart de zéro */ }
        return { teams: [], active: null };
    };
    const write = (data) => {
        try { storage.setItem(TEAM_KEY, JSON.stringify(data)); } catch { /* stockage plein ou interdit */ }
    };
    const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

    return {
        all: () => read().teams,
        active() {
            const data = read();
            return data.teams.find(t => t.id === data.active) || data.teams[0] || null;
        },
        get: (id) => read().teams.find(t => t.id === id) || null,
        setActive(id) {
            const data = read();
            if (data.teams.some(t => t.id === id)) { data.active = id; write(data); }
        },
        create(name, ids = []) {
            const data = read();
            if (data.teams.length >= MAX_TEAMS) return { ok: false, reason: `Au plus ${MAX_TEAMS} équipes.` };
            const team = { id: newId(), name: String(name || `Équipe ${data.teams.length + 1}`).slice(0, 40), ids: [...new Set(ids)].slice(0, MAX_MEMBERS) };
            data.teams.push(team);
            data.active = team.id;
            write(data);
            return { ok: true, team };
        },
        rename(id, name) {
            const data = read();
            const team = data.teams.find(t => t.id === id);
            if (team && String(name).trim()) { team.name = String(name).trim().slice(0, 40); write(data); }
        },
        remove(id) {
            const data = read();
            data.teams = data.teams.filter(t => t.id !== id);
            if (data.active === id) data.active = data.teams[0]?.id ?? null;
            write(data);
        },
        addMember(id, heroId) {
            const data = read();
            const team = data.teams.find(t => t.id === id);
            if (!team) return { ok: false, reason: 'Équipe introuvable.' };
            if (team.ids.includes(heroId)) return { ok: false, reason: 'Ce personnage est déjà dans l\'équipe.' };
            if (team.ids.length >= MAX_MEMBERS) return { ok: false, reason: `Une équipe compte ${MAX_MEMBERS} membres au plus.` };
            team.ids.push(heroId);
            write(data);
            return { ok: true, team };
        },
        removeMember(id, heroId) {
            const data = read();
            const team = data.teams.find(t => t.id === id);
            if (team) { team.ids = team.ids.filter(x => x !== heroId); write(data); }
        },
        // direction : -1 monte, +1 descend ; ou toIndex explicite (glisser-déposer)
        moveMember(id, heroId, direction, toIndex = null) {
            const data = read();
            const team = data.teams.find(t => t.id === id);
            if (!team) return;
            const from = team.ids.indexOf(heroId);
            const to = toIndex ?? from + direction;
            if (from < 0 || to < 0 || to >= team.ids.length) return;
            team.ids.splice(to, 0, team.ids.splice(from, 1)[0]);
            write(data);
        },
        exportTeams: () => read().teams,
        importTeams(list) {
            const data = read();
            let added = 0;
            for (const t of Array.isArray(list) ? list : []) {
                if (!t || !Array.isArray(t.ids) || data.teams.length >= MAX_TEAMS) continue;
                const ids = [...new Set(t.ids.map(Number).filter(Number.isInteger))].slice(0, MAX_MEMBERS);
                if (data.teams.some(x => x.name === t.name && x.ids.join() === ids.join())) continue;
                data.teams.push({ id: newId(), name: String(t.name || 'Équipe importée').slice(0, 40), ids });
                added += 1;
            }
            if (added && !data.active) data.active = data.teams[0].id;
            write(data);
            return added;
        }
    };
}

// Liste d'identifiants d'un lien de partage : entiers distincts, 6 au plus
export function parseIds(text) {
    return [...new Set(String(text || '').split(',').map(s => parseInt(s, 10)).filter(Number.isInteger))].slice(0, MAX_MEMBERS);
}

export function teamStats(heroes) {
    const average = {};
    const maximum = {};
    for (const key of STAT_KEYS) {
        const values = heroes.map(h => Number(h.stats?.[key]) || 0);
        average[key] = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;
        maximum[key] = values.length ? Math.max(...values) : 0;
    }
    const alignment = { good: 0, bad: 0, neutral: 0, unknown: 0 };
    const universe = {};
    for (const h of heroes) {
        const a = h.biography?.alignment;
        alignment[a === 'good' || a === 'bad' || a === 'neutral' ? a : 'unknown'] += 1;
        universe[h.publisher || 'Autre'] = (universe[h.publisher || 'Autre'] || 0) + 1;
    }
    return { average, maximum, power: heroes.reduce((sum, h) => sum + totalPower(h), 0), alignment, universe, valid: heroes.length >= MIN_MEMBERS && heroes.length <= MAX_MEMBERS };
}
