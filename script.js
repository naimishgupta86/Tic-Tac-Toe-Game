/* ──────────────────────────────────────
   TIC-TAC-TOE  —  script.js
────────────────────────────────────── */

// ── DOM refs ──────────────────────────
const setupScreen     = document.getElementById('setup-screen');
const gameScreen      = document.getElementById('game-screen');
const resultOverlay   = document.getElementById('result-overlay');

const player1Input    = document.getElementById('player1');
const player2Input    = document.getElementById('player2');
const startBtn        = document.getElementById('start-btn');

const nameP1El        = document.getElementById('name-p1');
const nameP2El        = document.getElementById('name-p2');
const winsP1El        = document.getElementById('wins-p1');
const winsP2El        = document.getElementById('wins-p2');
const lossesP1El      = document.getElementById('losses-p1');
const lossesP2El      = document.getElementById('losses-p2');

const scoreCardP1     = document.getElementById('score-p1');
const scoreCardP2     = document.getElementById('score-p2');
const turnIndicator   = document.getElementById('turn-text');

const boardEl         = document.getElementById('board');
const cells           = document.querySelectorAll('.cell');
const winLineSvg      = document.getElementById('win-line-svg');
const winLine         = document.getElementById('win-line');

const nextRoundBtn    = document.getElementById('next-round-btn');
const newGameBtn      = document.getElementById('new-game-btn');

const resultIcon      = document.getElementById('result-icon');
const resultTitle     = document.getElementById('result-title');
const resultName      = document.getElementById('result-name');
const continueBtn     = document.getElementById('continue-btn');

// ── Game state ────────────────────────
const WIN_COMBOS = [
  [0,1,2],[3,4,5],[6,7,8], // rows
  [0,3,6],[1,4,7],[2,5,8], // cols
  [0,4,8],[2,4,6]          // diagonals
];

let board       = Array(9).fill(null); // null | 'X' | 'O'
let currentTurn = 'X';                 // 'X' | 'O'
let gameOver    = false;
let players     = { X: '', O: '' };
let scores      = { X: { wins: 0, losses: 0 }, O: { wins: 0, losses: 0 } };

// ── Win-line geometry helpers ─────────
// Maps a combo to SVG line start/end in a 300×300 viewBox
// (3 cells × 92px + 2 gaps × 10px = 296 → ~300 viewBox)
const CELL_SIZE = 92;
const GAP       = 10;
const UNIT      = CELL_SIZE + GAP;
const OFFSET    = CELL_SIZE / 2; // centre of cell

function cellCenter(idx) {
  const col = idx % 3;
  const row = Math.floor(idx / 3);
  return {
    x: col * UNIT + OFFSET,
    y: row * UNIT + OFFSET
  };
}

// ── Helpers ───────────────────────────
function opponent(player) { return player === 'X' ? 'O' : 'X'; }

function checkWinner(b) {
  for (const combo of WIN_COMBOS) {
    const [a, c, d] = combo;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) {
      return { winner: b[a], combo };
    }
  }
  if (b.every(cell => cell !== null)) return { winner: 'DRAW', combo: null };
  return null;
}

function updateTurnUI() {
  const name = currentTurn === 'X' ? players.X : players.O;
  turnIndicator.textContent = `${currentTurn}'s Turn — ${name}`;
  scoreCardP1.classList.toggle('inactive', currentTurn !== 'X');
  scoreCardP2.classList.toggle('inactive', currentTurn !== 'O');
}

function updateScoreUI() {
  winsP1El.textContent   = scores.X.wins;
  lossesP1El.textContent = scores.X.losses;
  winsP2El.textContent   = scores.O.wins;
  lossesP2El.textContent = scores.O.losses;
}

// ── Board rendering ───────────────────
function renderBoard() {
  cells.forEach((cell, i) => {
    cell.textContent = board[i] || '';
    cell.className   = 'cell';
    if (board[i] === 'X') cell.classList.add('x-cell', 'taken');
    if (board[i] === 'O') cell.classList.add('o-cell', 'taken');
  });
}

function markWinCells(combo) {
  combo.forEach(i => cells[i].classList.add('win-cell'));
}

