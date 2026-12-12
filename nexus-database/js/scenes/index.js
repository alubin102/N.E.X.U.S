// Point d'entrée léger des décors : choix de la scène, chargement différé du
// registre, outil de debug (?scene=gotham dans l'URL, avant ou après le #).
import { sceneFor, SCENE_LABELS } from './assign.js';
import { getPrefs } from '../services/prefs.js';

let registryPromise = null;
let mountToken = 0;
let lastMount = null;
let lastVersus = null;

export function loadScenes() {
    if (!registryPromise) {
        registryPromise = import(/* webpackChunkName: "scenes" */ './registry.js');
    }
    return registryPromise;
}

export function scenesEnabled() {
    return getPrefs().scenes !== false;
}

// ---------- Images de décor ----------
// Une image par univers, déposée dans public/biomes/<clé>.webp (ou .jpg, .png).
// Présente : elle sert de fond, fixe. Absente : décor SVG dessiné une fois, sans animation.
const BIOME_EXTENSIONS = ['webp', 'jpg', 'png'];
const biomeCache = new Map();

function probeImage(url) {
    return new Promise(resolve => {
        const img = new Image();
        img.onload = () => resolve(img.naturalWidth > 0);
        img.onerror = () => resolve(false);
        img.src = url;
    });
}

export function biomeImage(key) {
    if (!biomeCache.has(key)) {
        biomeCache.set(key, (async () => {
            for (const ext of BIOME_EXTENSIONS) {
                const url = `/biomes/${key}.${ext}`;
                if (await probeImage(url)) return url;
            }
            return null;
        })());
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

// Monte le décor d'un univers : image si elle existe, sinon décor SVG fixe
async function mountKey(key, container, options, token) {
    const url = await biomeImage(key);
    if (token !== mountToken || !container.isConnected) return null;
    if (url) {
        if (registryPromise) (await registryPromise).unmountActive();
        if (token !== mountToken || !container.isConnected) return null;
        container.replaceChildren();
        container.appendChild(imageScene(url, key, options.light));
        return { image: url };
    }
    container.replaceChildren();
    const registry = await loadScenes();
    if (token !== mountToken || !container.isConnected) return null;
    return registry.mountScene(key, container, options);
}

export function debugScene() {
    const fromSearch = new URLSearchParams(location.search).get('scene');
    const hashQuery = location.hash.split('?')[1] || '';
    const fromHash = new URLSearchParams(hashQuery).get('scene');
    const key = fromSearch || fromHash;
    return key && SCENE_LABELS[key] ? key : null;
}

// Monte la scène d'un héros dans container. Renvoie null si désactivé ou dépassé
// par une navigation plus récente.
export async function mountHeroScene(hero, container, { light = false, key = null } = {}) {
    if (!light) {
        lastMount = { hero, container, key };
        lastVersus = null;
    }
    if (!container || !scenesEnabled()) return null;
    const token = ++mountToken;
    const sceneKey = key || (light ? sceneFor(hero) : (debugScene() || sceneFor(hero)));
    return mountKey(sceneKey, container, { light, seed: hero.id }, token);
}

// Écran partagé : décors des deux héros, en version légère
export async function mountVersusScenes(pairs) {
    lastMount = null;
    lastVersus = pairs;
    if (!scenesEnabled() || pairs.some(({ container }) => !container)) return null;
    const token = ++mountToken;
    const keys = pairs.map(({ hero }) => sceneFor(hero));
    const urls = await Promise.all(keys.map(biomeImage));
    if (token !== mountToken || pairs.some(({ container }) => !container.isConnected)) return null;
    // Décors SVG pour les univers sans image, images pour les autres
    const svgEntries = [];
    pairs.forEach(({ hero, container }, i) => {
        container.replaceChildren();
        if (urls[i]) container.appendChild(imageScene(urls[i], keys[i], true));
        else svgEntries.push({ key: keys[i], container, options: { seed: hero.id } });
    });
    if (!svgEntries.length) return null;
    const registry = await loadScenes();
    if (token !== mountToken || svgEntries.some(({ container }) => !container.isConnected)) return null;
    return registry.mountScenes(svgEntries);
}

export async function unmountScene() {
    mountToken += 1;
    if (!registryPromise) return;
    const registry = await registryPromise;
    registry.unmountActive();
}

// Préférences modifiées (décors, niveau d'animation) : on remonte la scène de la fiche
export async function refreshScene() {
    await unmountScene();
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

// Sélecteur affiché seulement avec ?scene= : teste n'importe quelle scène sur la fiche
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
    wrap.querySelector('select').addEventListener('change', async (e) => {
        await unmountScene();
        mountHeroScene(hero, host, { key: e.target.value });
    });
    document.body.appendChild(wrap);
    return () => wrap.remove();
}

export { sceneFor, SCENE_LABELS };
