// ============================================
// FocoVivo – Firebase Configuration
// ============================================

const firebaseConfig = {
    apiKey: "AIzaSyBJ9Cx5MKctnhAZEOH3uGuv6XVqPfs2TUc",
    authDomain: "focovivo-d9c3a.firebaseapp.com",
    databaseURL: "https://focovivo-d9c3a-default-rtdb.firebaseio.com",
    projectId: "focovivo-d9c3a",
    storageBucket: "focovivo-d9c3a.firebasestorage.app",
    messagingSenderId: "376424104640",
    appId: "1:376424104640:web:ecb1763f187f9e90cee325",
    measurementId: "G-1RSKMEEVCV"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Export services
const auth = firebase.auth();
const db = firebase.firestore();

// Auth state observer
let currentUser = null;

auth.onAuthStateChanged((user) => {
    currentUser = user;
    if (user) {
        console.log('User logged in:', user.email);
        // Update last login
        db.collection('users').doc(user.uid).update({
            lastLogin: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(() => { });
    } else {
        console.log('User logged out');
    }
});

// Helper to check if user is authenticated
function requireAuth() {
    if (!currentUser) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// Helper to redirect if already logged in
function redirectIfLoggedIn() {
    if (currentUser) {
        window.location.href = 'app.html';
    }
}
