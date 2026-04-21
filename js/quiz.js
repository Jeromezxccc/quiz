/**
 * quiz.js - Student Quiz Engine using API
 */

class QuizEngine {
    constructor() {
        this.user = window.API.getCurrentUser();
        this.quizId = new URLSearchParams(window.location.search).get('id');
        this.quiz = null;
        this.timeLeft = 0;
        this.timerInterval = null;
        this.questions = [];
        this.currentAttempt = null;

        if (!this.user || this.user.role !== 'STUDENT') {
            const isSubDir = window.location.pathname.includes('/student/');
            window.location.href = isSubDir ? '../login.html' : 'login.html';
            return;
        }

        this.init();
    }

    async init() {
        try {
            this.quiz = await window.API.getQuizById(this.quizId);
            
            if (!this.quiz) {
                alert('Error: Quiz not found.');
                window.location.href = 'dashboard.html';
                return;
            }

            // ===== RETAKE PREVENTION CHECK =====
            const studentId = this.user.id || this.user.userId || 'student_001';
            const completionKey = `quiz_completed_${this.quizId}_${studentId}`;
            const completionRecord = localStorage.getItem(completionKey);
            
            if (completionRecord) {
                try {
                    const record = JSON.parse(completionRecord);
                    const percentage = Math.round((record.score / this.quiz.questions.length) * 100);
                    alert(`You already completed this quiz.\n\nScore: ${record.score}/${this.quiz.questions.length} (${percentage}%)\n\nContact your instructor to retake.`);
                    window.location.href = 'dashboard.html';
                    return;
                } catch (e) {
                    console.warn('Error parsing completion record:', e);
                }
            }
            // ===== END RETAKE PREVENTION CHECK =====

            // Setup UI
            document.getElementById('start-quiz-title').textContent = this.quiz.title;
            document.getElementById('quiz-title').textContent = this.quiz.title;
            document.getElementById('student-name-display').textContent = this.user.name || this.user.username;
            
            this.renderQuestions();

            // Persistence Check
            const savedStarted = localStorage.getItem('quizStarted');
            const savedQuizId = localStorage.getItem('currentQuizId');

            if (savedStarted === 'true' && savedQuizId === this.quizId) {
                console.log('[QuizEngine] Resuming active quiz session...');
                this.startQuiz(true); // resume mode
            } else {
                // Show Start Screen
                document.getElementById('start-overlay').style.display = 'block';
                document.getElementById('quiz-body').style.display = 'none';

                // Handle Start Button
                const startBtn = document.getElementById('start-quiz-btn');
                if (startBtn) {
                    startBtn.onclick = () => {
                        startBtn.disabled = true;
                        this.startQuiz();
                    };
                }
            }
        } catch (e) {
            console.error('Quiz init error:', e);
            alert('Could not load quiz data.');
        }
    }

