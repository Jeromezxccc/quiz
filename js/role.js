/**
 * role.js - Role selection navigation
 */

document.addEventListener('DOMContentLoaded', () => {
  const adminBtn = document.getElementById('role-admin');
  const studentBtn = document.getElementById('role-student');

  if (adminBtn) adminBtn.addEventListener('click', () => {
    window.location.href = 'login.html';
  });

  if (studentBtn) studentBtn.addEventListener('click', () => {
    window.location.href = 'login.html';
  });
});

