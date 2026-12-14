// Feuilletage de portraits du démarrage : choix des images et rythme (sans DOM).
import { themeKey } from '../data/publishers.mjs';

function shuffle(list, random) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

export function pickFlipPortraits(heroes, count = 8, random = Math.random) {
    const withImage = (Array.isArray(heroes) ? heroes : []).filter(hero => hero?.image);
    const first = withImage.filter(hero => themeKey(hero.publisher));
    const rest = withImage.filter(hero => !themeKey(hero.publisher));
    const urls = [...shuffle(first, random), ...shuffle(rest, random)].map(hero => hero.image);
    return [...new Set(urls)].slice(0, count);
}

// Durées croissantes (les pages ralentissent) dont la somme ne dépasse pas total
export function flipDelays(count, total = 1400) {
    const sum = (count * (count + 1)) / 2;
    return Array.from({ length: count }, (_, i) => Math.floor((total * (i + 1)) / sum));
}
