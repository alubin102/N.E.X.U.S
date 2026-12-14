import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickFlipPortraits, flipDelays } from '../js/boot/flip.mjs';

const hero = (i, publisher, image = `u${i}`) => ({ id: i, publisher, image });

test('portraits : Marvel et DC en priorité, sans vide ni doublon', () => {
    const list = [hero(1, 'Autre'), hero(2, 'Marvel Comics'), hero(3, 'DC Comics'), hero(4, 'DC Comics', '')];
    assert.deepEqual(pickFlipPortraits(list, 2, () => 0).sort(), ['u2', 'u3']);
    assert.equal(pickFlipPortraits(list, 8, () => 0).length, 3);
    assert.equal(pickFlipPortraits([hero(1, 'Autre', 'x'), hero(2, 'Autre', 'x')], 8).length, 1);
    assert.deepEqual(pickFlipPortraits([], 8), []);
    assert.deepEqual(pickFlipPortraits(null), []);
});

test('rythme qui ralentit', () => {
    const d = flipDelays(8, 1400);
    assert.equal(d.length, 8);
    assert.ok(d.every((v, i) => i === 0 || v > d[i - 1]));
    assert.ok(d.reduce((a, b) => a + b, 0) <= 1400);
    assert.deepEqual(flipDelays(0), []);
});
