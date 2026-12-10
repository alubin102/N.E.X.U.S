import { getPrefs, setPref, resetPrefs, onPrefsChange } from '../services/prefs.js';
import { play } from '../services/sound.js';
import { announce } from './toast.js';

// Console opérateur : préférences d'affichage dans une boîte de dialogue native
// (<dialog> modale : focus piégé, Échap pour fermer, retour du focus au bouton).

const PHOSPHORS = [
    { value: 'green', label: 'Vert' },
    { value: 'amber', label: 'Ambre' },
    { value: 'cyan', label: 'Cyan' },
    { value: 'red', label: 'Rouge' }
];

const MOTIONS = [
    { value: 'auto', label: 'Automatique (réglage du système)' },
    { value: 'full', label: 'Complètes' },
    { value: 'reduced', label: 'Réduites' },
    { value: 'none', label: 'Aucune' }
];

const extensions = [];

// Sections ajoutées par d'autres modules (export / import des données…)
export function addConsoleSection(render) {
    extensions.push(render);
}

function radios(name, options, current) {
    return options.map(opt => `
        <label class="console-choice${name === 'phosphor' ? ` swatch-${opt.value}` : ''}">
            <input type="radio" name="${name}" value="${opt.value}" ${opt.value === current ? 'checked' : ''}>
            <span>${opt.label}</span>
        </label>`).join('');
}

function render(dialog) {
    const prefs = getPrefs();
    dialog.innerHTML = `
        <form method="dialog" class="console-form">
            <header class="console-header">
                <h2 id="console-title">Console opérateur</h2>
                <button type="submit" class="console-close" value="close" aria-label="Fermer la console">✕</button>
            </header>

            <fieldset class="console-group">
                <legend>Phosphore</legend>
                <div class="console-choices">${radios('phosphor', PHOSPHORS, prefs.phosphor)}</div>
            </fieldset>

            <div class="console-group">
                <label for="console-scanlines">Intensité des lignes de balayage</label>
                <input type="range" id="console-scanlines" name="scanlines" min="0" max="1" step="0.1"
                       value="${prefs.scanlines}" aria-valuetext="${Math.round(prefs.scanlines * 100)} %">
            </div>

            <fieldset class="console-group">
                <legend>Animations</legend>
                <div class="console-choices console-stack">${radios('motion', MOTIONS, prefs.motion)}</div>
            </fieldset>

            <fieldset class="console-group">
                <legend>Options</legend>
                <label class="console-switch">
                    <input type="checkbox" name="scenes" ${prefs.scenes ? 'checked' : ''}>
                    <span>Décors d'univers sur les fiches</span>
                </label>
                <label class="console-switch">
                    <input type="checkbox" name="sound" ${prefs.sound ? 'checked' : ''}>
                    <span>Sons d'interface</span>
                </label>
            </fieldset>

            <div class="console-extensions"></div>

            <footer class="console-footer">
                <button type="button" class="btn btn-secondary btn-small" data-console-reset>Réinitialiser</button>
                <button type="submit" class="btn btn-primary btn-small" value="close">Fermer</button>
            </footer>
        </form>`;

    const ext = dialog.querySelector('.console-extensions');
    extensions.forEach(fn => fn(ext));
}

export function setupOperatorConsole(trigger) {
    if (!trigger) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'operator-console';
    dialog.className = 'operator-console';
    dialog.setAttribute('aria-labelledby', 'console-title');
    document.body.appendChild(dialog);

    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', dialog.id);

    const open = () => {
        render(dialog);
        dialog.showModal();
        trigger.setAttribute('aria-expanded', 'true');
        play('open');
    };

    trigger.addEventListener('click', open);
    dialog.addEventListener('close', () => {
        trigger.setAttribute('aria-expanded', 'false');
        trigger.focus();
    });

    // Clic sur le fond (hors du formulaire) : ferme
    dialog.addEventListener('click', (e) => {
        if (e.target === dialog) dialog.close();
    });

    dialog.addEventListener('input', (e) => {
        const { name, type, value, checked } = e.target;
        if (!name) return;
        if (name === 'scanlines') {
            e.target.setAttribute('aria-valuetext', `${Math.round(Number(value) * 100)} %`);
            setPref('scanlines', Number(value));
        } else if (type === 'checkbox') {
            setPref(name, checked);
            if (name === 'sound' && checked) play('favOn');
            announce(`${e.target.nextElementSibling?.textContent} : ${checked ? 'activé' : 'désactivé'}`);
        } else if (type === 'radio') {
            setPref(name, value);
            play('click');
        }
    });

    dialog.addEventListener('click', (e) => {
        if (!e.target.closest('[data-console-reset]')) return;
        resetPrefs();
        render(dialog);
        announce('Préférences réinitialisées');
        dialog.querySelector('input')?.focus();
    });

    return { open, dialog };
}

export { onPrefsChange };
