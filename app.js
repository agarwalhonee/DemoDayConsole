const STORAGE_KEY = 'demoday_console_speakers_v1';
const PITCH_SECONDS = 180; // 3:00 pitch slot
const QA_SECONDS = 120;    // 2:00 Q&A slot

const DEFAULT_SPEAKERS = [
  {
    id: 'sp-1',
    name: 'Deccan Orbit Systems',
    sector: 'SpaceTech',
    topic: 'Modular green-propulsion thrusters for CubeSats',
    notes: ''
  },
  {
    id: 'sp-2',
    name: 'VedaScribe AI',
    sector: 'AI / HealthTech',
    topic: 'Voice-to-EMR assistant for regional clinics',
    notes: ''
  },
  {
    id: 'sp-3',
    name: 'Charminar CleanGrid',
    sector: 'Sustainability',
    topic: 'Automated peak-shaving software for industrial rooftops',
    notes: ''
  },
  {
    id: 'sp-4',
    name: 'KisanLedger Pay',
    sector: 'FinTech',
    topic: 'Invoice-linked credit scores for agri-input dealers',
    notes: ''
  }
];

let speakers = [];
let currentIndex = 0;
let mode = 'pitch'; // 'pitch' | 'qa'
let secondsLeft = PITCH_SECONDS;
let isRunning = false;
let timerId = null;

// DOM references
const queueListEl = document.getElementById('queue-list');
const queueCountEl = document.getElementById('queue-count');
const addFormEl = document.getElementById('add-speaker-form');
const newNameEl = document.getElementById('new-name');
const newSectorEl = document.getElementById('new-sector');

const liveDotEl = document.getElementById('live-dot');
const modePillEl = document.getElementById('mode-pill');
const currentSectorEl = document.getElementById('current-sector');
const currentNameEl = document.getElementById('current-name');
const currentTopicEl = document.getElementById('current-topic');
const timerDisplayEl = document.getElementById('timer-display');
const timerStatusEl = document.getElementById('timer-status');
const progressFillEl = document.getElementById('progress-fill');

const startPauseBtn = document.getElementById('start-pause-btn');
const switchModeBtn = document.getElementById('switch-mode-btn');
const resetBtn = document.getElementById('reset-btn');
const nextBtn = document.getElementById('next-btn');

const notesInputEl = document.getElementById('notes-input');
const notesStartupLabelEl = document.getElementById('notes-startup-label');
const saveIndicatorEl = document.getElementById('save-indicator');
const copyNotesBtn = document.getElementById('copy-notes-btn');
const exportNotesBtn = document.getElementById('export-notes-btn');

function loadSpeakers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SPEAKERS.map((s) => ({ ...s }));
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_SPEAKERS.map((s) => ({ ...s }));
  } catch {
    return DEFAULT_SPEAKERS.map((s) => ({ ...s }));
  }
}

function saveSpeakers() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(speakers));
  } catch {
    saveIndicatorEl.textContent = 'Storage full';
  }
}

function formatTime(totalSeconds) {
  const isOver = totalSeconds < 0;
  const abs = Math.abs(totalSeconds);
  const mins = String(Math.floor(abs / 60)).padStart(2, '0');
  const secs = String(abs % 60).padStart(2, '0');
  return `${isOver ? '+' : ''}${mins}:${secs}`;
}

function getSlotDuration() {
  return mode === 'pitch' ? PITCH_SECONDS : QA_SECONDS;
}

function renderQueue() {
  queueCountEl.textContent = `${speakers.length} team${speakers.length === 1 ? '' : 's'}`;
  queueListEl.innerHTML = '';

  speakers.forEach((speaker, idx) => {
    const li = document.createElement('li');
    li.className = `queue-item${idx === currentIndex ? ' active' : ''}`;
    li.dataset.index = String(idx);

    const info = document.createElement('div');
    info.className = 'queue-item-info';

    const name = document.createElement('div');
    name.className = 'queue-item-name';
    name.textContent = `${idx + 1}. ${speaker.name}`;

    const sector = document.createElement('div');
    sector.className = 'queue-item-sector';
    sector.textContent = speaker.sector;

    info.append(name, sector);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'remove-btn';
    removeBtn.textContent = '×';
    removeBtn.title = `Remove ${speaker.name}`;
    removeBtn.dataset.removeIndex = String(idx);

    li.append(info, removeBtn);
    queueListEl.appendChild(li);
  });
}

function renderStage() {
  const active = speakers[currentIndex];
  if (!active) {
    currentNameEl.textContent = 'Queue is empty';
    currentSectorEl.textContent = '—';
    currentTopicEl.textContent = 'Add a startup on the left to begin.';
    notesStartupLabelEl.textContent = '—';
    notesInputEl.value = '';
    notesInputEl.disabled = true;
  } else {
    currentNameEl.textContent = active.name;
    currentSectorEl.textContent = active.sector;
    currentTopicEl.textContent = active.topic || 'Live Demo-Day Presentation';
    notesStartupLabelEl.textContent = active.name;
    notesInputEl.disabled = false;
    notesInputEl.value = active.notes || '';
  }

  modePillEl.textContent = mode === 'pitch' ? 'Pitch Slot' : 'Q&A Slot';
  modePillEl.classList.toggle('qa', mode === 'qa');
  switchModeBtn.textContent = mode === 'pitch' ? 'Switch to Q&A' : 'Switch to Pitch';

  renderTimer();
}

