// Corrige data/heroes.json sans appel réseau : remplace les alias glissés dans
// biography.publisher par l'éditeur réel (voir js/data/publishers.mjs).
// Usage : npm run normalize-heroes (lancé aussi à la fin de fetch-heroes)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { normalizeApiHeroPublisher } from '../js/data/publishers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'data/heroes.json');

export function normalizeHeroes(heroes) {
    let changed = 0;
    for (const hero of heroes) {
        if (!hero?.biography) continue;
        const publisher = normalizeApiHeroPublisher(hero);
        if (hero.biography.publisher !== publisher) {
            hero.biography.publisher = publisher;
            changed += 1;
        }
    }
    return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const heroes = JSON.parse(readFileSync(file, 'utf8'));
    const changed = normalizeHeroes(heroes);
    writeFileSync(file, JSON.stringify(heroes));
    console.log(`${changed} éditeurs corrigés dans data/heroes.json`);
}
