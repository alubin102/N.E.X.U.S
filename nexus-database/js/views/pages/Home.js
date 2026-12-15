import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import { getHistory } from '../../services/history.js';
import { heroImageSrc } from '../../components/heroCard.js';
import { dailyHero, dailyDuel } from '../../services/daily.js';
import { STAT_KEYS, STAT_LABELS } from '../../services/heroStats.js';
import { inUniverse, rememberUniverse } from '../../services/universe.js';
import { playUniverseIntro } from '../../components/universeIntro.js';
import { mountStorm } from '../../components/storm.js';
import { revealOnScroll } from '../../components/reveal.js';
import { mountHomeHero } from '../../components/homeHero.js';
import { computeGlobalStats } from '../../services/globalStats.js';
import { duel } from '../../services/versus.js';
import { renderHeroCard } from '../../components/heroCard.js';
import { themeClass } from '../../data/publishers.mjs';
import { ICON_IDS } from '../../data/icons.mjs';
import imageLoader from '../../services/ImageLoader.js';
import { onceInView, isFull, animate } from '../../services/motion.js';
import { countUp } from '../../components/effects.js';

const esc = Utils.escapeHtml;

// Deux grandes portes d'entrée : logo officiel sur décor comics (voir assets/style.css)
const TILES = [
    { key: 'marvel', label: 'Marvel', width: 200, height: 80 },
    { key: 'dc', label: 'DC', width: 96, height: 96 }
];

function renderTile(tile, heroes) {
    const count = heroes.filter(h => inUniverse(h, tile.key)).length;
    return `
        <li>
            <a class="universe-tile tile-${tile.key}" href="#/heroes?universe=${tile.key}" data-universe="${tile.key}">
                <span class="visually-hidden">Entrer dans l'univers </span><img class="tile-logo" src="/logos/${tile.key}.svg" alt="${esc(tile.label)}" width="${tile.width}" height="${tile.height}">
                ${tile.key === 'marvel' ? '<span class="tile-burst" aria-hidden="true"></span>' : ''}
                <span class="tile-count">${Utils.plural(count, 'personnage', 'personnages')}</span>
            </a>
        </li>`;
}

function portrait(hero) {
    return `<img src="${esc(heroImageSrc(hero))}" alt="" width="120" height="160" loading="lazy" decoding="async">`;
}

function renderDailyHero(hero) {
    if (!hero) return '';
    const best = [...STAT_KEYS].sort((a, b) => hero.stats[b] - hero.stats[a]).slice(0, 3);
    return `
        <section class="home-card" aria-labelledby="daily-hero-title">
            <h2 id="daily-hero-title">Personnage du jour</h2>
            <div class="daily-hero">
                ${portrait(hero)}
                <div>
                    <h3>${esc(hero.name)}</h3>
                    <p class="daily-meta">${esc(hero.publisher)}</p>
                    <dl class="daily-stats">
                        ${best.map(key => `<div><dt>${STAT_LABELS[key]}</dt><dd>${hero.stats[key]}</dd></div>`).join('')}
                    </dl>
                    <a class="btn btn-small btn-primary" href="#/hero/${hero.id}">Ouvrir le dossier<span class="visually-hidden"> : ${esc(hero.name)}</span></a>
                </div>
            </div>
        </section>`;
}

function renderClash(pair) {
    if (!pair) return '';
    const [a, b] = pair;
    const result = duel(a, b);
    const camp = (hero, side) => `
        <figure class="clash-camp clash-${side} ${themeClass(hero.publisher)}">
            ${portrait(hero)}
            <figcaption>${esc(hero.name)}<span>${esc(hero.publisher)}</span></figcaption>
        </figure>`;
    return `
        <section class="home-clash" aria-labelledby="clash-title">
            <h2 id="clash-title">Clash du jour</h2>
            <div class="clash-stage">
                ${camp(a, 'a')}
                <span class="clash-vs" aria-hidden="true">VS</span>
                ${camp(b, 'b')}
            </div>
            <div class="clash-odds" data-odds>
                <div class="clash-bar" aria-hidden="true"><span class="clash-fill" style="width:${result.probA}%"></span></div>
                <p>Pronostic : ${esc(a.name)} ${result.probA} %, ${esc(b.name)} ${result.probB} %.</p>
            </div>
            <a class="btn btn-primary" href="#/versus/${a.id}/${b.id}">Voir le pronostic<span class="visually-hidden"> : ${esc(a.name)} contre ${esc(b.name)}</span></a>
        </section>`;
}

