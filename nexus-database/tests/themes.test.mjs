import { test } from 'node:test';
import assert from 'node:assert/strict';
import { themeKey, themeClass } from '../js/data/publishers.mjs';

test('éditeur → thème', () => {
    assert.equal(themeKey('Marvel Comics'), 'marvel');
    assert.equal(themeKey('DC Comics'), 'dc');
    for (const other of ['Dark Horse Comics', 'Autre', '', undefined]) assert.equal(themeKey(other), '');
    assert.equal(themeClass('DC Comics'), 'theme-dc');
    assert.equal(themeClass('Autre'), '');
});
