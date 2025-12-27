// ============================================
// FocusFlow – Gamification Module
// ============================================

// XP per level
const XP_PER_LEVEL = 100;

// Achievement definitions
const ACHIEVEMENTS = [
    { id: 'first_session', name: 'Primeiro Passo', desc: 'Complete sua primeira sessão', icon: '🌱', condition: (stats) => stats.totalSessions >= 1 },
    { id: 'ten_sessions', name: 'Constância', desc: 'Complete 10 sessões', icon: '🔥', condition: (stats) => stats.totalSessions >= 10 },
    { id: 'fifty_sessions', name: 'Dedicação', desc: 'Complete 50 sessões', icon: '⭐', condition: (stats) => stats.totalSessions >= 50 },
    { id: 'hundred_sessions', name: 'Mestre do Foco', desc: 'Complete 100 sessões', icon: '👑', condition: (stats) => stats.totalSessions >= 100 },
    { id: 'one_hour', name: '1 Hora Focada', desc: 'Acumule 60 min de foco', icon: '⏰', condition: (stats) => stats.totalFocusMinutes >= 60 },
    { id: 'ten_hours', name: 'Dia de Trabalho', desc: 'Acumule 10h de foco', icon: '💼', condition: (stats) => stats.totalFocusMinutes >= 600 },
    { id: 'hundred_hours', name: 'Maratonista', desc: 'Acumule 100h de foco', icon: '🏃', condition: (stats) => stats.totalFocusMinutes >= 6000 },
    { id: 'streak_3', name: 'Três em Sequência', desc: '3 dias consecutivos', icon: '🔗', condition: (stats) => stats.streak >= 3 },
    { id: 'streak_7', name: 'Semana Perfeita', desc: '7 dias consecutivos', icon: '🗓️', condition: (stats) => stats.streak >= 7 },
    { id: 'streak_30', name: 'Hábito Formado', desc: '30 dias consecutivos', icon: '🏆', condition: (stats) => stats.streak >= 30 },
    { id: 'level_5', name: 'Nível 5', desc: 'Alcance o nível 5', icon: '🎖️', condition: (stats) => stats.level >= 5 },
    { id: 'level_10', name: 'Veterano', desc: 'Alcance o nível 10', icon: '🎯', condition: (stats) => stats.level >= 10 }
];

// User unlocked achievements (loaded from Firestore)
let unlockedAchievements = [];

// Initialize gamification
async function initGamification() {
    await loadUnlockedAchievements();
    renderAchievementsGrid();
}

// Load unlocked achievements from Firestore
async function loadUnlockedAchievements() {
    if (!currentUser) return;

    try {
        const snapshot = await db.collection('achievements')
            .where('userId', '==', currentUser.uid)
            .get();

        unlockedAchievements = snapshot.docs.map(doc => doc.data().achievementId);
    } catch (error) {
        console.error('Error loading achievements:', error);
    }
}

// Award XP to user
async function awardXP(amount) {
    if (!currentUser) return;

    try {
        const userRef = db.collection('users').doc(currentUser.uid);
        const doc = await userRef.get();
        const userData = doc.data();

        let newXP = (userData.stats.xp || 0) + amount;
        let newLevel = userData.stats.level || 1;

        // Check for level up
        while (newXP >= XP_PER_LEVEL) {
            newXP -= XP_PER_LEVEL;
            newLevel++;
        }

        await userRef.update({
            'stats.xp': newXP,
            'stats.level': newLevel
        });

        // Update UI
        updateLevelUI(newLevel, newXP);
        updateHeaderStats(userData.stats.streak || 0, (userData.stats.xp || 0) + amount);

        // Show level up notification if applicable
        if (newLevel > (userData.stats.level || 1)) {
            showLevelUpNotification(newLevel);
        }
    } catch (error) {
        console.error('Error awarding XP:', error);
    }
}

// Update level UI elements
function updateLevelUI(level, xp) {
    const currentLevelEl = document.getElementById('current-level');
    const currentXPEl = document.getElementById('current-xp');
    const xpNeededEl = document.getElementById('xp-needed');
    const levelBarFillEl = document.getElementById('level-bar-fill');
    const userLevelEl = document.getElementById('user-level');

    if (currentLevelEl) currentLevelEl.textContent = level;
    if (currentXPEl) currentXPEl.textContent = xp;
    if (xpNeededEl) xpNeededEl.textContent = XP_PER_LEVEL;
    if (levelBarFillEl) levelBarFillEl.style.width = `${(xp / XP_PER_LEVEL) * 100}%`;
    if (userLevelEl) userLevelEl.textContent = `Nível ${level}`;
}

