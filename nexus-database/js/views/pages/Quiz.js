import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import { heroImageSrc } from '../../components/heroCard.js';
import { buildQuiz, readBest, saveBest, THREAT_CHOICES, QUESTIONS } from '../../services/quiz.js';
import { totalPower, threatLevel } from '../../services/heroStats.js';
import { announce } from '../../components/toast.js';

const esc = Utils.escapeHtml;

// Quiz de 10 questions, entièrement au clavier : boutons natifs, retour d'état annoncé.
class Quiz {
    constructor() {
        this.title = 'Quiz';
    }

    render() {
        return `
            <section class="quiz" aria-labelledby="quiz-title">
                <header class="versus-header">
                    <h1 id="quiz-title" data-view-title>Quiz N.E.X.U.S.</h1>
                    <p class="versus-intro">${QUESTIONS} questions tirées de la base : qui est le plus fort, quel niveau de menace. Meilleur score : <strong id="quiz-best">${readBest()}</strong> sur ${QUESTIONS}.</p>
                </header>
                <div class="quiz-card" id="quiz-card"></div>
            </section>`;
    }

    afterRender() {
        this.card = document.getElementById('quiz-card');
        this.start();
    }

    start() {
        this.questions = buildQuiz(HeroProvider.getAllHeroes());
        this.index = 0;
        this.score = 0;
        this.showQuestion();
    }

    showQuestion() {
        const q = this.questions[this.index];
        const head = `<p class="quiz-progress">Question ${this.index + 1} sur ${this.questions.length} · score ${this.score}</p>`;
        let body;
        if (q.type === 'strongest') {
            body = `
                <h2 id="quiz-q" tabindex="-1">Qui a la puissance totale la plus élevée ?</h2>
                <div class="quiz-choices quiz-duel" role="group" aria-labelledby="quiz-q">
                    ${q.heroes.map(h => `
                        <button type="button" class="quiz-choice" data-answer="${h.id}">
                            <img src="${esc(heroImageSrc(h))}" alt="" width="150" height="200" decoding="async">
                            <span>${esc(h.name)}</span>
                        </button>`).join('')}
                </div>`;
        } else {
            body = `
                <h2 id="quiz-q" tabindex="-1">Quel est le niveau de menace de ${esc(q.hero.name)} ?</h2>
                <img class="quiz-portrait" src="${esc(heroImageSrc(q.hero))}" alt="Portrait de ${esc(q.hero.name)}" width="150" height="200" decoding="async">
                <div class="quiz-choices" role="group" aria-labelledby="quiz-q">
                    ${THREAT_CHOICES.map(c => `<button type="button" class="quiz-choice quiz-choice-text" data-answer="${c.key}">${c.label}</button>`).join('')}
                </div>`;
        }
        this.card.innerHTML = `${head}${body}<p class="quiz-feedback" role="status"></p><div class="quiz-next"></div>`;
        this.card.querySelectorAll('[data-answer]').forEach(btn => btn.addEventListener('click', () => this.answer(btn)));
        this.card.querySelector('#quiz-q').focus({ preventScroll: true });
    }

    answer(btn) {
        const q = this.questions[this.index];
        const given = btn.dataset.answer;
        const ok = String(q.answer) === given;
        if (ok) this.score += 1;
        this.card.querySelectorAll('[data-answer]').forEach(b => {
            b.disabled = true;
            if (String(q.answer) === b.dataset.answer) b.classList.add('is-right');
            else if (b === btn) b.classList.add('is-wrong');
        });
        let explain;
        if (q.type === 'strongest') {
            const [a, b] = q.heroes;
            const best = q.answer === a.id ? a : b;
            explain = `${best.name} l'emporte : ${totalPower(a)} contre ${totalPower(b)} pour ${a.name} et ${b.name}.`;
        } else {
            explain = `${q.hero.name} : menace ${threatLevel(q.hero).label}.`;
        }
        const message = `${ok ? 'Bonne réponse.' : 'Mauvaise réponse.'} ${explain}`;
        this.card.querySelector('.quiz-feedback').textContent = message;
        const last = this.index === this.questions.length - 1;
        this.card.querySelector('.quiz-next').innerHTML = `<button type="button" class="btn btn-primary" data-next>${last ? 'Voir le score' : 'Question suivante'}</button>`;
        const next = this.card.querySelector('[data-next]');
        next.addEventListener('click', () => (last ? this.finish() : (this.index += 1, this.showQuestion())));
        next.focus();
    }

    finish() {
        const { best, isNew } = saveBest(this.score);
        document.getElementById('quiz-best').textContent = best;
        const text = `Score final : ${this.score} sur ${this.questions.length}.${isNew ? ' Nouveau record !' : ` Meilleur score : ${best}.`}`;
        this.card.innerHTML = `
            <h2 id="quiz-q" tabindex="-1">Terminé</h2>
            <p class="quiz-final" role="status">${esc(text)}</p>
            <div class="quiz-next"><button type="button" class="btn btn-primary" data-again>Rejouer</button> <a class="btn btn-secondary" href="#/">Accueil</a></div>`;
        announce(text);
        this.card.querySelector('#quiz-q').focus();
        this.card.querySelector('[data-again]').addEventListener('click', () => this.start());
    }

    static skeleton() {
        return '<section class="quiz"><header class="versus-header"><h1 data-view-title>Quiz N.E.X.U.S.</h1></header></section>';
    }
}

export default Quiz;
