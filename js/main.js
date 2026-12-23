/**
 * Foco & Rotina V3 - Controlador Principal (ES Modules + DOM Seguro)
 */

import { STATE, POMODORO_DURATIONS, saveState, normalizeKey } from './state.js';
import { audioEngine } from './audio.js';
import {
  SHOPPING_CATEGORIES,
  categorizeItem,
  extractQuantity,
  parseShoppingText,
  isMultiItemText
} from './shopping-parser.js';
import { createSpeechRecognizer } from './speech.js';

// --- HELPERS SVG & TOAST ---

function createSvgElement(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function createCheckIcon() {
  const svg = createSvgElement('svg', {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '3',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  });
  svg.appendChild(createSvgElement('polyline', { points: '20 6 9 17 4 12' }));
  return svg;
}

function createTrashIcon() {
  const svg = createSvgElement('svg', {
    width: '18',
    height: '18',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  });
  svg.appendChild(createSvgElement('polyline', { points: '3 6 5 6 21 6' }));
  svg.appendChild(createSvgElement('path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }));
  return svg;
}

function createPlayIcon() {
  const svg = createSvgElement('svg', { width: '20', height: '20', viewBox: '0 0 24 24', fill: 'currentColor' });
  svg.appendChild(createSvgElement('path', { d: 'M8 5v14l11-7z' }));
  return svg;
}

function createPauseIcon() {
  const svg = createSvgElement('svg', { width: '20', height: '20', viewBox: '0 0 24 24', fill: 'currentColor' });
  svg.appendChild(createSvgElement('path', { d: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z' }));
  return svg;
}

const toastContainer = document.getElementById('toast-container');

function showToast(message) {
  if (!toastContainer || !message) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 260);
  }, 2600);
}

// --- HEADER & GLOBAL SOUND TOGGLE ---

const soundToggleBtn = document.getElementById('sound-toggle-btn');
const soundIconOn = document.getElementById('sound-icon-on');
const soundIconOff = document.getElementById('sound-icon-off');

function updateSoundToggleUI() {
  const muted = STATE.audio.muted;
  soundToggleBtn.classList.toggle('muted', muted);
  soundToggleBtn.setAttribute('aria-pressed', String(muted));
  soundIconOn.classList.toggle('hidden', muted);
  soundIconOff.classList.toggle('hidden', !muted);
}

soundToggleBtn.addEventListener('click', () => {
  const nextMuted = !STATE.audio.muted;
  audioEngine.setMuted(nextMuted);
  updateSoundToggleUI();
  updateAmbientButtonsUI();
  if (!nextMuted) {
    audioEngine.play('add');
    showToast('Sons ativados');
  } else {
    showToast('Sons silenciados');
  }
});

// --- ROUTING / TAB NAVIGATION ---

const tabBtns = document.querySelectorAll('.tab-btn');
const views = document.querySelectorAll('.view-section');

function updateHeader(tabId) {
  const titleEl = document.getElementById('header-title');
  if (tabId === 'tab-tarefas') titleEl.textContent = 'Brain Dump';
  else if (tabId === 'tab-foco') titleEl.textContent = 'Foco';
  else if (tabId === 'tab-compras') titleEl.textContent = 'Lista de Compras';
}

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const targetId = btn.getAttribute('data-target');
    if (typeof speechRecognizer !== 'undefined' && speechRecognizer.isListening()) {
      speechRecognizer.stop();
    }
    views.forEach(view => {
      const isActive = view.id === targetId;
      view.classList.toggle('active', isActive);
      if (isActive) updateHeader(targetId);
    });
  });
});

updateHeader('tab-tarefas');

// --- TAB 1: TAREFAS (Brain Dump) ---

const taskInput = document.getElementById('task-input');
const voiceTaskBtn = document.getElementById('voice-task-btn');
const taskVoiceStatus = document.getElementById('task-voice-status');
const taskVoiceTranscriptEl = document.getElementById('task-voice-transcript');
const taskVoiceStopBtn = document.getElementById('task-voice-stop-btn');
const addTaskBtn = document.getElementById('add-task-btn');
const taskListPending = document.getElementById('task-list-pending');
const taskListCompleted = document.getElementById('task-list-completed');
const clearTasksCompletedBtn = document.getElementById('clear-tasks-completed-btn');

