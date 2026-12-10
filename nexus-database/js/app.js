import HeroProvider from './services/HeroProvider.js';
import Utils from './services/Utils.js';
import CONFIG from './config.js';
import Router from './router.js';
import { runLoader } from './loader.js';
import { syncFavoriteButtons } from './components/heroCard.js';
import SearchBox from './components/searchBox.js';
import { mountHeroScene, unmountScene } from './scenes/index.js';
import { apply as applyPrefs } from './services/prefs.js';

import Home from './views/pages/Home.js';
import HeroesList from './views/pages/HeroesList.js';
import HeroDetail from './views/pages/HeroDetail.js';
import Favorites from './views/pages/Favorites.js';
import Error404 from './views/pages/Error404.js';

let dataLoadingPromise = null;
let router = null;
let searchBox = null;

function ensureDataLoaded() {
    if (!dataLoadingPromise) {
        dataLoadingPromise = (async () => {
            const heroes = await HeroProvider.loadHeroes();
            HeroProvider.loadRatings();
            return heroes;
        })();
    }
    return dataLoadingPromise;
}

// Associe une requête (#/ressource/id?params) à une vue
function resolveRoute(request) {
    const { resource, id, queryParams } = request;

    switch (resource) {
        case null:
        case 'home':
            return { View: Home, params: {}, needsData: false };
        case 'heroes':
            // #/heroes/2 (ancien format) reste accepté
            return {
                View: HeroesList,
                params: { ...queryParams, query: '', page: id || queryParams.page },
                needsData: true,
                isList: true
            };
        case 'search':
            return {
                View: HeroesList,
                params: { ...queryParams, query: queryParams.q || '' },
                needsData: true,
                isList: true
            };
        case 'hero':
            if (id) return { View: HeroDetail, params: { id }, needsData: true };
            break;
        case 'favorites':
            return { View: Favorites, params: {}, needsData: true };
        default:
            break;
    }
    return { View: Error404, params: {}, needsData: false };
}

function updateNavigation(request) {
    const mainNav = document.getElementById('main-nav');
    if (!mainNav) return;
    const resource = request.resource || 'home';
    const section = resource === 'search' || resource === 'hero' ? 'heroes' : resource;

    mainNav.querySelectorAll('a[data-section]').forEach(link => {
        const active = link.dataset.section === section;
        link.classList.toggle('active', active);
        if (active) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

function updateFavoriteCounter({ flash = false } = {}) {
    const counter = document.getElementById('nav-fav-count');
    if (!counter) return;
    const count = HeroProvider.getFavoriteCount();
    counter.textContent = count;
    counter.hidden = count === 0;
    if (flash) {
        counter.classList.remove('flash');
        // Relance l'animation
        void counter.offsetWidth;
        counter.classList.add('flash');
    }
}

function setupSearch() {
    const input = document.getElementById('search-input');
    if (!input) return;
    searchBox = new SearchBox({ input, ensureData: ensureDataLoaded });
}

function syncSearchInput(request) {
    if (!searchBox) return;
    searchBox.syncValue(request.resource === 'search' ? (request.queryParams.q || '') : '');
}

// Un seul écouteur pour tous les boutons ♥ de l'application
function setupFavoriteDelegation() {
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.favorite-btn[data-hero-id]');
        if (!btn) return;
        e.preventDefault();
        const hero = HeroProvider.getHeroById(btn.dataset.heroId);
        if (hero) HeroProvider.toggleFavorite(hero);
    });

    window.addEventListener('nexus:favorites', (e) => {
        syncFavoriteButtons(e.detail.id, e.detail.isFavorite);
        updateFavoriteCounter({ flash: true });
    });
}

// Survol d'une carte (bureau, animation complète) : décor d'univers en version légère
function setupCardScenes() {
    let current = null;
    let host = null;
    let timer = 0;

    const leave = () => {
        clearTimeout(timer);
        if (host) {
            unmountScene();
            host.remove();
            host = null;
        }
        current = null;
    };

    document.addEventListener('pointerover', (e) => {
        // Souris uniquement : pas de décor au toucher ni au stylet
        if (e.pointerType && e.pointerType !== 'mouse') return;
        const card = e.target.closest?.('.hero-card:not(.skeleton-card)');
        if (card === current) return;
        leave();
        if (!card || document.documentElement.dataset.motion !== 'full' || document.querySelector('.dossier')) return;
        const hero = HeroProvider.getHeroById(card.dataset.heroId);
        if (!hero) return;
        current = card;
        timer = setTimeout(() => {
            host = document.createElement('div');
            host.className = 'card-scene';
            host.setAttribute('aria-hidden', 'true');
            card.querySelector('.hero-card-body')?.prepend(host);
            mountHeroScene(hero, host, { light: true });
        }, 140);
    });
    window.addEventListener('hashchange', leave);
}

function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;
    const repo = CONFIG.app.repository;
    footer.innerHTML = `
        <div class="footer-inner">
            <span>N.E.X.U.S. v${Utils.escapeHtml(CONFIG.app.version)}</span>
            <span>Source des données : <a href="https://www.superheroapi.com/" rel="noopener" target="_blank">SuperHero API</a></span>
            <span>Opérateur : ${Utils.escapeHtml(CONFIG.app.operator)}</span>
            ${repo ? `<span><a href="${Utils.escapeHtml(repo)}" rel="noopener" target="_blank">Dépôt du code</a></span>` : ''}
        </div>`;
}

async function start() {
    const appElement = document.getElementById('app');
    if (!appElement) return;

    setupSearch();
    setupFavoriteDelegation();
    setupCardScenes();
    renderFooter();
    updateFavoriteCounter();

    router = new Router({
        appElement,
        resolve: resolveRoute,
        ensureData: ensureDataLoaded,
        onNavigate: ({ request }) => {
            updateNavigation(request);
            syncSearchInput(request);
        }
    });

    // Lien d'évitement : le hash sert au routage, on déplace donc le focus à la main
    document.querySelector('.skip-link')?.addEventListener('click', (e) => {
        e.preventDefault();
        const target = appElement.querySelector('[data-view-title]') || appElement;
        target.setAttribute('tabindex', '-1');
        target.focus();
    });

    // Retour vers la liste d'origine (page, filtre, recherche) depuis une fiche
    document.addEventListener('click', (e) => {
        const back = e.target.closest('[data-back-to-list]');
        if (!back) return;
        e.preventDefault();
        router.backToList();
    });

    document.documentElement.style.overflow = 'hidden';
    try {
        await Promise.all([
            runLoader({ dataReady: ensureDataLoaded() }),
            router.route()
        ]);
    } finally {
        document.documentElement.style.overflow = '';
    }
}

// Préférences (animation, thème) posées avant tout affichage
applyPrefs();

// Les données sont demandées dès l'exécution du script, en parallèle du reste
ensureDataLoaded();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
} else {
    start();
}

export { router };
