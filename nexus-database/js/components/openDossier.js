// Ouverture d'un dossier depuis une carte : la carte « charge » le dossier
// (scan Marvel, éclair DC), puis son portrait glisse vers la fiche
// (transition d'élément partagé, nom `hero-photo`, voir HeroDetail et le CSS).
import { isMotionFull } from '../services/prefs.js';

const HOLDERS = '.hero-card:not(.skeleton-card), .recent-tile, .daily-hero, .related-card';
const LOADING_MS = 360;

let busy = false;

export function setupDossierOpening() {
    document.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (busy || !isMotionFull()) return;
        const link = e.target.closest?.('a[href^="#/hero/"]');
        if (!link) return;
        const holder = link.closest(HOLDERS) || (link.querySelector('img') ? link : null);
        const photo = holder?.querySelector('img');
        if (!photo) return;

        e.preventDefault();
        busy = true;
        const startHash = window.location.hash;
        const target = link.getAttribute('href');
        const root = document.documentElement;
        const theme = holder.classList.contains('theme-dc') ? 'dc' : holder.classList.contains('theme-marvel') ? 'marvel' : 'neutral';

        holder.classList.add('is-opening', `opening-${theme}`);
        root.classList.add('is-opening-dossier');
        photo.style.viewTransitionName = 'hero-photo';
        holder.setAttribute('aria-busy', 'true');

        const cleanup = () => {
            busy = false;
            holder.classList.remove('is-opening', `opening-${theme}`);
            holder.removeAttribute('aria-busy');
            root.classList.remove('is-opening-dossier');
            photo.style.removeProperty('view-transition-name');
        };

        setTimeout(() => {
            // L'utilisateur est parti ailleurs entre-temps (retour arrière, autre lien)
            if (window.location.hash === startHash) window.location.hash = target;
            // Le nom de transition doit rester posé jusqu'à la capture de l'ancien état
            setTimeout(cleanup, 700);
        }, LOADING_MS);
    });
}