function renderStats(stats) {
    const item = (label, value, note = '') => `
        <div class="stat-item"><dt>${label}</dt><dd>${value}${note ? `<small>${note}</small>` : ''}</dd></div>`;
    const num = (n) => `<span class="stat-num" data-count="${n}">${n}</span>`;
    return `
        <section class="home-stats" aria-labelledby="stats-title">
            <h2 id="stats-title">L'archive en chiffres</h2>
            <dl class="stats-band">
                ${item('Dossiers', num(stats.total))}
                ${item('Héros contre vilains', `${num(stats.good)} <i aria-hidden="true">/</i> ${num(stats.bad)}`, 'alignement bon contre mauvais')}
                ${item('Puissance moyenne', `<span class="stat-marvel">${num(stats.avgMarvel)}</span> <i aria-hidden="true">/</i> <span class="stat-dc">${num(stats.avgDc)}</span>`, 'Marvel contre DC, total des six statistiques')}
                ${item('Le plus puissant', `<a class="stat-top" href="#/hero/${stats.top?.id}">${esc(stats.top?.name || '—')}</a>`, `${stats.topPower} points sur 600`)}
            </dl>
        </section>`;
}

function renderShowcase(heroes) {
    const icons = ICON_IDS.map(id => heroes.find(h => h.id === id)).filter(Boolean);
    if (!icons.length) return '';
    return `
        <section class="home-showcase" aria-labelledby="showcase-title">
            <div class="showcase-head">
                <h2 id="showcase-title">Icônes</h2>
                <div class="showcase-nav">
                    <button type="button" class="btn btn-small" data-showcase="-1" aria-label="Personnages précédents">←</button>
                    <button type="button" class="btn btn-small" data-showcase="1" aria-label="Personnages suivants">→</button>
                </div>
            </div>
            <div class="showcase-track" tabindex="0" role="group" aria-roledescription="carrousel" aria-label="Personnages iconiques, flèches gauche et droite pour défiler">
                <ul class="showcase-list">
                    ${icons.map(hero => `<li>${renderHeroCard(hero)}</li>`).join('')}
                </ul>
            </div>
        </section>`;
}

function renderRecent() {
    const heroes = getHistory().map(id => HeroProvider.getHeroById(id)).filter(Boolean).slice(0, 6);
    if (!heroes.length) return '';
    return `
        <section class="home-recent" aria-labelledby="recent-title">
            <h2 id="recent-title">Consultés récemment</h2>
            <ul class="recent-strip">
                ${heroes.map(hero => `
                    <li>
                        <a href="#/hero/${hero.id}" class="recent-tile">
                            <img src="${esc(heroImageSrc(hero))}" alt="" width="120" height="160" loading="lazy" decoding="async">
                            <span>${esc(hero.name)}</span>
                        </a>
                    </li>`).join('')}
            </ul>
        </section>`;
}

const TITLE = 'N.E.X.U.S.';

function renderTitle() {
    // Libellé complet pour les lecteurs d'écran ; les lettres décoratives sont masquées
    const letters = [...TITLE].map(ch => `<span class="title-letter"><span>${esc(ch)}</span></span>`).join('');
    return `<span class="visually-hidden">${TITLE}</span><span class="title-letters" aria-hidden="true">${letters}</span>`;
}

class Home {
    constructor() {
        this.title = '';
    }

    static skeleton() {
        return `<section class="home-simple"><header class="home-hero-block"><h1 data-view-title class="home-title">${TITLE}</h1></header></section>`;
    }

