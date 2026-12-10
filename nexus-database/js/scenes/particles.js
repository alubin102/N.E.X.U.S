// Systèmes de particules réutilisables (canvas 2D, sprites pré-rendus).
import { glowSprite } from './engine.js';

const rnd = (min, max) => min + Math.random() * (max - min);

// Pluie oblique : traits fins
export function rain({ count = 160, color = 'rgba(170,190,210,0.35)', angle = 0.28, speed = [900, 1300], length = [12, 26] } = {}) {
    return {
        count,
        spawn(p, { w, h }, initial) {
            p.x = rnd(-w * 0.3, w);
            p.y = initial ? rnd(0, h) : rnd(-60, -10);
            p.v = rnd(...speed);
            p.l = rnd(...length);
        },
        update(p, dt, ctx) {
            p.y += p.v * dt;
            p.x += p.v * angle * dt;
            if (p.y > ctx.h + 20) this.spawn(p, ctx, false);
        },
        draw(g, p) {
            g.strokeStyle = color;
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(p.x, p.y);
            g.lineTo(p.x - p.l * angle, p.y - p.l);
            g.stroke();
        }
    };
}

// Points lumineux qui montent (énergie, radiations, braises)
export function motes({ count = 70, colors = ['#7cff7c'], speed = [20, 60], size = [2, 5], drift = 20, from = 'bottom', flicker = 0 } = {}) {
    return {
        count,
        spawn(p, { w, h }, initial) {
            p.x = rnd(0, w);
            p.y = initial ? rnd(0, h) : (from === 'bottom' ? h + 10 : rnd(0, h));
            p.v = rnd(...speed);
            p.s = rnd(...size);
            p.c = colors[Math.floor(Math.random() * colors.length)];
            p.ph = rnd(0, Math.PI * 2);
            p.life = 1;
        },
        update(p, dt, ctx) {
            p.y -= p.v * dt;
            p.ph += dt;
            p.x += Math.sin(p.ph) * drift * dt;
            if (p.y < -20) this.spawn(p, ctx, false);
        },
        draw(g, p, ctx) {
            const sprite = glowSprite(p.c, 6);
            const s = p.s * 4 * ctx.scale;
            g.globalAlpha = flicker ? 0.55 + Math.sin(p.ph * flicker) * 0.45 : 0.85;
            g.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
            g.globalAlpha = 1;
        }
    };
}

// Particules qui tombent lentement (cendres, neige, poussière)
export function falling({ count = 90, colors = ['rgba(200,200,200,0.6)'], speed = [15, 45], size = [1, 3], wind = 15 } = {}) {
    return {
        count,
        spawn(p, { w, h }, initial) {
            p.x = rnd(0, w);
            p.y = initial ? rnd(0, h) : -10;
            p.v = rnd(...speed);
            p.s = rnd(...size);
            p.c = colors[Math.floor(Math.random() * colors.length)];
            p.ph = rnd(0, 6);
        },
        update(p, dt, ctx) {
            p.y += p.v * dt;
            p.ph += dt * 0.8;
            p.x += (Math.sin(p.ph) * 0.5 + 0.5) * wind * dt;
            if (p.y > ctx.h + 10 || p.x > ctx.w + 10) this.spawn(p, ctx, false);
        },
        draw(g, p) {
            g.fillStyle = p.c;
            g.fillRect(p.x, p.y, p.s, p.s);
        }
    };
}

// Bulles qui remontent en oscillant
export function bubbles({ count = 50, color = 'rgba(180,230,255,0.45)' } = {}) {
    return {
        count,
        spawn(p, { w, h }, initial) {
            p.x = rnd(0, w);
            p.y = initial ? rnd(0, h) : h + 20;
            p.r = rnd(1.5, 6);
            p.v = rnd(25, 70) * (1 + p.r / 6);
            p.ph = rnd(0, 6);
        },
        update(p, dt, ctx) {
            p.y -= p.v * dt;
            p.ph += dt * 2;
            p.x += Math.sin(p.ph) * 12 * dt;
            if (p.y < -20) this.spawn(p, ctx, false);
        },
        draw(g, p) {
            g.strokeStyle = color;
            g.lineWidth = 1;
            g.beginPath();
            g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            g.stroke();
            g.fillStyle = 'rgba(255,255,255,0.35)';
            g.fillRect(p.x - p.r * 0.4, p.y - p.r * 0.5, 1.2, 1.2);
        }
    };
}

// Étoiles scintillantes fixes
export function twinkle({ count = 80, colors = ['#ffffff'], maxY = 0.7 } = {}) {
    return {
        count,
        spawn(p, { w, h }) {
            p.x = rnd(0, w);
            p.y = rnd(0, h * maxY);
            p.s = rnd(0.6, 1.8);
            p.ph = rnd(0, 6);
            p.sp = rnd(0.6, 2.2);
            p.c = colors[Math.floor(Math.random() * colors.length)];
        },
        update(p, dt) {
            p.ph += dt * p.sp;
        },
        draw(g, p) {
            g.globalAlpha = 0.35 + (Math.sin(p.ph) * 0.5 + 0.5) * 0.65;
            g.fillStyle = p.c;
            g.fillRect(p.x, p.y, p.s, p.s);
            g.globalAlpha = 1;
        }
    };
}

// Traînées horizontales rapides (Speed Force) : lignes brisées qui filent
export function streaks({ count = 40, colors = ['#ffd21f', '#ff3b2f'], speed = [900, 1800] } = {}) {
    return {
        count,
        spawn(p, { w, h }, initial) {
            p.y = rnd(0, h);
            p.len = rnd(80, 260);
            p.x = initial ? rnd(-p.len, w) : -p.len - rnd(0, w * 0.5);
            p.v = rnd(...speed);
            p.c = colors[Math.floor(Math.random() * colors.length)];
            p.amp = rnd(2, 9);
            p.wd = rnd(1, 2.6);
        },
        update(p, dt, ctx) {
            p.x += p.v * dt;
            if (p.x > ctx.w + 40) this.spawn(p, ctx, false);
        },
        draw(g, p) {
            g.strokeStyle = p.c;
            g.lineWidth = p.wd;
            g.globalAlpha = 0.85;
            g.beginPath();
            const segments = 6;
            for (let i = 0; i <= segments; i += 1) {
                const x = p.x + (p.len * i) / segments;
                const y = p.y + (i % 2 === 0 ? 0 : (i % 4 === 1 ? p.amp : -p.amp));
                if (i === 0) g.moveTo(x, y);
                else g.lineTo(x, y);
            }
            g.stroke();
            g.globalAlpha = 1;
        }
    };
}

// Combine plusieurs systèmes en un seul (les comptes s'additionnent)
export function combine(...systems) {
    const total = systems.reduce((sum, sys) => sum + sys.count, 0);
    return {
        count: total,
        spawn(p, ctx, initial) {
            if (p.sys === undefined) {
                let pick = Math.random() * total;
                p.sys = systems.findIndex(sys => (pick -= sys.count) < 0);
                if (p.sys < 0) p.sys = 0;
            }
            systems[p.sys].spawn(p, ctx, initial);
        },
        update(p, dt, ctx) {
            const sys = systems[p.sys];
            // Les systèmes appellent this.spawn : on garde le bon contexte
            sys.update.call({ spawn: (q, c, i) => sys.spawn(q, c, i) }, p, dt, ctx);
        },
        draw(g, p, ctx) {
            systems[p.sys].draw(g, p, ctx);
        }
    };
}
