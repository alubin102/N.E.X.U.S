class Error404 {
    constructor() {
        this.title = 'Page introuvable';
    }

    render() {
        return `
            <section class="error-404">
                <div class="error-container">
                    <p class="error-code" aria-hidden="true">404</p>
                    <h1 data-view-title>Accès refusé : secteur inexistant</h1>
                    <p>Cette adresse ne correspond à aucun secteur de la base. Elle a peut-être été déplacée ou effacée.</p>
                    <div class="error-actions">
                        <a href="#/" class="btn btn-primary">Retour à l'accueil</a>
                        <a href="#/heroes" class="btn btn-secondary">Voir les super-héros</a>
                    </div>
                </div>
            </section>`;
    }
}

export default Error404;
