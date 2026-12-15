import HeroProvider from '../services/HeroProvider.js';
import Utils from '../services/Utils.js';
import { createTeamStore, MAX_MEMBERS } from '../services/teams.js';
import { toast, announce } from './toast.js';
import { isFull, animate } from '../services/motion.js';

export const teamStore = createTeamStore();

export function renderTeamButton(hero, { small = false } = {}) {
    return `<button type="button" class="btn btn-secondary ${small ? 'btn-small' : ''}" data-team-add="${hero.id}">
        <span aria-hidden="true">＋</span> <span class="team-add-text">${small ? 'Équipe' : "Ajouter à l'équipe"}</span><span class="visually-hidden"> : ${Utils.escapeHtml(hero.name)}</span>
    </button>`;
}

// Le portrait file vers l'entrée « Équipe » du menu (clone fixe animé puis retiré)
function fly(button) {
    if (!isFull()) return;
    const nav = document.querySelector('a[data-section="team"]');
    const img = button.closest('.hero-card, .dossier-photo, .dossier')?.querySelector('img');
    const from = button.getBoundingClientRect();
    const to = nav?.getBoundingClientRect();
    if (!to || !to.width || !from.width) return;
    const clone = document.createElement('span');
    clone.setAttribute('aria-hidden', 'true');
    Object.assign(clone.style, {
        position: 'fixed', left: `${from.left + from.width / 2 - 18}px`, top: `${from.top}px`, width: '36px', height: '48px',
        zIndex: 200, pointerEvents: 'none', background: img?.currentSrc ? `center / cover url("${img.currentSrc.replace(/"/g, '%22')}")` : 'var(--accent)',
        border: '2px solid var(--accent)'
    });
    document.body.appendChild(clone);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - from.top;
    const run = animate(clone, [
        { transform: 'translate(0,0) scale(1.4)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.2 - 60}px) scale(1)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.2)`, opacity: 0.4 }
    ], { duration: 500, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', fill: 'forwards' });
    run.finished.finally(() => {
        clone.remove();
        nav.classList.remove('fav-bump');
        void nav.offsetWidth;
        nav.classList.add('fav-bump');
    });
}

export function setupTeamButtons() {
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-team-add]');
        if (!btn) return;
        e.preventDefault();
        const hero = HeroProvider.getHeroById(btn.dataset.teamAdd);
        if (!hero) return;
        let team = teamStore.active();
        if (!team) team = teamStore.create('Équipe 1').team;
        const result = teamStore.addMember(team.id, hero.id);
        if (!result.ok) {
            toast(`${result.reason} (${team.name})`, { type: 'error' });
            announce(result.reason);
            return;
        }
        const count = result.team.ids.length;
        announce(`${hero.name} ajouté à ${team.name} : ${count} sur ${MAX_MEMBERS} membres.`);
        toast(`${hero.name} rejoint ${team.name} (${count}/${MAX_MEMBERS})`);
        fly(btn);
    });
}

// Sauvegarde et restauration : les équipes voyagent dans le JSON d'export existant
HeroProvider.teamsExport = () => teamStore.exportTeams();
HeroProvider.teamsImport = (list) => teamStore.importTeams(list);