function drawWinLine(combo) {
  const start = cellCenter(combo[0]);
  const end   = cellCenter(combo[2]);

  // Extend line slightly beyond the cells
  const dx  = end.x - start.x;
  const dy  = end.y - start.y;
  const len = Math.sqrt(dx*dx + dy*dy) || 1;
  const ex  = (dx / len) * 18;
  const ey  = (dy / len) * 18;

  winLine.setAttribute('x1', start.x - ex);
  winLine.setAttribute('y1', start.y - ey);
  winLine.setAttribute('x2', end.x   + ex);
  winLine.setAttribute('y2', end.y   + ey);

  // Compute actual stroke length for dash animation
  const lineLen = Math.sqrt(
    Math.pow(end.x - start.x + 2*ex, 2) +
    Math.pow(end.y - start.y + 2*ey, 2)
  ) + 36;

  winLine.style.strokeDasharray  = lineLen;
  winLine.style.strokeDashoffset = lineLen;
  winLine.style.transition       = 'none';
  // Force reflow
  winLine.getBoundingClientRect();
  winLine.style.transition       = 'stroke-dashoffset 0.45s ease';
  winLine.style.strokeDashoffset = 0;
}

function clearWinLine() {
  winLine.setAttribute('x1', 0); winLine.setAttribute('y1', 0);
  winLine.setAttribute('x2', 0); winLine.setAttribute('y2', 0);
  winLine.classList.remove('draw');
}

// ── Result overlay ────────────────────
function showResult(result) {
  if (result.winner === 'DRAW') {
    resultIcon.textContent  = '🤝';
    resultTitle.textContent = 'IT\'S A DRAW';
    resultName.textContent  = 'No winner';
    resultName.style.color  = 'var(--muted)';
  } else {
    const winnerName = result.winner === 'X' ? players.X : players.O;
    resultIcon.textContent  = '🏆';
    resultTitle.textContent = 'WINNER';
    resultName.textContent  = winnerName;
    resultName.style.color  = result.winner === 'X'
      ? 'var(--x-color)' : 'var(--o-color)';
  }
  resultOverlay.classList.remove('hidden');
}

// ── Cell click handler ────────────────
function handleCellClick(e) {
  const cell = e.currentTarget;
  const idx  = parseInt(cell.dataset.index);

  if (gameOver || board[idx]) return;

  board[idx] = currentTurn;
  cell.textContent = currentTurn;
  cell.classList.add(currentTurn === 'X' ? 'x-cell' : 'o-cell', 'taken', 'cell-pop');
  cell.addEventListener('animationend', () => cell.classList.remove('cell-pop'), { once: true });

  const result = checkWinner(board);

  if (result) {
    gameOver = true;

    if (result.winner !== 'DRAW') {
      const win  = result.winner;
      const lose = opponent(win);
      scores[win].wins++;
      scores[lose].losses++;
      updateScoreUI();
      markWinCells(result.combo);
      drawWinLine(result.combo);
    }

    nextRoundBtn.disabled = false;
    setTimeout(() => showResult(result), result.winner === 'DRAW' ? 300 : 700);
    return;
  }

  currentTurn = opponent(currentTurn);
  updateTurnUI();
}

// ── Reset board only ──────────────────
function resetBoard() {
  board       = Array(9).fill(null);
  gameOver    = false;
  currentTurn = 'X';

  clearWinLine();
  renderBoard();
  updateTurnUI();
  nextRoundBtn.disabled = true;
  resultOverlay.classList.add('hidden');
}

// ── Full new game ─────────────────────
function fullReset() {
  scores = { X: { wins: 0, losses: 0 }, O: { wins: 0, losses: 0 } };
  updateScoreUI();
  resetBoard();
  showSetup();
}

function showSetup() {
  gameScreen.classList.add('hidden');
  setupScreen.classList.remove('hidden');
  resultOverlay.classList.add('hidden');
}

function showGame() {
  setupScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
}

// ── Event listeners ───────────────────
startBtn.addEventListener('click', () => {
  const p1 = player1Input.value.trim() || 'Player 1';
  const p2 = player2Input.value.trim() || 'Player 2';

  players.X = p1;
  players.O = p2;

  nameP1El.textContent = p1;
  nameP2El.textContent = p2;

  showGame();
  resetBoard();
});

// Allow Enter key on inputs
[player1Input, player2Input].forEach(input => {
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') startBtn.click();
  });
});

cells.forEach(cell => cell.addEventListener('click', handleCellClick));

nextRoundBtn.addEventListener('click', () => {
  resultOverlay.classList.add('hidden');
  resetBoard();
});

newGameBtn.addEventListener('click', fullReset);

continueBtn.addEventListener('click', () => {
  resultOverlay.classList.add('hidden');
  resetBoard();
});

// ── Init ──────────────────────────────
nextRoundBtn.disabled = true;