function buildTaskElement(task) {
  const li = document.createElement('li');
  li.className = `list-item${task.completed ? ' completed' : ''}`;
  li.dataset.id = String(task.id);

  const checkbox = document.createElement('button');
  checkbox.type = 'button';
  checkbox.className = 'checkbox';
  checkbox.dataset.action = 'toggle-task';
  checkbox.setAttribute('aria-label', task.completed ? 'Desmarcar tarefa' : 'Concluir tarefa');
  checkbox.appendChild(createCheckIcon());

  const content = document.createElement('div');
  content.className = 'item-content';

  const textSpan = document.createElement('span');
  textSpan.className = 'item-text';
  textSpan.textContent = task.text;
  content.appendChild(textSpan);

  if (task.tag) {
    const meta = document.createElement('div');
    meta.className = 'item-meta';
    const tag = document.createElement('span');
    tag.className = 'date-tag';
    tag.textContent = task.tag;
    meta.appendChild(tag);
    content.appendChild(meta);
  }

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'delete-btn';
  delBtn.dataset.action = 'delete-task';
  delBtn.setAttribute('aria-label', 'Excluir tarefa');
  delBtn.appendChild(createTrashIcon());

  li.append(checkbox, content, delBtn);
  return li;
}

function renderTasks() {
  taskListPending.textContent = '';
  taskListCompleted.textContent = '';

  const sortedTasks = [...STATE.tasks].sort((a, b) => b.id - a.id);
  let completedCount = 0;

  for (const task of sortedTasks) {
    const li = buildTaskElement(task);
    if (task.completed) {
      completedCount++;
      taskListCompleted.appendChild(li);
    } else {
      taskListPending.appendChild(li);
    }
  }

  clearTasksCompletedBtn.classList.toggle('hidden', completedCount === 0);
}

function analyzeTaskText(text) {
  const lowerText = normalizeKey(text);
  if (lowerText.includes('hoje')) return 'Hoje';
  if (lowerText.includes('amanha')) return 'Amanhã';
  return '';
}

function createTaskFromText(rawText, { capitalize = false } = {}) {
  let text = String(rawText || '').trim();
  if (!text) return null;
  if (capitalize) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }

  const newTask = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    text,
    completed: false,
    tag: analyzeTaskText(text)
  };

  STATE.tasks.push(newTask);
  saveState('tasks');
  renderTasks();
  audioEngine.play('add');
  return newTask;
}

function addTask() {
  const created = createTaskFromText(taskInput.value);
  if (!created) return;
  taskInput.value = '';
}

function handleTaskListClick(e) {
  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const li = actionEl.closest('.list-item');
  if (!li) return;
  const id = Number(li.dataset.id);
  const action = actionEl.dataset.action;

  if (action === 'toggle-task') {
    const task = STATE.tasks.find(t => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    saveState('tasks');
    renderTasks();
    audioEngine.play(task.completed ? 'complete' : 'uncheck');
  } else if (action === 'delete-task') {
    STATE.tasks = STATE.tasks.filter(t => t.id !== id);
    saveState('tasks');
    renderTasks();
    audioEngine.play('delete');
  }
}

taskListPending.addEventListener('click', handleTaskListClick);
taskListCompleted.addEventListener('click', handleTaskListClick);

clearTasksCompletedBtn.addEventListener('click', () => {
  const count = STATE.tasks.filter(t => t.completed).length;
  if (!count) return;
  STATE.tasks = STATE.tasks.filter(t => !t.completed);
  saveState('tasks');
  renderTasks();
  audioEngine.play('clear');
  showToast(`${count} ${count === 1 ? 'tarefa concluída removida' : 'tarefas concluídas removidas'}`);
});

addTaskBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', e => {
  if (e.key === 'Enter') addTask();
});

// --- TAB 2: FOCO (Pomodoro com Timestamp Real + Sons Procedurais) ---

const timerProgress = document.getElementById('timer-progress');
const timeDisplay = document.getElementById('time-display');
const btnFocoAction = document.getElementById('foco-action-btn');
const btnFocoPause = document.getElementById('foco-pause-btn');
const btnFocoReset = document.getElementById('foco-reset-btn');
const checkboxContinuous = document.getElementById('continuous-mode');
const modePills = document.querySelectorAll('.mode-pill');
const ambientBtns = document.querySelectorAll('.ambient-btn');
const ambientVolumeWrap = document.getElementById('ambient-volume-wrap');
const ambientVolumeInput = document.getElementById('ambient-volume');

