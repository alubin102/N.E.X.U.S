import CONFIG from '../config.js';
import heroesSnapshotUrl from '../../data/heroes.json';
import { normalizePublisher } from '../data/publishers.mjs';
import Utils from './Utils.js';

export default class HeroProvider {
    static heroes = [];
    static ratingsKey = CONFIG.storage.ratings;
    static favoritesKey = CONFIG.storage.favorites;
    static favorites = HeroProvider.loadFavorites();
    static loadingPromise = null;
    static heroIndex = new Map();
    static indexedHeroes = null;
    static indexedLength = 0;

    static loadFromCache() {
        try {
            const data = localStorage.getItem('hero_cache');
            const cached = data ? JSON.parse(data) : null;
            const heroes = cached?.version === CONFIG.api.cacheVersion
                ? cached.heroes
                : null;
            if (heroes && Array.isArray(heroes) && heroes.length > 0) {
                const firstHero = heroes[0];
                if (!firstHero.biography) {
                    localStorage.removeItem('hero_cache');
                    return null;
                }
            }
            
            return heroes;
        } catch (e) {
            return null;
        }
    }

    static saveToCache(heroes) {
        try {
            localStorage.setItem('hero_cache', JSON.stringify({
                version: CONFIG.api.cacheVersion,
                heroes
            }));
        } catch (e) {
        }
    }

    static async loadHeroes() {
        if (HeroProvider.loadingPromise) {
            return HeroProvider.loadingPromise;
        }

        HeroProvider.loadingPromise = HeroProvider.loadHeroesOnce();
        try {
            return await HeroProvider.loadingPromise;
        } finally {
            HeroProvider.loadingPromise = null;
        }
    }

    static async loadHeroesOnce() {
        let apiHeroes = HeroProvider.loadFromCache();

        if (apiHeroes === null) {
            apiHeroes = await HeroProvider.fetchSnapshotHeroes();
            if (apiHeroes === null) {
                apiHeroes = await HeroProvider.fetchAllApiHeroes();
            }
            const expectedHeroCount = CONFIG.api.maxHeroId || 731;
            if (apiHeroes && apiHeroes.length >= expectedHeroCount * 0.9) {
                HeroProvider.saveToCache(apiHeroes);
            } else if (apiHeroes) {
                console.warn(`Chargement incomplet: ${apiHeroes.length}/${expectedHeroCount} super-héros`);
            }
        }

        HeroProvider.heroes = apiHeroes || [];
        return HeroProvider.heroes;
    }

    // Instantané statique (une seule requête, mise en cache par le CDN) ;
    // null si indisponible, auquel cas on retombe sur l'API héros par héros.
    static async fetchSnapshotHeroes() {
        try {
            const response = await fetch(heroesSnapshotUrl);
            if (!response.ok) return null;

            const apiHeroes = await response.json();
            if (!Array.isArray(apiHeroes)) return null;

            const heroes = apiHeroes
                .filter(apiHero => apiHero?.response === 'success')
                .map(apiHero => HeroProvider.normalizeHero(apiHero));
            return heroes.length > 0 ? heroes : null;
        } catch (error) {
            return null;
        }
    }

    static async fetchAllApiHeroes() {
        const maxHeroId = CONFIG.api.maxHeroId || 731;
        const batchSize = CONFIG.api.requestBatchSize || 8;
        const retries = CONFIG.api.requestRetries || 3;
        const heroes = new Array(maxHeroId);
        let nextId = 1;
        let succeeded = 0;
        let failed = 0;

        // API injoignable : si toute la première vague échoue, inutile d'insister sur 731 fiches
        const fetchNextHeroes = async () => {
            while (nextId <= maxHeroId && !(succeeded === 0 && failed >= batchSize)) {
                const id = nextId;
                nextId += 1;
                heroes[id - 1] = await HeroProvider.fetchHeroById(id, retries);
                if (heroes[id - 1]) succeeded += 1;
                else failed += 1;
            }
        };

        const workers = Array.from(
            { length: Math.min(batchSize, maxHeroId) },
            () => fetchNextHeroes()
        );
        await Promise.all(workers);

        return heroes.filter(Boolean);
    }

