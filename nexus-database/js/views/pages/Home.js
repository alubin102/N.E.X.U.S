import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import { getHistory } from '../../services/history.js';
import { heroImageSrc } from '../../components/heroCard.js';
import { biomeImage } from '../../scenes/index.js';
import { inUniverse, rememberUniverse } from '../../services/universe.js';

const esc = Utils.escapeHtml;

// Trois portes d'entrée. biome : image de public/biomes/ utilisée en fond si elle existe.
const TILES = [
    { key: 'marvel', label: 'Marvel', biome: 'newyork' },
    { key: 'dc', label: 'DC', biome: 'gotham' },
    { key: '', label: 'Tous les univers', biome: 'cosmos', href: '#/heroes?universe=all' }
];

function renderTile(tile, heroes) {
    const count = heroes.filter(h => inUniverse(h, tile.key)).length;
    const href = tile.href || `#/heroes?universe=${tile.key}`;
    return `
        <li>
            <a class="universe-tile tile-${tile.key || 'all'}" href="${href}" data-universe="${tile.key}" data-biome="${tile.biome}">
                <span class="tile-name">${esc(tile.label)}</span>
                <span class="tile-count">${Utils.plural(count, 'personnage', 'personnages')}</span>
            </a>
        </li>`;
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
                    <p class="home-tagline">${heroes.length} super-héros et vilains. Choisissez un univers ou cherchez un nom en haut de la page.</p>
                </header>
                <nav aria-label="Univers">
                    <ul class="universe-tiles">${TILES.map(tile => renderTile(tile, heroes)).join('')}</ul>
                </nav>
                ${renderRecent()}
            </section>`;
    }

    afterRender() {
        document.querySelectorAll('.universe-tile').forEach(tile => {
            tile.addEventListener('click', () => rememberUniverse(tile.dataset.universe));
            biomeImage(tile.dataset.biome).then(url => {
                if (url && tile.isConnected) {
                    tile.style.setProperty('--tile-image', `url("${url}")`);
                    tile.classList.add('has-image');
                }
            });
        });
    }
}

export default Home;
