const canvas = document.getElementById("pong-canvas");
const ctx = canvas.getContext("2d");

const scoreLeftEl = document.getElementById("score-left");
const scoreRightEl = document.getElementById("score-right");
const statusMessage = document.getElementById("status-message");
const btnStart = document.getElementById("btn-start");
const btnPause = document.getElementById("btn-pause");
const btnReset = document.getElementById("btn-reset");
const clockEl = document.getElementById("clock");

const PADDLE_WIDTH = 12;
const PADDLE_HEIGHT = 80;
const BALL_SIZE = 10;
const PADDLE_SPEED = 6;
const WIN_SCORE = 5;

let gameState = "idle"; // idle | playing | paused | gameover
let animationId = null;

const keys = {
  w: false,
  s: false,
  ArrowUp: false,
  ArrowDown: false,
};

const paddleLeft = {
  x: 16,
  y: canvas.height / 2 - PADDLE_HEIGHT / 2,
  width: PADDLE_WIDTH,
  height: PADDLE_HEIGHT,
  score: 0,
};

const paddleRight = {
  x: canvas.width - 16 - PADDLE_WIDTH,
  y: canvas.height / 2 - PADDLE_HEIGHT / 2,
  width: PADDLE_WIDTH,
  height: PADDLE_HEIGHT,
  score: 0,
};

const ball = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  dx: 4,
  dy: 3,
  size: BALL_SIZE,
};

function resetBall(direction = 1) {
  ball.x = canvas.width / 2;
  ball.y = canvas.height / 2;
  const angle = (Math.random() * Math.PI) / 3 - Math.PI / 6;
  const speed = 4 + Math.random() * 2;
  ball.dx = Math.cos(angle) * speed * direction;
  ball.dy = Math.sin(angle) * speed;
}

function resetGame() {
  paddleLeft.score = 0;
  paddleRight.score = 0;
  paddleLeft.y = canvas.height / 2 - PADDLE_HEIGHT / 2;
  paddleRight.y = canvas.height / 2 - PADDLE_HEIGHT / 2;
  updateScoreDisplay();
  resetBall(Math.random() > 0.5 ? 1 : -1);
  gameState = "idle";
  setStatus("Press Start Game to begin");
  draw();
}

function updateScoreDisplay() {
  scoreLeftEl.textContent = paddleLeft.score;
  scoreRightEl.textContent = paddleRight.score;
}

function setStatus(msg) {
  statusMessage.textContent = msg;
}

function drawRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function draw() {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Center dashed line
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();
  ctx.setLineDash([]);

  // Paddles — classic white
  drawRect(paddleLeft.x, paddleLeft.y, paddleLeft.width, paddleLeft.height, "#fff");
  drawRect(paddleRight.x, paddleRight.y, paddleRight.width, paddleRight.height, "#fff");

  // Ball
  drawRect(ball.x - ball.size / 2, ball.y - ball.size / 2, ball.size, ball.size, "#fff");

  if (gameState === "idle") {
    drawCenterText("PRESS START", "#0f0", 20);
  } else if (gameState === "paused") {
    drawCenterText("PAUSED", "#ff0", 24);
  } else if (gameState === "gameover") {
    const winner = paddleLeft.score >= WIN_SCORE ? "PLAYER 1 WINS!" : "PLAYER 2 WINS!";
    drawCenterText(winner, "#0f0", 18);
    drawCenterText("Press Reset to play again", "#888", 11, 30);
  }
}

function drawCenterText(text, color, size, yOffset = 0) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px "Courier New", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + yOffset);
}