function renderTimer() {
  const duration = getSlotDuration();
  timerDisplayEl.textContent = formatTime(secondsLeft);

  timerDisplayEl.classList.remove('warning', 'overtime');
  progressFillEl.classList.remove('warning', 'overtime');

  if (secondsLeft < 0) {
    timerDisplayEl.classList.add('overtime');
    progressFillEl.classList.add('overtime');
    progressFillEl.style.width = '100%';
    timerStatusEl.textContent = 'Overtime — wrap up current speaker';
  } else if (secondsLeft <= 60) {
    timerDisplayEl.classList.add('warning');
    progressFillEl.classList.add('warning');
    progressFillEl.style.width = `${(secondsLeft / duration) * 100}%`;
    timerStatusEl.textContent = isRunning ? 'Final minute remaining' : 'Paused (final minute)';
  } else {
    progressFillEl.style.width = `${(secondsLeft / duration) * 100}%`;
    timerStatusEl.textContent = isRunning ? 'Timer running' : 'Ready / Paused';
  }

  startPauseBtn.textContent = isRunning ? 'Pause' : 'Start';
  liveDotEl.classList.toggle('live', isRunning);
}

function stopTimer() {
  isRunning = false;
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
  renderTimer();
}

function toggleTimer() {
  if (!speakers.length) return;
  if (isRunning) {
    stopTimer();
    return;
  }
  isRunning = true;
  timerId = setInterval(() => {
    secondsLeft -= 1;
    renderTimer();
  }, 1000);
  renderTimer();
}

function resetTimer() {
  stopTimer();
  secondsLeft = getSlotDuration();
  renderTimer();
}

function switchMode() {
  mode = mode === 'pitch' ? 'qa' : 'pitch';
  resetTimer();
  renderStage();
}

function selectSpeaker(index) {
  if (index < 0 || index >= speakers.length) return;
  currentIndex = index;
  mode = 'pitch';
  resetTimer();
  renderQueue();
  renderStage();
}

function nextSpeaker() {
  if (!speakers.length) return;
  const nextIdx = (currentIndex + 1) % speakers.length;
  selectSpeaker(nextIdx);
}

// Event Listeners
queueListEl.addEventListener('click', (e) => {
  const removeBtn = e.target.closest('button[data-remove-index]');
  if (removeBtn) {
    const idx = Number(removeBtn.dataset.removeIndex);
    speakers.splice(idx, 1);
    if (currentIndex >= speakers.length) {
      currentIndex = Math.max(0, speakers.length - 1);
    }
    saveSpeakers();
    renderQueue();
    renderStage();
    return;
  }

  const item = e.target.closest('.queue-item');
  if (item) {
    selectSpeaker(Number(item.dataset.index));
  }
});

addFormEl.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = newNameEl.value.trim();
  const sector = newSectorEl.value.trim();
  if (!name || !sector) return;

  speakers.push({
    id: `sp-${Date.now()}`,
    name,
    sector,
    topic: 'Demo-Day Presentation',
    notes: ''
  });
  saveSpeakers();
  newNameEl.value = '';
  newSectorEl.value = '';

  if (speakers.length === 1) {
    currentIndex = 0;
  }
  renderQueue();
  renderStage();
});

startPauseBtn.addEventListener('click', toggleTimer);
switchModeBtn.addEventListener('click', switchMode);
resetBtn.addEventListener('click', resetTimer);
nextBtn.addEventListener('click', nextSpeaker);

notesInputEl.addEventListener('input', () => {
  const active = speakers[currentIndex];
  if (!active) return;
  active.notes = notesInputEl.value;
  saveIndicatorEl.textContent = 'Saving...';
  saveSpeakers();
  saveIndicatorEl.textContent = 'Saved';
});

copyNotesBtn.addEventListener('click', async () => {
  const active = speakers[currentIndex];
  if (!active) return;
  const text = `${active.name} (${active.sector})\nNotes:\n${active.notes || '(No notes yet)'}`;
  try {
    await navigator.clipboard.writeText(text);
    saveIndicatorEl.textContent = 'Copied!';
    setTimeout(() => (saveIndicatorEl.textContent = 'Saved'), 1500);
  } catch {
    saveIndicatorEl.textContent = 'Copy blocked';
  }
});

exportNotesBtn.addEventListener('click', () => {
  const content = speakers
    .map((s, i) => `${i + 1}. ${s.name} (${s.sector})\n${s.notes || '(No notes logged)'}\n`)
    .join('\n---\n\n');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'demo-day-qa-notes.txt';
  a.click();
  URL.revokeObjectURL(url);
});

// Keyboard shortcuts (ignored while typing in inputs/textarea)
document.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  if (e.code === 'Space') {
    e.preventDefault();
    toggleTimer();
  } else if (e.key.toLowerCase() === 'r') {
    resetTimer();
  } else if (e.key.toLowerCase() === 'q') {
    switchMode();
  } else if (e.key.toLowerCase() === 'n') {
    nextSpeaker();
  }
});

// Initialize
speakers = loadSpeakers();
renderQueue();
renderStage();