// ============================================
// FocusFlow – Teams Module
// ============================================

// Current team data
let currentTeam = null;

// Initialize teams module
async function initTeams() {
    await loadUserTeam();
    setupTeamEventListeners();
}

// Setup event listeners
function setupTeamEventListeners() {
    // Create team button
    document.getElementById('create-team-btn')?.addEventListener('click', () => {
        document.getElementById('create-team-modal').classList.add('active');
    });

    // Cancel create team
    document.getElementById('cancel-create-team')?.addEventListener('click', () => {
        document.getElementById('create-team-modal').classList.remove('active');
    });

    // Confirm create team
    document.getElementById('confirm-create-team')?.addEventListener('click', createTeam);

    // Join team button
    document.getElementById('join-team-btn')?.addEventListener('click', () => {
        document.getElementById('join-team-modal').classList.add('active');
    });

    // Cancel join team
    document.getElementById('cancel-join-team')?.addEventListener('click', () => {
        document.getElementById('join-team-modal').classList.remove('active');
    });

    // Confirm join team
    document.getElementById('confirm-join-team')?.addEventListener('click', joinTeam);

    // Leave team
    document.getElementById('leave-team-btn')?.addEventListener('click', leaveTeam);
}

// Load user's team
async function loadUserTeam() {
    if (!currentUser) return;

    try {
        const userDoc = await db.collection('users').doc(currentUser.uid).get();
        const teamId = userDoc.data().teamId;

        if (!teamId) {
            showNoTeamUI();
            return;
        }

        // Load team data
        const teamDoc = await db.collection('teams').doc(teamId).get();
        if (!teamDoc.exists) {
            // Team was deleted
            await db.collection('users').doc(currentUser.uid).update({ teamId: null });
            showNoTeamUI();
            return;
        }

        currentTeam = { id: teamDoc.id, ...teamDoc.data() };
        showHasTeamUI();
        renderTeamMembers();

        // Check if user is admin
        const isAdmin = currentTeam.ownerId === currentUser.uid ||
            currentTeam.members?.some(m => m.userId === currentUser.uid && m.role === 'admin');

        if (isAdmin) {
            document.getElementById('team-admin-panel').style.display = 'block';
            await loadTeamStats();
        }
    } catch (error) {
        console.error('Error loading team:', error);
        showNoTeamUI();
    }
}

// Show no team UI
function showNoTeamUI() {
    document.getElementById('no-team').style.display = 'block';
    document.getElementById('has-team').style.display = 'none';
}

// Show has team UI
function showHasTeamUI() {
    document.getElementById('no-team').style.display = 'none';
    document.getElementById('has-team').style.display = 'block';

    document.getElementById('team-name').textContent = currentTeam.name;
    document.getElementById('team-code').textContent = currentTeam.id.substring(0, 6).toUpperCase();
}

// Create team
async function createTeam() {
    if (!currentUser) return;

    const teamName = document.getElementById('new-team-name').value.trim();
    if (!teamName) {
        alert('Por favor, insira um nome para o time.');
        return;
    }

    try {
        // Create team document
        const teamRef = await db.collection('teams').add({
            name: teamName,
            ownerId: currentUser.uid,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            members: [{
                userId: currentUser.uid,
                displayName: currentUser.displayName || currentUser.email,
                role: 'admin',
                joinedAt: firebase.firestore.FieldValue.serverTimestamp()
            }],
            settings: {
                pomodoroDefaults: {
                    focusDuration: 25,
                    shortBreakDuration: 5,
                    longBreakDuration: 15
                },
                reportsEnabled: true
            }
        });

        // Update user with team ID
        await db.collection('users').doc(currentUser.uid).update({
            teamId: teamRef.id,
            role: 'admin'
        });

        // Close modal and reload
        document.getElementById('create-team-modal').classList.remove('active');
        document.getElementById('new-team-name').value = '';

        await loadUserTeam();
    } catch (error) {
        console.error('Error creating team:', error);
        alert('Erro ao criar time. Tente novamente.');
    }
}

