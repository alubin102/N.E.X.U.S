import HeroProvider from '../services/HeroProvider.js';
import { addConsoleSection } from './operatorConsole.js';
import { toast, announce } from './toast.js';
import Utils from '../services/Utils.js';

// Section « Données » de la console : sauvegarde et restauration des favoris
// et des avis dans un fichier JSON.

function download(data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nexus-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function setupDataTransfer() {
    addConsoleSection((host) => {
        const section = document.createElement('fieldset');
        section.className = 'console-group console-data';
        const favCount = HeroProvider.getFavoriteCount();
        const ratingCount = HeroProvider.getAllHeroes().reduce((n, h) => n + (h.ratings?.length || 0), 0);
        section.innerHTML = `
            <legend>Données</legend>
            <p class="console-hint">${Utils.plural(favCount, 'favori')} et ${Utils.plural(ratingCount, 'avis', 'avis')} enregistrés sur cet appareil.</p>
            <div class="console-data-actions">
                <button type="button" class="btn btn-secondary btn-small" data-export>Exporter (JSON)</button>
                <label class="btn btn-secondary btn-small console-import">
                    Importer…
                    <input type="file" accept="application/json,.json" class="visually-hidden" data-import>
                </label>
            </div>
            <p class="console-status" role="status"></p>`;
        host.appendChild(section);

        const status = section.querySelector('.console-status');

        section.querySelector('[data-export]').addEventListener('click', () => {
            const data = HeroProvider.exportData();
            download(data);
            status.textContent = `Export : ${Utils.plural(data.favorites.length, 'favori')}, ${Utils.plural(data.ratings.length, 'héros noté', 'héros notés')}.`;
        });

        section.querySelector('[data-import]').addEventListener('change', async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            try {
                if (file.size > 2_000_000) throw new Error('Fichier trop volumineux.');
                const data = JSON.parse(await file.text());
                const result = HeroProvider.importData(data);
                const message = `Import terminé : ${Utils.plural(result.favorites, 'favori ajouté', 'favoris ajoutés')}, ${Utils.plural(result.ratings, 'avis ajouté', 'avis ajoutés')}.`;
                status.textContent = message;
                toast(message);
                window.dispatchEvent(new CustomEvent('nexus:data-imported', { detail: result }));
            } catch (error) {
                const message = error instanceof SyntaxError ? 'Import impossible : JSON invalide.' : `Import impossible : ${error.message}`;
                status.textContent = message;
                announce(message);
            }
        });
    });
}
