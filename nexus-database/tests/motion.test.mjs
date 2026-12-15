import { test } from 'node:test';
import assert from 'node:assert/strict';

// Environnement minimal : prefs.js lit localStorage, matchMedia et document.
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
const media = { matches: false, addEventListener() {} };
globalThis.window = { matchMedia: () => media };
globalThis.document = { documentElement: { dataset: {}, style: { setProperty() {} } } };
let frames = [];
globalThis.requestAnimationFrame = fn => frames.push(fn);

const prefs = await import('../js/services/prefs.js');
const motion = await import('../js/services/motion.js');

const fakeEl = () => {
    const calls = [];
    return { style: {}, calls, animate(f, o) { calls.push({ f, o }); return { finished: Promise.resolve() }; } };
};

test('getMode suit les préférences et prefers-reduced-motion', () => {
    prefs.setPref('motion', 'auto');
    media.matches = false;
    assert.equal(motion.getMode(), 'full');
    media.matches = true;
    assert.equal(motion.getMode(), 'reduced');
    prefs.setPref('motion', 'full');
    assert.equal(motion.getMode(), 'full');
    assert.equal(motion.isFull(), true);
    prefs.setPref('motion', 'none');
    assert.equal(motion.getMode(), 'none');
    assert.equal(document.documentElement.dataset.motion, 'none');
});

test('animate : full anime, reduced fond, none état final', () => {
    const kf = [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'scale(1)' }];
    prefs.setPref('motion', 'full');
    let el = fakeEl();
    motion.animate(el, kf, { duration: 400 });
    assert.equal(el.calls[0].o.duration, 400);

    prefs.setPref('motion', 'reduced');
    el = fakeEl();
    motion.animate(el, kf, { duration: 400 });
    assert.equal(el.calls[0].o.duration, 150);
    assert.equal(el.style.transform, 'scale(1)');

    prefs.setPref('motion', 'none');
    el = fakeEl();
    motion.animate(el, kf, { duration: 400 });
    assert.equal(el.calls.length, 0);
    assert.equal(el.style.opacity, 1);
});

test('onceInView : appel immédiat hors mode full', () => {
    prefs.setPref('motion', 'none');
    let n = 0;
    motion.onceInView({}, () => n++);
    assert.equal(n, 1);
});

test('raf : une seule boucle, arrêt sur false et à l’annulation', () => {
    frames = [];
    let a = 0, b = 0;
    const stopB = motion.raf(() => { b++; });
    motion.raf(() => ++a < 2 ? true : false);
    assert.equal(frames.length, 1);
    frames.shift()(100);
    frames.shift()(116);
    stopB();
    frames.shift()?.(132);
    assert.equal(a, 2);
    assert.equal(b, 2);
    assert.equal(frames.length, 0);
});
