/**
 * Foco & Rotina PWA - Main Application Logic
 */

// --- STATE MANAGEMENT & LOCAL STORAGE ---

const STATE = {
  tasks: JSON.parse(localStorage.getItem('fr_tasks')) || [],
  shopping: JSON.parse(localStorage.getItem('fr_shopping')) || [],
  pomodoro: JSON.parse(localStorage.getItem('fr_pomodoro')) || {
    timeLeft: 25 * 60,
    mode: 'foco', // 'foco', 'pausaCurta', 'pausaLonga'
    isRunning: false,
    continuous: false
  }
};

const POMODORO_DURATIONS = {
  foco: 25 * 60,
  pausaCurta: 5 * 60,
  pausaLonga: 15 * 60
};

let timerInterval = null;

function saveState(key) {
  localStorage.setItem(`fr_${key}`, JSON.stringify(STATE[key]));
}

// --- ROUTING / TAB NAVIGATION ---

const tabBtns = document.querySelectorAll('.tab-btn');
const views = document.querySelectorAll('.view-section');

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    // Update active tab button
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Show correct view
    const targetId = btn.getAttribute('data-target');
    views.forEach(view => {
      view.classList.remove('active');
      if (view.id === targetId) {
        view.classList.add('active');
        updateHeader(targetId);
      }
    });
  });
});

function updateHeader(tabId) {
  const titleEl = document.getElementById('header-title');
  if (tabId === 'tab-tarefas') titleEl.textContent = 'Brain Dump';
  else if (tabId === 'tab-foco') titleEl.textContent = 'Foco';
  else if (tabId === 'tab-compras') titleEl.textContent = 'Lista de Compras';
}

// Initial routing setup
updateHeader('tab-tarefas');


// --- TAB 1: TAREFAS (Brain Dump) ---

const taskInput = document.getElementById('task-input');
const addTaskBtn = document.getElementById('add-task-btn');
const taskListPending = document.getElementById('task-list-pending');
const taskListCompleted = document.getElementById('task-list-completed');

let audioCtx = null;

function playSound(type) {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  const now = audioCtx.currentTime;

  if (type === 'add') {
    // Pop sound
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.1);
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.3, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (type === 'complete') {
    // Ding sound
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.setValueAtTime(800, now + 0.1);
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.2, now + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === 'delete') {
    // Fast low sound
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.2, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  }
}


function renderTasks() {
  taskListPending.innerHTML = '';
  taskListCompleted.innerHTML = '';

  // Sort: newest first
  const sortedTasks = [...STATE.tasks].sort((a, b) => b.id - a.id);

  sortedTasks.forEach(task => {
    const li = document.createElement('li');
    li.className = `list-item ${task.completed ? 'completed' : ''}`;

    li.innerHTML = `
      <div class="checkbox" onclick="toggleTask(${task.id})">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
      </div>
      <div class="item-content">
        <span class="item-text">${task.text}</span>
        ${task.tag ? `<div class="item-meta"><span class="date-tag">${task.tag}</span></div>` : ''}
      </div>
      <button class="delete-btn" onclick="deleteTask(${task.id})" aria-label="Excluir">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
      </button>
    `;

    if (task.completed) {
      taskListCompleted.appendChild(li);
    } else {
      taskListPending.appendChild(li);
    }
  });
}

function analyzeTaskText(text) {
  const lowerText = text.toLowerCase();
  if (lowerText.includes('hoje')) return 'Hoje';
  if (lowerText.includes('amanhã') || lowerText.includes('amanha')) return 'Amanhã';
  return '';
}

function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  const newTask = {
    id: Date.now(),
    text: text,
    completed: false,
    tag: analyzeTaskText(text)
  };

  STATE.tasks.push(newTask);
  saveState('tasks');
  renderTasks();
  taskInput.value = '';
  playSound('add');
}

// Accessible globally from inline onclick
window.toggleTask = function (id) {
  const task = STATE.tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveState('tasks');
    renderTasks();
    if (task.completed) playSound('complete');
  }
};

window.deleteTask = function (id) {
  STATE.tasks = STATE.tasks.filter(t => t.id !== id);
  saveState('tasks');
  renderTasks();
  playSound('delete');
};

addTaskBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addTask();
});


// --- TAB 2: FOCO (Pomodoro) ---

const timerProgress = document.getElementById('timer-progress');
const timeDisplay = document.getElementById('time-display');
const btnFocoAction = document.getElementById('foco-action-btn');
const btnFocoPause = document.getElementById('foco-pause-btn');
const btnFocoReset = document.getElementById('foco-reset-btn');
const checkboxContinuous = document.getElementById('continuous-mode');

const circleCircumference = 2 * Math.PI * 130; // r=130
timerProgress.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
timerProgress.style.strokeDashoffset = circleCircumference * 0; // 0 = full, circumference = empty

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function updateTimerDisplay() {
  timeDisplay.textContent = formatTime(STATE.pomodoro.timeLeft);

  // Update circle progress
  const totalDuration = POMODORO_DURATIONS[STATE.pomodoro.mode];
  const progress = STATE.pomodoro.timeLeft / totalDuration;
  // Offset formula: circumference - (progress * circumference)
  timerProgress.style.strokeDashoffset = circleCircumference - (progress * circleCircumference);

  // Update button UI
  if (STATE.pomodoro.isRunning) {
    btnFocoAction.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg> Pausar Foco';
    btnFocoAction.style.backgroundColor = 'var(--bg-tertiary)';
  } else {
    btnFocoAction.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg> Iniciar Foco';
    btnFocoAction.style.backgroundColor = 'var(--accent-orange)';
  }
}

function timerTick() {
  if (STATE.pomodoro.timeLeft > 0) {
    STATE.pomodoro.timeLeft -= 1;
    updateTimerDisplay();
    saveState('pomodoro');
  } else {
    // Timer finished
    clearInterval(timerInterval);
    STATE.pomodoro.isRunning = false;

    // Play notification sound (simulated)
    console.log("🔔 Timer Finished Notification");

    if (STATE.pomodoro.continuous) {
      // Switch mode
      STATE.pomodoro.mode = STATE.pomodoro.mode === 'foco' ? 'pausaCurta' : 'foco';
      STATE.pomodoro.timeLeft = POMODORO_DURATIONS[STATE.pomodoro.mode];
      STATE.pomodoro.isRunning = true;
      startTimer(); // Restart right away
    }

    updateTimerDisplay();
    saveState('pomodoro');
  }
}

function startTimer() {
  if (!timerInterval) {
    timerInterval = setInterval(timerTick, 1000);
  }
}

