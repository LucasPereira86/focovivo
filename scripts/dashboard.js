// ============================================
// FocusFlow – Dashboard Module
// ============================================

// Chart instances
let weeklyFocusChart = null;
let moodTrendChart = null;

// Initialize dashboard
async function initDashboard() {
    await loadDashboardStats();
    await renderWeeklyFocusChart();
    await renderMoodTrendChart();
    await generateWeeklyReport();
}

// Load dashboard statistics
async function loadDashboardStats() {
    if (!currentUser) return;

    try {
        const userDoc = await db.collection('users').doc(currentUser.uid).get();
        const stats = userDoc.data().stats || {};

        // Total focus hours
        const totalHours = Math.round((stats.totalFocusMinutes || 0) / 60);
        document.getElementById('total-focus-hours').textContent = `${totalHours}h`;

        // Total sessions
        document.getElementById('total-sessions').textContent = stats.totalSessions || 0;

        // Best streak (we'd need to track this separately, for now use current)
        document.getElementById('best-streak').textContent = `${stats.streak || 0} dias`;

        // Total achievements
        const achievementsSnapshot = await db.collection('achievements')
            .where('userId', '==', currentUser.uid)
            .get();
        document.getElementById('total-achievements').textContent = achievementsSnapshot.size;
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

// Render weekly focus chart
async function renderWeeklyFocusChart() {
    if (!currentUser) return;

    const canvas = document.getElementById('chart-weekly-focus');
    if (!canvas) return;

    try {
        // Get sessions from last 7 days
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 6);
        startDate.setHours(0, 0, 0, 0);

        const snapshot = await db.collection('sessions')
            .where('userId', '==', currentUser.uid)
            .where('type', '==', 'focus')
            .where('completedAt', '>=', startDate)
            .orderBy('completedAt', 'asc')
            .get();

        // Group by day
        const dayLabels = [];
        const dayData = [];

        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);

            const dayName = date.toLocaleDateString('pt-BR', { weekday: 'short' });
            dayLabels.push(dayName);

            // Sum minutes for this day
            let minutes = 0;
            snapshot.docs.forEach(doc => {
                const sessionDate = doc.data().completedAt?.toDate();
                if (sessionDate) {
                    const sessionDay = new Date(sessionDate);
                    sessionDay.setHours(0, 0, 0, 0);
                    if (sessionDay.getTime() === date.getTime()) {
                        minutes += doc.data().duration || 0;
                    }
                }
            });

            dayData.push(minutes);
        }

        // Destroy existing chart if any
        if (weeklyFocusChart) {
            weeklyFocusChart.destroy();
        }

        // Create chart
        weeklyFocusChart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: dayLabels,
                datasets: [{
                    label: 'Minutos de Foco',
                    data: dayData,
                    backgroundColor: 'rgba(90, 155, 213, 0.7)',
                    borderColor: 'rgba(90, 155, 213, 1)',
                    borderWidth: 1,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Minutos'
                        }
                    }
                }
            }
        });
    } catch (error) {
        console.error('Error rendering weekly focus chart:', error);
    }
}

// Render mood trend chart
async function renderMoodTrendChart() {
    const canvas = document.getElementById('chart-mood-trend');
    if (!canvas) return;

    try {
        const moodData = await getMoodDataForChart(7);

        // Prepare labels and data
        const labels = moodData.map(d => d.date ? d.date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }) : '');
        const moods = moodData.map(d => d.mood);
        const energies = moodData.map(d => d.energy);

        // Destroy existing chart if any
        if (moodTrendChart) {
            moodTrendChart.destroy();
        }

        // Create chart
        moodTrendChart = new Chart(canvas, {
            type: 'line',
            data: {
                labels: labels.length > 0 ? labels : ['Sem dados'],
                datasets: [
                    {
                        label: 'Humor',
                        data: moods.length > 0 ? moods : [0],
                        borderColor: 'rgba(167, 139, 250, 1)',
                        backgroundColor: 'rgba(167, 139, 250, 0.2)',
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Energia',
                        data: energies.length > 0 ? energies : [0],
                        borderColor: 'rgba(107, 203, 119, 1)',
                        backgroundColor: 'rgba(107, 203, 119, 0.2)',
                        tension: 0.4,
                        fill: true
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' }
                },
                scales: {
                    y: {
                        min: 1,
                        max: 5,
                        ticks: { stepSize: 1 }
                    }
                }
            }
        });
    } catch (error) {
        console.error('Error rendering mood trend chart:', error);
    }
}

// Generate weekly report
async function generateWeeklyReport() {
    if (!currentUser) return;

    const reportEl = document.getElementById('weekly-report');
    if (!reportEl) return;

    try {
        // Get this week's data
        const startOfWeek = new Date();
        startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
        startOfWeek.setHours(0, 0, 0, 0);

        // Sessions this week
        const sessionsSnapshot = await db.collection('sessions')
            .where('userId', '==', currentUser.uid)
            .where('type', '==', 'focus')
            .where('completedAt', '>=', startOfWeek)
            .get();

        let totalMinutes = 0;
        sessionsSnapshot.docs.forEach(doc => {
            totalMinutes += doc.data().duration || 0;
        });

        // Mood this week
        const moodsSnapshot = await db.collection('moods')
            .where('userId', '==', currentUser.uid)
            .where('date', '>=', startOfWeek)
            .get();

        let avgMood = 0;
        if (moodsSnapshot.size > 0) {
            let totalMood = 0;
            moodsSnapshot.docs.forEach(doc => {
                totalMood += doc.data().mood || 3;
            });
            avgMood = (totalMood / moodsSnapshot.size).toFixed(1);
        }

        // Build summary
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;

        const summaryEl = reportEl.querySelector('.report-summary');
        if (summaryEl) {
            summaryEl.innerHTML = `
        <strong>Esta semana:</strong><br>
        ⏱️ ${hours}h ${minutes}min de foco<br>
        ✅ ${sessionsSnapshot.size} sessões completadas<br>
        ${avgMood > 0 ? `😊 Humor médio: ${avgMood}/5` : '📝 Sem check-ins de humor'}
      `;
        }
    } catch (error) {
        console.error('Error generating weekly report:', error);
    }
}

// Download report as PDF (placeholder)
function downloadReportPDF() {
    alert('Funcionalidade de PDF será implementada em breve!');
}

// Refresh dashboard data
async function refreshDashboard() {
    await loadDashboardStats();
    await renderWeeklyFocusChart();
    await renderMoodTrendChart();
    await generateWeeklyReport();
}
