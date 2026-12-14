// Décors des univers : une image fixe par lieu (public/biomes/<clé>.webp).
// Image absente : pas de décor, le fond de page reste uni.
import { sceneFor, SCENE_LABELS } from './assign.js';
import { getPrefs } from '../services/prefs.js';

let mountToken = 0;
let lastMount = null;
let lastVersus = null;

export function scenesEnabled() {
    return getPrefs().scenes !== false;
}

const biomeCache = new Map();

export function biomeImage(key) {
    if (!biomeCache.has(key)) {
        biomeCache.set(key, new Promise(resolve => {
            const url = `/biomes/${key}.webp`;
            const img = new Image();
            img.onload = () => resolve(img.naturalWidth > 0 ? url : null);
            img.onerror = () => resolve(null);
            img.src = url;
        }));
    }
    return biomeCache.get(key);
}

function imageScene(url, key, light) {
    const root = document.createElement('div');
    root.className = `scene scene-image scene-${key}${light ? ' scene-light' : ''}`;
    root.setAttribute('aria-hidden', 'true');
    root.dataset.scene = key;
    const img = document.createElement('img');
    img.className = 'scene-photo';
    img.src = url;
    img.alt = '';
    img.decoding = 'async';
    const veil = document.createElement('div');
    veil.className = 'scene-veil';
    root.append(img, veil);
    return root;
}

async function mountKey(key, container, light, token) {
    const url = await biomeImage(key);
    if (token !== mountToken || !container.isConnected) return;
    container.replaceChildren(...(url ? [imageScene(url, key, light)] : []));
}

export function debugScene() {
    const fromSearch = new URLSearchParams(location.search).get('scene');
    const hashQuery = location.hash.split('?')[1] || '';
    const fromHash = new URLSearchParams(hashQuery).get('scene');
    const key = fromSearch || fromHash;
    return key && SCENE_LABELS[key] ? key : null;
}

export async function mountHeroScene(hero, container, { key = null } = {}) {
    lastMount = { hero, container, key };
    lastVersus = null;
    if (!container || !scenesEnabled()) return;
    await mountKey(key || debugScene() || sceneFor(hero), container, false, ++mountToken);
}

// Écran partagé : décors des deux héros, en version pleine hauteur
export async function mountVersusScenes(pairs) {
    lastMount = null;
    lastVersus = pairs;
    if (!scenesEnabled() || pairs.some(({ container }) => !container)) return;
    const token = ++mountToken;
    await Promise.all(pairs.map(({ hero, container }) => mountKey(sceneFor(hero), container, true, token)));
}

export function unmountScene() {
    mountToken += 1;
}

// Préférence « décors » modifiée : on retire puis remonte ce qui est à l'écran
export async function refreshScene() {
    unmountScene();
    if (lastVersus && lastVersus.every(({ container }) => container.isConnected)) {
        lastVersus.forEach(({ container }) => container.replaceChildren());
        await mountVersusScenes(lastVersus);
        return;
    }
    if (!lastMount || !lastMount.container.isConnected) {
        lastMount = null;
        return;
    }
    const { hero, container, key } = lastMount;
    container.replaceChildren();
    await mountHeroScene(hero, container, { key });
}

// Sélecteur affiché seulement avec ?scene= : teste n'importe quel lieu sur la fiche
export function renderDebugPicker(hero, host) {
    if (!debugScene()) return;
    const current = debugScene();
    const wrap = document.createElement('div');
    wrap.className = 'scene-debug';
    wrap.innerHTML = `
        <label for="scene-debug-select">Scène (debug)</label>
        <select id="scene-debug-select">
            ${Object.entries(SCENE_LABELS).map(([k, label]) => `<option value="${k}" ${k === current ? 'selected' : ''}>${label}</option>`).join('')}
        </select>
        <span>attribuée : ${SCENE_LABELS[sceneFor(hero)]}</span>`;
    wrap.querySelector('select').addEventListener('change', (e) => {
        mountHeroScene(hero, host, { key: e.target.value });
    });
    document.body.appendChild(wrap);
    return () => wrap.remove();
}

export { sceneFor, SCENE_LABELS };
