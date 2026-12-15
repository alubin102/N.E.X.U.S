class DataError {
    constructor() {
        this.title = 'Échec de chargement des données';
    }

    render() {
        return `
            <section class="error-404 data-error">
                <div class="error-container">
                    <p class="error-code" aria-hidden="true">!</p>
                    <h1 data-view-title>Liaison perdue : la base ne répond pas</h1>
                    <p>Les dossiers n'ont pas pu être chargés. Vérifiez la connexion, puis réessayez.</p>
                    <div class="error-actions">
                        <button type="button" class="btn btn-primary" data-retry>Réessayer</button>
                        <a href="#/favorites" class="btn btn-secondary">Mes favoris</a>
                    </div>
                </div>
            </section>`;
    }
}

export default DataError;
