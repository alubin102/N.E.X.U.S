import VersusMulti from './views/pages/VersusMulti.js';
import Team from './views/pages/Team.js';
import Quiz from './views/pages/Quiz.js';
import { setupCardFx } from './components/cardFx.js';
import { setupTeamButtons } from './components/teamButton.js';
import { setupShareImage } from './components/shareImage.js';
import { setupMagnetic } from './components/magnetic.js';
import { installImageFallback } from './services/ImageLoader.js';
import HeroProvider from './services/HeroProvider.js';
import Utils from './services/Utils.js';
import CONFIG from './config.js';
import Router from './router.js';
import { universeOf } from './services/chrome.js';
import { runLoader } from './loader.js';
import { syncFavoriteButtons } from './components/heroCard.js';
import SearchBox from './components/searchBox.js';
import { refreshScene } from './scenes/index.js';
import { apply as applyPrefs, getPrefs, motionLevel, onPrefsChange } from './services/prefs.js';
import { play } from './services/sound.js';
import { mountHud } from './components/hud.js';
import { setupOperatorConsole } from './components/operatorConsole.js';
import { setupKonami } from './components/redAlert.js';
import { setupDataTransfer } from './components/dataTransfer.js';
import { toast } from './components/toast.js';
import { setupDossierOpening } from './components/openDossier.js';

import Home from './views/pages/Home.js';
import HeroesList from './views/pages/HeroesList.js';
import HeroDetail from './views/pages/HeroDetail.js';
import Favorites from './views/pages/Favorites.js';
import Error404 from './views/pages/Error404.js';
import Versus from './views/pages/Versus.js';
import { startCompare } from './components/compare.js';

let dataLoadingPromise = null;
let router = null;
let searchBox = null;

function ensureDataLoaded() {
    if (!dataLoadingPromise) {
        dataLoadingPromise = (async () => {
            const heroes = await HeroProvider.loadHeroes();
            if (!heroes.length) throw new Error('Aucun dossier chargé');
            HeroProvider.loadRatings();
            return heroes;
        })().catch((error) => {
            // L'échec n'est pas mémorisé : « Réessayer » relance le chargement
            dataLoadingPromise = null;
            throw error;
        });
    }
    return dataLoadingPromise;
}

// Associe une requête (#/ressource/id?params) à une vue
function resolveRoute(request) {
    const { resource, id, queryParams } = request;

    switch (resource) {
        case null:
        case 'home':
            return { View: Home, params: {}, needsData: true };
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
        case 'versus':
            if (request.rest.length) {
                return { View: VersusMulti, params: { ids: [id, request.verb, ...request.rest] }, needsData: true };
            }
            return { View: Versus, params: { idA: id, idB: request.verb }, needsData: true };
        case 'team':
            return { View: Team, params: { ids: request.queryParams.ids || '' }, needsData: true };
        case 'quiz':
            return { View: Quiz, params: {}, needsData: true };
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

    // « Comparer » (cartes et fiche) : choix de l'adversaire dans la recherche
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-compare]');
        if (!btn) return;
        e.preventDefault();
        const hero = HeroProvider.getHeroById(btn.dataset.compare);
        if (hero) startCompare(hero, { returnFocus: btn });
    });

    // « Partager » : partage natif (mobile) ou copie du lien d'aperçu
    document.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-share]');
        if (!btn) return;
        const hero = HeroProvider.getHeroById(btn.dataset.share);
        if (!hero) return;
        const url = `${location.origin}/dossier/${hero.id}`;
        try {
            if (navigator.share && matchMedia('(pointer: coarse)').matches) {
                await navigator.share({ title: `${hero.name} · N.E.X.U.S.`, url });
                return;
            }
            await navigator.clipboard.writeText(url);
            toast(`Lien du dossier copié : ${url}`);
        } catch (error) {
            if (error?.name !== 'AbortError') toast(`Lien du dossier : ${url}`, { duration: 6000 });
        }
    });

    window.addEventListener('nexus:favorites', (e) => {
        syncFavoriteButtons(e.detail.id, e.detail.isFavorite);
        play(e.detail.isFavorite ? 'favOn' : 'favOff');
        updateFavoriteCounter({ flash: true });
    });
}