// Update header stats
function updateHeaderStats(streak, totalXP) {
    const headerStreakEl = document.getElementById('header-streak');
    const headerXPEl = document.getElementById('header-xp');

    if (headerStreakEl) headerStreakEl.textContent = streak;
    if (headerXPEl) headerXPEl.textContent = totalXP;
}

// Show level up notification
function showLevelUpNotification(level) {
    // You could use a toast notification library here
    alert(`🎉 Parabéns! Você alcançou o Nível ${level}!`);
}

// Check and unlock achievements
async function checkAchievements() {
    if (!currentUser) return;

    try {
        const userDoc = await db.collection('users').doc(currentUser.uid).get();
        const stats = userDoc.data().stats;

        for (const achievement of ACHIEVEMENTS) {
            // Skip if already unlocked
            if (unlockedAchievements.includes(achievement.id)) continue;

            // Check condition
            if (achievement.condition(stats)) {
                await unlockAchievement(achievement);
            }
        }

        // Re-render achievements grid
        renderAchievementsGrid();

        // Update next achievement hint
        updateNextAchievementHint(stats);
    } catch (error) {
        console.error('Error checking achievements:', error);
    }
}

// Unlock an achievement
async function unlockAchievement(achievement) {
    if (!currentUser) return;

    try {
        await db.collection('achievements').add({
            userId: currentUser.uid,
            achievementId: achievement.id,
            name: achievement.name,
            description: achievement.desc,
            icon: achievement.icon,
            unlockedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        unlockedAchievements.push(achievement.id);

        // Show notification
        showAchievementNotification(achievement);
    } catch (error) {
        console.error('Error unlocking achievement:', error);
    }
}

// Show achievement unlocked notification
function showAchievementNotification(achievement) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('🏆 Conquista Desbloqueada!', {
            body: `${achievement.icon} ${achievement.name}: ${achievement.desc}`,
            icon: 'assets/icon-192.png'
        });
    }
}

// Render achievements grid
function renderAchievementsGrid() {
    const grid = document.getElementById('achievements-grid');
    if (!grid) return;

    grid.innerHTML = ACHIEVEMENTS.map(achievement => {
        const isUnlocked = unlockedAchievements.includes(achievement.id);
        return `
      <div class="achievement-card ${isUnlocked ? '' : 'locked'}">
        <div class="achievement-icon">${achievement.icon}</div>
        <div class="achievement-name">${achievement.name}</div>
        <div class="achievement-desc">${achievement.desc}</div>
      </div>
    `;
    }).join('');

    // Update total achievements count
    const totalAchievementsEl = document.getElementById('total-achievements');
    if (totalAchievementsEl) {
        totalAchievementsEl.textContent = unlockedAchievements.length;
    }
}

// Update next achievement hint in timer view
function updateNextAchievementHint(stats) {
    const nextAchievementEl = document.getElementById('next-achievement');
    if (!nextAchievementEl) return;

    // Find next locked achievement
    for (const achievement of ACHIEVEMENTS) {
        if (!unlockedAchievements.includes(achievement.id)) {
            nextAchievementEl.textContent = achievement.icon;
            nextAchievementEl.title = `${achievement.name}: ${achievement.desc}`;
            return;
        }
    }

    nextAchievementEl.textContent = '✅';
    nextAchievementEl.title = 'Todas as conquistas desbloqueadas!';
}

// Update streak
async function updateStreak() {
    if (!currentUser) return;

    try {
        const userRef = db.collection('users').doc(currentUser.uid);
        const doc = await userRef.get();
        const userData = doc.data();

        const lastSessionDate = userData.stats.lastSessionDate?.toDate();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let newStreak = userData.stats.streak || 0;

        if (lastSessionDate) {
            const lastDate = new Date(lastSessionDate);
            lastDate.setHours(0, 0, 0, 0);

            const diffDays = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));

            if (diffDays === 0) {
                // Same day, keep streak
            } else if (diffDays === 1) {
                // Consecutive day, increment streak
                newStreak++;
            } else {
                // Streak broken
                newStreak = 1;
            }
        } else {
            // First session ever
            newStreak = 1;
        }

        await userRef.update({
            'stats.streak': newStreak
        });

        updateHeaderStats(newStreak, userData.stats.xp || 0);
    } catch (error) {
        console.error('Error updating streak:', error);
    }
}
