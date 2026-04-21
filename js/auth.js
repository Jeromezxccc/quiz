/**
 * auth.js - Authentication System
 * Handles registration, login, and session management using API.
 */

const Auth = {
    async initLogin() {
        const form = document.getElementById('auth-form');
        const usernameInput = document.getElementById('username');
        const errorDiv = document.getElementById('form-error');
        
        // Validation Regex
        const STUDENT_ID_REGEX = /^\d{2}-\d{2}-\d{4}-\d{6}$/;

        // Real-time validation
        if (usernameInput) {
            usernameInput.addEventListener('input', (e) => {
                const val = e.target.value.trim();
                // Allow 'admin' or valid format
                if (val === 'admin' || STUDENT_ID_REGEX.test(val) || val === '') {
                    usernameInput.classList.remove('invalid-input');
                    if (errorDiv && errorDiv.textContent.includes('Invalid Student ID format')) {
                        errorDiv.textContent = '';
                        errorDiv.classList.remove('visible');
                    }
                } else {
                    usernameInput.classList.add('invalid-input');
                }
            });
        }
        
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const username = document.getElementById('username').value.trim();
                const password = document.getElementById('password').value;
                
                if (errorDiv) {
                    errorDiv.textContent = '';
                    errorDiv.classList.remove('visible');
                }

                // Strictly validate Student ID format (except for admin)
                if (username !== 'admin' && !STUDENT_ID_REGEX.test(username)) {
                    if (errorDiv) {
                        errorDiv.textContent = 'Invalid Student ID format. Use this format: 00-00-0000-000000';
                        errorDiv.classList.add('visible');
                        errorDiv.style.display = 'block';
                    }
                    usernameInput.classList.add('invalid-input');
                    return;
                }
                
                try {
                    const result = await window.API.loginUser(username, password);
                    
                    if (result.success) {
                        const user = result.user;
                        if (user.role === 'ADMIN') {
                            window.location.href = 'admin/dashboard.html';
                        } else {
                            window.location.href = 'student/dashboard.html';
                        }
                    } else {
                        if (errorDiv) {
                            errorDiv.textContent = result.message;
                            errorDiv.style.display = 'block';
                        }
                    }
                } catch (error) {
                    console.error('Login error:', error);
                    if (errorDiv) errorDiv.textContent = 'System connection error.';
                }
            });
        }
    },

    async initRegister() {
        const form = document.getElementById('register-form');
        const usernameInput = document.getElementById('username');
        const errorDiv = document.getElementById('form-error');

        // Validation Regex
        const STUDENT_ID_REGEX = /^\d{2}-\d{2}-\d{4}-\d{6}$/;

        // Real-time validation
        if (usernameInput) {
            usernameInput.addEventListener('input', (e) => {
                const val = e.target.value.trim();
                if (STUDENT_ID_REGEX.test(val) || val === '') {
                    usernameInput.classList.remove('invalid-input');
                    if (errorDiv && errorDiv.textContent.includes('Invalid Student ID format')) {
                        errorDiv.textContent = '';
                        errorDiv.classList.remove('visible');
                    }
                } else {
                    usernameInput.classList.add('invalid-input');
                }
            });
        }

        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const username = document.getElementById('username').value.trim();
                const password = document.getElementById('password').value;
                const confirmPassword = document.getElementById('confirm-password').value;
                const name = document.getElementById('fullName').value.trim();
                
                if (errorDiv) {
                    errorDiv.textContent = '';
                    errorDiv.classList.remove('visible');
                }
                
                // Student ID Validation
                if (!STUDENT_ID_REGEX.test(username)) {
                    if (errorDiv) {
                        errorDiv.textContent = 'Invalid Student ID format. Use this format: 00-00-0000-000000';
                        errorDiv.classList.add('visible');
                        errorDiv.style.display = 'block';
                    }
                    usernameInput.classList.add('invalid-input');
                    return;
                }

                // Form Validation
                if (password !== confirmPassword) {
                    if (errorDiv) {
                        errorDiv.textContent = 'Passwords do not match.';
                        errorDiv.classList.add('visible');
                    }
                    return;
                }

                try {
                    // Check if user already exists (GET /users?username=...)
                    const existing = await window.API.getUserByUsername(username);
                    if (existing) {
                        if (errorDiv) {
                            errorDiv.textContent = 'Username or Student ID already registered.';
                            errorDiv.classList.add('visible');
                        }
                        return;
                    }

                    const nameParts = name.split(' ');
                    const firstName = nameParts[0] || username;
                    const lastName = nameParts.slice(1).join(' ') || '';

                    const userData = {
                        username,
                        password,
                        role: 'STUDENT',
                        name: name || username,
                        firstName,
                        lastName,
                        status: 'Active',
                        violations: 0,
                        latestActivity: 'Registered',
                        registeredAt: new Date().toISOString()
                    };

                    console.log('[Auth] Registering new student:', userData);
                    await window.API.registerUser(userData);
                    
                    alert('Registration successful! You can now sign in.');
                    window.location.href = 'login.html';
                } catch (error) {
                    console.error('Registration error:', error);
                    if (errorDiv) {
                        errorDiv.textContent = 'Failed to connect to server. Please try again.';
                        errorDiv.classList.add('visible');
                    }
                }
            });
        }
    },

    checkAccess(requiredRole) {
        const user = window.API.getCurrentUser();
        if (!user) {
            window.location.href = '/login.html';
            return;
        }
        
        if (requiredRole && user.role !== requiredRole) {
            alert('Access Denied: You do not have permission to view this page.');
            window.location.href = user.role === 'ADMIN' ? '/admin/dashboard.html' : '/student/dashboard.html';
        }
    },

    requireRole(role) {
        const actualRole = role === 'INSTRUCTOR' ? 'ADMIN' : role;
        const user = window.API.getCurrentUser();
        
        if (!user) {
            const isSubDir = window.location.pathname.includes('/admin/') || window.location.pathname.includes('/student/');
            window.location.href = isSubDir ? '../login.html' : 'login.html';
            return;
        }

        if (user.role !== actualRole) {
            alert('Unauthorized access!');
            const isSubDir = window.location.pathname.includes('/admin/') || window.location.pathname.includes('/student/');
            window.location.href = user.role === 'ADMIN' ? (isSubDir ? '../admin/dashboard.html' : 'admin/dashboard.html') : (isSubDir ? '../student/dashboard.html' : 'student/dashboard.html');
        }
    },

    redirectIfLoggedIn() {
        const user = window.API.getCurrentUser();
        if (user) {
            if (user.role === 'ADMIN') {
                window.location.href = 'admin/dashboard.html';
            } else {
                window.location.href = 'student/dashboard.html';
            }
        }
    },

    logout() {
        window.API.logoutUser();
    },

    bindPasswordToggle() {
        const toggle = document.getElementById('toggle-pw');
        const pwField = document.getElementById('password');
        if (toggle && pwField) {
            toggle.addEventListener('change', (e) => {
                pwField.type = e.target.checked ? 'text' : 'password';
            });
        }
    }
};

window.Auth = Auth;
