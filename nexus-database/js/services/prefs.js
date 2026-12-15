import CONFIG from '../config.js';

// Préférences opérateur (localStorage) et niveau d'animation effectif.
// Le niveau est posé sur <html data-motion="full|reduced|none"> : tout le CSS
// et les modules animés (scènes, sons, transitions) s'y réfèrent.

const DEFAULTS = {
    phosphor: 'green',     // green | amber | cyan | red
    scanlines: 0.5,        // 0 → 1
    motion: 'auto',        // auto | full | reduced | none
    scenes: true,
    sound: false,
    universe: ''           // '' | marvel-dc | marvel | dc (filtre de la liste)
};

const reducedQuery = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };
const listeners = new Set();
let prefs = load();

function load() {
    try {
        const stored = JSON.parse(localStorage.getItem(CONFIG.storage.prefs) || '{}');
        return { ...DEFAULTS, ...stored };
    } catch {
        return { ...DEFAULTS };
    }
}

function save() {
    try {
        localStorage.setItem(CONFIG.storage.prefs, JSON.stringify(prefs));
    } catch {
        // stockage plein ou interdit : les préférences restent pour la session
    }
}

export function getPrefs() {
    return { ...prefs };
}

export function setPref(key, value) {
    if (!(key in DEFAULTS)) return;
    prefs = { ...prefs, [key]: value };
    save();
    apply();
}

export function resetPrefs() {
    prefs = { ...DEFAULTS };
    save();
    apply();
}

// full | reduced | none
export function motionLevel() {
    if (prefs.motion === 'auto') {
        return reducedQuery.matches ? 'reduced' : 'full';
    }
    return prefs.motion;
}

export function isMotionFull() {
    return motionLevel() === 'full';
}

export function onPrefsChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

export function apply() {
    const root = document.documentElement;
    root.dataset.motion = motionLevel();
    root.dataset.phosphor = prefs.phosphor;
    root.dataset.scenes = prefs.scenes ? 'on' : 'off';
    root.style.setProperty('--scanline-alpha', String(0.22 * Number(prefs.scanlines)));
    listeners.forEach(fn => fn(getPrefs()));
}

reducedQuery.addEventListener?.('change', apply);
