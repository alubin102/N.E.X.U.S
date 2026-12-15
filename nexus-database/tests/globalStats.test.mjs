import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { computeGlobalStats } from '../js/services/globalStats.js';

const inUniverse = (h, key) => ({ marvel: ['Marvel Comics'], dc: ['DC Comics'], 'marvel-dc': ['Marvel Comics', 'DC Comics'] }[key] || []).includes(h.publisher);
const mk = (id, publisher, alignment, v) => ({ id, name: `h${id}`, publisher, biography: { alignment },
    stats: { intelligence: v, strength: v, speed: v, durability: v, power: v, combat: v } });

test('chiffres globaux : cas simple', () => {
    const heroes = [mk(1, 'Marvel Comics', 'good', 50), mk(2, 'Marvel Comics', 'bad', 100),
        mk(3, 'DC Comics', 'good', 20), mk(4, 'Autre', 'neutral', 0)];
    const s = computeGlobalStats(heroes, { inUniverse });
    assert.deepEqual([s.total, s.good, s.bad, s.others], [4, 2, 1, 1]);
    assert.equal(s.avgMarvel, 450);
    assert.equal(s.avgDc, 120);
    assert.equal(s.top.id, 2);
    assert.equal(s.topPower, 600);
});

test('chiffres globaux : cohérents avec un calcul indépendant sur le JSON', () => {
    const raw = JSON.parse(readFileSync(new URL('../data/heroes.json', import.meta.url), 'utf8'));
    const list = (Array.isArray(raw) ? raw : Object.values(raw)).filter(h => h.response === 'success');
    const heroes = list.map(h => ({
        id: Number(h.id), name: h.name, publisher: h.biography.publisher,
        biography: { alignment: h.biography.alignment },
        stats: Object.fromEntries(['intelligence', 'strength', 'speed', 'durability', 'power', 'combat'].map(k => [k, parseInt(h.powerstats[k], 10) || 0]))
    }));
    const s = computeGlobalStats(heroes, { inUniverse });
    assert.equal(s.total, list.length);
    assert.equal(s.good, list.filter(h => h.biography.alignment === 'good').length);
    assert.equal(s.bad, list.filter(h => h.biography.alignment === 'bad').length);
    assert.ok(s.top && s.topPower > 0 && s.topPower <= 600);
    assert.ok(s.avgMarvel > 0 && s.avgDc > 0);
});
