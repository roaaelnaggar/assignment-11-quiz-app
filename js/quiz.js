/**
 * QUIZ CLASS
 * keeps the whole game data (score, questions, current question)
 */

export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  // get the questions from the api
  async getQuestions() {
    const url = this.buildApiUrl();
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Network error: " + response.status);
    }

    const data = await response.json();

    // response codes from the docs
    if (data.response_code === 1) {
      throw new Error("Not enough questions for these options, try fewer questions or another category.");
    }

    if (data.response_code === 5) {
      throw new Error("Too many requests, wait 5 seconds then try again.");
    }

    if (data.response_code !== 0) {
      throw new Error("Something is wrong with the request, try again.");
    }

    this.questions = data.results;
    return this.questions;
  }

  buildApiUrl() {
    const params = new URLSearchParams();
    params.append("amount", this.numberOfQuestions);
    params.append("difficulty", this.difficulty);

    // empty category means random
    if (this.category) {
      params.append("category", this.category);
    }

    return "https://opentdb.com/api.php?" + params.toString();
  }

  incrementScore() {
    this.score++;
  }

  getCurrentQuestion() {
    if (this.currentQuestionIndex >= this.questions.length) {
      return null;
    }
    return this.questions[this.currentQuestionIndex];
  }

  nextQuestion() {
    this.currentQuestionIndex++;
    return this.currentQuestionIndex < this.questions.length;
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  saveHighScore() {
    const scores = this.getHighScores();

    const newScore = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toLocaleDateString(),
    };

    scores.push(newScore);
    scores.sort((a, b) => b.percentage - a.percentage);

    // keep top 10 only
    const topTen = scores.slice(0, 10);

    try {
      localStorage.setItem("quizHighScores", JSON.stringify(topTen));
    } catch (error) {
      console.log("could not save the score");
    }
  }

  getHighScores() {
    try {
      const saved = localStorage.getItem("quizHighScores");
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      return [];
    }
  }

  isHighScore() {
    const scores = this.getHighScores();

    if (scores.length < 10) {
      return true;
    }

    const lowest = scores[scores.length - 1].percentage;
    return this.getScorePercentage() > lowest;
  }

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  // returns the results screen html
  endQuiz() {
    const percentage = this.getScorePercentage();
    const isNewRecord = this.isHighScore();

    // save first, then get the list to show
    if (isNewRecord) {
      this.saveHighScore();
    }

    const scores = this.getHighScores();
    const medals = ["gold", "silver", "bronze"];

    let leaderboardItems = "";
    scores.slice(0, 5).forEach((item, i) => {
      leaderboardItems += `
        <li class="leaderboard-item ${medals[i] || ""}">
          <span class="leaderboard-rank">#${i + 1}</span>
          <span class="leaderboard-name">${this.escapeHtml(item.name)}</span>
          <span class="leaderboard-score">${item.percentage}%</span>
        </li>
      `;
    });

    const recordBadge = isNewRecord
      ? `<div class="new-record-badge">
           <i class="fa-solid fa-star"></i> New High Score!
         </div>`
      : "";

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>

        ${recordBadge}

        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">
            ${leaderboardItems}
          </ul>
        </div>

        <div class="action-buttons">
          <button class="btn-restart">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}
