// Registre complet des scènes. Chargé à la demande (chunk « scenes ») : le bundle
// principal n'embarque que index.js et assign.js.
import { unmountActive, activeScene, mountGroup } from './engine.js';
import gotham from './defs/gotham.js';
import oa from './defs/oa.js';
import metropolis from './defs/metropolis.js';
import krypton from './defs/krypton.js';
import speedforce from './defs/speedforce.js';
import themyscira from './defs/themyscira.js';
import atlantis from './defs/atlantis.js';
import asgard from './defs/asgard.js';
import wakanda from './defs/wakanda.js';
import newyork from './defs/newyork.js';
import gamma from './defs/gamma.js';
import mystic from './defs/mystic.js';
import cosmos from './defs/cosmos.js';
import mutant from './defs/mutant.js';
import hell from './defs/hell.js';
import apokolips from './defs/apokolips.js';
import { tactical, alert, haze } from './defs/generic.js';

export const SCENES = {
    gotham, oa, metropolis, krypton, speedforce, themyscira, atlantis, asgard,
    wakanda, newyork, gamma, mystic, cosmos, mutant, hell, apokolips,
    tactical, alert, haze
};

export function mountScene(key, container, options = {}) {
    const scene = SCENES[key] || SCENES.tactical;
    return scene.mount(container, options);
}

// [{ key, container, options }] → décors montés côte à côte
export function mountScenes(entries) {
    return mountGroup(entries.map(({ key, container, options }) => ({
        def: (SCENES[key] || SCENES.tactical).def,
        container,
        options
    })));
}

export { unmountActive, activeScene };
