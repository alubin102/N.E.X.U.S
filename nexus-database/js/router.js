import Utils from './services/Utils.js';
import { morphKind } from './services/chrome.js';
import DataError from './views/pages/DataError.js';
import { announce } from './components/toast.js';

const LAST_LIST_KEY = 'nexus_last_list';
const DEFAULT_TITLE = 'N.E.X.U.S. · Base de données des super-héros';

let activeRouter = null;

// Routeur par hash. Chaque entrée d'historique reçoit une clé (history.state) :
// une entrée nouvelle remonte en haut de page, une entrée déjà vue (Retour / Suivant)
// retrouve sa position de défilement.
export default class Router {
    constructor({ appElement, resolve, ensureData, onNavigate, universeOf = () => '' }) {
        this.universeOf = universeOf;
        this.appElement = appElement;
        this.resolve = resolve;
        this.ensureData = ensureData;
        this.onNavigate = onNavigate;
        this.navigationId = 0;
        this.currentView = null;
        this.currentKey = null;
        this.currentHash = null;
        this.previousHash = null;
        this.positions = new Map();
        this.firstRender = true;

        if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
        }

        let ticking = false;
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                ticking = false;
                if (this.currentKey) this.positions.set(this.currentKey, window.scrollY);
            });
        }, { passive: true });

        window.addEventListener('hashchange', () => this.route());
        activeRouter = this;
    }

    static get active() {
        return activeRouter;
    }

    // Remplace l'URL de l'entrée courante sans relancer le rendu (« Charger plus »)
    replaceSilently(hash) {
        history.replaceState(history.state, '', hash);
        this.currentHash = hash;
        if (Utils.parseRequestURL(hash).resource === 'heroes' || Utils.parseRequestURL(hash).resource === 'search') {
            Router.rememberListHash(hash);
        }
    }

    // Clé de l'entrée d'historique courante ; isNew si on vient d'y arriver pour la première fois
    entryKey() {
        const state = history.state;
        if (state && state.nexusKey) {
            return { key: state.nexusKey, isNew: false };
        }
        const key = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
        history.replaceState({ ...(state || {}), nexusKey: key }, '');
        return { key, isNew: true };
    }

    static lastListHash() {
        try {
            return sessionStorage.getItem(LAST_LIST_KEY) || '#/heroes';
        } catch {
            return '#/heroes';
        }
    }

    static rememberListHash(hash) {
        try {
            sessionStorage.setItem(LAST_LIST_KEY, hash);
        } catch {
            // stockage indisponible : le lien retombera sur #/heroes
        }
    }

    // Retour vers la liste d'origine : si on en vient directement, on remonte
    // l'historique (position de défilement conservée), sinon on y navigue.
    backToList() {
        const target = Router.lastListHash();
        if (this.previousHash === target) {
            history.back();
        } else {
            window.location.hash = target;
        }
    }

    // Barre de progression si la navigation tarde (données ou API lentes)
    async route() {
        const root = document.documentElement;
        const timer = setTimeout(() => root.classList.add('is-navigating'), 150);
        try {
            await this.renderRoute();
        } finally {
            clearTimeout(timer);
            root.classList.remove('is-navigating');
        }
    }

    async renderRoute() {
        const currentNavigation = ++this.navigationId;
        const request = Utils.parseRequestURL();
        const { View, params, needsData, isList } = this.resolve(request);

        if (needsData) {
            // Données pas encore là (premier chargement) : squelette aux dimensions finales
            let settled = false;
            const ready = this.ensureData().finally(() => { settled = true; });
            await Promise.resolve();
            if (!settled && typeof View.skeleton === 'function') {
                this.appElement.innerHTML = View.skeleton(params);
                this.appElement.setAttribute('aria-busy', 'true');
            }
            try {
                await ready;
            } catch {
                this.appElement.removeAttribute('aria-busy');
                if (currentNavigation === this.navigationId) this.showDataError();
                return;
            }
            this.appElement.removeAttribute('aria-busy');
        }

        const view = new View(params);
        const html = await view.render();

        // Une navigation plus récente a démarré entre-temps : on n'écrase pas son affichage
        if (currentNavigation !== this.navigationId) return;

        const { key, isNew } = this.entryKey();
        this.currentKey = key;

        if (this.currentView && typeof this.currentView.destroy === 'function') {
            this.currentView.destroy();
        }
        this.currentView = view;

        if (this.currentHash !== window.location.hash) {
            this.previousHash = this.currentHash;
            this.currentHash = window.location.hash;
        }
        if (isList) {
            Router.rememberListHash(window.location.hash);
        }

        const root = document.documentElement;
        const nextUniverse = this.universeOf(view);
        const kind = morphKind(root.dataset.universe, nextUniverse);

        const swap = () => {
            // Même rappel que la transition de vue : le nouvel univers est dans l'instantané
            root.dataset.universe = nextUniverse;
            this.appElement.innerHTML = html;
            if (typeof view.afterRender === 'function') {
                view.afterRender();
            }
            document.title = view.title ? `${view.title} · N.E.X.U.S.` : DEFAULT_TITLE;
            const target = isNew ? 0 : (this.positions.get(key) || 0);
            window.scrollTo(0, target);
            this.positions.set(key, target);
        };

        await this.transition(swap, kind);

        if (this.onNavigate) {
            this.onNavigate({ request, view, firstRender: this.firstRender });
        }

        if (!this.firstRender) {
            this.focusTitle();
            announce(document.title);
        }
        this.firstRender = false;
    }

    // Transition de page (150 ms) : View Transitions API si disponible, sinon
    // classe CSS sur la nouvelle vue. Rien en animation réduite ou au premier rendu.
    async transition(render, kind = '') {
        const full = document.documentElement.dataset.motion === 'full';
        // Le rendu ne doit avoir lieu qu'une fois, quel que soit le chemin pris
        let done = false;
        const swap = () => {
            if (done) return;
            done = true;
            render();
        };
        if (this.firstRender || !full || document.hidden) {
            swap();
            return;
        }
        if (typeof document.startViewTransition === 'function') {
            const root = document.documentElement;
            // Changement d'univers : révélation du fond (cercle ou balayage), couleurs figées dans l'instantané
            if (kind) {
                root.dataset.vtUniverse = kind;
                if (kind === 'dc') this.playScanLine();
            }
            const vt = document.startViewTransition(swap);
            vt.ready.catch(() => {});
            vt.finished.catch(() => {}).finally(() => { delete root.dataset.vtUniverse; });
            // Filet de sécurité : si le navigateur ne peint plus (onglet en arrière-plan),
            // le rappel de la transition peut tarder indéfiniment
            const timeout = new Promise(resolve => setTimeout(resolve, 400));
            await Promise.race([vt.updateCallbackDone.catch(() => {}), timeout]);
            if (!done) {
                vt.skipTransition?.();
                swap();
            }
            return;
        }
        swap();
        this.appElement.classList.remove('page-enter');
        void this.appElement.offsetWidth;
        this.appElement.classList.add('page-enter');
    }

    // Ligne cyan qui descend avec le balayage DC (même durée que la révélation)
    playScanLine() {
        const line = document.createElement('div');
        line.className = 'universe-scan';
        line.setAttribute('aria-hidden', 'true');
        document.body.appendChild(line);
        const run = line.animate(
            [{ transform: 'translateY(0)' }, { transform: 'translateY(100vh)' }],
            { duration: 650, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', fill: 'forwards' }
        );
        run.finished.catch(() => {}).finally(() => line.remove());
    }

    // Chargement des données impossible : vue dédiée avec « Réessayer », focus sur le titre
    showDataError() {
        const view = new DataError();
        this.appElement.innerHTML = view.render();
        document.title = `${view.title} · N.E.X.U.S.`;
        this.appElement.querySelector('[data-retry]')?.addEventListener('click', () => this.route(), { once: true });
        this.focusTitle();
        announce(view.title);
        this.firstRender = false;
    }

    // Déplace le focus sur le titre de la vue pour les lecteurs d'écran et le clavier
    focusTitle() {
        const heading = this.appElement.querySelector('[data-view-title]') || this.appElement.querySelector('h1');
        if (!heading) return;
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
    }
}
