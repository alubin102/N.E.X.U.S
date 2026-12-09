import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import CONFIG from '../../config.js';
import imageLoader from '../../services/ImageLoader.js';
import { renderHeroCard } from '../../components/heroCard.js';
import { announce } from '../../components/toast.js';

const esc = Utils.escapeHtml;

// Liste paginée des héros ; sert aussi aux résultats de recherche (#/search?q=...)
class HeroesList {
    constructor({ page = 1, publisher = null, query = '' } = {}) {
        this.page = parseInt(page, 10) || 1;
        this.pageSize = CONFIG.ui.pageSize;
        this.currentPublisher = publisher || null;
        this.query = (query || '').trim();
        this.isSearch = this.query.length > 0;

        let heroes = this.isSearch ? HeroProvider.searchHeroes(this.query) : HeroProvider.getAllHeroes();
        if (this.currentPublisher) {
            heroes = heroes.filter(hero => hero.publisher === this.currentPublisher);
        }
        this.filteredHeroes = heroes;
        this.title = this.isSearch ? `Recherche « ${this.query} »` : 'Super-Héros';
    }

    buildUrl({ page = this.page, publisher = this.currentPublisher } = {}) {
        const params = new URLSearchParams();
        if (this.isSearch) params.set('q', this.query);
        if (publisher) params.set('publisher', publisher);
        if (this.isSearch) {
            if (page > 1) params.set('page', page);
            return `#/search?${params}`;
        }
        const qs = params.toString();
        return `#/heroes/${page}${qs ? `?${qs}` : ''}`;
    }

    renderFilters() {
        const publishers = HeroProvider.getPublishers().sort((a, b) => a.localeCompare(b, 'fr'));
        return `
            <div class="filters">
                <label class="visually-hidden" for="publisher-filter">Éditeur</label>
                <select id="publisher-filter" class="filter-select">
                    <option value="">Tous les éditeurs</option>
                    ${publishers.map(pub => `
                        <option value="${esc(pub)}" ${this.currentPublisher === pub ? 'selected' : ''}>${esc(pub)}</option>
                    `).join('')}
                </select>
            </div>`;
    }

    countText() {
        const n = this.filteredHeroes.length;
        return `${Utils.plural(n, 'dossier trouvé', 'dossiers trouvés')}`;
    }

    async render() {
        const totalPages = Math.max(1, Math.ceil(this.filteredHeroes.length / this.pageSize));
        if (this.page > totalPages) this.page = totalPages;

        const pagination = Utils.paginate(this.filteredHeroes, this.page, this.pageSize);
        const heading = this.isSearch
            ? `Résultats pour « ${esc(this.query)} »`
            : 'Super-Héros';

        let body;
        if (this.filteredHeroes.length === 0) {
            body = `
                <div class="message info">
                    ${this.isSearch
                        ? `AUCUN DOSSIER NE CORRESPOND À « ${esc(this.query)} ». Vérifiez l'orthographe ou élargissez les filtres.`
                        : 'AUCUN DOSSIER DANS CETTE CATÉGORIE. Changez de filtre.'}
                </div>`;
        } else {
            body = `
                <div class="heroes-grid">
                    ${pagination.items.map(hero => renderHeroCard(hero)).join('')}
                </div>
                ${this.renderPagination(totalPages)}`;
        }

        return `
            <section class="heroes-section">
                <div class="section-header">
                    <h1 data-view-title>${heading}</h1>
                    ${this.renderFilters()}
                </div>
                <p class="heroes-count">${this.countText()}</p>
                ${body}
            </section>`;
    }

    renderPagination(totalPages) {
        if (totalPages <= 1) return '';
        return `
            <nav class="pagination" aria-label="Pagination">
                ${this.page > 1 ? `
                    <a href="${this.buildUrl({ page: 1 })}" class="btn-page">« Première</a>
                    <a href="${this.buildUrl({ page: this.page - 1 })}" class="btn-page" rel="prev">‹ Précédent</a>
                ` : ''}
                <span class="page-info" aria-current="page">Page ${this.page} / ${totalPages}</span>
                ${this.page < totalPages ? `
                    <a href="${this.buildUrl({ page: this.page + 1 })}" class="btn-page" rel="next">Suivant ›</a>
                    <a href="${this.buildUrl({ page: totalPages })}" class="btn-page">Dernière »</a>
                ` : ''}
            </nav>`;
    }

    afterRender() {
        const appElement = document.getElementById('app');
        if (!appElement) return;

        appElement.querySelector('#publisher-filter')?.addEventListener('change', (e) => {
            window.location.hash = this.buildUrl({ page: 1, publisher: e.target.value || null });
        });

        imageLoader.observeAll(appElement);
        announce(this.countText());
    }
}

export default HeroesList;
