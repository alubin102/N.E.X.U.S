// Finalise dist/ après webpack : feuille de style à nom versionné, index.html pointant
// vers les fichiers versionnés, et règles de cache Cloudflare (_headers).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, cpSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const staticDir = path.join(dist, 'static');

const bundle = readdirSync(staticDir).find(file => /^main\.[0-9a-f]+\.js$/.test(file));
if (!bundle) {
    throw new Error('Bundle main.[hash].js introuvable dans dist/static : lancer webpack --mode production avant.');
}

const versionedCss = (name) => {
    const content = readFileSync(path.join(root, `assets/${name}.css`));
    const file = `${name}.${createHash('sha256').update(content).digest('hex').slice(0, 8)}.css`;
    writeFileSync(path.join(staticDir, file), content);
    return file;
};
const cssName = versionedCss('style');
const tokensName = versionedCss('tokens');

const replaceOnce = (html, from, to) => {
    if (html.split(from).length !== 2) {
        throw new Error(`index.html : "${from}" attendu exactement une fois.`);
    }
    return html.replace(from, to);
};

let html = readFileSync(path.join(root, 'index.html'), 'utf8');
html = replaceOnce(html, 'href="assets/tokens.css"', `href="static/${tokensName}"`);
html = replaceOnce(html, 'href="assets/style.css"', `href="static/${cssName}"`);
html = replaceOnce(html, 'src="./main.js"', `src="static/${bundle}"`);
writeFileSync(path.join(dist, 'index.html'), html);

// Fichiers publics tels quels (favicon, manifeste, icônes)
const publicDir = path.join(root, 'public');
if (existsSync(publicDir)) {
    cpSync(publicDir, dist, { recursive: true });
}

// Index compact des héros pour les aperçus de partage (/dossier/:id, voir worker.js)
const heroesFile = readdirSync(staticDir).find(file => /^heroes\.[0-9a-f]+\.json$/.test(file));
if (heroesFile) {
    const heroes = JSON.parse(readFileSync(path.join(staticDir, heroesFile), 'utf8'));
    const list = Array.isArray(heroes) ? heroes : Object.values(heroes);
    const index = {};
    for (const hero of list) {
        const ps = hero.powerstats || {};
        index[hero.id] = {
            n: hero.name,
            f: hero.biography?.['full-name'] || '',
            p: hero.biography?.publisher || '',
            a: hero.biography?.alignment || '',
            i: hero.image?.url || '',
            s: ['intelligence', 'strength', 'speed', 'durability', 'power', 'combat'].map(k => parseInt(ps[k], 10) || 0)
        };
    }
    writeFileSync(path.join(dist, 'og-index.json'), JSON.stringify(index));
}

// Service worker : liste de pré-cache = coquille versionnée + données
const staticFiles = readdirSync(staticDir).map(file => `/static/${file}`);
const precache = ['/', ...staticFiles, '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png'];
const version = createHash('sha256').update(precache.join('|')).digest('hex').slice(0, 10);
const sw = readFileSync(path.join(root, 'scripts/sw-template.js'), 'utf8')
    .replace("'__VERSION__'", JSON.stringify(version))
    .replace('__PRECACHE__', JSON.stringify(precache, null, 4));
writeFileSync(path.join(dist, 'sw.js'), sw);

// Seuls les fichiers à empreinte sont mis en cache longue durée ; index.html garde
// le comportement par défaut de Cloudflare (revalidation à chaque visite), sw.js
// doit être revérifié à chaque visite pour que les mises à jour arrivent.
writeFileSync(path.join(dist, '_headers'), `/static/*
  Cache-Control: public, max-age=31536000, immutable

/sw.js
  Cache-Control: no-cache

/icons/*
  Cache-Control: public, max-age=604800

/biomes/*
  Cache-Control: public, max-age=604800
`);

console.log(`dist prêt : static/${bundle}, static/${cssName}, sw.js (${precache.length} fichiers en pré-cache)`);