// Préférences modifiées dans la console : décor de la fiche remonté si besoin
function setupPrefsReactions() {
    let previous = { scenes: getPrefs().scenes, motion: motionLevel() };
    onPrefsChange((prefs) => {
        const next = { scenes: prefs.scenes, motion: motionLevel() };
        if (next.scenes !== previous.scenes || next.motion !== previous.motion) {
            refreshScene();
        }
        previous = next;
    });
}

// Mode hors ligne : service worker (build de production uniquement) et signal réseau
function setupOffline() {
    const setState = () => {
        document.documentElement.dataset.network = navigator.onLine ? 'online' : 'offline';
        const link = document.querySelector('.hud-link');
        if (link) link.lastChild.textContent = navigator.onLine ? 'LIAISON SAT' : 'LIAISON PERDUE';
    };
    window.addEventListener('offline', () => {
        setState();
        toast('Liaison perdue : mode hors ligne, dossiers servis depuis le cache.', { type: 'error', duration: 5000 });
    });
    window.addEventListener('online', () => {
        setState();
        toast('Liaison satellite rétablie.');
    });
    setState();

    const isProductionBuild = !!document.querySelector('script[src*="static/main."]');
    if ('serviceWorker' in navigator && isProductionBuild) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/sw.js').catch(() => {
                // pas de service worker (navigation privée…) : l'application fonctionne en ligne
            });
        });
    }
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
    setupCardFx();
    setupMagnetic();
    setupTeamButtons();
    setupShareImage();
    setupPrefsReactions();
    setupOperatorConsole(document.getElementById('console-toggle'));
    setupKonami();
    setupDossierOpening();
    // Hauteur de l'en-tête collant, utilisée par les barres de filtres collantes
    const header = document.querySelector('.site-header');
    if (header && typeof ResizeObserver === 'function') {
        new ResizeObserver(() => document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`)).observe(header);
    }
    setupDataTransfer();
    mountHud();
    setupOffline();
    renderFooter();
    updateFavoriteCounter();

    router = new Router({
        appElement,
        resolve: resolveRoute,
        universeOf,
        ensureData: ensureDataLoaded,
        onNavigate: ({ request, view, firstRender }) => {
            if (!firstRender) play(request.resource === 'hero' ? 'open' : 'nav');
            updateNavigation(request);
            syncSearchInput(request);
            const root = document.documentElement;
            root.dataset.universe = universeOf(view); // déjà posé par le routeur ; garde le premier rendu
            // Après le premier rendu seulement : le morphing des couleurs ne joue pas au chargement
            if (firstRender) requestAnimationFrame(() => requestAnimationFrame(() => { root.dataset.ready = ''; }));
            if (request.resource !== 'heroes' && request.resource !== 'search') HeroesList.lastWasList = false;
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

    // Import de sauvegarde : compteur et vue courante à jour
    window.addEventListener('nexus:data-imported', () => {
        updateFavoriteCounter({ flash: true });
        router.route();
    });

    document.documentElement.style.overflow = 'hidden';
    try {
        await Promise.all([
            runLoader({ dataReady: initialData }),
            router.route()
        ]);
    } finally {
        document.documentElement.style.overflow = '';
    }
}

// Préférences (animation, thème) posées avant tout affichage
applyPrefs();
installImageFallback();

// Point d'origine du morphing d'univers : dernier clic ou toucher (centre au clavier)
{
    const root = document.documentElement;
    const mark = (x, y) => { root.style.setProperty('--vt-x', `${x}px`); root.style.setProperty('--vt-y', `${y}px`); };
    document.addEventListener('pointerdown', e => mark(e.clientX, e.clientY), true);
    document.addEventListener('keydown', () => mark(innerWidth / 2, innerHeight / 2), true);
}

// Les données sont demandées dès l'exécution du script, en parallèle du reste
// Un échec ici ne bloque pas le démarrage : le routeur affiche la vue « Réessayer »
const initialData = ensureDataLoaded().catch(() => null);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
} else {
    start();
}

export { router };