    async startQuiz(isResuming = false) {
        // State Update
        localStorage.setItem('quizStarted', 'true');
        localStorage.setItem('currentQuizId', this.quizId);

        // UI Update
        document.getElementById('start-overlay').style.display = 'none';
        document.getElementById('quiz-body').style.display = 'block';

        // Fullscreen & Security (Only if not already in it or if resuming)
        if (!isResuming) {
            if (window.AntiCheat && typeof window.AntiCheat.requestFullscreen === 'function') {
                window.AntiCheat.requestFullscreen();
            }
        }

        this.startTimer();
        
        // Initialize Anti-Cheat AFTER quiz starts
        if (window.AntiCheat) {
            const maxW = this.quiz.maxWarnings || 3;
            window.AntiCheat.maxWarnings = maxW;
            // The antiCheat.js init already handles duplicate prevention in latest version
            // but we ensure we only call it once here.
            await window.AntiCheat.init(this.user.username, this.quiz.title, () => {
                this.submitQuiz(true); // Forced submission on violation limit
            });
        }

        // ===== ANTI-CHEAT: Prevent Drag-Drop =====
        const quizContainer = document.getElementById('questions-container');
        if (quizContainer) {
            quizContainer.addEventListener('dragstart', (e) => {
                e.preventDefault();
                e.stopPropagation();
                return false;
            });
            quizContainer.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.stopPropagation();
                return false;
            });
            quizContainer.addEventListener('drop', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (window.AntiCheat && window.AntiCheat.isActive) {
                    window.AntiCheat.logViolation('Drag-Drop Attempted');
                }
                return false;
            });
        }
        // ===== END DRAG-DROP PREVENTION =====

        // Form submission - One-time attachment
        const form = document.getElementById('quiz-form');
        form.onsubmit = (e) => {
            e.preventDefault();
            if (confirm('Are you sure you want to submit your quiz?')) {
                this.submitQuiz();
            }
        };

        // Logging & Attempt Tracking
        if (!isResuming) {
            try {
                await window.API.addLog({
                    studentId: this.user.id || this.user.userId,
                    studentName: this.user.name,
                    action: 'Started Quiz: ' + this.quiz.title,
                    type: 'ACTIVITY',
                    timestamp: new Date().toISOString()
                });
                
                this.currentAttempt = await window.API.startAttempt({
                    username: this.user.username,
                    studentId: this.user.id || this.user.userId,
                    studentName: this.user.name,
                    quizTitle: this.quiz.title,
                    quizId: this.quizId
                });
            } catch (e) {
                console.error('Logging error:', e.message);
            }
        } else {
            // Re-fetch current attempt if resuming
            try {
                const allAttempts = await window.API.getAttempts();
                this.currentAttempt = allAttempts.find(a => 
                    (a.username === this.user.username || a.studentId === (this.user.id || this.user.userId)) && 
                    a.status === 'IN_PROGRESS' && 
                    String(a.quizId) === String(this.quizId)
                );
            } catch (e) {
                console.warn('Could not re-fetch attempt:', e.message);
            }
        }
    }

    renderQuestions() {
        const container = document.getElementById('questions-container');
        container.innerHTML = '';
        this.questions = this.quiz.questions;

        this.questions.forEach((q, index) => {
            const card = document.createElement('div');
            card.className = 'question-card';
            
            const qText = q.text || q.question;
            let inputHtml = '';

            if (q.type === 'mcq' || q.choices) {
                const choices = q.choices || [];
                inputHtml = '<ul class="options-list">' + choices.map(choice => `
                    <li>
                        <label>
                            <input type="radio" name="q${index}" value="${choice}" required>
                            ${choice}
                        </label>
                    </li>
                `).join('') + '</ul>';
            } else if (q.type === 'truefalse') {
                inputHtml = `
                    <ul class="options-list">
                        <li><label><input type="radio" name="q${index}" value="True" required> True</label></li>
                        <li><label><input type="radio" name="q${index}" value="False" required> False</label></li>
                    </ul>
                `;
            } else if (q.type === 'identification') {
                inputHtml = `<input type="text" class="admin-input" name="q${index}" placeholder="Type your answer here..." required style="width: 100%; margin-top: 1rem;">`;
            } else if (q.type === 'essay') {
                inputHtml = `<textarea class="admin-input" name="q${index}" placeholder="Write your essay here..." required style="width: 100%; height: 150px; margin-top: 1rem; resize: vertical;"></textarea>`;
            }

            card.innerHTML = `
                <h3>${index + 1}. ${qText}</h3>
                ${inputHtml}
            `;
            container.appendChild(card);
        });
    }

    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);

        const limit = this.quiz.timeLimitMin || this.quiz.timer || 30;
        this.timeLeft = limit * 60; 
        this.updateTimerDisplay();

        this.timerInterval = setInterval(() => {
            this.timeLeft--;
            this.updateTimerDisplay();

            if (this.timeLeft <= 0) {
                clearInterval(this.timerInterval);
                alert('Time is up! Your quiz will be submitted automatically.');
                this.submitQuiz();
            }
        }, 1000);
    }

    updateTimerDisplay() {
        const mins = Math.floor(this.timeLeft / 60);
        const secs = this.timeLeft % 60;
        const display = document.getElementById('time-display');
        if (display) {
            display.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
    }

    async submitQuiz(isForced = false) {
        // Clear State
        localStorage.removeItem('quizStarted');
        localStorage.removeItem('currentQuizId');

        // Stop Anti-Cheat monitoring
        if (window.AntiCheat) window.AntiCheat.stop();
        
        clearInterval(this.timerInterval);

        const formData = new FormData(document.getElementById('quiz-form'));
        let score = 0;

        this.questions.forEach((q, index) => {
            const answer = (formData.get(`q${index}`) || '').trim();
            const correct = (q.correctAnswer || q.correct || '').trim();
            
            if (q.type !== 'essay') {
                if (answer.toLowerCase() === correct.toLowerCase()) {
                    score++;
                }
            }
        });

        const resultData = {
            username: this.user.username,
            studentId: this.user.id || this.user.userId,
            studentName: this.user.name,
            quizId: this.quiz.id,
            quizTitle: this.quiz.title,
            score: score,
            totalItems: this.questions.length,
            maxScore: this.questions.length,
            forcedSubmission: isForced,
            date: new Date().toISOString().split('T')[0],
            timestamp: new Date().toISOString()
        };

        // ===== SAVE COMPLETION TO LOCALSTORAGE =====
        const studentId = this.user.id || this.user.userId || 'student_001';
        const completionKey = `quiz_completed_${this.quizId}_${studentId}`;
        const completionRecord = {
            completed: true,
            quizId: this.quizId,
            score: score,
            totalQuestions: this.questions.length,
            percentage: Math.round((score / this.questions.length) * 100),
            completedAt: new Date().toISOString(),
            studentId: studentId
        };
        localStorage.setItem(completionKey, JSON.stringify(completionRecord));
        // ===== END COMPLETION SAVE =====

        try {
            await window.API.saveResult(resultData);
            if (this.currentAttempt) {
                await window.API.updateAttempt(this.currentAttempt.id, {
                    status: 'FINISHED',
                    score: score,
                    total: this.questions.length,
                    endTime: new Date().toISOString()
                });
            }
            
            await window.API.addLog({
                studentId: this.user.id || this.user.userId,
                studentName: this.user.name,
                action: isForced ? 'Auto-Submitted: ' + this.quiz.title : 'Finished Quiz: ' + this.quiz.title,
                type: 'ACTIVITY',
                timestamp: new Date().toISOString()
            });

            // Show Results UI
            document.getElementById('quiz-body').style.display = 'none';
            document.getElementById('start-overlay').style.display = 'none';
            document.getElementById('result-body').style.display = 'block';
            document.getElementById('final-score').textContent = `${score} / ${this.questions.length}`;
            
            if (isForced) {
                const msgEl = document.getElementById('final-message');
                if (msgEl) {
                    msgEl.textContent = 'Your quiz was auto-submitted due to anti-cheat violations.';
                    msgEl.style.color = 'var(--error-color)';
                }
            }
        } catch (e) {
            console.error('Submission error:', e.message);
            alert('Error submitting results. Data saved locally where possible.');
        }
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    window.QuizApp = new QuizEngine();
});