    async render() {
        const heroes = HeroProvider.getAllHeroes();
        const stats = computeGlobalStats(heroes, { inUniverse });
        return `
            <section class="home-simple">
                <header class="home-hero-block" data-home-hero>
                    <div class="hero-layer hero-far" aria-hidden="true"></div>
                    <div class="hero-layer hero-mid" aria-hidden="true"><i></i><i></i></div>
                    <canvas class="hero-particles" aria-hidden="true"></canvas>
                    <div class="hero-content">
                        <h1 data-view-title class="home-title">${renderTitle()}</h1>
                        <p class="home-tagline">${heroes.length} dossiers. Deux univers. Un seul registre.</p>
                    </div>
                    <a class="hero-scroll" href="#portals" aria-label="Aller aux univers"><span aria-hidden="true"></span></a>
                </header>
                <nav id="portals" class="portals" aria-label="Univers" tabindex="-1">
                    <ul class="universe-tiles">${TILES.map(tile => renderTile(tile, heroes)).join('')}</ul>
                    <a class="link all-universes" href="#/heroes?universe=all" data-universe="">Autres éditeurs (${stats.others}) et archive complète →</a>
                    <a class="link all-universes" href="#/quiz">Jouer au quiz →</a>
                </nav>
                ${renderStats(stats)}
                ${renderClash(dailyDuel(heroes))}
                ${renderShowcase(heroes)}
                <div class="home-daily">
                    ${renderDailyHero(dailyHero(heroes))}
                </div>
                ${renderRecent()}
                <a class="archive-band" href="#/heroes?universe=all" data-archive>
                    <span class="archive-label">Ouvrir l'archive complète</span>
                    <span class="archive-count">${heroes.length} dossiers →</span>
                </a>
            </section>`;
    }

    destroy() {
        this.stopStorm?.();
        this.stopReveal?.();
        this.stopHero?.();
        this.cancels?.forEach(cancel => cancel());
    }

    afterRender() {
        const root = document.querySelector('.home-simple');
        this.stopHero = mountHomeHero(root.querySelector('[data-home-hero]'));
        this.stopStorm = mountStorm(document.querySelector('.tile-dc'), { density: 0.8 });
        this.stopReveal = revealOnScroll(document.querySelectorAll('.home-card, .home-recent, .home-stats, .home-clash, .home-showcase'));
        imageLoader.observeAll(root);

        // Compteurs : valeur finale déjà dans le DOM, défilement à l'entrée dans le viewport
        this.cancels = [...root.querySelectorAll('.stat-num')].map((el, i) =>
            onceInView(el, () => { if (isFull()) countUp(el, { duration: 900, delay: i * 100 }); }));
        const fill = root.querySelector('.clash-fill');
        if (fill) {
            this.cancels.push(onceInView(fill, () => animate(fill, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, easing: 'cubic-bezier(0.1, 0.8, 0.2, 1)' })));
        }

        // Carrousel : boutons et flèches, jamais de défilement automatique
        const track = root.querySelector('.showcase-track');
        const step = (dir) => {
            const card = track.querySelector('li');
            const width = card ? card.getBoundingClientRect().width + 16 : 280;
            track.scrollBy({ left: dir * width, behavior: isFull() ? 'smooth' : 'auto' });
        };
        root.querySelectorAll('[data-showcase]').forEach(btn =>
            btn.addEventListener('click', () => step(Number(btn.dataset.showcase))));
        track?.addEventListener('keydown', (e) => {
            if (e.target !== track || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
            e.preventDefault();
            step(e.key === 'ArrowRight' ? 1 : -1);
        });

        // Bande « archive » : ouverture par découpe, moins de 600 ms
        root.querySelector('[data-archive]')?.addEventListener('click', (e) => {
            if (!isFull() || e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            const sheet = document.createElement('div');
            sheet.className = 'archive-sheet';
            sheet.setAttribute('aria-hidden', 'true');
            document.body.appendChild(sheet);
            const run = sheet.animate(
                [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0)' }],
                { duration: 320, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', fill: 'forwards' }
            );
            run.finished.then(() => {
                rememberUniverse('');
                location.hash = '#/heroes?universe=all';
                setTimeout(() => sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).finished.finally(() => sheet.remove()), 120);
            }).catch(() => sheet.remove());
        });

        document.querySelectorAll('.home-simple [data-universe]').forEach(link => {
            link.addEventListener('click', (e) => {
                rememberUniverse(link.dataset.universe);
                playUniverseIntro(link.dataset.universe, e);
            });
        });
    }
}

export default Home;
