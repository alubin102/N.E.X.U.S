import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import CONFIG from '../../config.js';
import imageLoader from '../../services/ImageLoader.js';
import Router from '../../router.js';
import { renderHeroCard, renderSkeletonCard } from '../../components/heroCard.js';
import { announce } from '../../components/toast.js';
import { alignmentKey } from '../../services/i18n.js';
import { SORTS } from '../../services/heroStats.js';
import { UNIVERSES, universeKey, inUniverse, storedUniverse, rememberUniverse } from '../../services/universe.js';
import { playUniverseIntro } from '../../components/universeIntro.js';
import { mountStorm } from '../../components/storm.js';
import { revealOnScroll } from '../../components/reveal.js';
import { isMotionFull } from '../../services/prefs.js';
import { parseAdvanced, applyAdvanced, isPowerFiltered, distinctValues, THREAT_OPTIONS, POWER_MAX } from '../../services/catalogFilters.js';
import { groupTokens, teamToken } from '../../services/linker.js';
import { spinRoulette } from '../../components/roulette.js';

const esc = Utils.escapeHtml;

// Au-delà, les cartes ne glissent plus au filtrage (coût des transitions)
const MORPH_LIMIT = 48;

const ALIGNMENT_OPTIONS = { good: 'Héros', bad: 'Vilains', neutral: 'Neutres' };
const GENDER_OPTIONS = { male: 'Hommes', female: 'Femmes', unknown: 'Non renseigné' };

function genderKey(hero) {
    const g = String(hero.appearance?.gender || '').toLowerCase();
    return g === 'male' || g === 'female' ? g : 'unknown';
}

// Liste des héros : filtres combinables (éditeur, alignement, genre), tri, pagination
// de 24 avec « Charger plus ». Tout l'état vit dans l'URL ; sert aussi à #/search?q=...
class HeroesList {
    constructor(params = {}) {
        this.pageSize = CONFIG.ui.pageSize;
        this.query = (params.query || '').trim();
        this.isSearch = this.query.length > 0;
        // Univers : adresse d'abord, sinon dernier choix retenu (liste seulement, pas la recherche)
        const fromUrl = params.universe === 'all' ? '' : universeKey(params.universe || params.publisher);
        this.universe = params.universe || params.publisher ? fromUrl : (this.isSearch ? '' : storedUniverse());
        this.filters = {
            alignment: ALIGNMENT_OPTIONS[params.alignment] ? params.alignment : '',
            gender: GENDER_OPTIONS[params.gender] ? params.gender : ''
        };
        const all = HeroProvider.getAllHeroes();
        this.publisherList = distinctValues(all, h => h.publisher);
        this.raceList = distinctValues(all, h => h.appearance?.race);
        this.adv = parseAdvanced(params, { publishers: this.publisherList, races: this.raceList });
        const defaultSort = this.isSearch ? 'relevance' : 'name';
        const validSort = SORTS[params.sort] || (params.sort === 'relevance' && this.isSearch);
        this.sort = validSort ? params.sort : defaultSort;
        this.page = Math.max(1, parseInt(params.page, 10) || 1);
        this.from = Math.max(1, Math.min(this.page, parseInt(params.from, 10) || this.page));

        this.results = this.computeResults();
        this.totalPages = Math.max(1, Math.ceil(this.results.length / this.pageSize));
        if (this.page > this.totalPages) this.page = this.totalPages;
        if (this.from > this.page) this.from = this.page;

        this.title = this.isSearch ? `Recherche « ${this.query} »` : 'Super-Héros';
    }

    static skeleton(params = {}) {
        return `
            <section class="heroes-section">
                <div class="section-header">
                    <h1 data-view-title>${params.query ? 'Recherche' : 'Super-Héros'}</h1>
                </div>
                <p class="heroes-count">Chargement des dossiers...</p>
                <div class="heroes-grid">${Array.from({ length: 8 }, renderSkeletonCard).join('')}</div>
            </section>`;
    }

