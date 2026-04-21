/**
 * System Initialization & Error Handler
 * Runs on every page load to ensure system stability
 */

// Comprehensive Error Handler
window.addEventListener('error', function(event) {
    console.error('Global error caught:', event.error);
});

window.addEventListener('unhandledrejection', function(event) {
    console.error('Unhandled promise rejection:', event.reason);
});

// System Health Check
const SystemCheck = {
    isHealthy: false,
    errors: [],

    check() {
        this.errors = [];

        // 1. Check if api.js loaded
        if (!window.API) {
            this.errors.push('API module not loaded (api.js missing or has syntax errors)');
            console.error('CRITICAL: window.API is undefined');
            return false;
        }

        // 2. Check if required API methods exist
        const requiredMethods = [
            'getUsers', 'getUserById', 'getUserByUsername', 'loginUser', 'logoutUser', 'getCurrentUser',
            'getQuizzes', 'getQuizById', 'saveQuiz', 'deleteQuiz',
            'getResults', 'saveResult', 'getAttempts', 'startAttempt', 'updateAttempt',
            'getLogs', 'addLog', 'clearLogs', 'getSettings', 'updateSettings'
        ];

        for (const method of requiredMethods) {
            if (typeof window.API[method] !== 'function') {
                this.errors.push(`API.${method} is missing or not a function`);
            }
        }

        // 3. Verify sessionStorage availability (Required for session management)
        try {
            const testKey = '__test__';
            sessionStorage.setItem(testKey, 'test');
            sessionStorage.removeItem(testKey);
        } catch (e) {
            this.errors.push('sessionStorage not available - ensure you\'re using HTTP/HTTPS');
        }

        // 4. Check if auth.js loaded
        if (!window.Auth) {
            this.errors.push('Auth module not loaded');
        }

        if (this.errors.length === 0) {
            this.isHealthy = true;
            console.log('✅ System health check: PASSED');
            return true;
        } else {
            console.error('❌ System health check: FAILED');
            this.errors.forEach(err => console.error('  - ' + err));
            return false;
        }
    },

    report() {
        if (!this.isHealthy) {
            const msg = 'System Initialization Error:\n\n' + this.errors.join('\n') + 
                       '\n\nPlease check SERVER_SETUP.md for proper server configuration.';
            console.error(msg);
            if (typeof window !== 'undefined') {
                // Show error after short delay
                setTimeout(() => {
                    if (!document.querySelector('.system-error')) {
                        const div = document.createElement('div');
                        div.className = 'system-error';
                        div.style.cssText = `
                            position: fixed;
                            top: 0;
                            left: 0;
                            right: 0;
                            bottom: 0;
                            background: rgba(0, 0, 0, 0.95);
                            color: #ff6b6b;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            z-index: 100000;
                            font-family: monospace;
                            padding: 2rem;
                        `;
                        div.innerHTML = `
                            <div style="text-align: center;">
                                <h1 style="color: #ff6b6b;">⚠️ System Error</h1>
                                <p style="white-space: pre-line; margin-top: 1rem;">${msg}</p>
                                <p style="margin-top: 2rem; color: #ccc;">Check browser console (F12) for details</p>
                            </div>
                        `;
                        document.body.appendChild(div);
                    }
                }, 500);
            }
        }
    }
};

// Run check when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    if (!SystemCheck.check()) {
        SystemCheck.report();
    }
});

// Also check on load
window.addEventListener('load', () => {
    if (!SystemCheck.isHealthy) {
        SystemCheck.check();
        if (!SystemCheck.isHealthy) {
            SystemCheck.report();
        }
    }
});

// Export for use in other modules
window.SystemCheck = SystemCheck;
