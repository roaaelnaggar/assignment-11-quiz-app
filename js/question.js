/**
 * QUESTION CLASS
 * shows one question, handles the answers and the timer
 */

import { playCorrect, playWrong, playTimeUp } from "./sounds.js";

const TIME_LIMIT = 15;
const WARNING_TIME = 5;

export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map((answer) =>
      this.decodeHtml(answer)
    );
    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = TIME_LIMIT;

    // saved so we can remove it later
    this.keyHandler = (event) => this.handleKey(event);
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.documentElement.textContent;
  }

  // to be safe when we put text inside html
  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML.replace(/"/g, "&quot;");
  }

  shuffleAnswers() {
    const array = [...this.wrongAnswers, this.correctAnswer];

    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }

    return array;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  displayQuestion() {
    const difficulty = this.quiz.difficulty;
    const difficultyIcons = {
      easy: "fa-face-smile",
      medium: "fa-face-meh",
      hard: "fa-skull",
    };

    let answersHtml = "";
    this.allAnswers.forEach((answer, i) => {
      answersHtml += `
        <button class="answer-btn" data-answer="${this.escapeHtml(answer)}">
          <span class="answer-key">${i + 1}</span>
          <span class="answer-text">${this.escapeHtml(answer)}</span>
        </button>
      `;
    });

    const html = `
      <div class="game-card question-card">

        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.escapeHtml(this.category)}</span>
          </div>
          <div class="stat-badge difficulty ${difficulty}">
            <i class="fa-solid ${difficultyIcons[difficulty]}"></i>
            <span>${difficulty}</span>
          </div>
          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
        </div>

        <h2 class="question-text">${this.escapeHtml(this.question)}</h2>

        <div class="answers-grid">
          ${answersHtml}
        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${this.quiz.score}</div>
          </div>
        </div>
      </div>
    `;

    this.container.innerHTML = html;

    // progress width is set from js so the html has no inline style
    this.container.querySelector(".xp-bar-fill").style.width = this.getProgress() + "%";

    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    const buttons = this.container.querySelectorAll(".answer-btn");

    buttons.forEach((button) => {
      button.addEventListener("click", () => this.checkAnswer(button));
    });

    document.addEventListener("keydown", this.keyHandler);
  }

  handleKey(event) {
    const validKeys = this.allAnswers.map((answer, i) => String(i + 1));

    if (!validKeys.includes(event.key)) {
      return;
    }

    const buttons = this.container.querySelectorAll(".answer-btn");
    const button = buttons[Number(event.key) - 1];

    if (button) {
      this.checkAnswer(button);
    }
  }

  removeEventListeners() {
    document.removeEventListener("keydown", this.keyHandler);
  }

  startTimer() {
    const timerBadge = this.container.querySelector(".stat-badge.timer");
    const timerValue = this.container.querySelector(".timer-value");

    this.timerInterval = setInterval(() => {
      this.timeRemaining--;
      timerValue.textContent = this.timeRemaining;

      if (this.timeRemaining <= WARNING_TIME) {
        timerBadge.classList.add("warning");
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    clearInterval(this.timerInterval);
  }

  handleTimeUp() {
    this.answered = true;
    this.removeEventListeners();

    playTimeUp();

    // show the right answer and lock the rest
    this.container.querySelectorAll(".answer-btn").forEach((button) => {
      if (button.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        button.classList.add("correct");
      } else {
        button.classList.add("disabled");
      }
    });

    const card = this.container.querySelector(".question-card");
    const message = document.createElement("div");
    message.className = "time-up-message";
    message.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
    card.appendChild(message);

    this.animateQuestion(500);
  }

  checkAnswer(choiceElement) {
    if (this.answered) {
      return;
    }

    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selected = choiceElement.dataset.answer;
    const isCorrect = selected.toLowerCase() === this.correctAnswer.toLowerCase();

    if (isCorrect) {
      choiceElement.classList.add("correct");
      this.quiz.incrementScore();
      playCorrect();

      // update the score on screen
      this.container.querySelector(".score-item-value").textContent = this.quiz.score;
    } else {
      choiceElement.classList.add("wrong");
      this.highlightCorrectAnswer();
      playWrong();
    }

    // disable the other buttons
    this.container.querySelectorAll(".answer-btn").forEach((button) => {
      const isChosen = button === choiceElement;
      const isRevealed = button.classList.contains("correct-reveal");

      if (!isChosen && !isRevealed) {
        button.classList.add("disabled");
      }
    });

    this.animateQuestion(500);
  }

  highlightCorrectAnswer() {
    this.container.querySelectorAll(".answer-btn").forEach((button) => {
      if (button.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        button.classList.add("correct-reveal");
      }
    });
  }

  getNextQuestion() {
    const hasMore = this.quiz.nextQuestion();

    if (hasMore) {
      const nextQuestion = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQuestion.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();

      const playAgainBtn = this.container.querySelector(".btn-restart");
      playAgainBtn.addEventListener("click", () => this.onQuizEnd());
    }
  }

  animateQuestion(duration) {
    setTimeout(() => {
      const card = this.container.querySelector(".question-card");

      if (card) {
        card.classList.add("exit");
      }

      setTimeout(() => {
        this.getNextQuestion();
      }, duration);
    }, 1500);
  }
}