    computeResults() {
        let heroes = this.isSearch ? HeroProvider.searchHeroes(this.query) : [...HeroProvider.getAllHeroes()];
        const { alignment, gender } = this.filters;
        if (alignment) heroes = heroes.filter(h => alignmentKey(h.biography?.alignment) === alignment);
        if (gender) heroes = heroes.filter(h => genderKey(h) === gender);
        heroes = applyAdvanced(heroes, this.adv, { teamTokens: groupTokens, teamToken });
        // Compteurs des boutons d'univers : calculés avant le filtre d'univers
        this.universeCounts = Object.fromEntries(
            Object.keys(UNIVERSES).map(key => [key, heroes.filter(h => inUniverse(h, key)).length]));
        this.universeCounts[''] = heroes.length;
        if (this.universe) heroes = heroes.filter(h => inUniverse(h, this.universe));
        if (this.sort !== 'relevance') heroes.sort(SORTS[this.sort].compare);
        return heroes;
    }

    buildUrl(overrides = {}) {
        const state = {
            q: this.isSearch ? this.query : '',
            universe: this.universe,
            ...this.filters,
            ...this.adv,
            sort: this.sort,
            page: this.page,
            from: this.from,
            ...overrides
        };
        const defaultSort = this.isSearch ? 'relevance' : 'name';
        const params = new URLSearchParams();
        if (state.q) params.set('q', state.q);
        // « Tous » explicite quand un univers est retenu, sinon il serait réappliqué
        if (state.universe) params.set('universe', state.universe);
        else if (!this.isSearch && storedUniverse()) params.set('universe', 'all');
        ['alignment', 'gender', 'editor', 'threat', 'race', 'team'].forEach(key => {
            if (state[key]) params.set(key, state[key]);
        });
        if (state.min > 0) params.set('min', state.min);
        if (state.max < POWER_MAX) params.set('max', state.max);
        if (state.sort && state.sort !== defaultSort) params.set('sort', state.sort);
        if (state.page > 1) params.set('page', state.page);
        if (state.from && state.from !== state.page) params.set('from', state.from);
        const qs = params.toString();
        return `#/${this.isSearch ? 'search' : 'heroes'}${qs ? `?${qs}` : ''}`;
    }

    hasFilters() {
        return Object.values(this.filters).some(Boolean)
            || Boolean(this.adv.editor || this.adv.threat || this.adv.race || this.adv.team)
            || isPowerFiltered(this.adv);
    }

    resetUrl() {
        return this.buildUrl({ alignment: '', gender: '', editor: '', threat: '', race: '', team: '', min: 0, max: POWER_MAX, page: 1, from: 1 });
    }

    renderSelect(id, label, current, options, allLabel) {
        return `
            <div class="filter-field">
                <label for="${id}">${label}</label>
                <select id="${id}" class="filter-select" data-filter="${id.replace('filter-', '')}">
                    ${allLabel ? `<option value="">${allLabel}</option>` : ''}
                    ${Object.entries(options).map(([value, text]) => `
                        <option value="${esc(value)}" ${current === value ? 'selected' : ''}>${esc(text)}</option>`).join('')}
                </select>
            </div>`;
    }

    renderUniverses() {
        const options = [['', 'Tous'], ...Object.entries(UNIVERSES).map(([key, u]) => [key, u.label])];
        return `
            <nav class="universe-switch" aria-label="Univers">
                ${options.map(([key, label]) => `
                    <a href="${esc(this.buildUrl({ universe: key, page: 1, from: 1 }))}"
                       class="universe-chip universe-${key || 'all'}" data-universe="${key}"
                       ${this.universe === key ? 'aria-current="true"' : ''}>
                        ${esc(label)} <span class="universe-count">${this.universeCounts[key] ?? 0}</span>
                    </a>`).join('')}
            </nav>`;
    }

