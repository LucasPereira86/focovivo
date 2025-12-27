// ============================================
// FocusFlow – Main App Controller
// ============================================

// DOM Ready
document.addEventListener('DOMContentLoaded', () => {
    // Check auth state
    auth.onAuthStateChanged(async (user) => {
        if (!user) {
            window.location.href = 'login.html';
            return;
        }

        // Initialize app
        await initApp();
    });
});

// Initialize the application
async function initApp() {
    // Load user data
    const userData = await getCurrentUserData();
    if (userData) {
        updateUserInfo(userData);
    }

    // Setup navigation
    setupNavigation();

    // Setup mobile menu
    setupMobileMenu();

    // Initialize modules
    initTimer();
    await initGamification();
    initMood();
    initSettings();

    // Request notification permission
    requestNotificationPermission();

    // Logout button
    document.getElementById('logout-btn')?.addEventListener('click', logoutUser);

    // Load today's stats for timer view
    await loadTodayStats();
}

// Update user info in sidebar
function updateUserInfo(userData) {
    const userName = document.getElementById('user-name');
    const userLevel = document.getElementById('user-level');
    const headerStreak = document.getElementById('header-streak');
    const headerXP = document.getElementById('header-xp');

    if (userName) userName.textContent = userData.displayName || userData.email;
    if (userLevel) userLevel.textContent = `Nível ${userData.stats?.level || 1}`;
    if (headerStreak) headerStreak.textContent = userData.stats?.streak || 0;
    if (headerXP) headerXP.textContent = userData.stats?.xp || 0;

    // Update level UI in achievements view
    updateLevelUI(userData.stats?.level || 1, userData.stats?.xp || 0);
}

// Setup navigation between views
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.view');

    navItems.forEach(item => {
        item.addEventListener('click', async (e) => {
            e.preventDefault();

            const viewId = item.dataset.view;

            // Update nav active state
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // Show selected view
            views.forEach(view => view.classList.remove('active'));
            document.getElementById(`view-${viewId}`)?.classList.add('active');

            // Close mobile menu
            document.getElementById('sidebar')?.classList.remove('open');

            // Load view-specific data
            if (viewId === 'dashboard') {
                await initDashboard();
            } else if (viewId === 'team') {
                await initTeams();
            } else if (viewId === 'achievements') {
                await initGamification();
            } else if (viewId === 'mood') {
                await loadMoodHistory();
            }
        });
    });
}

// Setup mobile menu toggle
function setupMobileMenu() {
    const toggleBtn = document.getElementById('mobile-menu-toggle');
    const sidebar = document.getElementById('sidebar');

    toggleBtn?.addEventListener('click', () => {
        sidebar?.classList.toggle('open');
    });

    // Close sidebar when clicking outside on mobile
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768) {
            if (!sidebar?.contains(e.target) && !toggleBtn?.contains(e.target)) {
                sidebar?.classList.remove('open');
            }
        }
    });
}

// Load today's stats for timer view
async function loadTodayStats() {
    if (!currentUser) return;

    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Get today's focus sessions
        const snapshot = await db.collection('sessions')
            .where('userId', '==', currentUser.uid)
            .where('type', '==', 'focus')
            .where('completedAt', '>=', today)
            .get();

        let totalMinutes = 0;
        snapshot.docs.forEach(doc => {
            totalMinutes += doc.data().duration || 0;
        });

        // Update UI
        document.getElementById('today-focus').textContent = totalMinutes;
        document.getElementById('today-sessions').textContent = snapshot.size;
        document.getElementById('session-count').textContent = snapshot.size;

        // Update streak (for header)
        const userData = await getCurrentUserData();
        if (userData?.stats) {
            updateHeaderStats(userData.stats.streak || 0, userData.stats.xp || 0);
        }
    } catch (error) {
        console.error('Error loading today stats:', error);
    }
}

// Initialize settings
function initSettings() {
    // Load current settings into form
    loadSettingsForm();

    // Save settings button
    document.getElementById('save-settings')?.addEventListener('click', saveSettings);

    // Dark mode toggle
    document.getElementById('setting-dark-mode')?.addEventListener('change', (e) => {
        document.body.classList.toggle('dark-mode', e.target.checked);
        localStorage.setItem('darkMode', e.target.checked);
    });

    // Load dark mode preference
    const darkMode = localStorage.getItem('darkMode') === 'true';
    document.body.classList.toggle('dark-mode', darkMode);
    const darkModeCheckbox = document.getElementById('setting-dark-mode');
    if (darkModeCheckbox) darkModeCheckbox.checked = darkMode;
}

// Load settings into form
async function loadSettingsForm() {
    const userData = await getCurrentUserData();
    if (!userData?.settings) return;

    const settings = userData.settings;

    document.getElementById('setting-focus').value = settings.focusDuration || 25;
    document.getElementById('setting-short-break').value = settings.shortBreakDuration || 5;
    document.getElementById('setting-long-break').value = settings.longBreakDuration || 15;
    document.getElementById('setting-sessions').value = settings.sessionsBeforeLongBreak || 4;
    document.getElementById('setting-sound').checked = settings.soundEnabled !== false;
    document.getElementById('setting-notifications').checked = settings.notificationsEnabled !== false;
}

// Save settings
async function saveSettings() {
    if (!currentUser) return;

    const settings = {
        focusDuration: parseInt(document.getElementById('setting-focus').value) || 25,
        shortBreakDuration: parseInt(document.getElementById('setting-short-break').value) || 5,
        longBreakDuration: parseInt(document.getElementById('setting-long-break').value) || 15,
        sessionsBeforeLongBreak: parseInt(document.getElementById('setting-sessions').value) || 4,
        soundEnabled: document.getElementById('setting-sound').checked,
        notificationsEnabled: document.getElementById('setting-notifications').checked,
        darkMode: document.getElementById('setting-dark-mode').checked
    };

    try {
        await updateUserSettings(settings);

        // Refresh timer settings
        await loadTimerSettings();

        // Show success message
        const savedEl = document.getElementById('settings-saved');
        savedEl.style.display = 'block';
        setTimeout(() => {
            savedEl.style.display = 'none';
        }, 3000);
    } catch (error) {
        console.error('Error saving settings:', error);
        alert('Erro ao salvar configurações. Tente novamente.');
    }
}
