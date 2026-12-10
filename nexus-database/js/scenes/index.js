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
    const registry = await loadScenes();
    if (token !== mountToken || !container.isConnected) return null;
    return registry.mountScene(sceneKey, container, { light, seed: hero.id });
}

// Écran partagé : décors des deux héros, en version légère
export async function mountVersusScenes(pairs) {
    lastMount = null;
    lastVersus = pairs;
    if (!scenesEnabled() || pairs.some(({ container }) => !container)) return null;
    const token = ++mountToken;
    const registry = await loadScenes();
    if (token !== mountToken || pairs.some(({ container }) => !container.isConnected)) return null;
    return registry.mountScenes(pairs.map(({ hero, container }) => ({
        key: sceneFor(hero),
        container,
        options: { seed: hero.id }
    })));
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
    wrap.querySelector('select').addEventListener('change', (e) => {
        mountHeroScene(hero, host, { key: e.target.value });
    });
    document.body.appendChild(wrap);
    return () => wrap.remove();
}

export { sceneFor, SCENE_LABELS };