const circleCircumference = 2 * Math.PI * 130; // r=130
timerProgress.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
timerProgress.style.strokeDashoffset = '0';

let timerInterval = null;
let lastDisplayedSecond = -1;

function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function updateModePillsUI() {
  modePills.forEach(pill => {
    const active = pill.dataset.mode === STATE.pomodoro.mode;
    pill.classList.toggle('active', active);
    pill.setAttribute('aria-selected', String(active));
  });
}

function updateTimerDisplay() {
  timeDisplay.textContent = formatTime(STATE.pomodoro.timeLeft);

  const totalDuration = POMODORO_DURATIONS[STATE.pomodoro.mode] || POMODORO_DURATIONS.foco;
  const progress = Math.min(1, Math.max(0, STATE.pomodoro.timeLeft / totalDuration));
  timerProgress.style.strokeDashoffset = String(circleCircumference - progress * circleCircumference);

  btnFocoAction.textContent = '';
  if (STATE.pomodoro.isRunning) {
    btnFocoAction.appendChild(createPauseIcon());
    btnFocoAction.appendChild(document.createTextNode(' Pausar Foco'));
    btnFocoAction.style.backgroundColor = 'var(--bg-tertiary)';
    btnFocoAction.style.color = 'var(--text-primary)';
  } else {
    btnFocoAction.appendChild(createPlayIcon());
    btnFocoAction.appendChild(document.createTextNode(STATE.pomodoro.mode === 'foco' ? ' Iniciar Foco' : ' Iniciar Pausa'));
    btnFocoAction.style.backgroundColor = 'var(--accent-orange)';
    btnFocoAction.style.color = 'var(--bg-primary)';
  }
  updateModePillsUI();
}

function clearTimerInterval() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function notifyTimerComplete(finishedMode) {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      const body = finishedMode === 'foco'
        ? 'Ciclo de foco concluído! Hora de descansar.'
        : 'Pausa encerrada! Pronto para focar novamente?';
      new Notification('Foco & Rotina', { body });
    }
  } catch {
    // Ignora erro de notificação em ambientes restritos
  }
}

function timerTick() {
  if (!STATE.pomodoro.isRunning || !STATE.pomodoro.endTimestamp) return;

  const remaining = Math.max(0, Math.ceil((STATE.pomodoro.endTimestamp - Date.now()) / 1000));

  if (remaining !== lastDisplayedSecond) {
    lastDisplayedSecond = remaining;
    STATE.pomodoro.timeLeft = remaining;
    updateTimerDisplay();
    saveState('pomodoro');
  }

  if (remaining <= 0) {
    const finishedMode = STATE.pomodoro.mode;
    clearTimerInterval();
    STATE.pomodoro.isRunning = false;
    STATE.pomodoro.endTimestamp = null;

    audioEngine.play('timerComplete');
    notifyTimerComplete(finishedMode);

    if (STATE.pomodoro.continuous) {
      STATE.pomodoro.mode = finishedMode === 'foco' ? 'pausaCurta' : 'foco';
      STATE.pomodoro.timeLeft = POMODORO_DURATIONS[STATE.pomodoro.mode];
      showToast(STATE.pomodoro.mode === 'foco' ? 'Iniciando novo foco!' : 'Pausa curta iniciada!');
      startTimer();
    } else {
      STATE.pomodoro.timeLeft = 0;
      if (audioEngine.getActiveAmbient()) {
        audioEngine.stopAmbient(false);
        updateAmbientButtonsUI();
      }
      showToast(finishedMode === 'foco' ? 'Foco concluído! Bom descanso.' : 'Pausa finalizada!');
      saveState('pomodoro');
      updateTimerDisplay();
    }
  }
}

function startTimer() {
  if (STATE.pomodoro.timeLeft <= 0) {
    STATE.pomodoro.timeLeft = POMODORO_DURATIONS[STATE.pomodoro.mode];
  }
  STATE.pomodoro.isRunning = true;
  STATE.pomodoro.endTimestamp = Date.now() + STATE.pomodoro.timeLeft * 1000;
  lastDisplayedSecond = STATE.pomodoro.timeLeft;

  clearTimerInterval();
  timerInterval = setInterval(timerTick, 250);
  updateTimerDisplay();
  saveState('pomodoro');
}

