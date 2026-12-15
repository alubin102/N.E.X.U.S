import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseAppearance } from '../js/services/appearance.js';
import { parseAdvanced, applyAdvanced, distinctValues } from '../js/services/catalogFilters.js';
import { statRank, averageStats } from '../js/services/statRank.js';

test('trace d’apparition : année, parution, décennie', () => {
    assert.deepEqual(parseAppearance('Amazing Fantasy #15 (1962)'), { raw: 'Amazing Fantasy #15 (1962)', year: 1962, issue: 15, decade: 1960 });
    assert.equal(parseAppearance('Tales of Suspense #75').year, null);
    assert.equal(parseAppearance('-').raw, '');
    assert.equal(parseAppearance('Heroes S02E01').decade, null);
    assert.equal(parseAppearance('Action Comics #1 (June, 1938)').decade, 1930);
});

const mk = (id, publisher, v, race = 'Human') => ({ id, name: `h${id}`, publisher, appearance: { race },
    stats: { intelligence: v, strength: v, speed: v, durability: v, power: v, combat: v } });

test('filtres avancés : éditeur, menace, plage, espèce, équipe', () => {
    const heroes = [mk(1, 'Marvel Comics', 100, 'Mutant'), mk(2, 'DC Comics', 10), mk(3, 'DC Comics', 60)];
    const opts = { publishers: ['Marvel Comics', 'DC Comics'], races: ['Mutant', 'Human'] };
    const f = (p) => parseAdvanced(p, opts);
    assert.equal(applyAdvanced(heroes, f({ editor: 'DC Comics' })).length, 2);
    assert.equal(applyAdvanced(heroes, f({ editor: 'Inconnu' })).length, 3);
    assert.deepEqual(applyAdvanced(heroes, f({ min: '300', max: '700' })).map(h => h.id), [1, 3]);
    assert.deepEqual(applyAdvanced(heroes, f({ min: '400', max: '100' })).map(h => h.id), [3]); // bornes inversées remises en ordre
    assert.deepEqual(applyAdvanced(heroes, f({ race: 'Mutant' })).map(h => h.id), [1]);
    assert.deepEqual(applyAdvanced(heroes, f({ threat: 'omega' })).map(h => h.id), [1]);
    const teams = { 1: new Set(['x-men']), 2: new Set(), 3: new Set(['x-men']) };
    const team = { teamTokens: h => teams[h.id], teamToken: t => t.toLowerCase() };
    assert.deepEqual(applyAdvanced(heroes, f({ team: 'X-Men' }), team).map(h => h.id), [1, 3]);
    assert.deepEqual(distinctValues(heroes, h => h.publisher), ['DC Comics', 'Marvel Comics']);
});

test('rang et moyenne par statistique', () => {
    const heroes = [mk(1, 'A', 90), mk(2, 'A', 50), mk(3, 'A', 50), mk(4, 'A', 10)];
    assert.deepEqual(statRank(heroes, heroes[0], 'power'), { rank: 1, total: 4 });
    assert.equal(statRank(heroes, heroes[1], 'power').rank, 2);
    assert.equal(statRank(heroes, heroes[2], 'power').rank, 2);
    assert.equal(statRank(heroes, heroes[3], 'power').rank, 4);
    assert.equal(averageStats(heroes).strength, 50);
});

test('données réelles : part des fiches datées (limite connue du champ texte)', () => {
    const raw = JSON.parse(readFileSync(new URL('../data/heroes.json', import.meta.url), 'utf8'));
    const list = (Array.isArray(raw) ? raw : Object.values(raw)).filter(h => h.response === 'success');
    const dated = list.filter(h => parseAppearance(h.biography['first-appearance']).year).length;
    // Le champ ne contient une année que pour environ la moitié des fiches : on ne comble pas le reste
    assert.ok(dated / list.length > 0.45, `${dated}/${list.length}`);
});
