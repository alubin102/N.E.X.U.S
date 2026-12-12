// Moteur commun des décors d'univers.
//
// Une scène est décrite par un objet :
//   key, label
//   background : dégradé CSS du fond
//   layers     : [{ depth, svg: (rand) => '<g>…</g>' }] dessinés dans un viewBox 1200×800,
//                du plus lointain au plus proche ; depth règle le parallax
//   particles  : { count, spawn(p, ctx), update(p, dt, ctx), draw(g, p, ctx) } (canvas)
//   frame      : (ctx) => void, effets ponctuels (éclairs, balayages) appelés à chaque image
//   veil       : couleur du voile de lisibilité (facultatif)
//
// Garanties : une seule scène active, boucle en pause si l'onglet est masqué ou la
// scène hors écran, particules réduites sur mobile, rien d'animé en mouvement
// réduit (décor statique dessiné une fois).

import { motionLevel } from '../services/prefs.js';

const VIEW_W = 1200;
const VIEW_H = 800;

let active = null;

export function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Sprite lumineux pré-rendu : bien plus rapide que shadowBlur à chaque particule
const spriteCache = new Map();
export function glowSprite(color, radius = 8) {
    const key = `${color}|${radius}`;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const size = radius * 4;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const g = canvas.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, color);
    grad.addColorStop(0.25, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    spriteCache.set(key, canvas);
    return canvas;
}

class SceneController {
    constructor(def, container, options) {
        this.def = def;
        this.container = container;
        this.light = Boolean(options.light);
        this.motion = motionLevel();
        // Décors toujours fixes : une seule image dessinée, aucune boucle
        this.animated = false;
        this.running = false;
        this.visible = true;
        this.raf = 0;
        this.time = 0;
        this.last = 0;
        this.particles = [];
        this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
        this.seed = options.seed || 1;

        this.build();
        this.resize();
        this.spawnParticles();

        if (this.animated) {
            this.bindEvents();
            this.start();
        } else {
            // Mouvement réduit : une seule image, rien ne bouge
            this.renderFrame(0, true);
        }
    }

    build() {
        const { def } = this;
        const root = document.createElement('div');
        root.className = `scene scene-${def.key}${this.light ? ' scene-light' : ''}${this.animated ? ' is-animated' : ''}`;
        root.style.background = def.background;
        root.setAttribute('aria-hidden', 'true');
        root.dataset.scene = def.key;

        const rand = mulberry32(this.seed * 9973 + def.key.length * 131);
        this.layerEls = (def.layers || []).map(layer => {
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', `0 0 ${VIEW_W} ${VIEW_H}`);
            svg.setAttribute('preserveAspectRatio', layer.align || 'xMidYMax slice');
            svg.setAttribute('class', `scene-layer ${layer.className || ''}`);
            svg.innerHTML = layer.svg(rand);
            svg.dataset.depth = String(layer.depth || 0);
            root.appendChild(svg);
            return svg;
        });

        this.canvas = document.createElement('canvas');
        this.canvas.className = 'scene-canvas';
        root.appendChild(this.canvas);
        this.ctx2d = this.canvas.getContext('2d');

        this.flash = document.createElement('div');
        this.flash.className = 'scene-flash';
        root.appendChild(this.flash);

        const veil = document.createElement('div');
        veil.className = 'scene-veil';
        if (def.veil) veil.style.setProperty('--veil-tint', def.veil);
        root.appendChild(veil);

        this.root = root;
        this.container.appendChild(root);
    }

    // Contexte passé aux fonctions de la scène
    get ctx() {
        return {
            g: this.ctx2d,
            w: this.width,
            h: this.height,
            t: this.time,
            rand: Math.random,
            light: this.light,
            root: this.root,
            flash: (strength = 0.35) => this.triggerFlash(strength),
            animated: this.animated,
            scale: this.scale
        };
    }

    resize() {
        const rect = this.container.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        this.width = Math.max(1, rect.width);
        // Le décor reste collé à l'écran (sticky) : il fait au plus la hauteur de la fenêtre
        this.height = Math.max(1, this.light ? rect.height : Math.min(rect.height, window.innerHeight));
        this.canvas.width = Math.round(this.width * dpr);
        this.canvas.height = Math.round(this.height * dpr);
        this.canvas.style.height = `${this.height}px`;
        this.ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        // Échelle relative à un écran de bureau, pour la taille des particules
        this.scale = Math.max(0.6, Math.min(1.4, this.width / 1100));
    }

