// ============================================
// FocusFlow – Pomodoro Timer Module
// ============================================

// Timer state
let timerState = {
    mode: 'focus', // 'focus', 'shortBreak', 'longBreak'
    duration: 25 * 60, // in seconds
    remaining: 25 * 60,
    isRunning: false,
    interval: null,
    sessionsCompleted: 0
};

// Duration settings (will be loaded from user settings)
const defaultDurations = {
    focus: 25 * 60,
    shortBreak: 5 * 60,
    longBreak: 15 * 60
};

let durations = { ...defaultDurations };
let sessionsBeforeLongBreak = 4;

// DOM Elements
let timerTimeEl, timerProgressEl, timerLabelEl;
let startBtn, resetBtn;
let sessionCountEl;

// Initialize timer
function initTimer() {
    timerTimeEl = document.getElementById('timer-time');
    timerProgressEl = document.getElementById('timer-progress');
    timerLabelEl = document.getElementById('timer-label');
    startBtn = document.getElementById('timer-start');
    resetBtn = document.getElementById('timer-reset');
    sessionCountEl = document.getElementById('session-count');

    // Add SVG gradient for timer ring
    addTimerGradient();

    // Mode buttons
    document.querySelectorAll('.timer-mode').forEach(btn => {
        btn.addEventListener('click', () => switchMode(btn.dataset.mode));
    });

    // Start/Pause button
    startBtn.addEventListener('click', toggleTimer);

    // Reset button
    resetBtn.addEventListener('click', resetTimer);

    // Load user settings
    loadTimerSettings();

    // Update display
    updateDisplay();
}

