import CONFIG from '../config.js';

// Derniers dossiers consultés (identifiants, du plus récent au plus ancien)

export function getHistory() {
    try {
        const ids = JSON.parse(localStorage.getItem(CONFIG.storage.history) || '[]');
        return Array.isArray(ids) ? ids.filter(Number.isInteger) : [];
    } catch {
        return [];
    }
}

export function recordVisit(id) {
    const ids = [id, ...getHistory().filter(other => other !== id)].slice(0, CONFIG.ui.historySize);
    try {
        localStorage.setItem(CONFIG.storage.history, JSON.stringify(ids));
    } catch {
        // stockage indisponible : l'historique n'est simplement pas conservé
    }
    return ids;
}

export function clearHistory() {
    try {
        localStorage.removeItem(CONFIG.storage.history);
    } catch {
        // rien à faire
    }
}
