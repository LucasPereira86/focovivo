// ============================================
// FocusFlow – Mood Tracking Module
// ============================================

// Mood emojis mapping
const MOOD_EMOJIS = {
    1: '😫',
    2: '😔',
    3: '😐',
    4: '😊',
    5: '😄'
};

// Current selected mood
let selectedMood = null;

// Initialize mood module
function initMood() {
    // Mood buttons
    document.querySelectorAll('.mood-btn').forEach(btn => {
        btn.addEventListener('click', () => selectMood(parseInt(btn.dataset.mood)));
    });

    // Save button
    document.getElementById('save-mood')?.addEventListener('click', saveMoodCheckin);

    // Load today's check-in if exists
    loadTodayCheckin();

    // Load mood history
    loadMoodHistory();
}

// Select mood
function selectMood(mood) {
    selectedMood = mood;

    // Update UI
    document.querySelectorAll('.mood-btn').forEach(btn => {
        btn.classList.toggle('selected', parseInt(btn.dataset.mood) === mood);
    });
}

// Save mood check-in
async function saveMoodCheckin() {
    if (!currentUser) return;
    if (!selectedMood) {
        alert('Por favor, selecione como você está se sentindo.');
        return;
    }

    const energy = parseInt(document.getElementById('energy-slider').value);
    const notes = document.getElementById('mood-notes-input').value.trim();

    try {
        // Check if there's already a check-in today
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const existingSnapshot = await db.collection('moods')
            .where('userId', '==', currentUser.uid)
            .where('date', '>=', today)
            .get();

        if (!existingSnapshot.empty) {
            // Update existing check-in
            await existingSnapshot.docs[0].ref.update({
                mood: selectedMood,
                energy,
                notes,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        } else {
            // Create new check-in
            await db.collection('moods').add({
                userId: currentUser.uid,
                date: firebase.firestore.FieldValue.serverTimestamp(),
                mood: selectedMood,
                energy,
                notes,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        }

        // Show success message
        const savedEl = document.getElementById('mood-saved');
        savedEl.style.display = 'block';
        setTimeout(() => {
            savedEl.style.display = 'none';
        }, 3000);

        // Reload history
        loadMoodHistory();
    } catch (error) {
        console.error('Error saving mood:', error);
        alert('Erro ao salvar check-in. Tente novamente.');
    }
}

// Load today's check-in
async function loadTodayCheckin() {
    if (!currentUser) return;

    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const snapshot = await db.collection('moods')
            .where('userId', '==', currentUser.uid)
            .where('date', '>=', today)
            .limit(1)
            .get();

        if (!snapshot.empty) {
            const data = snapshot.docs[0].data();
            selectMood(data.mood);
            document.getElementById('energy-slider').value = data.energy;
            document.getElementById('mood-notes-input').value = data.notes || '';
        }
    } catch (error) {
        console.error('Error loading today check-in:', error);
    }
}

// Load mood history
async function loadMoodHistory() {
    if (!currentUser) return;

    const listEl = document.getElementById('mood-history-list');
    if (!listEl) return;

    try {
        const snapshot = await db.collection('moods')
            .where('userId', '==', currentUser.uid)
            .orderBy('date', 'desc')
            .limit(7)
            .get();

        if (snapshot.empty) {
            listEl.innerHTML = '<p class="empty-state">Nenhum check-in registrado ainda.</p>';
            return;
        }

        listEl.innerHTML = snapshot.docs.map(doc => {
            const data = doc.data();
            const date = data.date?.toDate();
            const dateStr = date ? formatDate(date) : 'Agora';

            return `
        <div class="mood-entry">
          <span class="mood-entry-emoji">${MOOD_EMOJIS[data.mood]}</span>
          <div class="mood-entry-info">
            <span class="mood-entry-date">${dateStr}</span>
            <span class="mood-entry-energy">Energia: ${'⚡'.repeat(data.energy)}</span>
          </div>
        </div>
      `;
        }).join('');
    } catch (error) {
        console.error('Error loading mood history:', error);
        listEl.innerHTML = '<p class="empty-state">Erro ao carregar histórico.</p>';
    }
}

// Format date for display
function formatDate(date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const dateOnly = new Date(date);
    dateOnly.setHours(0, 0, 0, 0);

    if (dateOnly.getTime() === today.getTime()) {
        return 'Hoje';
    } else if (dateOnly.getTime() === yesterday.getTime()) {
        return 'Ontem';
    } else {
        return date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
    }
}

// Get mood data for charts
async function getMoodDataForChart(days = 7) {
    if (!currentUser) return [];

    try {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        startDate.setHours(0, 0, 0, 0);

        const snapshot = await db.collection('moods')
            .where('userId', '==', currentUser.uid)
            .where('date', '>=', startDate)
            .orderBy('date', 'asc')
            .get();

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                date: data.date?.toDate(),
                mood: data.mood,
                energy: data.energy
            };
        });
    } catch (error) {
        console.error('Error getting mood data:', error);
        return [];
    }
}
