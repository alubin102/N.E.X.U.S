import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Contrastes WCAG des paires de jetons, calculés à partir de assets/tokens.css.
const css = readFileSync(new URL('../assets/tokens.css', import.meta.url), 'utf8');

function block(selector) {
    const start = css.indexOf(`${selector} {`);
    assert.ok(start >= 0, `${selector} introuvable`);
    const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
    return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
}

const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
};

const root = block(':root');
const themes = {
    'core (vert)': root,
    'core (ambre)': { ...root, ...block('html[data-phosphor="amber"]') },
    'core (cyan)': { ...root, ...block('html[data-phosphor="cyan"]') },
    'core (rouge)': { ...root, ...block('html[data-phosphor="red"]') },
    marvel: { ...root, ...block('html[data-universe="marvel"]') },
    dc: { ...root, ...block('html[data-universe="dc"]') }
};

const PAIRS = [
    ['text', 'bg', 12], ['text-muted', 'surface', 7], ['accent', 'bg', 4.5],
    ['on-accent', 'accent-fill', 4.5], ['focus', 'bg', 3], ['focus', 'surface', 3],
    ['threat-alpha', 'surface', 4.5], ['threat-beta', 'surface', 4.5],
    ['threat-gamma', 'surface', 4.5], ['threat-omega', 'surface', 4.5]
];

for (const [name, t] of Object.entries(themes)) {
    test(`contrastes : ${name}`, () => {
        const pairs = [...PAIRS];
        if (name === 'marvel' || name === 'dc') pairs.push(['accent-2', 'surface-2', 4.5]);
        for (const [fg, bg, min] of pairs) {
            const value = ratio(t[fg], t[bg]);
            assert.ok(value >= min, `${fg} ${t[fg]} sur ${bg} ${t[bg]} : ${value.toFixed(2)} < ${min}`);
        }
    });
}
