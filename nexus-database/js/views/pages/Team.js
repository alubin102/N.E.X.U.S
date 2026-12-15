import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import { renderRadar } from '../../components/radar.js';
import { heroImageSrc } from '../../components/heroCard.js';
import { teamStore } from '../../components/teamButton.js';
import { teamStats, parseIds, MIN_MEMBERS, MAX_MEMBERS } from '../../services/teams.js';
import { totalPower } from '../../services/heroStats.js';
import { toast, announce } from '../../components/toast.js';
import SearchBox from '../../components/searchBox.js';
import { translateAlignment } from '../../services/i18n.js';

const esc = Utils.escapeHtml;
const ALIGN_LABELS = { good: 'Héros', bad: 'Vilains', neutral: 'Neutres', unknown: 'Non renseigné' };

class Team {
    constructor({ ids }) {
        this.shared = Boolean(ids);
        this.sharedIds = parseIds(ids);
        this.title = this.shared ? 'Équipe partagée' : 'Mes équipes';
    }

    current() {
        return this.shared ? null : teamStore.active();
    }

    members() {
        const ids = this.shared ? this.sharedIds : (this.current()?.ids || []);
        return ids.map(id => HeroProvider.getHeroById(id)).filter(Boolean);
    }

    render() {
        const members = this.members();
        const team = this.current();
        const stats = teamStats(members);
        const name = this.shared ? 'Équipe partagée' : (team?.name || 'Aucune équipe');
        const missing = MIN_MEMBERS - members.length;
        const status = members.length === 0 ? 'Aucun membre pour l\'instant.'
            : missing > 0 ? `Équipe incomplète : encore ${missing} membre${missing > 1 ? 's' : ''} pour atteindre ${MIN_MEMBERS}.`
            : `${members.length} membres sur ${MAX_MEMBERS} au plus.`;

        return `
            <section class="team-view" aria-labelledby="team-title">
                <header class="versus-header">
                    <h1 id="team-title" data-view-title>${this.shared ? 'Équipe partagée' : 'Créateur d\'équipe'}</h1>
                    ${this.shared ? '<p class="versus-intro">Lien de partage en lecture seule : rien n\'est enregistré sur cet appareil.</p>' : ''}
                </header>

                ${this.shared ? '' : `
                <div class="team-bar">
                    <label for="team-select">Équipe</label>
                    <select id="team-select" class="filter-select">
                        ${teamStore.all().map(t => `<option value="${esc(t.id)}" ${team && t.id === team.id ? 'selected' : ''}>${esc(t.name)} (${t.ids.length})</option>`).join('')}
                    </select>
                    <button type="button" class="btn btn-secondary btn-small" data-team-new>Nouvelle équipe</button>
                    ${team ? `<label for="team-name" class="visually-hidden">Nom de l'équipe</label>
                    <input type="text" id="team-name" class="team-name" maxlength="40" value="${esc(team.name)}">
                    <button type="button" class="btn btn-secondary btn-small" data-team-delete>Supprimer</button>` : ''}
                </div>`}

                <div class="team-layout">
                    <div class="team-main">
                        <h2>${esc(name)}</h2>
                        <p class="team-status" role="status">${esc(status)}</p>
                        <ol class="team-members" aria-label="Membres de l'équipe">
                            ${members.map((h, i) => `
                                <li class="team-member" data-id="${h.id}" ${this.shared ? '' : 'draggable="true"'}>
                                    <img src="${esc(heroImageSrc(h))}" alt="" width="48" height="64" loading="lazy" decoding="async">
                                    <span class="team-member-info">
                                        <a href="#/hero/${h.id}">${esc(h.name)}</a>
                                        <small>${esc(h.publisher)} · ${esc(translateAlignment(h.biography?.alignment))} · ${totalPower(h)}/600</small>
                                    </span>
                                    ${this.shared ? '' : `
                                    <span class="team-member-actions">
                                        <button type="button" class="btn btn-small" data-move="-1" ${i === 0 ? 'disabled' : ''} aria-label="Monter ${esc(h.name)}">↑</button>
                                        <button type="button" class="btn btn-small" data-move="1" ${i === members.length - 1 ? 'disabled' : ''} aria-label="Descendre ${esc(h.name)}">↓</button>
                                        <button type="button" class="btn btn-small" data-remove aria-label="Retirer ${esc(h.name)} de l'équipe">✕</button>
                                    </span>`}
                                </li>`).join('')}
                        </ol>
                        <div class="team-actions">
                            ${this.shared
                                ? '<button type="button" class="btn btn-primary" data-team-save>Enregistrer dans mes équipes</button>'
                                : `<button type="button" class="btn btn-primary" data-team-pick ${members.length >= MAX_MEMBERS || !team ? 'disabled' : ''}>Ajouter un membre</button>`}
                            ${members.length ? '<button type="button" class="btn btn-secondary" data-team-share>Copier le lien de partage</button>' : ''}
                        </div>
                    </div>

                    <div class="team-side">
                        <h2>Profil de l'équipe</h2>
                        ${members.length ? `
                        <figure class="versus-radar">
                            ${renderRadar([
                                { stats: stats.average, color: '#4fd6e6', dash: 'none', marker: 'circle', label: 'Moyenne' },
                                { stats: stats.maximum, color: '#ff9a3c', dash: '8 4', marker: 'diamond', label: 'Maximum' }
                            ], { showValues: false, className: 'radar-versus' })}
                            <figcaption class="radar-legend">
                                <span class="legend-item">● Moyenne (trait plein)</span>
                                <span class="legend-item">◆ Maximum (pointillés)</span>
                            </figcaption>
                        </figure>
                        <p class="team-power">Puissance globale <strong>${stats.power}</strong><span class="stat-max"> / ${MAX_MEMBERS * 600}</span></p>
                        <p>Alignement : ${Object.entries(stats.alignment).filter(([, n]) => n).map(([k, n]) => `${n} ${ALIGN_LABELS[k].toLowerCase()}`).join(', ')}.</p>
                        <p>Univers : ${Object.entries(stats.universe).map(([k, n]) => `${n} ${esc(k)}`).join(', ')}.</p>
                        <table class="versus-table">
                            <caption class="visually-hidden">Statistiques moyennes et maximales de l'équipe</caption>
                            <thead><tr><th scope="col">Statistique</th><th scope="col">Moyenne</th><th scope="col">Maximum</th></tr></thead>
                            <tbody>${Object.keys(stats.average).map(k => `<tr><th scope="row">${esc(k)}</th><td>${stats.average[k]}</td><td>${stats.maximum[k]}</td></tr>`).join('')}</tbody>
                        </table>` : '<p>Ajoutez des membres depuis une carte, une fiche ou le bouton ci-contre.</p>'}
                    </div>
                </div>
            </section>`;
    }

