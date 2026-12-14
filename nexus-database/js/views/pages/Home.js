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
                <img class="tile-logo" src="/logos/${tile.key}.svg" alt="${esc(tile.label)}" width="${tile.width}" height="${tile.height}">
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

function renderDailyDuel(pair) {
    if (!pair) return '';
    const [a, b] = pair;
    return `
        <section class="home-card" aria-labelledby="daily-duel-title">
            <h2 id="daily-duel-title">Duel du jour</h2>
            <div class="daily-duel">
                <figure>${portrait(a)}<figcaption>${esc(a.name)}</figcaption></figure>
                <span class="daily-vs">contre</span>
                <figure>${portrait(b)}<figcaption>${esc(b.name)}</figcaption></figure>
            </div>
            <a class="btn btn-small btn-primary" href="#/versus/${a.id}/${b.id}">Voir le pronostic</a>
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

class Home {
    constructor() {
        this.title = '';
    }

    static skeleton() {
        return `<section class="home-simple"><header class="home-intro"><h1 data-view-title class="home-title">N.E.X.U.S.</h1></header></section>`;
    }

    async render() {
        const heroes = HeroProvider.getAllHeroes();
        return `
            <section class="home-simple">
                <header class="home-intro">
                    <h1 data-view-title class="home-title">N.E.X.U.S.</h1>
                    <p class="home-tagline">${heroes.length} super-héros et vilains. Choisissez un camp ou cherchez un nom en haut de la page.</p>
                </header>
                <nav aria-label="Univers">
                    <ul class="universe-tiles">${TILES.map(tile => renderTile(tile, heroes)).join('')}</ul>
                    <a class="link all-universes" href="#/heroes?universe=all" data-universe="">Voir les ${heroes.length} personnages →</a>
                </nav>
                <div class="home-daily">
                    ${renderDailyHero(dailyHero(heroes))}
                    ${renderDailyDuel(dailyDuel(heroes))}
                </div>
                ${renderRecent()}
            </section>`;
    }

    destroy() {
        this.stopStorm?.();
        this.stopReveal?.();
    }

    afterRender() {
        this.stopStorm = mountStorm(document.querySelector('.tile-dc'), { density: 0.8 });
        this.stopReveal = revealOnScroll(document.querySelectorAll('.home-card, .home-recent'));
        document.querySelectorAll('.home-simple [data-universe]').forEach(link => {
            link.addEventListener('click', (e) => {
                rememberUniverse(link.dataset.universe);
                playUniverseIntro(link.dataset.universe, e);
            });
        });
    }
}

export default Home;
