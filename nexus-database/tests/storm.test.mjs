import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeDrops, stepDrop, boltPath } from '../js/components/storm.js';

test('pluie : gouttes dans le cadre, qui reviennent en haut', () => {
    const drops = makeDrops(20, 300, 200, Math.random);
    assert.equal(drops.length, 20);
    assert.ok(drops.every(d => d.x >= 0 && d.x <= 300 && d.y >= 0 && d.y <= 200));
    const next = stepDrop({ x: 1, y: 199, len: 20, speed: 900, alpha: 0.3 }, 0.1, 300, 200);
    assert.equal(next.y, -20);
    assert.ok(next.x >= 0 && next.x < 300);
});

test('éclair : extrémités conservées, nombre de points fixé par la profondeur', () => {
    const points = boltPath([0, 0], [100, 400], Math.random, 5);
    assert.equal(points.length, 33);
    assert.deepEqual(points[0], [0, 0]);
    assert.deepEqual(points.at(-1), [100, 400]);
});