    renderFilters() {
        const sorts = {
            ...(this.isSearch ? { relevance: 'Pertinence' } : {}),
            ...Object.fromEntries(Object.entries(SORTS).map(([key, def]) => [key, def.label]))
        };
        const active = [
            ['alignment', 'Alignement', ALIGNMENT_OPTIONS[this.filters.alignment]],
            ['gender', 'Genre', GENDER_OPTIONS[this.filters.gender]],
            ['editor', 'Éditeur', this.adv.editor],
            ['threat', 'Menace', THREAT_OPTIONS[this.adv.threat]],
            ['race', 'Espèce', this.adv.race],
            ['team', 'Équipe', this.adv.team]
        ].filter(([, , value]) => value);
        const chips = active.map(([key, label, value]) =>
            `<li><a class="filter-chip" href="${esc(this.buildUrl({ [key]: '', page: 1, from: 1 }))}">${esc(label)} : ${esc(value)}<span aria-hidden="true"> ✕</span><span class="visually-hidden"> (retirer le filtre)</span></a></li>`);
        if (isPowerFiltered(this.adv)) {
            chips.push(`<li><a class="filter-chip" href="${esc(this.buildUrl({ min: 0, max: POWER_MAX, page: 1, from: 1 }))}">Puissance : ${this.adv.min}–${this.adv.max}<span aria-hidden="true"> ✕</span><span class="visually-hidden"> (retirer le filtre)</span></a></li>`);
        }
        if (chips.length > 1) {
            chips.push(`<li><a class="filter-chip filter-clear" href="${esc(this.resetUrl())}">Tout effacer</a></li>`);
        }
        return `
            <div class="filters-bar">
                <button type="button" class="btn filters-open" aria-haspopup="dialog">Filtres et tri${chips.length ? ` <span class="filters-badge">${chips.length}</span>` : ''}</button>
                ${chips.length ? `<ul class="filter-chips" aria-label="Filtres actifs">${chips.join('')}</ul>` : ''}
                <button type="button" class="btn btn-small random-hero" data-random>Héros aléatoire</button>
            </div>
            <dialog class="filters-sheet" aria-label="Filtres et tri">
            <form class="filters" aria-label="Filtres et tri">
                ${this.renderSelect('filter-alignment', 'Alignement', this.filters.alignment, ALIGNMENT_OPTIONS, 'Tous')}
                ${this.renderSelect('filter-gender', 'Genre', this.filters.gender, GENDER_OPTIONS, 'Tous')}
                ${this.renderSelect('filter-sort', 'Trier par', this.sort, sorts, '')}
 <details class="filters-advanced"${this.advancedOpen() ? ' open' : ''}>
                    <summary>Filtres avancés</summary>
                    <div class="filters-advanced-grid">
                        ${this.renderSelect('filter-editor', 'Éditeur', this.adv.editor, Object.fromEntries(this.publisherList.map(p => [p, p])), 'Tous')}
                        ${this.renderSelect('filter-threat', 'Menace', this.adv.threat, THREAT_OPTIONS, 'Toutes')}
                        ${this.renderSelect('filter-race', 'Espèce', this.adv.race, Object.fromEntries(this.raceList.map(r => [r, r])), 'Toutes')}
                        <div class="filter-field filter-range">
                            <span id="power-label">Puissance totale : <output id="power-output">${this.adv.min} à ${this.adv.max}</output> sur ${POWER_MAX}</span>
                            <div class="range-pair" role="group" aria-labelledby="power-label">
                                <label class="visually-hidden" for="filter-min">Puissance minimale</label>
                                <input type="range" id="filter-min" data-filter="min" min="0" max="${POWER_MAX}" step="10" value="${this.adv.min}">
                                <label class="visually-hidden" for="filter-max">Puissance maximale</label>
                                <input type="range" id="filter-max" data-filter="max" min="0" max="${POWER_MAX}" step="10" value="${this.adv.max}">
                            </div>
                        </div>
                    </div>
                </details>
                <div class="density-switch" role="group" aria-label="Affichage des cartes">
                    <button type="button" class="density-btn" data-density="grid" aria-pressed="true" title="Grandes cartes">▦<span class="visually-hidden"> Grille</span></button>
                    <button type="button" class="density-btn" data-density="compact" aria-pressed="false" title="Cartes compactes">▤<span class="visually-hidden"> Compact</span></button>
                </div>
                ${this.hasFilters() ? `<a class="filters-reset" href="${esc(this.resetUrl())}">Réinitialiser</a>` : ''}
                <button type="button" class="btn btn-primary filters-close">Fermer</button>
            </form>
            </dialog>`;
    }

    advancedOpen() {
        return Boolean(this.adv.editor || this.adv.threat || this.adv.race) || isPowerFiltered(this.adv);
    }

    countText() {
        return Utils.plural(this.results.length, 'dossier trouvé', 'dossiers trouvés');
    }

    rangeText() {
        if (this.results.length === 0) return '';
        const start = (this.from - 1) * this.pageSize + 1;
        const end = Math.min(this.page * this.pageSize, this.results.length);
        return `· ${start}–${end} affichés`;
    }

    renderCards(fromPage, toPage) {
        return this.results
            .slice((fromPage - 1) * this.pageSize, toPage * this.pageSize)
            .map(hero => renderHeroCard(hero))
            .join('');
    }