    // Réaffiche la vue sur place et rend le focus à l'élément demandé
    refresh(focusSelector = null) {
        const root = document.getElementById('app');
        root.innerHTML = this.render();
        this.afterRender();
        if (focusSelector) root.querySelector(focusSelector)?.focus();
    }

    afterRender() {
        const root = document.getElementById('app');
        const team = this.current();
        if (!root) return;

        root.querySelector('#team-select')?.addEventListener('change', (e) => { teamStore.setActive(e.target.value); this.refresh('#team-select'); });
        root.querySelector('[data-team-new]')?.addEventListener('click', () => {
            const r = teamStore.create(`Équipe ${teamStore.all().length + 1}`);
            if (!r.ok) { toast(r.reason, { type: 'error' }); return; }
            announce(`${r.team.name} créée.`);
            this.refresh('#team-name');
        });
        root.querySelector('#team-name')?.addEventListener('change', (e) => { teamStore.rename(team.id, e.target.value); this.refresh('#team-name'); });
        root.querySelector('[data-team-delete]')?.addEventListener('click', () => {
            if (!confirm(`Supprimer « ${team.name} » ?`)) return;
            teamStore.remove(team.id);
            announce('Équipe supprimée.');
            this.refresh('[data-team-new]');
        });

        root.querySelectorAll('.team-member').forEach(li => {
            const id = Number(li.dataset.id);
            li.querySelectorAll('[data-move]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const dir = btn.dataset.move;
                    teamStore.moveMember(team.id, id, Number(dir));
                    announce(`${HeroProvider.getHeroById(id).name} déplacé.`);
                    this.refresh();
                    // Le focus suit le membre : même sens si possible, sinon l'autre bouton
                    const row = root.querySelector(`.team-member[data-id="${id}"]`);
                    (row?.querySelector(`[data-move="${dir}"]:not([disabled])`) || row?.querySelector('[data-move]:not([disabled])') || row?.querySelector('[data-remove]'))?.focus();
                });
            });
            li.querySelector('[data-remove]')?.addEventListener('click', () => {
                teamStore.removeMember(team.id, id);
                announce(`${HeroProvider.getHeroById(id).name} retiré de l'équipe.`);
                this.refresh('[data-team-pick]');
            });
            // Glisser-déposer (en plus des boutons)
            li.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', String(id)); li.classList.add('is-dragging'); });
            li.addEventListener('dragend', () => li.classList.remove('is-dragging'));
            li.addEventListener('dragover', (e) => e.preventDefault());
            li.addEventListener('drop', (e) => {
                e.preventDefault();
                const dragged = Number(e.dataTransfer.getData('text/plain'));
                const to = team.ids.indexOf(id);
                if (dragged && dragged !== id && to >= 0) {
                    teamStore.moveMember(team.id, dragged, 0, to);
                    this.refresh();
                }
            });
        });

        root.querySelector('[data-team-pick]')?.addEventListener('click', (e) => {
            const box = SearchBox.instance;
            if (!box) return;
            const opener = e.currentTarget;
            box.pick({
                label: 'Choisissez un membre à ajouter',
                onPick: (picked) => {
                    const r = teamStore.addMember(team.id, picked.id);
                    if (!r.ok) toast(r.reason, { type: 'error' });
                    else announce(`${picked.name} ajouté à l'équipe.`);
                    this.refresh('[data-team-pick]');
                },
                onCancel: () => opener.isConnected && opener.focus()
            });
        });

        root.querySelector('[data-team-save]')?.addEventListener('click', () => {
            const r = teamStore.create('Équipe partagée', this.sharedIds);
            if (!r.ok) { toast(r.reason, { type: 'error' }); return; }
            toast('Équipe enregistrée dans vos équipes.');
            location.hash = '#/team';
        });
        root.querySelector('[data-team-share]')?.addEventListener('click', async () => {
            const ids = this.members().map(h => h.id).join(',');
            const url = `${location.origin}/#/team?ids=${ids}`;
            try { await navigator.clipboard.writeText(url); toast(`Lien copié : ${url}`); }
            catch { toast(`Lien de l'équipe : ${url}`, { duration: 6000 }); }
        });
        announce(this.shared ? 'Équipe partagée affichée.' : `${team?.name || 'Aucune équipe'} : ${this.members().length} membres.`);
    }

    static skeleton() {
        return '<section class="team-view"><header class="versus-header"><h1 data-view-title>Créateur d\'équipe</h1></header></section>';
    }
}

export default Team;