    static async fetchHeroById(id, retries = 0) {
        for (let attempt = 0; attempt <= retries; attempt += 1) {
            const controller = new AbortController();
            const timeout = setTimeout(
                () => controller.abort(),
                CONFIG.api.requestTimeout || 10000
            );

            try {
                // Relais du Worker : la clé de l'API n'est jamais exposée au navigateur
                const response = await fetch(
                    `${CONFIG.api.heroEndpoint}/${encodeURIComponent(id)}`,
                    { signal: controller.signal }
                );
                if (response.ok) {
                    const apiHero = await response.json();
                    if (apiHero?.response === 'success') {
                        return HeroProvider.normalizeHero(apiHero);
                    }

                    if (attempt === retries) return null;
                }

                if (!response.ok && response.status < 500 && response.status !== 429) {
                    return null;
                }
            } catch (error) {
                if (attempt === retries) return null;
            } finally {
                clearTimeout(timeout);
            }

            await new Promise(resolve => {
                setTimeout(resolve, (CONFIG.api.retryDelay || 300) * (attempt + 1));
            });
        }

        return null;
    }

    static normalizeHero(apiHero) {
        // L'instantané est déjà corrigé par scripts/normalize-heroes.mjs ; on repasse
        // quand même ici pour les fiches venues directement de l'API.
        const publisher = normalizePublisher(apiHero.biography?.publisher, {
            groupAffiliation: apiHero.connections?.['group-affiliation'],
            base: apiHero.work?.base,
            placeOfBirth: apiHero.biography?.['place-of-birth']
        });
        const aliases = (apiHero.biography?.aliases || []).filter(a => a && a !== '-');

        return {
                id: parseInt(apiHero.id, 10),
                name: apiHero.name || 'Inconnu',
                alias: apiHero.biography?.['full-name'] || apiHero.name || 'Inconnu',
                aliases,
                publisher,
                image: apiHero.image?.url || '',
                biography: {
                    fullName: apiHero.biography?.['full-name'] || '-',
                    alterEgos: apiHero.biography?.['alter-egos'] || '-',
                    firstAppearance: apiHero.biography?.['first-appearance'] || '-',
                    placeOfBirth: apiHero.biography?.['place-of-birth'] || '-',
                    publisher,
                    alignment: apiHero.biography?.alignment || '-'
                },
                appearance: {
                    gender: apiHero.appearance?.gender || '-',
                    race: apiHero.appearance?.race || '-',
                    height: apiHero.appearance?.height?.[0] || '-',
                    heightMetric: apiHero.appearance?.height?.[1] || '-',
                    weight: apiHero.appearance?.weight?.[0] || '-',
                    weightMetric: apiHero.appearance?.weight?.[1] || '-',
                    eyeColor: apiHero.appearance?.['eye-color'] || '-',
                    hairColor: apiHero.appearance?.['hair-color'] || '-'
                },
                work: {
                    occupation: apiHero.work?.occupation || '-',
                    base: apiHero.work?.base || '-'
                },
                connections: {
                    groupAffiliation: apiHero.connections?.['group-affiliation'] || '-',
                    relatives: apiHero.connections?.relatives || '-'
                },
                stats: {
                    intelligence: HeroProvider.toNumber(apiHero.powerstats?.intelligence),
                    strength: HeroProvider.toNumber(apiHero.powerstats?.strength),
                    speed: HeroProvider.toNumber(apiHero.powerstats?.speed),
                    durability: HeroProvider.toNumber(apiHero.powerstats?.durability),
                    power: HeroProvider.toNumber(apiHero.powerstats?.power),
                    combat: HeroProvider.toNumber(apiHero.powerstats?.combat)
                },
                ratings: [],
                averageRating: 0
            };
    }

    static toNumber(value) {
        const n = parseInt(value, 10);
        return Number.isNaN(n) ? 0 : n;
    }

    static getAllHeroes() {
        return HeroProvider.heroes;
    }

    static getHeroById(id) {
        const heroes = HeroProvider.heroes;
        // Index reconstruit seulement si la liste a été remplacée ou complétée
        if (HeroProvider.indexedHeroes !== heroes || HeroProvider.indexedLength !== heroes.length) {
            const index = new Map();
            heroes.forEach(hero => {
                if (!index.has(hero.id)) index.set(hero.id, hero);
            });
            HeroProvider.heroIndex = index;
            HeroProvider.indexedHeroes = heroes;
            HeroProvider.indexedLength = heroes.length;
        }
        return HeroProvider.heroIndex.get(parseInt(id)) || null;
    }

