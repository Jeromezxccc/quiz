/**
 * admin.js - Admin Logic & Monitoring using API
 */

const Admin = {
    init() {
        this.checkAuth();
        this.setActiveNav();
        this.bindLogout();
        console.log('Admin module initialized.');
    },

    checkAuth() {
        if (window.Auth) {
            window.Auth.checkAccess('ADMIN');
        }
    },

    setActiveNav() {
        const path = window.location.pathname;
        const links = document.querySelectorAll('.admin-nav a');
        links.forEach(link => {
            if (path.includes(link.getAttribute('href'))) {
                link.classList.add('active');
            }
        });
    },

    bindLogout() {
        const logoutBtn = document.getElementById('adminLogout');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.Auth.logout();
            });
        }
    },

    // --- Dashboard Specifics ---
    async refreshStats() {
        try {
            const users = await window.API.getUsers();
            const quizzes = await window.API.getQuizzes();
            const results = await window.API.getResults();
            const logs = await window.API.getLogs();
            const attempts = await window.API.getAttempts();

            const activeAttempts = attempts.filter(a => a.status === 'IN_PROGRESS');

            // Update KPI if they exist on the page
            const els = {
                'kStudents': users.filter(u => u.role === 'STUDENT').length,
                'kQuizzes': quizzes.length,
                'kAttempts': results.length,
                'kActive': activeAttempts.length,
                'kViolations': logs.filter(l => l.type === 'VIOLATION').length
            };

            for (const [id, val] of Object.entries(els)) {
                const el = document.getElementById(id);
                if (el) el.textContent = val;
            }

            this.renderActiveTable(activeAttempts);
            this.renderLogsFeed(logs);
        } catch (e) {
            console.error('Stats refresh error:', e);
        }
    },

    renderActiveTable(active) {
        const table = document.getElementById('attemptTable');
        if (!table) return;

        if (active.length === 0) {
            table.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 2rem; color: var(--muted-2);">No active students.</td></tr>';
            return;
        }

        let html = '';
        for (const attempt of active) {
            html += `
                <tr>
                    <td><strong>${attempt.studentName || attempt.username}</strong></td>
                    <td>${attempt.quizTitle}</td>
                    <td><span class="tag ok">ACTIVE</span></td>
                    <td>${new Date(attempt.startedAt).toLocaleTimeString()}</td>
                </tr>
            `;
        }
        table.innerHTML = html;
    },

    renderLogsFeed(logs) {
        const feed = document.getElementById('violationFeed');
        if (!feed) return;

        const recent = logs.slice(-5).reverse();
        if (recent.length === 0) {
            feed.innerHTML = '<p style="color: var(--muted-2); text-align:center;">No recent alerts.</p>';
            return;
        }

        feed.innerHTML = recent.map(log => `
            <div class="admin-card" style="margin-bottom: 0.5rem; background: rgba(255, 255, 255, 0.05); padding: 0.75rem;">
                <div style="font-weight: bold; color: ${log.type === 'VIOLATION' ? 'var(--error-color)' : 'var(--brand)'};">${log.action || log.violationType}</div>
                <div style="font-size: 0.85rem;">${log.studentName || log.username} - ${log.quizTitle}</div>
                <div style="font-size: 0.75rem; color: var(--muted-2);">${new Date(log.timestamp).toLocaleString()}</div>
            </div>
        `).join('');
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    Admin.init();
    
    // If on dashboard, start polling
    if (document.getElementById('attemptTable') || document.getElementById('violationFeed')) {
        await Admin.refreshStats();
        setInterval(() => Admin.refreshStats(), 5000);
    }
});

window.Admin = Admin;