function pauseTimer(playSoundFlag = true) {
  if (STATE.pomodoro.isRunning && STATE.pomodoro.endTimestamp) {
    STATE.pomodoro.timeLeft = Math.max(0, Math.ceil((STATE.pomodoro.endTimestamp - Date.now()) / 1000));
  }
  clearTimerInterval();
  STATE.pomodoro.isRunning = false;
  STATE.pomodoro.endTimestamp = null;
  if (audioEngine.getActiveAmbient()) {
    audioEngine.stopAmbient(false);
    updateAmbientButtonsUI();
  }
  if (playSoundFlag) audioEngine.play('timerPause');
  updateTimerDisplay();
  saveState('pomodoro');
}

function resetTimer(playSoundFlag = true) {
  clearTimerInterval();
  STATE.pomodoro.isRunning = false;
  STATE.pomodoro.endTimestamp = null;
  STATE.pomodoro.timeLeft = POMODORO_DURATIONS[STATE.pomodoro.mode];
  lastDisplayedSecond = STATE.pomodoro.timeLeft;
  if (playSoundFlag) audioEngine.play('timerReset');
  updateTimerDisplay();
  saveState('pomodoro');
}

btnFocoAction.addEventListener('click', () => {
  if (STATE.pomodoro.isRunning) {
    pauseTimer(true);
  } else {
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    } catch {
      // Ignora
    }
    audioEngine.play('timerStart');
    startTimer();
  }
});

btnFocoPause.addEventListener('click', () => {
  if (STATE.pomodoro.isRunning) pauseTimer(true);
});

btnFocoReset.addEventListener('click', () => resetTimer(true));

modePills.forEach(pill => {
  pill.addEventListener('click', () => {
    const newMode = pill.dataset.mode;
    if (!Object.prototype.hasOwnProperty.call(POMODORO_DURATIONS, newMode)) return;
    if (STATE.pomodoro.mode === newMode && !STATE.pomodoro.isRunning) return;
    STATE.pomodoro.mode = newMode;
    resetTimer(true);
  });
});

checkboxContinuous.checked = STATE.pomodoro.continuous;
checkboxContinuous.addEventListener('change', e => {
  STATE.pomodoro.continuous = e.target.checked;
  saveState('pomodoro');
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && STATE.pomodoro.isRunning) {
    timerTick();
  }
});

// Controles de Som Ambiente
function updateAmbientButtonsUI() {
  const activeSound = audioEngine.getActiveAmbient();
  ambientBtns.forEach(btn => {
    const isActive = btn.dataset.sound === activeSound;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });
  ambientVolumeWrap.classList.toggle('hidden', !activeSound);
}

ambientBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const soundType = btn.dataset.sound;
    if (audioEngine.getActiveAmbient() === soundType) {
      audioEngine.stopAmbient(false);
      STATE.audio.ambientSound = null;
      saveState('audio');
    } else {
      if (STATE.audio.muted) {
        audioEngine.setMuted(false);
        updateSoundToggleUI();
        showToast('Sons reativados para reproduzir o ambiente');
      }
      STATE.audio.ambientSound = soundType;
      saveState('audio');
      audioEngine.startAmbient(soundType);
    }
    updateAmbientButtonsUI();
  });
});

ambientVolumeInput.value = String(STATE.audio.ambientVolume);
ambientVolumeInput.addEventListener('input', e => {
  audioEngine.setAmbientVolume(parseFloat(e.target.value));
});

// --- TAB 3: COMPRAS (Inteligente + WhatsApp + Voz + Aprendizado) ---

const shoppingInput = document.getElementById('shopping-input');
const addShoppingBtn = document.getElementById('add-shopping-btn');
const voiceShoppingBtn = document.getElementById('voice-shopping-btn');
const pasteListBtn = document.getElementById('paste-list-btn');
const voiceStatus = document.getElementById('voice-status');
const voiceTranscriptEl = document.getElementById('voice-transcript');
const voiceStopBtn = document.getElementById('voice-stop-btn');
const categoriesContainer = document.getElementById('shopping-categories');
const completedContainer = document.getElementById('shopping-completed-list');
const clearCompletedBtn = document.getElementById('clear-completed-btn');

// Modais
const importModal = document.getElementById('import-modal');
const importCloseBtn = document.getElementById('import-close-btn');
const importCancelBtn = document.getElementById('import-cancel-btn');
const importRawTextarea = document.getElementById('import-raw-textarea');
const importCountLabel = document.getElementById('import-count-label');
const importPreviewList = document.getElementById('import-preview-list');
const confirmImportBtn = document.getElementById('confirm-import-btn');

