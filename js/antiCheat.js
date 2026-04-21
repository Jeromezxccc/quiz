/**
 * antiCheat.js - Real-time Anti-cheat System
 * Detects tab switching, window blurring, and other suspicious activities.
 * Standardized for JSON Server API.
 */

const AntiCheat = {
    warnings: 0,
    maxWarnings: 3,
    studentUsername: null,
    quizTitle: null,
    onLimitReached: null,
    isActive: false,
    isInitialized: false,
    monitoringEnabled: false, // Only log violations after initialization complete
    lastViolationTime: 0,
    cooldownMs: 500, // Reduced from 3000ms - allow same violations every 500ms
    violationCache: new Set(),

    async init(username, quizTitle, onLimitCallback) {
        if (this.isInitialized) {
            console.warn('[AntiCheat] Already initialized. Skipping duplicate init.');
            return;
        }

        this.studentUsername = username;
        this.quizTitle = quizTitle;
        this.onLimitReached = onLimitCallback;
        this.isActive = true;
        this.isInitialized = true;
        this.lastViolationTime = 0;
        this.violationCache.clear();

        console.log(`[AntiCheat] Initializing for ${username} on quiz: ${quizTitle}`);

        // Fetch current warning count from attempt to prevent reset on refresh
        try {
            const user = window.API.getCurrentUser();
            const allAttempts = await window.API.getAttempts();
            const current = allAttempts.find(a => 
                (a.username === username || a.studentId === (user?.id || user?.userId)) && 
                a.status === 'IN_PROGRESS' && 
                a.quizTitle === quizTitle
            );
            this.warnings = current?.violations || 0;
            console.log(`[AntiCheat] Resuming with ${this.warnings} existing warnings.`);
        } catch (e) {
            console.error('[AntiCheat] Failed to fetch initial warnings:', e.message);
            this.warnings = 0;
        }

        // --- Event Handlers ---
        this._handlers = {
            visibility: () => {
                if (document.visibilityState === 'hidden') {
                    this.logViolation('Tab Switched (Hidden)');
                }
            },
            blur: () => {
                // Small delay to prevent false positives from alert boxes
                setTimeout(() => {
                    if (this.isActive && !document.hasFocus()) {
                        this.logViolation('Window Focus Lost (Alt-Tab)');
                    }
                }, 1000);
            },
            fullscreen: () => {
                if (!document.fullscreenElement && this.isActive) {
                    this.logViolation('Exited Fullscreen Mode');
                    // Optional: auto-re-request
                    // this.requestFullscreen();
                }
            },
            contextmenu: (e) => e.preventDefault(),
            copy: (e) => {
                e.preventDefault();
                this.logViolation('Copying Attempted');
            },
            paste: (e) => {
                e.preventDefault();
                this.logViolation('Pasting Attempted');
            },
            keydown: (e) => {
                if (!this.isActive) return;
                
                // Detect PrintScreen (keyCode 44)
                if (e.keyCode === 44 || e.key === 'PrintScreen') {
                    this.logViolation('Screenshot Attempted (Print Screen)');
                    console.warn('[AntiCheat] PrintScreen detected at keydown (keyCode: ' + e.keyCode + ')');
                }
                
                // Block Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+U, Ctrl+P
                const forbiddenKeys = ['c', 'v', 'x', 'u', 'p'];
                if (e.ctrlKey && forbiddenKeys.includes(e.key.toLowerCase())) {
                    e.preventDefault();
                    const action = e.key.toLowerCase() === 'c' ? 'Copy' : 
                                   e.key.toLowerCase() === 'v' ? 'Paste' :
                                   e.key.toLowerCase() === 'x' ? 'Cut' :
                                   e.key.toLowerCase() === 'u' ? 'View Source' : 'Print';
                    this.logViolation(`${action} Shortcut Attempted (Ctrl+${e.key.toUpperCase()})`);
                }
                
                // Block F12, Ctrl+Shift+I (DevTools), Ctrl+Shift+J (Console), Ctrl+Shift+C (Inspector)
                if (e.key === 'F12') {
                    e.preventDefault();
                    this.logViolation('DevTools Opened (F12)');
                }
                
                if (e.ctrlKey && e.shiftKey) {
                    if (e.key === 'I') {
                        e.preventDefault();
                        this.logViolation('DevTools Opened (Ctrl+Shift+I)');
                    } else if (e.key === 'J') {
                        e.preventDefault();
                        this.logViolation('Console Opened (Ctrl+Shift+J)');
                    } else if (e.key === 'C') {
                        e.preventDefault();
                        this.logViolation('Inspector Opened (Ctrl+Shift+C)');
                    }
                }
                
                // Block Ctrl+R (Reload) - show confirmation
                if (e.ctrlKey && e.key === 'r') {
                    e.preventDefault();
                    if (confirm('Reloading will lose your progress. Are you sure?')) {
                        location.reload();
                    } else {
                        this.logViolation('Reload Attempted (Ctrl+R - Blocked)');
                    }
                }
                
                // Block F5 (Reload)
                if (e.key === 'F5') {
                    e.preventDefault();
                    if (confirm('Reloading will lose your progress. Are you sure?')) {
                        location.reload();
                    } else {
                        this.logViolation('Reload Attempted (F5 - Blocked)');
                    }
                }
            },
            keyup: (e) => {
                if (!this.isActive) return;
                
                // Detect PrintScreen (works on keyup for most browsers)
                if (e.key === 'PrintScreen') {
                    this.logViolation('Screenshot Attempted (Print Screen)');
                    console.warn('[AntiCheat] PrintScreen detected at keyup');
                }
                
                // Also catch it on keydown for some browsers
                if (e.keyCode === 44 || e.key === 'PrintScreen') {
                    this.logViolation('Screenshot Attempt Detected');
                }
            }
        };

        // Attach listeners
        document.addEventListener('visibilitychange', this._handlers.visibility);
        window.addEventListener('blur', this._handlers.blur);
        document.addEventListener('fullscreenchange', this._handlers.fullscreen);
        document.addEventListener('contextmenu', this._handlers.contextmenu);
        document.addEventListener('copy', this._handlers.copy);
        document.addEventListener('cut', this._handlers.copy);
        document.addEventListener('paste', this._handlers.paste);
        window.addEventListener('keydown', this._handlers.keydown);
        window.addEventListener('keyup', this._handlers.keyup);

        // ===== ADDITIONAL ANTI-CHEAT MEASURES =====
        
        // Block text selection on quiz content
        if (document.getElementById('questions-container')) {
            document.getElementById('questions-container').style.userSelect = 'none';
            document.getElementById('questions-container').style.webkitUserSelect = 'none';
        }
        
        // Detect Snipping Tool activation (Win+Shift+S)
        document.addEventListener('keydown', (e) => {
            if (e.metaKey && e.shiftKey && e.key === 's') {
                e.preventDefault();
                this.logViolation('Snipping Tool Attempted (Win+Shift+S)');
            }
        });
        
        // Detect Alt+PrintScreen
        document.addEventListener('keydown', (e) => {
            if (e.altKey && e.key === 'PrintScreen') {
                this.logViolation('Screenshot Attempted (Alt+PrintScreen)');
                console.warn('[AntiCheat] Alt+PrintScreen detected');
            }
        });
        
        // Monitor for print dialog (Ctrl+P already blocked but catch the attempt)
        const originalPrint = window.print;
        window.print = () => {
            this.logViolation('Print Dialog Attempted');
            console.warn('[AntiCheat] Print dialog attempted');
            return false;
        };
        
        // ===== END ADDITIONAL ANTI-CHEAT MEASURES =====

        // ===== DEBUG HELPER FUNCTION =====
        window.AntiCheatDebug = {
            getStatus: () => {
                console.log(`=== AntiCheat Status ===`);
                console.log(`Active: ${this.isActive}`);
                console.log(`Warnings: ${this.warnings}/${this.maxWarnings}`);
                console.log(`Student: ${this.studentUsername}`);
                console.log(`Quiz: ${this.quizTitle}`);
                console.log(`=======================`);
            },
            testViolation: (message = 'Test Violation') => {
                this.logViolation(message);
            }
        };
        // ===== END DEBUG HELPER =====

        // Enable monitoring AFTER initialization complete (1 second delay to avoid false positives)
        setTimeout(() => {
            this.monitoringEnabled = true;
            console.log('[AntiCheat] Violation monitoring ENABLED - all security monitors active.');
        }, 1000);
    },

    stop() {
        if (!this.isInitialized) return;
        
        console.log('[AntiCheat] Stopping security monitors...');
        this.isActive = false;
        this.monitoringEnabled = false; // Disable violation logging
        this.isInitialized = false;

        document.removeEventListener('visibilitychange', this._handlers.visibility);
        window.removeEventListener('blur', this._handlers.blur);
        document.removeEventListener('fullscreenchange', this._handlers.fullscreen);
        document.removeEventListener('contextmenu', this._handlers.contextmenu);
        document.removeEventListener('copy', this._handlers.copy);
        document.removeEventListener('cut', this._handlers.copy);
        document.removeEventListener('paste', this._handlers.paste);
        window.removeEventListener('keydown', this._handlers.keydown);
        window.removeEventListener('keyup', this._handlers.keyup);
        
        // Restore window.print
        window.print = (() => {
            // Attempt to restore original print behavior (may not be possible in all browsers)
            console.log('[AntiCheat] Print function restored');
        });
        
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        }
    },

    requestFullscreen() {
        const elem = document.documentElement;
        try {
            if (elem.requestFullscreen) elem.requestFullscreen();
            else if (elem.webkitRequestFullscreen) elem.webkitRequestFullscreen();
            else if (elem.msRequestFullscreen) elem.msRequestFullscreen();
        } catch (e) {
            console.warn('[AntiCheat] Fullscreen request failed:', e.message);
        }
    },

    async logViolation(action) {
        // Only log violations AFTER initialization is complete
        if (!this.isActive || !this.monitoringEnabled) {
            console.log(`[AntiCheat] Violation blocked: "${action}" (monitoring not enabled yet)`);
            return;
        }

        const now = Date.now();
        
        // 1. Cooldown & Debounce: Prevent RAPID spam of same violation (500ms minimum between same actions)
        const cacheKey = `${action}`;
        if (this.violationCache.has(cacheKey)) {
            console.log(`[AntiCheat] Blocked rapid duplicate: "${action}" (within 500ms)`);
            return; // Skip this violation if same action within 500ms
        }

        // Mark this action as logged
        this.violationCache.add(cacheKey);
        setTimeout(() => this.violationCache.delete(cacheKey), this.cooldownMs);
        
        // INCREMENT WARNINGS FOR EVERY VIOLATION
        this.warnings++;
        console.warn(`[AntiCheat VIOLATION #${this.warnings}] ${action}`);
        console.log(`[AntiCheat] Warnings: ${this.warnings}/${this.maxWarnings}`);
        
        // 2. Persist to API
        try {
            const user = window.API.getCurrentUser();
            const logData = {
                studentUsername: this.studentUsername,
                studentId: user?.id || user?.userId,
                studentName: user?.name,
                quizTitle: this.quizTitle,
                action: action,
                violations: this.warnings,
                type: 'VIOLATION',
                severity: this.warnings >= this.maxWarnings ? 'high' : 'medium',
                timestamp: new Date().toISOString()
            };

            await window.API.addLog(logData);

            // Update current attempt record with new violation count
            const allAttempts = await window.API.getAttempts() || [];
            const current = allAttempts.find(a => 
                (a.username === this.studentUsername || a.studentId === (user?.id || user?.userId)) && 
                a.status === 'IN_PROGRESS' && 
                a.quizTitle === this.quizTitle
            );
            
            if (current) {
                await window.API.updateAttempt(current.id, { violations: this.warnings });
                console.log(`[AntiCheat] Updated attempt with ${this.warnings} violations`);
            }
        } catch (e) {
            console.error('[AntiCheat] API Sync Error:', e.message);
        }
        
        // 3. Handle limit reached
        if (this.warnings >= this.maxWarnings) {
            console.error(`[AntiCheat] MAX WARNINGS REACHED! Auto-submitting quiz.`);
            this.isActive = false; // Stop monitoring before alert to prevent loops
            alert(`⚠️ CRITICAL: Max violations reached (${this.maxWarnings}/${this.maxWarnings})!\n\nYour quiz will now be auto-submitted.\n\nViolation: ${action}`);
            if (this.onLimitReached) this.onLimitReached();
        } else {
            // SHOW WARNING FOR EVERY VIOLATION
            const remainingWarnings = this.maxWarnings - this.warnings;
            const warningMsg = `⚠️ VIOLATION DETECTED!\n\n${action}\n\nWarnings: ${this.warnings}/${this.maxWarnings}\nRemaining: ${remainingWarnings}\n\n❌ Do NOT do this again!`;
            
            console.warn('[AntiCheat] Showing violation alert:', warningMsg);
            alert(warningMsg);
        }
    }
};

window.AntiCheat = AntiCheat;