    // Marvel ou DC choisi : la page prend les couleurs et le décor de l'éditeur
    themedUniverse() {
        return this.universe === 'marvel' || this.universe === 'dc' ? this.universe : '';
    }

    themeClass() {
        const key = this.themedUniverse();
        return key ? ` universe-theme theme-${key}` : '';
    }

    renderHeader(heading) {
        const key = this.themedUniverse();
        if (!key) {
            return `
                <div class="section-header">
                    <h1 data-view-title>${heading}</h1>
                </div>`;
        }
        return `
            <div class="universe-banner">
                <img src="/logos/${key}.svg" alt="" class="banner-logo">
                <h1 data-view-title>${heading} <span class="visually-hidden">${UNIVERSES[key].label}</span></h1>
            </div>`;
    }

    async render() {
        const heading = this.isSearch ? `Résultats pour « ${esc(this.query)} »` : 'Super-Héros';

        let body;
        if (this.results.length === 0) {
            body = `
                <div class="message info empty-state">
                    <p class="empty-title">${this.isSearch
                        ? `AUCUN DOSSIER NE CORRESPOND À « ${esc(this.query)} ».`
                        : 'AUCUN DOSSIER DANS CETTE CATÉGORIE.'}</p>
                    <p>${this.hasFilters()
                        ? 'Élargissez les filtres ou relancez une recherche.'
                        : 'Vérifiez l\'orthographe : la recherche porte sur le nom, l\'alias et le nom complet.'}</p>
                    ${this.hasFilters() ? `<p><a class="link" href="${esc(this.resetUrl())}">Retirer les filtres</a></p>` : ''}
                    ${this.isSearch ? '<p><a class="link" href="#/heroes?universe=all">Effacer la recherche et parcourir tout le catalogue</a></p>' : ''}
                </div>`;
        } else {
            body = `
                <div class="heroes-grid" id="heroes-grid">${this.renderCards(this.from, this.page)}</div>
                <div class="list-footer">${this.renderLoadMore()}${this.renderPagination()}</div>`;
        }

        return `
            <section class="heroes-section${this.themeClass()}">
                ${this.renderHeader(heading)}
                ${this.renderUniverses()}
                ${this.renderFilters()}
                <p class="heroes-count"><span class="count-total">${this.countText()}</span> <span class="count-range">${this.rangeText()}</span></p>
                ${body}
            </section>`;
    }

    renderLoadMore() {
        if (this.page >= this.totalPages) return '';
        const remaining = this.results.length - this.page * this.pageSize;
        return `<button type="button" class="btn btn-primary load-more">Charger plus <span class="load-more-count">(${Math.min(this.pageSize, remaining)} sur ${remaining} restants)</span></button>`;
    }

    // Une seule pagination (« Charger plus ») ; arrivé en milieu de liste, un lien rend les pages précédentes
    renderPagination() {
        if (this.from <= 1) return '';
        return `<a class="btn-page" href="${esc(this.buildUrl({ page: this.page, from: this.from - 1 }))}" rel="prev">‹ Charger les dossiers précédents</a>`;
    }