const categoryModal = document.getElementById('category-modal');
const categoryCloseBtn = document.getElementById('category-close-btn');
const categoryCancelBtn = document.getElementById('category-cancel-btn');
const categoryItemLabel = document.getElementById('category-item-label');
const categoryPickerGrid = document.getElementById('category-picker-grid');

let importDraftItems = [];
let editingCategoryItemId = null;

function buildShoppingItemElement(item) {
  const li = document.createElement('li');
  li.className = `list-item${item.completed ? ' completed' : ''}`;
  li.dataset.id = String(item.id);

  const checkbox = document.createElement('button');
  checkbox.type = 'button';
  checkbox.className = 'checkbox';
  checkbox.dataset.action = 'toggle-shopping';
  checkbox.setAttribute('aria-label', item.completed ? 'Voltar para a lista' : 'Marcar como comprado');
  checkbox.appendChild(createCheckIcon());

  const content = document.createElement('div');
  content.className = 'item-content';

  const titleRow = document.createElement('div');
  titleRow.className = 'item-title-row';

  const textSpan = document.createElement('span');
  textSpan.className = 'item-text';
  textSpan.textContent = item.text;
  titleRow.appendChild(textSpan);

  if (item.quantity) {
    const qtyBadge = document.createElement('span');
    qtyBadge.className = 'qty-badge';
    qtyBadge.textContent = item.quantity;
    titleRow.appendChild(qtyBadge);
  }
  content.appendChild(titleRow);

  if (!item.completed) {
    const meta = document.createElement('div');
    meta.className = 'item-meta';
    const catBtn = document.createElement('button');
    catBtn.type = 'button';
    catBtn.className = `item-cat-btn${item.category === 'OUTROS' ? ' is-other' : ''}`;
    catBtn.dataset.action = 'edit-category';
    catBtn.title = 'Toque para trocar categoria';
    catBtn.textContent = item.category === 'OUTROS' ? 'OUTROS · classificar' : item.category;
    meta.appendChild(catBtn);
    content.appendChild(meta);
  }

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'delete-btn';
  delBtn.dataset.action = 'delete-shopping';
  delBtn.setAttribute('aria-label', 'Excluir item');
  delBtn.appendChild(createTrashIcon());

  li.append(checkbox, content, delBtn);
  return li;
}

function renderShopping() {
  categoriesContainer.textContent = '';
  completedContainer.textContent = '';

  const activeItems = STATE.shopping.filter(i => !i.completed);
  const completedItems = STATE.shopping.filter(i => i.completed);

  if (activeItems.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state-msg';
    empty.textContent = 'Sua lista está vazia. Adicione um item, fale no microfone ou cole do WhatsApp.';
    categoriesContainer.appendChild(empty);
  } else {
    const grouped = {};
    for (const item of activeItems) {
      const cat = SHOPPING_CATEGORIES.includes(item.category) ? item.category : 'OUTROS';
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(item);
    }

    for (const cat of SHOPPING_CATEGORIES) {
      const items = grouped[cat];
      if (!items || items.length === 0) continue;

      const section = document.createElement('div');
      section.className = 'shopping-category-section';

      const header = document.createElement('div');
      header.className = 'category-header';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'category-name';
      nameSpan.textContent = cat;

      const countSpan = document.createElement('span');
      countSpan.className = 'item-count';
      countSpan.textContent = `${items.length} ${items.length === 1 ? 'item' : 'itens'}`;

      header.append(nameSpan, countSpan);

      const ul = document.createElement('ul');
      ul.className = 'item-list';
      for (const item of items) {
        ul.appendChild(buildShoppingItemElement(item));
      }

      section.append(header, ul);
      categoriesContainer.appendChild(section);
    }
  }

  for (const item of completedItems) {
    completedContainer.appendChild(buildShoppingItemElement(item));
  }
}

function createShoppingRecord(name, quantity, category) {
  return {
    id: Date.now() + Math.floor(Math.random() * 100000),
    text: name,
    quantity: quantity || '',
    category: SHOPPING_CATEGORIES.includes(category) ? category : 'OUTROS',
    completed: false
  };
}

function addShoppingItem() {
  const raw = shoppingInput.value.trim();
  if (!raw) return;

  if (isMultiItemText(raw)) {
    shoppingInput.value = '';
    openImportModal(raw);
    return;
  }

  const { name, quantity } = extractQuantity(raw);
  if (!name) return;

  const category = categorizeItem(name, STATE.customCategories);
  STATE.shopping.push(createShoppingRecord(name, quantity, category));
  saveState('shopping');
  renderShopping();
  shoppingInput.value = '';
  audioEngine.play('add');
}