function movePaddles() {
  if (keys.w) paddleLeft.y -= PADDLE_SPEED;
  if (keys.s) paddleLeft.y += PADDLE_SPEED;
  if (keys.ArrowUp) paddleRight.y -= PADDLE_SPEED;
  if (keys.ArrowDown) paddleRight.y += PADDLE_SPEED;

  paddleLeft.y = clamp(paddleLeft.y, 0, canvas.height - paddleLeft.height);
  paddleRight.y = clamp(paddleRight.y, 0, canvas.height - paddleRight.height);
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function updateBall() {
  ball.x += ball.dx;
  ball.y += ball.dy;

  // Top / bottom walls
  if (ball.y - ball.size / 2 <= 0 || ball.y + ball.size / 2 >= canvas.height) {
    ball.dy *= -1;
    ball.y = clamp(ball.y, ball.size / 2, canvas.height - ball.size / 2);
  }

  // Left paddle collision
  if (
    ball.x - ball.size / 2 <= paddleLeft.x + paddleLeft.width &&
    ball.x + ball.size / 2 >= paddleLeft.x &&
    ball.y >= paddleLeft.y &&
    ball.y <= paddleLeft.y + paddleLeft.height &&
    ball.dx < 0
  ) {
    const hitPos = (ball.y - paddleLeft.y) / paddleLeft.height - 0.5;
    ball.dx = Math.abs(ball.dx) * 1.05;
    ball.dy = hitPos * 8;
    ball.x = paddleLeft.x + paddleLeft.width + ball.size / 2;
  }

  // Right paddle collision
  if (
    ball.x + ball.size / 2 >= paddleRight.x &&
    ball.x - ball.size / 2 <= paddleRight.x + paddleRight.width &&
    ball.y >= paddleRight.y &&
    ball.y <= paddleRight.y + paddleRight.height &&
    ball.dx > 0
  ) {
    const hitPos = (ball.y - paddleRight.y) / paddleRight.height - 0.5;
    ball.dx = -Math.abs(ball.dx) * 1.05;
    ball.dy = hitPos * 8;
    ball.x = paddleRight.x - ball.size / 2;
  }

  // Score
  if (ball.x < 0) {
    paddleRight.score++;
    updateScoreDisplay();
    checkWin();
    resetBall(1);
  } else if (ball.x > canvas.width) {
    paddleLeft.score++;
    updateScoreDisplay();
    checkWin();
    resetBall(-1);
  }
}

function checkWin() {
  if (paddleLeft.score >= WIN_SCORE) {
    gameState = "gameover";
    setStatus("Player 1 wins! Press Reset to play again.");
  } else if (paddleRight.score >= WIN_SCORE) {
    gameState = "gameover";
    setStatus("Player 2 wins! Press Reset to play again.");
  }
}

function gameLoop() {
  if (gameState === "playing") {
    movePaddles();
    updateBall();
  }
  draw();
  animationId = requestAnimationFrame(gameLoop);
}

function startGame() {
  if (gameState === "gameover") return;
  gameState = "playing";
  setStatus("Game in progress — first to 5 wins!");
}

function pauseGame() {
  if (gameState === "playing") {
    gameState = "paused";
    setStatus("Game paused — press Pause again to resume");
    btnPause.textContent = "Resume";
  } else if (gameState === "paused") {
    gameState = "playing";
    setStatus("Game in progress — first to 5 wins!");
    btnPause.textContent = "Pause";
  }
}

// ── Event Listeners ──

document.addEventListener("keydown", (e) => {
  if (e.key in keys) {
    keys[e.key] = true;
    e.preventDefault();
  }
  if (e.key === " " && gameState !== "idle" && gameState !== "gameover") {
    pauseGame();
    e.preventDefault();
  }
});

document.addEventListener("keyup", (e) => {
  if (e.key in keys) keys[e.key] = false;
});

btnStart.addEventListener("click", () => {
  btnStart.classList.add("pressed");
  setTimeout(() => btnStart.classList.remove("pressed"), 100);
  startGame();
});

btnPause.addEventListener("click", () => {
  btnPause.classList.add("pressed");
  setTimeout(() => btnPause.classList.remove("pressed"), 100);
  pauseGame();
});

btnReset.addEventListener("click", () => {
  btnReset.classList.add("pressed");
  setTimeout(() => btnReset.classList.remove("pressed"), 100);
  btnPause.textContent = "Pause";
  resetGame();
});

// Win95 clock in taskbar
function updateClock() {
  const now = new Date();
  let hours = now.getHours();
  const minutes = now.getMinutes().toString().padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  clockEl.textContent = `${hours}:${minutes} ${ampm}`;
}

updateClock();
setInterval(updateClock, 1000);

// Title bar close button
document.querySelector(".title-btn-close").addEventListener("click", () => {
  setStatus("Nice try — you can't close Pong95!");
});

resetGame();
gameLoop();
