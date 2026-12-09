// Toasts du terminal + région aria-live partagée pour les annonces aux lecteurs d'écran
let toastRegion = null;
let liveRegion = null;

function ensureRegions() {
    if (!toastRegion) {
        toastRegion = document.getElementById('toast-region');
    }
    if (!liveRegion) {
        liveRegion = document.getElementById('live-region');
    }
}

// Annonce polie (compteurs de résultats, état des actions)
export function announce(message) {
    ensureRegions();
    if (!liveRegion) return;
    liveRegion.textContent = '';
    // Laisse le temps au lecteur d'écran de voir le changement
    requestAnimationFrame(() => {
        liveRegion.textContent = message;
    });
}

export function toast(message, { type = 'ok', duration = 3200 } = {}) {
    ensureRegions();
    if (!toastRegion) return;

    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = message;
    toastRegion.appendChild(el);

    setTimeout(() => {
        el.classList.add('toast-out');
        el.addEventListener('animationend', () => el.remove(), { once: true });
        // Sans animation (mouvement réduit), on retire tout de suite
        setTimeout(() => el.remove(), 400);
    }, duration);
}