function handleShoppingClick(e) {
  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const li = actionEl.closest('.list-item');
  if (!li) return;
  const id = Number(li.dataset.id);
  const action = actionEl.dataset.action;

  if (action === 'toggle-shopping') {
    const item = STATE.shopping.find(i => i.id === id);
    if (!item) return;
    item.completed = !item.completed;
    saveState('shopping');
    renderShopping();
    audioEngine.play(item.completed ? 'complete' : 'uncheck');
  } else if (action === 'delete-shopping') {
    STATE.shopping = STATE.shopping.filter(i => i.id !== id);
    saveState('shopping');
    renderShopping();
    audioEngine.play('delete');
  } else if (action === 'edit-category') {
    openCategoryModal(id);
  }
}

categoriesContainer.addEventListener('click', handleShoppingClick);
completedContainer.addEventListener('click', handleShoppingClick);

clearCompletedBtn.addEventListener('click', () => {
  const count = STATE.shopping.filter(i => i.completed).length;
  if (!count) return;
  STATE.shopping = STATE.shopping.filter(i => !i.completed);
  saveState('shopping');
  renderShopping();
  audioEngine.play('clear');
  showToast('Carrinho esvaziado');
});

addShoppingBtn.addEventListener('click', addShoppingItem);
shoppingInput.addEventListener('keypress', e => {
  if (e.key === 'Enter') addShoppingItem();
});

// Detecta automaticamente listas coladas no input
shoppingInput.addEventListener('paste', e => {
  const pasted = e.clipboardData?.getData('text') || '';
  if (isMultiItemText(pasted)) {
    e.preventDefault();
    openImportModal(pasted);
  }
});

// Botão "Colar lista do WhatsApp"
pasteListBtn.addEventListener('click', async () => {
  let clipText = '';
  try {
    if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
      clipText = await navigator.clipboard.readText();
    }
  } catch {
    clipText = '';
  }
  openImportModal(clipText || '');
  if (!clipText) {
    setTimeout(() => importRawTextarea.focus(), 60);
  }
});

// --- MODAL: IMPORTAÇÃO (WHATSAPP / VOZ) ---

function updateConfirmImportButton() {
  const selectedCount = importDraftItems.filter(i => i.selected).length;
  confirmImportBtn.disabled = selectedCount === 0;
  confirmImportBtn.textContent = selectedCount === 1
    ? 'Adicionar 1 item'
    : `Adicionar ${selectedCount} itens`;
}

function renderImportPreview() {
  importPreviewList.textContent = '';

  const total = importDraftItems.length;
  importCountLabel.textContent = total === 1
    ? '1 item detectado'
    : `${total} itens detectados`;

  importDraftItems.forEach((draft, index) => {
    const li = document.createElement('li');
    li.className = 'import-row';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = draft.selected;
    checkbox.addEventListener('change', () => {
      draft.selected = checkbox.checked;
      updateConfirmImportButton();
    });

    const info = document.createElement('div');
    info.className = 'import-row-info';

    const titleRow = document.createElement('div');
    titleRow.className = 'import-row-title';

    const nameSpan = document.createElement('span');
    nameSpan.textContent = draft.name;
    titleRow.appendChild(nameSpan);

    if (draft.quantity) {
      const qtyBadge = document.createElement('span');
      qtyBadge.className = 'qty-badge';
      qtyBadge.textContent = draft.quantity;
      titleRow.appendChild(qtyBadge);
    }

    if (draft.isDuplicate) {
      const dupBadge = document.createElement('span');
      dupBadge.className = 'dup-badge';
      dupBadge.textContent = 'já na lista';
      titleRow.appendChild(dupBadge);
    }

    info.appendChild(titleRow);

    const select = document.createElement('select');
    select.className = 'import-cat-select';
    select.setAttribute('aria-label', `Categoria de ${draft.name}`);
    for (const cat of SHOPPING_CATEGORIES) {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      if (cat === draft.category) opt.selected = true;
      select.appendChild(opt);
    }
    select.addEventListener('change', () => {
      importDraftItems[index].category = select.value;
      importDraftItems[index].categoryChangedByUser = true;
    });

    li.append(checkbox, info, select);
    importPreviewList.appendChild(li);
  });

  updateConfirmImportButton();
}

