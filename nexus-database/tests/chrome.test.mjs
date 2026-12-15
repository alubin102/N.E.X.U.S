import { test } from 'node:test';
import assert from 'node:assert/strict';
import { universeOf, morphKind } from '../js/services/chrome.js';

test('habillage : Marvel, DC ou core', () => {
    assert.equal(universeOf({ universe: 'dc' }), 'dc');
    assert.equal(universeOf({ universe: 'marvel' }), 'marvel');
    assert.equal(universeOf({ universe: 'marvel-dc' }), 'core');
    assert.equal(universeOf({}), 'core');
    assert.equal(universeOf(null), 'core');
});

test('morphing : cercle ou balayage selon la cible, rien si inchangé', () => {
    assert.equal(morphKind('core', 'marvel'), 'circle');
    assert.equal(morphKind('marvel', 'core'), 'circle');
    assert.equal(morphKind('marvel', 'dc'), 'dc');
    assert.equal(morphKind('dc', 'dc'), '');
    assert.equal(morphKind(undefined, 'dc'), '');
});
