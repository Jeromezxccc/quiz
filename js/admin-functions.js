/**
 * admin-functions.js - Global admin helper functions using API
 */

// ===== QUIZ MANAGEMENT FUNCTIONS =====

/**
 * Delete a quiz
 * @param {number} quizId - Quiz ID to delete
 */
window.deleteQuiz = async function(quizId) {
    if (!confirm('Are you sure you want to delete this quiz? This action cannot be undone.')) {
        return;
    }
    
    try {
        await window.API.deleteQuiz(quizId);
        alert('Quiz deleted successfully!');
        
        // Refresh the quiz list
        if (typeof refreshQuizList === 'function') {
            refreshQuizList();
        } else if (typeof render === 'function') {
            render();
        }
    } catch (error) {
        console.error('Delete error:', error);
        alert('Error deleting quiz.');
    }
};

/**
 * Duplicate a quiz
 * @param {number} quizId - Quiz ID to duplicate
 */
window.duplicateQuiz = async function(quizId) {
    try {
        const originalQuiz = await window.API.getQuizById(quizId);
        if (!originalQuiz) {
            alert('Quiz not found!');
            return;
        }
        
        const newQuiz = { ...originalQuiz };
        delete newQuiz.id;
        newQuiz.title = originalQuiz.title + ' (Copy)';
        
        await window.API.saveQuiz(newQuiz);
        console.log('✅ Quiz duplicated and saved');
        alert('Quiz duplicated successfully!');
        
        // Refresh the quiz list
        if (typeof refreshQuizList === 'function') {
            refreshQuizList();
        } else if (typeof render === 'function') {
            render();
        }
    } catch (error) {
        console.error('Duplicate error:', error);
        alert('Error duplicating quiz.');
    }
};

// ===== EXAM LOG FUNCTIONS =====

/**
 * Clear all exam/cheat logs
 */
window.clearLogs = async function() {
    if (!confirm('Are you sure you want to clear all logs? This action cannot be undone.')) {
        return;
    }
    
    try {
        await window.API.clearLogs();
        alert('All logs cleared!');
        
        // Refresh logs display
        if (typeof refreshData === 'function') {
            refreshData();
        }
    } catch (error) {
        console.error('Clear logs error:', error);
        alert('Error clearing logs.');
    }
};

// ===== STUDENT MANAGEMENT FUNCTIONS =====

let selectedStudentId = null;

/**
 * Open student profile drawer
 * @param {string} userId - Student user ID or username
 */
window.openProfile = async function(userId) {
    selectedStudentId = userId;
    const drawer = document.getElementById('studentDrawer') || document.getElementById('profileDrawer');
    
    try {
        const users = await window.API.getUsers();
        const user = users.find(u => u.id === userId || u.userId === userId || u.username === userId);
        
        if (!user) {
            alert('Student not found!');
            return;
        }
        
        // Populate drawer with student data
        const profileNameEl = document.getElementById('profileName');
        if (profileNameEl) profileNameEl.textContent = user.name || `${user.firstName} ${user.lastName}`;
        
        const profileUserEl = document.getElementById('profileUsername');
        if (profileUserEl) profileUserEl.textContent = user.username;
        
        // Get student's attempts and results
        const allAttempts = await window.API.getAttempts();
        const attempts = allAttempts.filter(a => a.username === user.username || a.studentId === user.userId || a.studentId === user.id);
        
        const allResults = await window.API.getResults();
        const results = allResults.filter(r => r.username === user.username || r.studentId === user.userId || r.studentId === user.id);
        
        const attEl = document.getElementById('profileAttempts');
        if (attEl) attEl.textContent = attempts.length;
        
        const resEl = document.getElementById('profileResults');
        if (resEl) resEl.textContent = results.length;
        
        // Show drawer
        if (drawer) {
            drawer.classList.add('active');
            drawer.style.display = 'block';
        }
        const overlay = document.getElementById('drawerOverlay');
        if (overlay) overlay.classList.add('active');
    } catch (error) {
        console.error('Profile load error:', error);
    }
};

/**
 * Close student profile drawer
 */
window.closeDrawer = function() {
    const drawer = document.getElementById('studentDrawer') || document.getElementById('profileDrawer');
    if (drawer) {
        drawer.classList.remove('active');
        drawer.style.display = 'none';
    }
    const overlay = document.getElementById('drawerOverlay');
    if (overlay) overlay.classList.remove('active');
    selectedStudentId = null;
};

/**
 * Reset student data (clear attempts/results)
 */
window.resetStudentData = async function() {
    const studentId = selectedStudentId;
    if (!studentId) {
        alert('No student selected!');
        return;
    }
    
    if (!confirm('Are you sure you want to reset this student\'s data? Quiz attempts and logs will be cleared.')) {
        return;
    }
    
    try {
        const allUsers = await window.API.getUsers();
        const user = allUsers.find(u => u.id === studentId || u.userId === studentId || u.username === studentId);
        if (!user) return;
        
        const uid = user.id || user.userId;
        
        // Reset warnings/attempts
        const allAttempts = await window.API.getAttempts();
        const studentAttempts = allAttempts.filter(a => a.studentId === uid || a.username === user.username);
        for (const a of studentAttempts) {
            await window.API.request(`/attempts/${a.id}`, { method: 'DELETE' });
        }
        
        // Remove results
        const allResults = await window.API.getResults();
        const studentResults = allResults.filter(r => r.studentId === uid || r.username === user.username);
        for (const r of studentResults) {
            await window.API.request(`/results/${r.id}`, { method: 'DELETE' });
        }
        
        // Remove logs
        const allLogs = await window.API.getLogs();
        const studentLogs = allLogs.filter(l => l.studentId === uid || l.username === user.username);
        for (const l of studentLogs) {
            await window.API.request(`/logs/${l.id}`, { method: 'DELETE' });
        }
        
        alert('Student data reset successfully!');
        
        if (typeof refreshData === 'function') await refreshData();
        if (selectedStudentId) await window.openProfile(selectedStudentId);
    } catch (e) {
        console.error('Reset student data error:', e);
    }
};

/**
 * Delete a student account
 */
window.deleteStudent = async function() {
    const studentId = selectedStudentId;
    if (!studentId) {
        alert('No student selected!');
        return;
    }
    
    if (!confirm('Are you sure you want to delete this student account? This action cannot be undone.')) {
        return;
    }
    
    try {
        await window.API.request(`/users/${studentId}`, { method: 'DELETE' });
        await window.resetStudentData(); // Also clear their other data
        alert('Student deleted successfully!');
        window.closeDrawer();
        if (typeof refreshData === 'function') await refreshData();
    } catch (e) {
        console.error('Delete student error:', e);
    }
};

console.log('✓ Admin functions loaded.');
