import { test } from 'node:test';
import assert from 'node:assert/strict';
import { universeOf } from '../js/services/chrome.js';

test('habillage : Marvel ou DC seulement', () => {
    assert.equal(universeOf({ universe: 'dc' }), 'dc');
    assert.equal(universeOf({ universe: 'marvel' }), 'marvel');
    assert.equal(universeOf({ universe: 'marvel-dc' }), '');
    assert.equal(universeOf({}), '');
    assert.equal(universeOf(null), '');
});
