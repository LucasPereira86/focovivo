// ============================================
// FocusFlow – Authentication Module
// ============================================

// Register new user
async function registerUser(email, password, displayName) {
    try {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;

        // Update profile with display name
        await user.updateProfile({ displayName });

        // Create user document in Firestore
        await db.collection('users').doc(user.uid).set({
            email: user.email,
            displayName: displayName,
            photoURL: null,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
            stats: {
                totalFocusMinutes: 0,
                totalSessions: 0,
                level: 1,
                xp: 0,
                streak: 0,
                lastSessionDate: null
            },
            teamId: null,
            role: 'user',
            settings: {
                focusDuration: 25,
                shortBreakDuration: 5,
                longBreakDuration: 15,
                sessionsBeforeLongBreak: 4,
                soundEnabled: true,
                notificationsEnabled: true,
                darkMode: false
            }
        });

        return { success: true, user };
    } catch (error) {
        console.error('Registration error:', error);
        return { success: false, error: error.message };
    }
}

// Login user
async function loginUser(email, password) {
    try {
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        return { success: true, user: userCredential.user };
    } catch (error) {
        console.error('Login error:', error);
        return { success: false, error: getAuthErrorMessage(error.code) };
    }
}

// Logout user
async function logoutUser() {
    try {
        await auth.signOut();
        window.location.href = 'login.html';
        return { success: true };
    } catch (error) {
        console.error('Logout error:', error);
        return { success: false, error: error.message };
    }
}

// Password reset
async function resetPassword(email) {
    try {
        await auth.sendPasswordResetEmail(email);
        return { success: true };
    } catch (error) {
        console.error('Password reset error:', error);
        return { success: false, error: getAuthErrorMessage(error.code) };
    }
}

// Get current user data from Firestore
async function getCurrentUserData() {
    if (!currentUser) return null;

    try {
        const doc = await db.collection('users').doc(currentUser.uid).get();
        if (doc.exists) {
            return { id: doc.id, ...doc.data() };
        }
        return null;
    } catch (error) {
        console.error('Error fetching user data:', error);
        return null;
    }
}

// Update user profile
async function updateUserProfile(updates) {
    if (!currentUser) return { success: false, error: 'Not authenticated' };

    try {
        await db.collection('users').doc(currentUser.uid).update(updates);
        return { success: true };
    } catch (error) {
        console.error('Error updating profile:', error);
        return { success: false, error: error.message };
    }
}

// Update user settings
async function updateUserSettings(settings) {
    if (!currentUser) return { success: false, error: 'Not authenticated' };

    try {
        await db.collection('users').doc(currentUser.uid).update({
            settings: settings
        });
        return { success: true };
    } catch (error) {
        console.error('Error updating settings:', error);
        return { success: false, error: error.message };
    }
}

// Helper: Convert Firebase auth error codes to friendly messages
function getAuthErrorMessage(code) {
    const messages = {
        'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
        'auth/invalid-email': 'E-mail inválido.',
        'auth/operation-not-allowed': 'Operação não permitida.',
        'auth/weak-password': 'A senha deve ter pelo menos 6 caracteres.',
        'auth/user-disabled': 'Esta conta foi desativada.',
        'auth/user-not-found': 'Usuário não encontrado.',
        'auth/wrong-password': 'Senha incorreta.',
        'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde.',
        'auth/network-request-failed': 'Erro de conexão. Verifique sua internet.'
    };
    return messages[code] || 'Ocorreu um erro. Tente novamente.';
}