    afterRender() {
        const appElement = document.getElementById('app');
        if (!appElement) return;
        this.root = appElement;

        appElement.querySelectorAll('.filters select').forEach(select => {
            select.addEventListener('change', () => {
                const key = select.dataset.filter;
                window.location.hash = this.buildUrl({ [key]: select.value, page: 1, from: 1 });
            });
        });
        appElement.querySelectorAll('.filters input[type="range"]').forEach(input => {
            const output = appElement.querySelector('#power-output');
            input.addEventListener('input', () => {
                const lo = Math.min(Number(appElement.querySelector('#filter-min').value), Number(appElement.querySelector('#filter-max').value));
                const hi = Math.max(Number(appElement.querySelector('#filter-min').value), Number(appElement.querySelector('#filter-max').value));
                if (output) output.textContent = `${lo} à ${hi}`;
            });
            input.addEventListener('change', () => {
                const a = Number(appElement.querySelector('#filter-min').value);
                const b = Number(appElement.querySelector('#filter-max').value);
                window.location.hash = this.buildUrl({ min: Math.min(a, b), max: Math.max(a, b), page: 1, from: 1 });
            });
        });
        appElement.querySelector('[data-random]')?.addEventListener('click', (e) => {
            if (!this.results.length) { announce('Aucun héros à tirer avec ces filtres.'); return; }
            spinRoulette(this.results, e.currentTarget);
        });
        appElement.querySelector('.filters')?.addEventListener('submit', e => e.preventDefault());
        this.bindFilterSheet(appElement);
        appElement.querySelectorAll('.universe-chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                rememberUniverse(chip.dataset.universe);
                if (!chip.hasAttribute('aria-current')) playUniverseIntro(chip.dataset.universe, e);
            });
        });

        this.bindLoadMore();
        this.bindDensity(appElement);
        // Depuis une liste (filtre, tri), les cartes visibles glissent : pas de cascade par-dessus
        const fromList = Boolean(HeroesList.lastWasList);
        HeroesList.lastWasList = true;
        this.reveals = [revealOnScroll(appElement.querySelectorAll('#heroes-grid .hero-card'), { skipVisible: fromList })];
        this.nameCards(appElement);
        if (this.themedUniverse() === 'dc') {
            this.stopStorm = mountStorm(appElement.querySelector('.universe-banner'));
        }
        imageLoader.observeAll(appElement);
        announce(this.countText());
    }

    // Filtres : en ligne sur grand écran, feuille modale (focus piégé, Échap, focus rendu) sous 768 px
    bindFilterSheet(root) {
        const sheet = root.querySelector('.filters-sheet');
        const opener = root.querySelector('.filters-open');
        if (!sheet) return;
        const query = matchMedia('(max-width: 767px)');
        const sync = () => {
            if (query.matches && sheet.open) sheet.close();
            if (!query.matches && !sheet.open) sheet.show();
        };
        sync();
        query.addEventListener('change', sync);
        this.stopSheet = () => query.removeEventListener('change', sync);
        opener?.addEventListener('click', () => { if (query.matches) sheet.showModal(); });
        root.querySelector('.filters-close')?.addEventListener('click', () => sheet.close());
        sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
    }

    // Grille ou cartes compactes : choix retenu d'une visite à l'autre
    bindDensity(root) {
        const html = document.documentElement;
        let stored = 'grid';
        try { stored = localStorage.getItem('nexus.density') === 'compact' ? 'compact' : 'grid'; } catch { /* stockage interdit */ }
        const apply = (value) => {
            html.dataset.density = value;
            root.querySelectorAll('.density-btn').forEach(btn =>
                btn.setAttribute('aria-pressed', String(btn.dataset.density === value)));
        };
        apply(stored);
        root.querySelectorAll('.density-btn').forEach(btn => btn.addEventListener('click', () => {
            apply(btn.dataset.density);
            try { localStorage.setItem('nexus.density', btn.dataset.density); } catch { /* stockage interdit */ }
        }));
    }

    // Un nom de transition par carte : au filtrage, chacune glisse vers sa nouvelle place
    nameCards(root) {
        if (!isMotionFull()) return;
        [...root.querySelectorAll('#heroes-grid .hero-card')].slice(0, MORPH_LIMIT).forEach(card => {
            card.style.viewTransitionName = `card-${card.dataset.heroId}`;
        });
    }

    destroy() {
        this.stopSheet?.();
        this.stopStorm?.();
        this.reveals?.forEach(stop => stop());
    }

    bindLoadMore() {
        this.root.querySelector('.load-more')?.addEventListener('click', () => this.loadMore());
    }

    // Ajoute la page suivante sous les cartes déjà affichées, sans quitter la page
    loadMore() {
        if (this.page >= this.totalPages) return;
        const grid = this.root.querySelector('#heroes-grid');
        const before = grid.children.length;

        this.page += 1;
        const template = document.createElement('template');
        template.innerHTML = this.renderCards(this.page, this.page);
        const added = template.content.querySelectorAll('.hero-card').length;
        const fresh = [...template.content.querySelectorAll('.hero-card')];
        grid.appendChild(template.content);
        this.reveals.push(revealOnScroll(fresh));
        this.nameCards(this.root);
        imageLoader.observeAll(grid);

        // L'URL garde la plage affichée : un retour arrière la reconstruit à l'identique
        Router.active?.replaceSilently(this.buildUrl());

        this.root.querySelector('.list-footer').innerHTML = this.renderLoadMore() + this.renderPagination();
        this.root.querySelector('.count-range').textContent = this.rangeText();
        this.bindLoadMore();

        // Le focus clavier passe à la première carte ajoutée
        grid.children[before]?.querySelector('.card-link')?.focus();
        announce(`${added} dossiers ajoutés ${this.rangeText()}.`);
    }
}

export default HeroesList;
