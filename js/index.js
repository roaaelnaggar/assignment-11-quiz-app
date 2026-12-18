

import Quiz from "./quiz.js";
import Question from "./question.js";

// ======> DOM elements
const quizOptionsForm = document.getElementById("quizOptions");
const playerNameInput = document.getElementById("playerName");
const categoryInput = document.getElementById("categoryMenu");
const difficultyOptions = document.getElementById("difficultyOptions");
const questionsNumber = document.getElementById("questionsNumber");
const startQuizBtn = document.getElementById("startQuiz");
const questionsContainer = document.querySelector(".questions-container");

let currentQuiz = null;

// ======> loading
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
}

function hideLoading() {
  const loading = document.querySelector(".loading-overlay");

  if (loading) {
    loading.remove();
  }
}

// ======> error card
function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message"></p>
      <button class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>
  `;

  // textContent so the message is safe
  questionsContainer.querySelector(".error-message").textContent = message;

  const retryBtn = questionsContainer.querySelector(".retry-btn");
  retryBtn.addEventListener("click", resetToStart);
}

// ======> form validation
function validateForm() {
  const value = questionsNumber.value;

  if (value === "") {
    return { isValid: false, error: "Please enter the number of questions." };
  }

  const number = Number(value);

  if (number < 1) {
    return { isValid: false, error: "Minimum number of questions is 1." };
  }

  if (number > 50) {
    return { isValid: false, error: "Maximum number of questions is 50." };
  }

  return { isValid: true, error: null };
}

function showFormError(message) {
  // remove the old one if it is still there
  const oldError = quizOptionsForm.querySelector(".form-error");
  if (oldError) {
    oldError.remove();
  }

  const errorDiv = document.createElement("div");
  errorDiv.className = "form-error";
  errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> `;
  errorDiv.append(message);

  quizOptionsForm.insertBefore(errorDiv, startQuizBtn);

  // fade out then remove after 3 seconds
  setTimeout(() => {
    errorDiv.classList.add("fade-out");

    setTimeout(() => {
      errorDiv.remove();
    }, 300);
  }, 3000);
}

// ======> back to the start
function resetToStart() {
  questionsContainer.innerHTML = "";
  quizOptionsForm.reset();

  // the custom selects are not reset by form.reset() so do it by hand
  categoryInput.value = "";
  difficultyOptions.value = "easy";
  questionsNumber.value = 10;
  resetCustomSelect("categorySelect");
  resetCustomSelect("difficultySelect");

  quizOptionsForm.classList.remove("hidden");
  currentQuiz = null;
}

function resetCustomSelect(id) {
  const select = document.getElementById(id);
  const firstOption = select.querySelector(".custom-select-option");

  // the first option is the default in both selects
  const options = select.querySelectorAll(".custom-select-option");
  options.forEach((option) => option.classList.remove("selected"));
  firstOption.classList.add("selected");

  select.dataset.value = firstOption.dataset.value;
  select.querySelector(".custom-select-text").textContent = firstOption.textContent.trim();
  select.querySelector(".custom-select-icon").innerHTML = firstOption.querySelector("i").outerHTML;
}

// ======> start the quiz
async function startQuiz() {
  const validation = validateForm();

  if (!validation.isValid) {
    showFormError(validation.error);
    return;
  }

  const playerName = playerNameInput.value.trim() || "Player";
  const category = categoryInput.value;
  const difficulty = difficultyOptions.value;
  const numberOfQuestions = Number(questionsNumber.value);

  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);

  quizOptionsForm.classList.add("hidden");
  showLoading();

  try {
    await currentQuiz.getQuestions();
    hideLoading();

    if (currentQuiz.questions.length > 0) {
      // the api can give less questions than we asked for
      currentQuiz.numberOfQuestions = currentQuiz.questions.length;

      const firstQuestion = new Question(currentQuiz, questionsContainer, resetToStart);
      firstQuestion.displayQuestion();
    } else {
      showError("No questions found, try different options.");
    }
  } catch (error) {
    hideLoading();
    showError(error.message || "Failed to load questions. Please try again.");
  }
}

// ======> events
startQuizBtn.addEventListener("click", startQuiz);

questionsNumber.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    startQuiz();
  }
});