    particleBudget() {
        const base = this.def.particles?.count || 0;
        const mobile = this.width < 720 || window.matchMedia('(pointer: coarse)').matches;
        let count = base * (mobile ? 0.4 : 1);
        if (this.light) count *= 0.3;
        if (this.motion !== 'full') count *= 0.6;
        return Math.round(count);
    }

    spawnParticles() {
        const sys = this.def.particles;
        if (!sys) return;
        const ctx = this.ctx;
        this.particles = Array.from({ length: this.particleBudget() }, () => {
            const p = {};
            sys.spawn(p, ctx, true);
            return p;
        });
    }

    bindEvents() {
        this.onVisibility = () => this.updateRunning();
        document.addEventListener('visibilitychange', this.onVisibility);

        this.observer = new IntersectionObserver(entries => {
            this.visible = entries.some(e => e.isIntersecting);
            this.updateRunning();
        });
        this.observer.observe(this.container);

        this.onResize = () => {
            this.resize();
            this.spawnParticles();
        };
        window.addEventListener('resize', this.onResize, { passive: true });

        if (!this.light && window.matchMedia('(pointer: fine)').matches) {
            this.onPointer = (e) => {
                this.pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
                this.pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
            };
            window.addEventListener('pointermove', this.onPointer, { passive: true });
        }
    }

    updateRunning() {
        const shouldRun = this.animated && this.visible && !document.hidden;
        if (shouldRun && !this.running) this.start();
        if (!shouldRun && this.running) this.stop();
    }

    start() {
        this.running = true;
        this.last = performance.now();
        const loop = (now) => {
            if (!this.running) return;
            const dt = Math.min(0.05, (now - this.last) / 1000);
            this.last = now;
            this.time += dt;
            this.renderFrame(dt, false);
            this.raf = requestAnimationFrame(loop);
        };
        this.raf = requestAnimationFrame(loop);
    }

    stop() {
        this.running = false;
        cancelAnimationFrame(this.raf);
    }

    renderFrame(dt, staticFrame) {
        const ctx = this.ctx;
        const { g, w, h } = ctx;
        g.clearRect(0, 0, w, h);

        const sys = this.def.particles;
        if (sys) {
            for (const p of this.particles) {
                if (!staticFrame) sys.update(p, dt, ctx);
                sys.draw(g, p, ctx);
            }
        }
        if (this.def.frame && !staticFrame) this.def.frame(ctx, dt);
        if (this.def.staticFrame && staticFrame) this.def.staticFrame(ctx);

        // Parallax léger : chaque calque suit le pointeur selon sa profondeur
        if (this.onPointer) {
            const ptr = this.pointer;
            ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 3);
            ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 3);
            for (const el of this.layerEls) {
                const depth = Number(el.dataset.depth);
                if (!depth) continue;
                el.style.transform = `translate3d(${(-ptr.x * depth * 18).toFixed(2)}px, ${(-ptr.y * depth * 8).toFixed(2)}px, 0)`;
            }
        }
    }

    triggerFlash(strength) {
        if (!this.animated) return;
        this.flash.style.setProperty('--flash', String(strength));
        this.flash.classList.remove('on');
        void this.flash.offsetWidth;
        this.flash.classList.add('on');
    }

    destroy() {
        this.stop();
        document.removeEventListener('visibilitychange', this.onVisibility);
        window.removeEventListener('resize', this.onResize);
        if (this.onPointer) window.removeEventListener('pointermove', this.onPointer);
        this.observer?.disconnect();
        this.root.remove();
    }
}

// Chaque module de scène exporte { key, label, mount, unmount } construit ici.
// Monter une scène démonte la précédente : un seul décor actif (ou un seul
// groupe, pour l'écran partagé du Versus).
export function createScene(def) {
    const scene = {
        def,
        key: def.key,
        label: def.label,
        mount(container, options = {}) {
            if (active) active.destroy();
            active = new SceneController(def, container, options);
            active.sceneKey = def.key;
            return active;
        },
        unmount() {
            if (active && active.def === def) {
                active.destroy();
                active = null;
            }
        }
    };
    return scene;
}

// Plusieurs décors légers montés ensemble (écran partagé du Versus). Ils occupent
// l'unique place « active » : monter une autre scène les détruit tous.
export function mountGroup(entries) {
    unmountActive();
    const controllers = entries.map(({ def, container, options = {} }) => {
        const controller = new SceneController(def, container, { ...options, light: true });
        controller.sceneKey = def.key;
        return controller;
    });
    active = {
        def: null,
        controllers,
        destroy: () => controllers.forEach(c => c.destroy())
    };
    return controllers;
}

export function unmountActive() {
    if (active) {
        active.destroy();
        active = null;
    }
}

export function activeScene() {
    return active;
}

export { VIEW_W, VIEW_H };
