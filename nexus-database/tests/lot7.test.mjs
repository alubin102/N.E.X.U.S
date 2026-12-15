import { test } from 'node:test';
import assert from 'node:assert/strict';
import { multiResult, multiSummary } from '../js/services/versusMulti.js';
import { createTeamStore, parseIds, teamStats, MAX_MEMBERS } from '../js/services/teams.js';
import { buildQuiz, saveBest, readBest } from '../js/services/quiz.js';

const mk = (id, v, extra = {}) => ({ id, name: `h${id}`, publisher: 'Marvel Comics', image: 'x', biography: { alignment: 'good' },
    stats: { intelligence: v, strength: v, speed: v, durability: v, power: v, combat: v }, ...extra });
const memory = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };

test('versus multi : probabilités sur 100, favori, meilleurs de chaque ligne', () => {
    const heroes = [mk(1, 90), mk(2, 50), mk(3, 50, { stats: { intelligence: 95, strength: 10, speed: 10, durability: 10, power: 10, combat: 10 } })];
    const r = multiResult(heroes);
    assert.equal(r.probs.reduce((a, b) => a + b, 0), 100);
    assert.equal(r.favorite, 0);
    assert.deepEqual(r.rows[0].best, [false, false, true]); // intelligence : le 3e
    assert.deepEqual(r.rows[1].best, [true, false, false]);
    assert.match(multiSummary(heroes, r), /^Favori : h1/);
});

test('versus multi : à deux camps, même sens que le duel (le plus fort gagne)', () => {
    const r = multiResult([mk(1, 80), mk(2, 20)]);
    assert.ok(r.probs[0] > 90 && r.probs[1] < 10);
});

test('équipes : 6 membres au plus, doublon refusé, ordre, persistance', () => {
    const storage = memory();
    const store = createTeamStore(storage);
    const { team } = store.create('Alpha');
    for (let i = 1; i <= MAX_MEMBERS; i++) assert.ok(store.addMember(team.id, i).ok);
    const seventh = store.addMember(team.id, 7);
    assert.equal(seventh.ok, false);
    assert.match(seventh.reason, /6 membres/);
    assert.equal(store.addMember(team.id, 1).ok, false);
    store.moveMember(team.id, 3, -1);
    assert.deepEqual(store.get(team.id).ids, [1, 3, 2, 4, 5, 6]);
    store.moveMember(team.id, 1, 0, 5);
    assert.deepEqual(store.get(team.id).ids, [3, 2, 4, 5, 6, 1]);
    store.removeMember(team.id, 2);
    assert.equal(createTeamStore(storage).get(team.id).ids.length, 5); // relu depuis le stockage
    assert.equal(store.importTeams([{ name: 'Beta', ids: [9, 9, 10] }]), 1);
    assert.deepEqual(store.all()[1].ids, [9, 10]);
});

test('équipes : lien de partage et agrégats', () => {
    assert.deepEqual(parseIds('213,145,11,213,abc'), [213, 145, 11]);
    assert.equal(parseIds('1,2,3,4,5,6,7,8').length, 6);
    const s = teamStats([mk(1, 100), mk(2, 50, { biography: { alignment: 'bad' } }), mk(3, 0)]);
    assert.equal(s.average.power, 50);
    assert.equal(s.maximum.power, 100);
    assert.equal(s.power, 900);
    assert.deepEqual([s.alignment.good, s.alignment.bad], [2, 1]);
    assert.equal(s.valid, true);
    assert.equal(teamStats([mk(1, 10)]).valid, false);
});

test('quiz : 10 questions nettes, meilleur score conservé', () => {
    let seed = 7;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const heroes = Array.from({ length: 200 }, (_, i) => mk(i + 1, (i * 37) % 101));
    const quiz = buildQuiz(heroes, random);
    assert.equal(quiz.length, 10);
    assert.ok(quiz.every(q => q.answer !== undefined));
    const ids = quiz.flatMap(q => q.heroes ? q.heroes.map(h => h.id) : [q.hero.id]);
    assert.equal(new Set(ids).size, ids.length);
    const storage = memory();
    assert.equal(readBest(storage), 0);
    assert.deepEqual(saveBest(6, storage), { best: 6, isNew: true });
    assert.deepEqual(saveBest(4, storage), { best: 6, isNew: false });
});
