/**
 * api.js - REST API Client for JSON Server
 * Replaces storage.js and handles all data via fetch.
 */

const BASE_URL = 'http://localhost:3000';

const API = {
    // Helper for fetch requests
    async request(endpoint, options = {}) {
        const url = `${BASE_URL}${endpoint}`;
        const method = options.method || 'GET';
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        try {
            console.log(`[API] ${method} ${endpoint} - Requesting...`);
            const response = await fetch(url, { ...options, headers });
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`API Error: ${response.status} ${response.statusText} - ${errorText}`);
            }

            const contentType = response.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                const data = await response.json();
                console.log(`[API] ${method} ${endpoint} - Success:`, data);
                return data;
            } else {
                // Handle non-JSON responses (like DELETE often is empty)
                console.log(`[API] ${method} ${endpoint} - Success (No JSON)`);
                return { success: true };
            }
        } catch (error) {
            console.error(`[API ERROR] ${method} ${endpoint}:`, error.message);
            // Re-throw to allow caller to handle
            throw error;
        }
    },

    // --- User Management ---
    async getUsers() {
        return await this.request('/users');
    },

    async getUserById(id) {
        return await this.request(`/users/${id}`);
    },

    async getUserByUsername(username) {
        const users = await this.request(`/users?username=${username}`);
        return users.length > 0 ? users[0] : null;
    },

    async updateUser(id, updateData) {
        return await this.request(`/users/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(updateData)
        });
    },

    async registerUser(userData) {
        if (!userData.id) {
            userData.id = (userData.role === 'ADMIN' ? 'ADM' : 'STU') + Date.now().toString().slice(-6);
        }
        return await this.request('/users', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    async loginUser(username, password) {
        const users = await this.request(`/users?username=${username}&password=${password}`);
        if (users.length > 0) {
            const user = users[0];
            sessionStorage.setItem('loggedInUser', JSON.stringify(user));
            return { success: true, user };
        }
        return { success: false, message: 'Invalid credentials' };
    },

    getCurrentUser() {
        return JSON.parse(sessionStorage.getItem('loggedInUser') || 'null');
    },

    logoutUser() {
        sessionStorage.removeItem('loggedInUser');
        window.location.href = '../login.html';
    },

    // --- Quiz Management ---
    async getQuizzes() {
        return await this.request('/quizzes');
    },

    async getQuizById(id) {
        return await this.request(`/quizzes/${id}`);
    },

    async saveQuiz(quizData) {
        if (quizData.id) {
            return await this.request(`/quizzes/${quizData.id}`, {
                method: 'PUT',
                body: JSON.stringify(quizData)
            });
        } else {
            return await this.request('/quizzes', {
                method: 'POST',
                body: JSON.stringify(quizData)
            });
        }
    },

    async deleteQuiz(id) {
        return await this.request(`/quizzes/${id}`, {
            method: 'DELETE'
        });
    },

    // --- Results & Attempts ---
    async getResults() {
        return await this.request('/results');
    },

    async saveResult(resultData) {
        return await this.request('/results', {
            method: 'POST',
            body: JSON.stringify(resultData)
        });
    },

    async getAttempts() {
        return await this.request('/attempts');
    },

    async startAttempt(attemptData) {
        return await this.request('/attempts', {
            method: 'POST',
            body: JSON.stringify({
                ...attemptData,
                startTime: new Date().toISOString(),
                startedAt: Date.now(),
                status: 'IN_PROGRESS',
                violations: 0
            })
        });
    },

    async updateAttempt(id, updateData) {
        const current = await this.request(`/attempts/${id}`);
        return await this.request(`/attempts/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ ...current, ...updateData })
        });
    },

    // --- Logs & Monitoring ---
    async getLogs() {
        return await this.request('/logs');
    },

    async addLog(logData) {
        return await this.request('/logs', {
            method: 'POST',
            body: JSON.stringify({
                ...logData,
                timestamp: new Date().toISOString()
            })
        });
    },

    async clearLogs() {
        const logs = await this.getLogs();
        for (const log of logs) {
            await this.request(`/logs/${log.id}`, { method: 'DELETE' });
        }
    },

    // --- Settings ---
    async getSettings() {
        return await this.request('/settings');
    },

    async updateSettings(settings) {
        return await this.request('/settings', {
            method: 'PUT',
            body: JSON.stringify(settings)
        });
    },

    // --- Announcements ---
    async getAnnouncements() {
        return await this.request('/announcements');
    },

    async addAnnouncement(annData) {
        return await this.request('/announcements', {
            method: 'POST',
            body: JSON.stringify({
                ...annData,
                createdAt: Date.now()
            })
        });
    },

    async deleteAnnouncement(id) {
        return await this.request(`/announcements/${id}`, {
            method: 'DELETE'
        });
    }
};

window.API = API;