    // Texte de recherche précalculé (hors de l'objet héros : il ne doit pas finir
    // sérialisé dans le cache ou les favoris)
    static searchKeys = new WeakMap();

    static searchKey(hero) {
        let key = HeroProvider.searchKeys.get(hero);
        if (!key) {
            key = {
                name: Utils.normalizeText(hero.name),
                others: Utils.normalizeText([
                    hero.alias,
                    hero.biography?.fullName,
                    ...(hero.aliases || [])
                ].filter(Boolean).join(' | '))
            };
            HeroProvider.searchKeys.set(hero, key);
        }
        return key;
    }

    // Recherche sur le nom, l'alias et le nom complet, sans accents ni casse.
    // Résultats classés : nom exact, début du nom, nom, autres champs, tous les mots.
    static searchHeroes(query, limit = Infinity) {
        const q = Utils.normalizeText(query);
        if (!q) return [];
        const words = q.split(/\s+/).filter(Boolean);

        const scored = [];
        for (const hero of HeroProvider.heroes) {
            const { name, others } = HeroProvider.searchKey(hero);
            let score = -1;
            if (name === q) score = 0;
            else if (name.startsWith(q)) score = 1;
            else if (name.includes(q)) score = 2;
            else if (others.includes(q)) score = 3;
            else if (words.length > 1 && words.every(w => name.includes(w) || others.includes(w))) score = 4;
            if (score >= 0) scored.push({ hero, score });
        }

        scored.sort((a, b) => a.score - b.score || a.hero.name.localeCompare(b.hero.name, 'fr'));
        return scored.slice(0, limit).map(entry => entry.hero);
    }

    static getHeroesByPublisher(publisher) {
        return HeroProvider.heroes.filter(hero => hero.publisher === publisher);
    }

    static getPublishers() {
        return [...new Set(HeroProvider.heroes.map(hero => hero.publisher).filter(Boolean))];
    }

    static loadFavorites() {
        try {
            const data = localStorage.getItem(HeroProvider.favoritesKey);
            return new Map(JSON.parse(data || '[]'));
        } catch (error) {
            console.error('Erreur chargement favoris:', error);
            return new Map();
        }
    }

    static saveFavorites() {
        try {
            const data = JSON.stringify(Array.from(HeroProvider.favorites.entries()));
            localStorage.setItem(HeroProvider.favoritesKey, data);
        } catch (error) {
            console.error('Erreur sauvegarde favoris:', error);
        }
    }

    static addFavorite(hero) {
        HeroProvider.favorites.set(hero.id, hero);
        HeroProvider.saveFavorites();
    }

    static removeFavorite(heroId) {
        HeroProvider.favorites.delete(heroId);
        HeroProvider.saveFavorites();
    }

    static isFavorite(heroId) {
        return HeroProvider.favorites.has(heroId);
    }

    // Les favoris gardent une copie du héros ; on préfère la version à jour de la base
    static getFavoriteHeroes() {
        return Array.from(HeroProvider.favorites.entries())
            .map(([id, stored]) => HeroProvider.getHeroById(id) || stored)
            .filter(Boolean);
    }

    static getFavoriteCount() {
        return HeroProvider.favorites.size;
    }

    static toggleFavorite(hero) {
        const isFavorite = !HeroProvider.isFavorite(hero.id);
        if (isFavorite) {
            HeroProvider.addFavorite(hero);
        } else {
            HeroProvider.removeFavorite(hero.id);
        }
        window.dispatchEvent(new CustomEvent('nexus:favorites', {
            detail: { id: hero.id, isFavorite, count: HeroProvider.favorites.size }
        }));
        return isFavorite;
    }

    static addRating(heroId, score, comment = '') {
        const hero = HeroProvider.getHeroById(heroId);
        if (!hero) return;

        const rating = {
            score: Math.max(1, Math.min(5, score)),
            comment,
            date: new Date().toISOString()
        };

        if (!hero.ratings) hero.ratings = [];
        hero.ratings.push(rating);
        HeroProvider.updateAverageRating(heroId);
        HeroProvider.saveRatings();
        return rating;
    }

