const CONFIG = {
    app: {
        name: 'N.E.X.U.S.',
        version: '2.0.0',
        repository: 'https://github.com/alubin102/N.E.X.U.S.',
        operator: 'Antonin Lubin',
        // Niveau d'accréditation affiché partout (boot, accueil)
        clearance: 7
    },

    api: {
        // Relais du Worker : la clé SuperHero API reste côté serveur
        heroEndpoint: '/api/hero',
        maxHeroId: 731,
        requestBatchSize: 12,
        requestRetries: 2,
        retryDelay: 300,
        requestTimeout: 10000,
        cacheVersion: 4
    },

    storage: {
        cache: 'hero_cache',
        favorites: 'hero_favorites',
        ratings: 'hero_ratings',
        history: 'nexus_history',
        prefs: 'nexus_prefs',
        bootSeen: 'nexus_boot_seen'
    },

    ui: {
        pageSize: 24,
        debounceSearchDelay: 200,
        ratingMaxLength: 200,
        historySize: 10
    }
};

export default CONFIG;