function parseIntoImportModal(text) {
  const pendingItems = STATE.shopping.filter(i => !i.completed);
  importDraftItems = parseShoppingText(text, STATE.customCategories, pendingItems).map(item => ({
    ...item,
    categoryChangedByUser: false
  }));
  renderImportPreview();
}

function openImportModal(initialText = '') {
  importRawTextarea.value = initialText;
  parseIntoImportModal(initialText);
  importModal.classList.remove('hidden');
}

function closeImportModal() {
  importModal.classList.add('hidden');
  importDraftItems = [];
}

let importDebounce = null;
importRawTextarea.addEventListener('input', () => {
  clearTimeout(importDebounce);
  importDebounce = setTimeout(() => {
    parseIntoImportModal(importRawTextarea.value);
  }, 150);
});

confirmImportBtn.addEventListener('click', () => {
  const chosen = importDraftItems.filter(i => i.selected);
  if (chosen.length === 0) return;

  let learnedAny = false;
  for (const item of chosen) {
    STATE.shopping.push(createShoppingRecord(item.name, item.quantity, item.category));
    if (item.categoryChangedByUser) {
      STATE.customCategories[normalizeKey(item.name)] = item.category;
      learnedAny = true;
    }
  }

  saveState('shopping');
  if (learnedAny) saveState('customCategories');
  renderShopping();
  audioEngine.play('import');
  closeImportModal();
  showToast(chosen.length === 1 ? '1 item adicionado à lista' : `${chosen.length} itens adicionados à lista`);
});

importCloseBtn.addEventListener('click', closeImportModal);
importCancelBtn.addEventListener('click', closeImportModal);
importModal.addEventListener('click', e => {
  if (e.target === importModal) closeImportModal();
});

// --- MODAL: RECLASSIFICAR CATEGORIA (APRENDIZADO LOCAL) ---

function openCategoryModal(itemId) {
  const item = STATE.shopping.find(i => i.id === itemId);
  if (!item) return;

  editingCategoryItemId = itemId;
  categoryItemLabel.textContent = `"${item.text}" — o app vai lembrar dessa escolha`;
  categoryPickerGrid.textContent = '';

  for (const cat of SHOPPING_CATEGORIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `category-option-btn${item.category === cat ? ' active' : ''}`;
    btn.textContent = cat;
    btn.addEventListener('click', () => applyLearnedCategory(item, cat));
    categoryPickerGrid.appendChild(btn);
  }

  categoryModal.classList.remove('hidden');
}

function closeCategoryModal() {
  categoryModal.classList.add('hidden');
  editingCategoryItemId = null;
}

function applyLearnedCategory(targetItem, newCategory) {
  const key = normalizeKey(targetItem.text);
  STATE.customCategories[key] = newCategory;

  // Atualiza o item e quaisquer outros itens pendentes equivalentes
  for (const item of STATE.shopping) {
    if (!item.completed && normalizeKey(item.text) === key) {
      item.category = newCategory;
    }
  }

  saveState('customCategories');
  saveState('shopping');
  renderShopping();
  audioEngine.play('add');
  closeCategoryModal();
  showToast(`Aprendido: '${targetItem.text}' → ${newCategory}`);
}

categoryCloseBtn.addEventListener('click', closeCategoryModal);
categoryCancelBtn.addEventListener('click', closeCategoryModal);
categoryModal.addEventListener('click', e => {
  if (e.target === categoryModal) closeCategoryModal();
});

// --- DITADO POR VOZ (Web Speech API - pt-BR) ---

const speechRecognizer = createSpeechRecognizer();
let activeVoiceTarget = null; // null | 'task' | 'shopping'

function setTaskVoiceUIRecording(recording, transcriptText = 'Ouvindo...') {
  voiceTaskBtn.classList.toggle('recording', recording);
  taskVoiceStatus.classList.toggle('hidden', !recording);
  taskVoiceTranscriptEl.textContent = transcriptText;
}

function setVoiceUIRecording(recording, transcriptText = 'Ouvindo...') {
  voiceShoppingBtn.classList.toggle('recording', recording);
  voiceStatus.classList.toggle('hidden', !recording);
  voiceTranscriptEl.textContent = transcriptText;
}