function toggleTimer() {
  STATE.pomodoro.isRunning = !STATE.pomodoro.isRunning;
  if (STATE.pomodoro.isRunning) {
    startTimer();
  } else {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  updateTimerDisplay();
  saveState('pomodoro');
}

btnFocoAction.addEventListener('click', toggleTimer);
btnFocoPause.addEventListener('click', () => {
  if (STATE.pomodoro.isRunning) toggleTimer();
});

btnFocoReset.addEventListener('click', () => {
  clearInterval(timerInterval);
  timerInterval = null;
  STATE.pomodoro.isRunning = false;
  STATE.pomodoro.timeLeft = POMODORO_DURATIONS[STATE.pomodoro.mode];
  updateTimerDisplay();
  saveState('pomodoro');
});

checkboxContinuous.checked = STATE.pomodoro.continuous;
checkboxContinuous.addEventListener('change', (e) => {
  STATE.pomodoro.continuous = e.target.checked;
  saveState('pomodoro');
});

// Ambient sounds features removed for V2.


// --- TAB 3: COMPRAS (Shopping List) ---

const shoppingInput = document.getElementById('shopping-input');
const addShoppingBtn = document.getElementById('add-shopping-btn');
const categoriesContainer = document.getElementById('shopping-categories');
const completedContainer = document.getElementById('shopping-completed-list');
const clearCompletedBtn = document.getElementById('clear-completed-btn');

// Simple NLP Category Dictionary
const CATEGORY_DICT = {
  'maçã': 'HORTIFRUTI', 'banana': 'HORTIFRUTI', 'alface': 'HORTIFRUTI', 'tomate': 'HORTIFRUTI', 'cebola': 'HORTIFRUTI', 'alho': 'HORTIFRUTI',
  'leite': 'LATICÍNIOS', 'queijo': 'LATICÍNIOS', 'manteiga': 'LATICÍNIOS', 'iogurte': 'LATICÍNIOS',
  'carne': 'CARNES', 'frango': 'CARNES', 'peixe': 'CARNES',
  'sabão': 'LIMPEZA', 'detergente': 'LIMPEZA', 'amaciante': 'LIMPEZA', 'esponja': 'LIMPEZA',
  'pão': 'PADARIA', 'bolo': 'PADARIA',
  'café': 'MERCEARIA', 'arroz': 'MERCEARIA', 'feijão': 'MERCEARIA', 'macarrão': 'MERCEARIA', 'açúcar': 'MERCEARIA', 'sal': 'MERCEARIA'
};

function categorizeItem(itemName) {
  const normalizeText = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const lowerName = normalizeText(itemName);

  for (const [key, category] of Object.entries(CATEGORY_DICT)) {
    if (lowerName.includes(normalizeText(key))) return category;
  }
  return 'OUTROS';
}

function renderShopping() {
  categoriesContainer.innerHTML = '';
  completedContainer.innerHTML = '';

  // Group active items by category
  const activeItems = STATE.shopping.filter(i => !i.completed);
  const completedItems = STATE.shopping.filter(i => i.completed);

  const grouped = {};
  activeItems.forEach(item => {
    if (!grouped[item.category]) grouped[item.category] = [];
    grouped[item.category].push(item);
  });

  // Render Categories
  const categoryOrder = ['HORTIFRUTI', 'LATICÍNIOS', 'CARNES', 'MERCEARIA', 'PADARIA', 'LIMPEZA', 'OUTROS'];
  categoryOrder.forEach(cat => {
    if (grouped[cat] && grouped[cat].length > 0) {
      const section = document.createElement('div');
      section.className = 'shopping-category-section';
      section.innerHTML = `
        <div class="category-header">
          <span class="category-name">${cat}</span>
          <span class="item-count">${grouped[cat].length} ${grouped[cat].length === 1 ? 'item' : 'itens'}</span>
        </div>
        <ul class="item-list">
          ${grouped[cat].map(item => `
            <li class="list-item">
              <div class="checkbox" onclick="toggleShopping(${item.id})">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
              </div>
              <div class="item-content">
                <span class="item-text">${item.text}</span>
              </div>
            </li>
          `).join('')}
        </ul>
      `;
      categoriesContainer.appendChild(section);
    }
  });

  // Render Completed
  completedItems.forEach(item => {
    const li = document.createElement('li');
    li.className = 'list-item completed';
    li.innerHTML = `
      <div class="checkbox" onclick="toggleShopping(${item.id})">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
      </div>
      <div class="item-content">
        <span class="item-text">${item.text}</span>
      </div>
    `;
    completedContainer.appendChild(li);
  });
}

function addShoppingItem() {
  const text = shoppingInput.value.trim();
  if (!text) return;

  const newItem = {
    id: Date.now(),
    text: text,
    completed: false,
    category: categorizeItem(text)
  };

  STATE.shopping.push(newItem);
  saveState('shopping');
  renderShopping();
  shoppingInput.value = '';
}

window.toggleShopping = function (id) {
  const item = STATE.shopping.find(i => i.id === id);
  if (item) {
    item.completed = !item.completed;
    saveState('shopping');
    renderShopping();
  }
};

clearCompletedBtn.addEventListener('click', () => {
  STATE.shopping = STATE.shopping.filter(i => !i.completed);
  saveState('shopping');
  renderShopping();
});

addShoppingBtn.addEventListener('click', addShoppingItem);
shoppingInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addShoppingItem();
});

// --- PWA Service Worker Registration ---
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
      .then((reg) => console.log('Service Worker registrado com sucesso.', reg))
      .catch((err) => console.log('Falha ao registrar o Service Worker.', err));
  });
}


// --- INITIALIZATION ---
function init() {
  renderTasks();
  renderShopping();
  updateTimerDisplay();

  // Resume timer if it was running
  if (STATE.pomodoro.isRunning) {
    startTimer();
  }
}

init();
