import HeroProvider from './services/HeroProvider.js';
import Utils from './services/Utils.js';
import CONFIG from './config.js';
import Router from './router.js';
import { runLoader } from './loader.js';
import { syncFavoriteButtons } from './components/heroCard.js';
import { apply as applyPrefs } from './services/prefs.js';

import Home from './views/pages/Home.js';
import HeroesList from './views/pages/HeroesList.js';
import HeroDetail from './views/pages/HeroDetail.js';
import Favorites from './views/pages/Favorites.js';
import Error404 from './views/pages/Error404.js';

let dataLoadingPromise = null;
let router = null;
let searchInput = null;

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
            return {
                View: HeroesList,
                params: { page: id || queryParams.page, publisher: queryParams.publisher || null },
                needsData: true,
                isList: true
            };
        case 'search':
            return {
                View: HeroesList,
                params: { page: queryParams.page, publisher: queryParams.publisher || null, query: queryParams.q || '' },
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
    searchInput = document.getElementById('search-input');
    if (!searchInput) return;

    const goToSearch = (query) => {
        const onSearch = Utils.parseRequestURL().resource === 'search';
        const target = query ? `#/search?q=${encodeURIComponent(query)}` : '#/heroes';
        if (target === window.location.hash) return;
        // Une seule entrée d'historique par recherche : les frappes suivantes la remplacent
        if (onSearch) {
            window.location.replace(target);
        } else {
            window.location.hash = target;
        }
    };

    const debounced = Utils.debounce(goToSearch, CONFIG.ui.debounceSearchDelay);

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        if (!query) {
            debounced.cancel();
            if (Utils.parseRequestURL().resource === 'search') goToSearch('');
            return;
        }
        debounced(query);
    });

    searchInput.closest('form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        debounced.cancel();
        goToSearch(searchInput.value.trim());
    });
}

function syncSearchInput(request) {
    if (!searchInput) return;
    const query = request.resource === 'search' ? (request.queryParams.q || '') : '';
    // Ne pas réécrire le champ pendant la frappe (curseur et espaces finaux)
    if (searchInput.value.trim() !== query) {
        searchInput.value = query;
    }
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