    static getRatings(heroId) {
        const hero = HeroProvider.getHeroById(heroId);
        return hero ? (hero.ratings || []) : [];
    }

    static updateAverageRating(heroId) {
        const hero = HeroProvider.getHeroById(heroId);
        if (!hero || !hero.ratings || hero.ratings.length === 0) {
            if (hero) hero.averageRating = 0;
            return;
        }
        const average = hero.ratings.reduce((sum, r) => sum + r.score, 0) / hero.ratings.length;
        hero.averageRating = Math.round(average * 10) / 10;
    }

    // Seuls les héros notés sont stockés (quelques octets au lieu de 731 entrées vides)
    static saveRatings() {
        try {
            const ratingsData = HeroProvider.heroes
                .filter(h => h.ratings && h.ratings.length > 0)
                .map(h => ({ id: h.id, ratings: h.ratings }));
            localStorage.setItem(HeroProvider.ratingsKey, JSON.stringify(ratingsData));
        } catch (error) {
            console.error('Erreur sauvegarde notations:', error);
        }
    }

    static loadRatings() {
        try {
            const data = localStorage.getItem(HeroProvider.ratingsKey);
            if (!data) return;
            const ratingsData = JSON.parse(data);
            if (!Array.isArray(ratingsData)) return;
            ratingsData.forEach(rd => {
                const hero = HeroProvider.getHeroById(rd.id);
                if (hero && Array.isArray(rd.ratings)) {
                    hero.ratings = rd.ratings;
                    HeroProvider.updateAverageRating(hero.id);
                }
            });
            // Ancien format (une entrée par héros, même vide) : réécrit en format compact
            if (ratingsData.some(rd => !rd.ratings || rd.ratings.length === 0)) {
                HeroProvider.saveRatings();
            }
        } catch (error) {
            console.error('Erreur chargement notations:', error);
        }
    }

    // ---------- Export / import (console opérateur) ----------

    static exportData() {
        return {
            format: 'nexus-export',
            version: 1,
            exportedAt: new Date().toISOString(),
            favorites: Array.from(HeroProvider.favorites.keys()),
            teams: HeroProvider.teamsExport ? HeroProvider.teamsExport() : [],
            ratings: HeroProvider.heroes
                .filter(h => h.ratings && h.ratings.length > 0)
                .map(h => ({ id: h.id, name: h.name, ratings: h.ratings }))
        };
    }

    // Fusion : favoris ajoutés, avis ajoutés sans doublon. Renvoie le bilan.
    static importData(data) {
        if (!data || data.format !== 'nexus-export' || !Array.isArray(data.favorites) || !Array.isArray(data.ratings)) {
            throw new Error('Fichier non reconnu : export N.E.X.U.S. attendu.');
        }
        let favorites = 0;
        let ratings = 0;
        if (HeroProvider.teamsImport && Array.isArray(data.teams)) HeroProvider.teamsImport(data.teams);

        data.favorites.forEach(rawId => {
            const hero = HeroProvider.getHeroById(rawId);
            if (hero && !HeroProvider.isFavorite(hero.id)) {
                HeroProvider.favorites.set(hero.id, hero);
                favorites += 1;
            }
        });

        data.ratings.forEach(entry => {
            const hero = HeroProvider.getHeroById(entry?.id);
            if (!hero || !Array.isArray(entry.ratings)) return;
            if (!hero.ratings) hero.ratings = [];
            const seen = new Set(hero.ratings.map(r => `${r.date}|${r.score}|${r.comment}`));
            entry.ratings.forEach(r => {
                const score = Math.round(Number(r?.score));
                if (!Number.isFinite(score) || score < 1 || score > 5) return;
                const rating = {
                    score,
                    comment: String(r.comment ?? '').slice(0, CONFIG.ui.ratingMaxLength),
                    date: typeof r.date === 'string' && !Number.isNaN(Date.parse(r.date)) ? r.date : new Date().toISOString()
                };
                const key = `${rating.date}|${rating.score}|${rating.comment}`;
                if (seen.has(key)) return;
                seen.add(key);
                hero.ratings.push(rating);
                ratings += 1;
            });
            HeroProvider.updateAverageRating(hero.id);
        });

        HeroProvider.saveFavorites();
        HeroProvider.saveRatings();
        return { favorites, ratings };
    }
}