// Join team
async function joinTeam() {
    if (!currentUser) return;

    const teamCode = document.getElementById('join-team-code').value.trim().toUpperCase();
    if (!teamCode) {
        alert('Por favor, insira o código do time.');
        return;
    }

    try {
        // Find team by code (first 6 chars of ID)
        const teamsSnapshot = await db.collection('teams').get();
        let foundTeam = null;

        teamsSnapshot.docs.forEach(doc => {
            if (doc.id.substring(0, 6).toUpperCase() === teamCode) {
                foundTeam = { id: doc.id, ...doc.data() };
            }
        });

        if (!foundTeam) {
            alert('Time não encontrado. Verifique o código.');
            return;
        }

        // Check if already a member
        if (foundTeam.members?.some(m => m.userId === currentUser.uid)) {
            alert('Você já é membro deste time.');
            return;
        }

        // Add user to team
        await db.collection('teams').doc(foundTeam.id).update({
            members: firebase.firestore.FieldValue.arrayUnion({
                userId: currentUser.uid,
                displayName: currentUser.displayName || currentUser.email,
                role: 'member',
                joinedAt: new Date()
            })
        });

        // Update user with team ID
        await db.collection('users').doc(currentUser.uid).update({
            teamId: foundTeam.id,
            role: 'user'
        });

        // Close modal and reload
        document.getElementById('join-team-modal').classList.remove('active');
        document.getElementById('join-team-code').value = '';

        await loadUserTeam();
    } catch (error) {
        console.error('Error joining team:', error);
        alert('Erro ao entrar no time. Tente novamente.');
    }
}

// Leave team
async function leaveTeam() {
    if (!currentUser || !currentTeam) return;

    if (!confirm('Tem certeza que deseja sair do time?')) return;

    try {
        // Remove user from team members
        const updatedMembers = currentTeam.members.filter(m => m.userId !== currentUser.uid);

        if (updatedMembers.length === 0) {
            // Delete team if no members left
            await db.collection('teams').doc(currentTeam.id).delete();
        } else {
            // If leaving user was owner, transfer ownership
            if (currentTeam.ownerId === currentUser.uid) {
                await db.collection('teams').doc(currentTeam.id).update({
                    members: updatedMembers,
                    ownerId: updatedMembers[0].userId
                });
                // Make new owner admin
                updatedMembers[0].role = 'admin';
            } else {
                await db.collection('teams').doc(currentTeam.id).update({
                    members: updatedMembers
                });
            }
        }

        // Update user
        await db.collection('users').doc(currentUser.uid).update({
            teamId: null,
            role: 'user'
        });

        currentTeam = null;
        showNoTeamUI();
    } catch (error) {
        console.error('Error leaving team:', error);
        alert('Erro ao sair do time. Tente novamente.');
    }
}

// Render team members
function renderTeamMembers() {
    const listEl = document.getElementById('members-list');
    if (!listEl || !currentTeam) return;

    listEl.innerHTML = currentTeam.members.map(member => {
        const initials = (member.displayName || 'U').substring(0, 2).toUpperCase();
        const roleLabel = member.role === 'admin' ? 'Admin' : 'Membro';

        return `
      <div class="member-item">
        <div class="member-avatar">${initials}</div>
        <div class="member-info">
          <span class="member-name">${member.displayName || 'Usuário'}</span>
          <span class="member-role">${roleLabel}</span>
        </div>
      </div>
    `;
    }).join('');
}

// Load team stats (admin only)
async function loadTeamStats() {
    if (!currentTeam) return;

    try {
        // Get all team members' sessions from this week
        const startOfWeek = new Date();
        startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
        startOfWeek.setHours(0, 0, 0, 0);

        let totalMinutes = 0;
        let totalMood = 0;
        let moodCount = 0;
        let activeMembers = new Set();

        for (const member of currentTeam.members) {
            // Sessions
            const sessionsSnapshot = await db.collection('sessions')
                .where('userId', '==', member.userId)
                .where('type', '==', 'focus')
                .where('completedAt', '>=', startOfWeek)
                .get();

            if (sessionsSnapshot.size > 0) {
                activeMembers.add(member.userId);
                sessionsSnapshot.docs.forEach(doc => {
                    totalMinutes += doc.data().duration || 0;
                });
            }

            // Moods
            const moodsSnapshot = await db.collection('moods')
                .where('userId', '==', member.userId)
                .where('date', '>=', startOfWeek)
                .get();

            moodsSnapshot.docs.forEach(doc => {
                totalMood += doc.data().mood || 0;
                moodCount++;
            });
        }

        // Update UI
        const hours = Math.floor(totalMinutes / 60);
        document.getElementById('team-total-focus').textContent = `${hours}h`;
        document.getElementById('team-avg-mood').textContent = moodCount > 0 ? (totalMood / moodCount).toFixed(1) : '--';
        document.getElementById('team-active-members').textContent = activeMembers.size;
    } catch (error) {
        console.error('Error loading team stats:', error);
    }
}