// Add gradient definition to SVG
function addTimerGradient() {
    const svg = document.querySelector('.timer-ring');
    if (!svg) return;

    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
    <linearGradient id="timer-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#6BCB77"/>
      <stop offset="100%" style="stop-color:#5A9BD5"/>
    </linearGradient>
  `;
    svg.insertBefore(defs, svg.firstChild);

    // Update progress circle stroke
    timerProgressEl.style.stroke = 'url(#timer-gradient)';
}

// Load settings from user data
async function loadTimerSettings() {
    const userData = await getCurrentUserData();
    if (userData && userData.settings) {
        durations.focus = (userData.settings.focusDuration || 25) * 60;
        durations.shortBreak = (userData.settings.shortBreakDuration || 5) * 60;
        durations.longBreak = (userData.settings.longBreakDuration || 15) * 60;
        sessionsBeforeLongBreak = userData.settings.sessionsBeforeLongBreak || 4;

        // Update sessions goal display
        document.getElementById('sessions-goal').textContent = sessionsBeforeLongBreak;
    }

    // Apply current mode duration
    timerState.duration = durations[timerState.mode];
    timerState.remaining = timerState.duration;
    updateDisplay();
}

// Switch timer mode
function switchMode(mode) {
    if (timerState.isRunning) {
        stopTimer();
    }

    timerState.mode = mode;
    timerState.duration = durations[mode];
    timerState.remaining = timerState.duration;

    // Update mode buttons
    document.querySelectorAll('.timer-mode').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    // Update label
    const labels = {
        focus: 'Hora de focar! 🎯',
        shortBreak: 'Pausa curta 😌',
        longBreak: 'Pausa longa 🧘'
    };
    timerLabelEl.textContent = labels[mode];

    // Reset UI
    resetBtn.style.display = 'none';
    startBtn.innerHTML = '▶️ Iniciar';

    updateDisplay();
}

// Toggle timer start/pause
function toggleTimer() {
    if (timerState.isRunning) {
        pauseTimer();
    } else {
        startTimer();
    }
}

// Start timer
function startTimer() {
    timerState.isRunning = true;
    startBtn.innerHTML = '⏸️ Pausar';
    resetBtn.style.display = 'inline-flex';

    timerState.interval = setInterval(() => {
        timerState.remaining--;
        updateDisplay();

        if (timerState.remaining <= 0) {
            completeTimer();
        }
    }, 1000);
}

// Pause timer
function pauseTimer() {
    timerState.isRunning = false;
    startBtn.innerHTML = '▶️ Continuar';
    clearInterval(timerState.interval);
}

// Stop timer
function stopTimer() {
    timerState.isRunning = false;
    clearInterval(timerState.interval);
}

// Reset timer
function resetTimer() {
    stopTimer();
    timerState.remaining = timerState.duration;
    startBtn.innerHTML = '▶️ Iniciar';
    resetBtn.style.display = 'none';
    updateDisplay();
}

// Complete timer
async function completeTimer() {
    stopTimer();

    // Play notification sound
    playNotificationSound();

    // Show browser notification
    showNotification();

    if (timerState.mode === 'focus') {
        // Log session to Firestore
        await logSession();

        // Award XP
        await awardXP(10);

        // Update stats
        timerState.sessionsCompleted++;
        sessionCountEl.textContent = timerState.sessionsCompleted;
        await updateTodayStats();

        // Check for achievements
        await checkAchievements();

        // Suggest next mode
        if (timerState.sessionsCompleted % sessionsBeforeLongBreak === 0) {
            switchMode('longBreak');
        } else {
            switchMode('shortBreak');
        }
    } else {
        // After break, go back to focus
        switchMode('focus');
    }

    startBtn.innerHTML = '▶️ Iniciar';
    resetBtn.style.display = 'none';
}

// Update display
function updateDisplay() {
    // Time
    const minutes = Math.floor(timerState.remaining / 60);
    const seconds = timerState.remaining % 60;
    timerTimeEl.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    // Progress ring
    const circumference = 2 * Math.PI * 90; // r = 90
    const progress = timerState.remaining / timerState.duration;
    const offset = circumference * progress;
    timerProgressEl.style.strokeDasharray = circumference;
    timerProgressEl.style.strokeDashoffset = circumference - offset;
}

// Log session to Firestore
async function logSession() {
    if (!currentUser) return;

    try {
        await db.collection('sessions').add({
            userId: currentUser.uid,
            type: timerState.mode,
            duration: timerState.duration / 60, // in minutes
            completedAt: firebase.firestore.FieldValue.serverTimestamp(),
            completed: true
        });
    } catch (error) {
        console.error('Error logging session:', error);
    }
}

// Update today's stats
async function updateTodayStats() {
    if (!currentUser) return;

    try {
        const userRef = db.collection('users').doc(currentUser.uid);
        const userData = (await userRef.get()).data();

        const focusMinutes = timerState.duration / 60;

        await userRef.update({
            'stats.totalFocusMinutes': firebase.firestore.FieldValue.increment(focusMinutes),
            'stats.totalSessions': firebase.firestore.FieldValue.increment(1),
            'stats.lastSessionDate': firebase.firestore.FieldValue.serverTimestamp()
        });

        // Update UI
        const todayFocusEl = document.getElementById('today-focus');
        const todaySessionsEl = document.getElementById('today-sessions');
        if (todayFocusEl) {
            const current = parseInt(todayFocusEl.textContent) || 0;
            todayFocusEl.textContent = current + focusMinutes;
        }
        if (todaySessionsEl) {
            const current = parseInt(todaySessionsEl.textContent) || 0;
            todaySessionsEl.textContent = current + 1;
        }
    } catch (error) {
        console.error('Error updating stats:', error);
    }
}

// Play notification sound
function playNotificationSound() {
    const sound = document.getElementById('notification-sound');
    if (sound) {
        sound.currentTime = 0;
        sound.play().catch(() => { });
    }
}

// Show browser notification
function showNotification() {
    if (!('Notification' in window)) return;

    if (Notification.permission === 'granted') {
        const title = timerState.mode === 'focus'
            ? '🎉 Sessão completa!'
            : '⏰ Hora de voltar ao trabalho!';
        const body = timerState.mode === 'focus'
            ? 'Ótimo trabalho! Hora de fazer uma pausa.'
            : 'Sua pausa acabou. Vamos continuar focando!';

        new Notification(title, { body, icon: 'assets/icon-192.png' });
    } else if (Notification.permission !== 'denied') {
        Notification.requestPermission();
    }
}

// Request notification permission
function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
}
