import { test } from 'node:test';
import assert from 'node:assert/strict';
import { universeOf } from '../js/services/chrome.js';

test('habillage : Marvel, DC ou core', () => {
    assert.equal(universeOf({ universe: 'dc' }), 'dc');
    assert.equal(universeOf({ universe: 'marvel' }), 'marvel');
    assert.equal(universeOf({ universe: 'marvel-dc' }), 'core');
    assert.equal(universeOf({}), 'core');
    assert.equal(universeOf(null), 'core');
});
