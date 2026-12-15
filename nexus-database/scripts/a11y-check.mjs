// Audit d'accessibilité (axe-core, WCAG 2.1 AA) des routes principales, à 1280 et 375 px.
// Prérequis hors dépôt : puppeteer-core 19 et axe-core (npm i --no-save puppeteer-core@19 axe-core),
// un Chromium lancé avec --remote-debugging-port=9333 et dist/ servi sur BASE (voir CLAUDE.md).
//   NEXUS_TOOLS=/dossier/des/node_modules/.. BASE=http://127.0.0.1:8791 node scripts/a11y-check.mjs
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(path.join(process.env.NEXUS_TOOLS || process.cwd(), 'x.js'));
const puppeteer = require('puppeteer-core');
const axeSource = require('axe-core').source;

const BASE = process.env.BASE || 'http://127.0.0.1:8791';
const ROUTES = ['#/', '#/heroes?universe=marvel', '#/heroes?universe=dc', '#/hero/213', '#/hero/3',
    '#/versus/545/268', '#/versus/545/268/213', '#/team', '#/team?ids=213,145,11', '#/quiz',
    '#/favorites', '#/search?q=bat', '#/hero/99999', '#/nimporte-quoi'];
const WIDTHS = [1280, 375];

const browser = await puppeteer.connect({ browserURL: process.env.CDP || 'http://127.0.0.1:9333' });
const context = await browser.createIncognitoBrowserContext();
let violations = 0;

for (const width of WIDTHS) {
    for (const route of ROUTES) {
        const page = await context.newPage();
        await page.setViewport({ width, height: width > 600 ? 900 : 812 });
        await page.goto(`${BASE}/${route}`, { waitUntil: 'networkidle2' });
        await new Promise(r => setTimeout(r, 2500));
        await page.evaluate(axeSource);
        const result = await page.evaluate(() => axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }
        }));
        for (const v of result.violations) {
            violations++;
            console.log(`✗ ${width}px ${route} : ${v.id} (${v.impact}) ${v.nodes.length} nœud(s) ex. ${v.nodes[0].target.join(' ')}`);
        }
        if (!result.violations.length) console.log(`✓ ${width}px ${route}`);
        await page.close();
    }
}
await context.close();
await browser.disconnect();
process.exit(violations ? 1 : 0);
