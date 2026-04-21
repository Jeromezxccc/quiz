/**
 * Landing Page JavaScript
 * Handles role selection, navigation, and animations
 */

document.addEventListener('DOMContentLoaded', () => {
  // Get role buttons
  const adminBtn = document.getElementById('role-admin');
  const studentBtn = document.getElementById('role-student');

  // Add click handlers for role selection
  if (adminBtn) {
    adminBtn.addEventListener('click', () => {
      handleRoleSelection('admin');
    });
  }

  if (studentBtn) {
    studentBtn.addEventListener('click', () => {
      handleRoleSelection('student');
    });
  }

  // Add keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && document.activeElement === adminBtn) {
      handleRoleSelection('admin');
    } else if (e.key === 'Enter' && document.activeElement === studentBtn) {
      handleRoleSelection('student');
    }
  });

  // Add smooth scroll behavior
  document.documentElement.style.scrollBehavior = 'smooth';
});

/**
 * Handle role selection and redirect to appropriate login page
 * @param {string} role - The selected role ('admin' or 'student')
 */
function handleRoleSelection(role) {
  // Add visual feedback
  const btn = role === 'admin' 
    ? document.getElementById('role-admin') 
    : document.getElementById('role-student');

  if (btn) {
    btn.style.transform = 'scale(0.95)';
    setTimeout(() => {
      btn.style.transform = '';
    }, 100);
  }

  // Determine redirect URL based on role
  let redirectUrl;
  if (role === 'admin') {
    redirectUrl = 'login.html'; // Admin login
  } else if (role === 'student') {
    redirectUrl = 'login.html'; // Student login (role will be passed or detected)
  }

  // Redirect with a small delay for visual feedback
  setTimeout(() => {
    if (redirectUrl) {
      window.location.href = redirectUrl;
    }
  }, 150);
}

/**
 * Add animation to feature cards on scroll
 */
function observeFeatureCards() {
  const cards = document.querySelectorAll('.feature-card');
  
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.animation = 'fadeIn 0.6s ease-out forwards';
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    cards.forEach((card) => {
      observer.observe(card);
    });
  }
}

// Call the observer function when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', observeFeatureCards);
} else {
  observeFeatureCards();
}

/**
 * Add interactive hover effects to buttons
 */
function setupButtonInteractions() {
  const buttons = document.querySelectorAll('.btn-role');
  
  buttons.forEach((button) => {
    button.addEventListener('mouseenter', function() {
      this.style.transform = 'translateY(-4px) scale(1.02)';
    });

    button.addEventListener('mouseleave', function() {
      this.style.transform = 'translateY(0) scale(1)';
    });

    button.addEventListener('mousedown', function() {
      this.style.transform = 'translateY(-2px) scale(1.01)';
    });

    button.addEventListener('mouseup', function() {
      this.style.transform = 'translateY(-4px) scale(1.02)';
    });
  });
}

// Setup button interactions when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupButtonInteractions);
} else {
  setupButtonInteractions();
}
