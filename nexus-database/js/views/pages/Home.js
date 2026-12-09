import CONFIG from '../../config.js';

class Home {
    constructor() {
        this.title = '';
    }

    async render() {
        const lastUpdated = new Date().toLocaleTimeString('fr-FR');

        return `
            <section class="home-section">
                <div class="home-hero terminal-screen">
                    <div class="sys-status">
                        <span>[ SYS.OP : ONLINE ]</span>
                        <span>ACCRÉDITATION : NIVEAU ${CONFIG.app.clearance}</span>
                        <span>RÉSEAU : SÉCURISÉ</span>
                        <span>TIMESTAMP : <time id="home-clock">${lastUpdated}</time></span>
                    </div>

                    <h1 data-view-title class="home-title">
                        <span class="typing-text">ACCÈS AUTORISÉ : N.E.X.U.S.</span><span class="cursor" aria-hidden="true"></span>
                    </h1>
                    <p class="tagline">Système global d'identification des menaces métahumaines</p>

                    <div class="terminal-logs">
                        <p>&gt; Initialisation du protocole de sécurité... <span class="text-ok">[OK]</span></p>
                        <p>&gt; Décryptage des dossiers classifiés... <span class="text-ok">[OK]</span></p>
                        <p>&gt; Connexion au réseau satellite tactique... <span class="text-ok">[ÉTABLIE]</span></p>
                        <p class="blink-text">&gt; En attente de commande opérateur_</p>
                    </div>

                    <div class="home-actions">
                        <a href="#/heroes" class="btn btn-primary">[ INITIALISER LA RECHERCHE ]</a>
                        <a href="#/favorites" class="btn btn-secondary">[ ACCÉDER AUX FAVORIS ]</a>
                    </div>
                </div>
            </section>
        `;
    }
}

export default Home;