voiceTaskBtn.addEventListener('click', () => {
  if (!speechRecognizer.isSupported()) {
    showToast('Ditado por voz não suportado neste navegador. Use Chrome, Edge ou Safari.');
    return;
  }

  if (speechRecognizer.isListening() && activeVoiceTarget === 'task') {
    speechRecognizer.stop();
    return;
  }

  activeVoiceTarget = 'task';
  setVoiceUIRecording(false);

  speechRecognizer.start({
    onStart: () => {
      setTaskVoiceUIRecording(true, 'Ouvindo... fale a tarefa');
    },
    onInterim: text => {
      taskVoiceTranscriptEl.textContent = text;
    },
    onFinal: transcript => {
      const created = createTaskFromText(transcript, { capitalize: true });
      if (created) {
        const tagSuffix = created.tag ? ` (${created.tag})` : '';
        showToast(`Tarefa adicionada: ${created.text}${tagSuffix}`);
      }
    },
    onError: msg => {
      showToast(msg);
    },
    onEnd: () => {
      setTaskVoiceUIRecording(false);
      if (activeVoiceTarget === 'task') activeVoiceTarget = null;
    }
  });
});

taskVoiceStopBtn.addEventListener('click', () => {
  speechRecognizer.stop();
});

voiceShoppingBtn.addEventListener('click', () => {
  if (!speechRecognizer.isSupported()) {
    showToast('Ditado por voz não suportado neste navegador. Use Chrome, Edge ou Safari.');
    return;
  }

  if (speechRecognizer.isListening() && activeVoiceTarget === 'shopping') {
    speechRecognizer.stop();
    return;
  }

  activeVoiceTarget = 'shopping';
  setTaskVoiceUIRecording(false);

  speechRecognizer.start({
    onStart: () => {
      setVoiceUIRecording(true, 'Ouvindo... fale os itens');
    },
    onInterim: text => {
      voiceTranscriptEl.textContent = text;
    },
    onFinal: transcript => {
      const pendingItems = STATE.shopping.filter(i => !i.completed);
      const parsed = parseShoppingText(transcript, STATE.customCategories, pendingItems);

      if (parsed.length === 0) {
        showToast('Não identifiquei itens no áudio. Tente novamente.');
      } else if (parsed.length === 1) {
        const only = parsed[0];
        STATE.shopping.push(createShoppingRecord(only.name, only.quantity, only.category));
        saveState('shopping');
        renderShopping();
        audioEngine.play('add');
        showToast(`Adicionado por voz: ${only.name} (${only.category})`);
      } else {
        openImportModal(transcript);
        audioEngine.play('import');
      }
    },
    onError: msg => {
      showToast(msg);
    },
    onEnd: () => {
      setVoiceUIRecording(false);
      if (activeVoiceTarget === 'shopping') activeVoiceTarget = null;
    }
  });
});

voiceStopBtn.addEventListener('click', () => {
  speechRecognizer.stop();
});

// Desbloqueia Web Audio API na primeira interação do usuário
['pointerdown', 'keydown'].forEach(ev => {
  window.addEventListener(ev, () => audioEngine.unlock(), { once: true });
});

// --- PWA Service Worker Registration ---
if ('serviceWorker' in navigator) {
  let reloading = false;
  const hadController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloading) {
      reloading = true;
      window.location.reload();
    }
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
      .then(reg => {
        console.log('Service Worker registrado:', reg);
        reg.update().catch(() => {});
      })
      .catch(err => console.log('Falha ao registrar o Service Worker:', err));
  });
}

// --- INITIALIZATION ---
function init() {
  updateSoundToggleUI();
  renderTasks();
  renderShopping();

  // Sincroniza Pomodoro com timestamp real caso tenha sido fechado rodando
  if (STATE.pomodoro.isRunning && STATE.pomodoro.endTimestamp) {
    const remaining = Math.max(0, Math.ceil((STATE.pomodoro.endTimestamp - Date.now()) / 1000));
    if (remaining <= 0) {
      STATE.pomodoro.isRunning = false;
      STATE.pomodoro.endTimestamp = null;
      STATE.pomodoro.timeLeft = POMODORO_DURATIONS[STATE.pomodoro.mode];
      saveState('pomodoro');
    } else {
      STATE.pomodoro.timeLeft = remaining;
      startTimer();
      return;
    }
  } else if (STATE.pomodoro.isRunning) {
    STATE.pomodoro.isRunning = false;
    saveState('pomodoro');
  }

  updateTimerDisplay();
  updateAmbientButtonsUI();
}

init();
