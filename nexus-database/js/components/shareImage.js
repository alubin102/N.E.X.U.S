import HeroProvider from '../services/HeroProvider.js';
import Utils from '../services/Utils.js';
import { heroImageSrc } from './heroCard.js';
import { noPhotoFor } from './noPhoto.js';
import { STAT_KEYS, STAT_LABELS, totalPower } from '../services/heroStats.js';
import { duel } from '../services/versus.js';
import { themeKey } from '../data/publishers.mjs';
import { translateAlignment } from '../services/i18n.js';
import { toast, announce } from './toast.js';

// Carte à partager : PNG 1200 × 630 dessiné sur un canvas. Les portraits passent par
// /api/image (même origine) : le canvas n'est jamais « contaminé » et reste exportable.

const W = 1200;
const H = 630;
const PALETTES = {
    marvel: { bg: ['#1f0509', '#0e0507'], accent: '#ff4b52', fill: '#d4141b', text: '#fbf6ee' },
    dc: { bg: ['#0a1830', '#02060d'], accent: '#4aa3ff', fill: '#0a62c9', text: '#e6eefc' },
    core: { bg: ['#0c1a12', '#04090e'], accent: '#7ccc5a', fill: '#2f7d1a', text: '#d8ecd0' }
};
const palette = (hero) => PALETTES[themeKey(hero.publisher)] || PALETTES.core;

export function renderShareImageButton(hero) {
    return `<button type="button" class="btn btn-secondary" data-share-image="${hero.id}">Image à partager<span class="visually-hidden"> : ${Utils.escapeHtml(hero.name)}</span></button>`;
}

function loadImage(src, hero) {
    const attempt = (url) => new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
    });
    return attempt(heroImageSrc(hero)).catch(() => attempt(noPhotoFor(null)));
}

// Recadrage « cover » dans le rectangle donné
function drawCover(ctx, img, x, y, w, h) {
    const scale = Math.max(w / img.width, h / img.height);
    const sw = w / scale;
    const sh = h / scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
    ctx.restore();
}

function background(ctx, p) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, p.bg[0]);
    g.addColorStop(1, p.bg[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);
}

function footer(ctx, p) {
    ctx.fillStyle = p.accent;
    ctx.font = '700 26px "Big Shoulders Display", Impact, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('N.E.X.U.S.', W - 48, H - 30);
    ctx.textAlign = 'left';
}

async function fonts() {
    try { await document.fonts.load('900 64px "Big Shoulders Display"'); } catch { /* police système */ }
}

async function drawHeroCard(hero) {
    const p = palette(hero);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const [img] = await Promise.all([loadImage(null, hero), fonts()]);
    background(ctx, p);
    drawCover(ctx, img, 48, 48, 420, 534);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, 420, 534);

    ctx.fillStyle = p.text;
    ctx.font = '900 84px "Big Shoulders Display", Impact, sans-serif';
    ctx.fillText(hero.name.toUpperCase().slice(0, 22), 510, 130, 640);
    ctx.font = '400 26px "Space Grotesk", sans-serif';
    ctx.fillStyle = p.accent;
    ctx.fillText(`${hero.publisher} · ${translateAlignment(hero.biography?.alignment)}`, 510, 172, 640);

    ctx.fillStyle = p.text;
    ctx.font = '900 110px "Big Shoulders Display", Impact, sans-serif';
    ctx.fillText(String(totalPower(hero)), 510, 296);
    ctx.font = '400 28px "Space Grotesk", sans-serif';
    ctx.fillText('/ 600  puissance totale', 510 + ctx.measureText(String(totalPower(hero))).width * 0 + 220, 292);

    STAT_KEYS.forEach((key, i) => {
        const y = 338 + i * 40;
        const v = Number(hero.stats?.[key]) || 0;
        ctx.fillStyle = p.text;
        ctx.font = '400 22px "Space Grotesk", sans-serif';
        ctx.fillText(STAT_LABELS[key], 510, y + 20);
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(700, y + 4, 400, 20);
        ctx.fillStyle = p.accent;
        ctx.fillRect(700, y + 4, 4 * v, 20);
        ctx.fillStyle = p.text;
        ctx.textAlign = 'right';
        ctx.fillText(String(v), 1150, y + 20);
        ctx.textAlign = 'left';
    });
    footer(ctx, p);
    return canvas;
}

async function drawDuelCard(a, b) {
    const p = palette(a);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const [ia, ib] = await Promise.all([loadImage(null, a), loadImage(null, b), fonts()]);
    background(ctx, p);
    const r = duel(a, b);
    drawCover(ctx, ia, 48, 48, 340, 453);
    drawCover(ctx, ib, W - 48 - 340, 48, 340, 453);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, 340, 453);
    ctx.strokeStyle = palette(b).accent;
    ctx.strokeRect(W - 48 - 340, 48, 340, 453);

    ctx.textAlign = 'center';
    ctx.fillStyle = p.text;
    ctx.font = '900 150px "Big Shoulders Display", Impact, sans-serif';
    ctx.fillText('VS', W / 2, 220);
    ctx.font = '900 70px "Big Shoulders Display", Impact, sans-serif';
    ctx.fillStyle = p.accent;
    ctx.fillText(`${r.probA} %`, W / 2 - 100, 330);
    ctx.fillStyle = palette(b).accent;
    ctx.fillText(`${r.probB} %`, W / 2 + 100, 330);
    ctx.fillStyle = p.text;
    ctx.font = '400 24px "Space Grotesk", sans-serif';
    ctx.fillText('probabilité de victoire', W / 2, 372);
    ctx.font = '900 44px "Big Shoulders Display", Impact, sans-serif';
    ctx.fillText(a.name.toUpperCase().slice(0, 20), 218, 560, 340);
    ctx.fillText(b.name.toUpperCase().slice(0, 20), W - 218, 560, 340);
    ctx.textAlign = 'left';
    footer(ctx, p);
    return canvas;
}

async function deliver(canvas, filename, title, button) {
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Export impossible');
    const file = new File([blob], filename, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
        try { await navigator.share({ files: [file], title }); return 'partagée'; }
        catch (error) { if (error?.name === 'AbortError') return 'annulée'; }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    button?.focus();
    return 'téléchargée';
}

export function setupShareImage() {
    document.addEventListener('click', async (e) => {
        const button = e.target.closest('[data-share-image], [data-share-duel]');
        if (!button || button.disabled) return;
        e.preventDefault();
        button.disabled = true;
        const started = performance.now();
        try {
            let canvas;
            let name;
            if (button.dataset.shareImage) {
                const hero = HeroProvider.getHeroById(button.dataset.shareImage);
                canvas = await drawHeroCard(hero);
                name = hero.name;
            } else {
                const [a, b] = button.dataset.shareDuel.split(',').map(id => HeroProvider.getHeroById(id));
                canvas = await drawDuelCard(a, b);
                name = `${a.name} contre ${b.name}`;
            }
            const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            const outcome = await deliver(canvas, `nexus-${slug}.png`, `${name} · N.E.X.U.S.`, button);
            button.dataset.lastMs = String(Math.round(performance.now() - started));
            announce(`Image ${outcome} : ${name}.`);
            if (outcome === 'téléchargée') toast(`Image de ${name} enregistrée.`);
        } catch {
            toast('Impossible de générer l\'image.', { type: 'error' });
        } finally {
            button.disabled = false;
        }
    });
}
