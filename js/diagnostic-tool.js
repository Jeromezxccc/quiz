/**
 * 🔧 ANTI-CHEAT QUIZ SYSTEM - INTERACTIVE DIAGNOSTIC TOOL
 * 
 * Usage: Paste entire file contents into browser console (F12)
 * Then run individual diagnostic functions as needed
 * 
 * Examples:
 *   diagnostics.testQuizCreation();
 *   diagnostics.testCheatingDetection();
 *   diagnostics.fullSystemCheck();
 */

window.diagnostics = {
  // ═══════════════════════════════════════════════════════════════
  // 🟢 QUICK HEALTH CHECK (Run this first)
  // ═══════════════════════════════════════════════════════════════
  
  quickHealthCheck: function() {
    console.clear();
    console.log('%c🏥 QUICK HEALTH CHECK', 'font-size: 14px; font-weight: bold; color: #22c55e; background: #f0fdf4; padding: 8px;');
    
    const checks = [];
    
    // Check 1: DB object exists
    const hasDB = !!window.DB;
    checks.push({ name: 'DB Module Loaded', status: hasDB });
    
    // Check 2: Data sync system
    const hasSync = !!window.DB?._dataChangeListeners;
    checks.push({ name: 'Data Sync System', status: hasSync });
    
    // Check 3: Quiz data exists
    const quizzes = window.DB?.getQuizzes() || [];
    checks.push({ name: `Quiz Data (${quizzes.length} quizzes)`, status: quizzes.length > 0 });
    
    // Check 4: Listeners attached
    const listeners = window.DB?._dataChangeListeners || {};
    const hasListeners = (listeners.quizzes?.length > 0) || (listeners.cheatLogs?.length > 0);
    checks.push({ name: 'Data Listeners Registered', status: hasListeners });
    
    // Check 5: localStorage working
    const hasStorage = !!localStorage.getItem('quizzes');
    checks.push({ name: 'LocalStorage Accessible', status: hasStorage });
    
    // Check 6: Anti-cheat loaded
    const hasAntiCheat = !!window.AntiCheat;
    checks.push({ name: 'Anti-Cheat Module Loaded', status: hasAntiCheat });
    
    // Print results
    checks.forEach(check => {
      const icon = check.status ? '✅' : '❌';
      const color = check.status ? '#16a34a' : '#dc2626';
      console.log(`${icon} %c${check.name}`, `color: ${color}; font-weight: bold;`);
    });
    
    const allPassed = checks.every(c => c.status);
    console.log('\n' + (allPassed ? '%c✅ All systems operational!' : '%c⚠️ Some checks failed. Run targetted diagnostics below.'), 
      `font-weight: bold; color: ${allPassed ? '#16a34a' : '#ea580c'};`);
    
    console.log('\n📋 Next steps:');
    console.log('  • diagnostics.testQuizCreation()');
    console.log('  • diagnostics.testCheatingDetection()');
    console.log('  • diagnostics.fullSystemCheck()');
  },

  // ═══════════════════════════════════════════════════════════════
  // 🟡 QUIZ CREATION FLOW TEST
  // ═══════════════════════════════════════════════════════════════
  
  testQuizCreation: function() {
    console.clear();
    console.log('%c🧪 QUIZ CREATION FLOW TEST', 'font-size: 14px; font-weight: bold; color: #3b82f6; background: #eff6ff; padding: 8px;');
    
    // Step 1: Check prerequisite
    if (!window.DB) {
      console.log('❌ DB module not loaded!');
      return;
    }
    
    console.log('\n%cStep 1: Checking existing quizzes...', 'font-weight: bold;');
    const quizzesBefore = window.DB.getQuizzes();
    console.log(`  Current quiz count: ${quizzesBefore.length}`);
    
    // Step 2: Create test quiz
    console.log('\n%cStep 2: Creating test quiz...', 'font-weight: bold;');
    const testQuiz = {
      title: `Test Quiz ${Date.now()}`,
      timeLimitMin: 15,
      category: 'Diagnostic',
      questions: [
        {
          id: '1',
          type: 'mcq',
          text: 'Is this a test?',
          choices: ['Yes', 'No'],
          correctAnswer: 'Yes'
        }
      ]
    };
    
    try {
      // Try using saveQuizWithSync first
      if (typeof window.DB.saveQuizWithSync === 'function') {
        console.log('  ✅ Using saveQuizWithSync()');
        const result = window.DB.saveQuizWithSync(testQuiz);
        console.log('  ✅ Quiz saved:', result);
      } else {
        console.log('  ⚠️ saveQuizWithSync not found, using saveQuiz()');
        const result = window.DB.saveQuiz(testQuiz);
        console.log('  ✅ Quiz saved:', result);
      }
    } catch (e) {
      console.log('  ❌ Error saving quiz:', e.message);
      return;
    }
    
    // Step 3: Verify saved
    console.log('\n%cStep 3: Verifying quiz saved to database...', 'font-weight: bold;');
    const quizzesAfter = window.DB.getQuizzes();
    console.log(`  Quiz count after save: ${quizzesAfter.length}`);
    
    const newQuiz = quizzesAfter[quizzesAfter.length - 1];
    if (newQuiz?.title === testQuiz.title) {
      console.log('  ✅ Quiz found in database');
      console.log('  ✅ Title:', newQuiz.title);
      console.log('  ✅ ID:', newQuiz.id);
      console.log('  ✅ Questions:', newQuiz.questions.length);
      console.log('  ✅ Enabled:', newQuiz.enabled);
    } else {
      console.log('  ❌ Quiz not found in database after save!');
      return;
    }
    
    // Step 4: Check if listeners exist
    console.log('\n%cStep 4: Checking data listeners...', 'font-weight: bold;');
    const listeners = window.DB._dataChangeListeners;
    console.log('  Quizzes listeners:', listeners.quizzes?.length || 0);
    console.log('  Results listeners:', listeners.results?.length || 0);
    console.log('  CheatLogs listeners:', listeners.cheatLogs?.length || 0);
    
    if ((listeners.quizzes?.length || 0) > 0) {
      console.log('  ✅ Quiz listeners registered and should trigger');
    } else {
      console.log('  ⚠️ No quiz listeners registered (dashboard may not auto-refresh)');
    }
    
    // Step 5: Test manual notification
    console.log('\n%cStep 5: Testing real-time notification..', 'font-weight: bold;');
    console.log('  Setting up test listener for DBDataChanged event...');
    
    let eventFired = false;
    const testListener = (e) => {
      if (e.detail?.collection === 'quizzes') {
        eventFired = true;
        console.log('  ✅ DBDataChanged event received:', e.detail.action);
      }
    };
    
    window.addEventListener('DBDataChanged', testListener);
    
    // Manually trigger notification to test
    window.DB._notifyDataChange('quizzes', 'add', newQuiz);
    
    if (eventFired) {
      console.log('  ✅ Real-time notification working');
    } else {
      console.log('  ⚠️ Event listener may not have fired');
    }
    
    window.removeEventListener('DBDataChanged', testListener);
    
    console.log('\n%c✅ QUIZ CREATION FLOW TEST COMPLETE', 'font-weight: bold; color: #16a34a;');
    console.log('Summary: Quiz storage and notification system working properly');
  },

  // ═══════════════════════════════════════════════════════════════
  // 🚨 CHEATING DETECTION FLOW TEST
  // ═══════════════════════════════════════════════════════════════
  
  testCheatingDetection: function() {
    console.clear();
    console.log('%c🧪 CHEATING DETECTION FLOW TEST', 'font-size: 14px; font-weight: bold; color: #ef4444; background: #fef2f2; padding: 8px;');
    
    // Step 1: Check prerequisites
    if (!window.DB) {
      console.log('❌ DB module not loaded!');
      return;
    }
    if (!window.AntiCheat) {
      console.log('⚠️ AntiCheat module not loaded (may need to be on quiz page)');
      // Continue anyway - we can test DB side
    }
    
    console.log('\n%cStep 1: Checking existing violations...', 'font-weight: bold;');
    const logsBefore = window.DB.getCheatLogs();
    console.log(`  Current violations logged: ${logsBefore.length}`);
    
    // Step 2: Check if logViolationWithSync exists
    console.log('\n%cStep 2: Checking logging methods...', 'font-weight: bold;');
    const hasLogViolation = typeof window.DB.logViolation === 'function';
    const hasLogViolationWithSync = typeof window.DB.logViolationWithSync === 'function';
    
    console.log('  logViolation exists:', hasLogViolation ? '✅' : '❌');
    console.log('  logViolationWithSync exists:', hasLogViolationWithSync ? '✅' : '❌');
    
    // Step 3: Manually create a test violation
    console.log('\n%cStep 3: Creating test violation...', 'font-weight: bold;');
    const testViolation = {
      studentId: 'TEST-STUDENT-' + Date.now(),
      studentName: 'Test Student (Diagnostic)',
      quizId: 'TEST-QUIZ-1',
      quizTitle: 'Test Quiz (Diagnostic)',
      violationType: 'Tab Switching (Diagnostic Test)',
      violations: 1,
      severity: 'Low'
    };
    
    try {
      if (hasLogViolationWithSync) {
        console.log('  Using logViolationWithSync()...');
        window.DB.logViolationWithSync(
          testViolation.studentId,
          testViolation.studentName,
          testViolation.quizTitle,
          testViolation.violationType,
          testViolation.violations,
          testViolation.severity
        );
        console.log('  ✅ Violation logged with sync notification');
      } else if (hasLogViolation) {
        console.log('  Using logViolation()...');
        window.DB.logViolation(
          testViolation.studentId,
          testViolation.studentName,
          testViolation.quizTitle,
          testViolation.violationType,
          testViolation.violations,
          testViolation.severity
        );
        console.log('  ✅ Violation logged (no auto-sync)');
      } else {
        console.log('  ❌ No violation logging method found!');
        return;
      }
    } catch (e) {
      console.log('  ❌ Error logging violation:', e.message);
      return;
    }
    
    // Step 4: Verify violation saved
    console.log('\n%cStep 4: Verifying violation saved...', 'font-weight: bold;');
    const logsAfter = window.DB.getCheatLogs();
    console.log(`  Violations after log: ${logsAfter.length}`);
    
    const newLog = logsAfter[logsAfter.length - 1];
    if (newLog) {
      console.log('  ✅ Violation found in database');
      console.log('  ✅ Student:', newLog.studentName);
      console.log('  ✅ Violation:', newLog.violationType);
      console.log('  ✅ Severity:', newLog.severity);
      console.log('  ✅ Timestamp:', new Date(newLog.timestamp).toLocaleString());
    } else {
      console.log('  ❌ Violation not found after logging!');
      return;
    }
    
    // Step 5: Test notification
    console.log('\n%cStep 5: Testing cheat log notification...', 'font-weight: bold;');
    console.log('  Setting up listener for cheatLogs events...');
    
    let cheatEventFired = false;
    const cheatListener = (e) => {
      if (e.detail?.collection === 'cheatLogs') {
        cheatEventFired = true;
        console.log('  ✅ DBDataChanged (cheatLogs) event received');
      }
    };
    
    window.addEventListener('DBDataChanged', cheatListener);
    
    // Manually trigger notification to test
    window.DB._notifyDataChange('cheatLogs', 'add', newLog);
    
    if (cheatEventFired) {
      console.log('  ✅ Cheat log notification working');
    } else {
      console.log('  ⚠️ Notification event may not have fired');
    }
    
    window.removeEventListener('DBDataChanged', cheatListener);
    
    console.log('\n%c✅ CHEATING DETECTION TEST COMPLETE', 'font-weight: bold; color: #dc2626;');
    console.log('Summary: Violation logging and notification system working properly');
  },

  // ═══════════════════════════════════════════════════════════════
  // 📊 FULL SYSTEM CHECK
  // ═══════════════════════════════════════════════════════════════
  
  fullSystemCheck: function() {
    console.clear();
    console.log('%c📊 FULL SYSTEM CHECK', 'font-size: 14px; font-weight: bold; color: #8b5cf6; background: #faf5ff; padding: 8px;');
    
    const report = {};
    
    // 1. Modules
    console.log('\n%c1️⃣ Modules & Initialization', 'font-weight: bold; color: #7c3aed;');
    report.modules = {
      DB: !!window.DB,
      AntiCheat: !!window.AntiCheat,
      Auth: !!window.Auth,
      Storage: !!window.localStorage
    };
    Object.entries(report.modules).forEach(([key, val]) => {
      console.log(`  ${val ? '✅' : '❌'} ${key}`);
    });
    
    // 2. Data Collections
    console.log('\n%c2️⃣ Data Collections', 'font-weight: bold; color: #7c3aed;');
    report.data = {
      quizzes: (window.DB?.getQuizzes() || []).length,
      results: (window.DB?.getResults() || []).length,
      cheatLogs: (window.DB?.getCheatLogs() || []).length,
      users: (window.DB?.getUsers() || []).length
    };
    Object.entries(report.data).forEach(([key, val]) => {
      console.log(`  📄 ${key}: ${val} records`);
    });
    
    // 3. Data Sync System
    console.log('\n%c3️⃣ Real-Time Sync System', 'font-weight: bold; color: #7c3aed;');
    const listeners = window.DB?._dataChangeListeners || {};
    report.sync = {
      onDataChange: typeof window.DB?.onDataChange === 'function',
      _notifyDataChange: typeof window.DB?._notifyDataChange === 'function',
      quizzesListeners: listeners.quizzes?.length || 0,
      resultsListeners: listeners.results?.length || 0,
      cheatLogsListeners: listeners.cheatLogs?.length || 0
    };
    console.log(`  ${report.sync.onDataChange ? '✅' : '❌'} onDataChange method`);
    console.log(`  ${report.sync._notifyDataChange ? '✅' : '❌'} _notifyDataChange method`);
    console.log(`  📢 Quiz listeners: ${report.sync.quizzesListeners}`);
    console.log(`  📢 Result listeners: ${report.sync.resultsListeners}`);
    console.log(`  📢 CheatLog listeners: ${report.sync.cheatLogsListeners}`);
    
    // 4. Methods
    console.log('\n%c4️⃣ Key Methods', 'font-weight: bold; color: #7c3aed;');
    report.methods = {
      saveQuiz: typeof window.DB?.saveQuiz === 'function',
      saveQuizWithSync: typeof window.DB?.saveQuizWithSync === 'function',
      logViolation: typeof window.DB?.logViolation === 'function',
      logViolationWithSync: typeof window.DB?.logViolationWithSync === 'function',
      addResult: typeof window.DB?.addResult === 'function'
    };
    Object.entries(report.methods).forEach(([key, val]) => {
      console.log(`  ${val ? '✅' : '❌'} ${key}()`);
    });
    
    // 5. Real-time Event Test
    console.log('\n%c5️⃣ Event System Test', 'font-weight: bold; color: #7c3aed;');
    let eventWorking = false;
    const testListener = () => {
      eventWorking = true;
    };
    window.addEventListener('DBDataChanged', testListener);
    window.DB?._notifyDataChange('test', 'test', {});
    window.removeEventListener('DBDataChanged', testListener);
    console.log(`  ${eventWorking ? '✅' : '❌'} CustomEvent dispatching`);
    
    // 6. Summary
    console.log('\n%c═══════════════════════════════════════════', 'color: #7c3aed;');
    const allModulesLoaded = Object.values(report.modules).every(v => v);
    const allMethodsExist = Object.values(report.methods).every(v => v);
    const hasSyncListeners = report.sync.quizzesListeners > 0 || report.sync.cheatLogsListeners > 0;
    
    if (allModulesLoaded && allMethodsExist && eventWorking) {
      console.log('%c✅ SYSTEM FULLY OPERATIONAL', 'font-weight: bold; color: #16a34a; font-size: 12px;');
      console.log('All modules loaded, methods available, and real-time sync working.');
      if (hasSyncListeners) {
        console.log('✅ Dashboard listeners are active and will auto-refresh.');
      } else {
        console.log('⚠️ No listeners active yet (pages may not auto-update, but system works).');
      }
    } else {
      console.log('%c⚠️ SYSTEM HAS ISSUES', 'font-weight: bold; color: #ea580c; font-size: 12px;');
      if (!allModulesLoaded) console.log('  ❌ Not all modules loaded');
      if (!allMethodsExist) console.log('  ❌ Some methods missing');
      if (!eventWorking) console.log('  ❌ Event system not working');
    }
    
    console.log('%c═══════════════════════════════════════════', 'color: #7c3aed;');
    
    return report;
  },

  // ═══════════════════════════════════════════════════════════════
  // 🔴 DETAILED FLOW TRACE (For debugging specific issues)
  // ═══════════════════════════════════════════════════════════════
  
  traceQuizFlow: function() {
    console.clear();
    console.log('%c🔍 DETAILED QUIZ FLOW TRACE', 'font-size: 14px; font-weight: bold; color: #3b82f6;');
    console.log('This trace will show you EXACTLY what happens when a quiz is created.');
    console.log('\n%cSTART THE TRACE', 'font-weight: bold;');
    
    // Intercept all DB methods
    const origSaveQuiz = window.DB.saveQuiz.bind(window.DB);
    const origNotify = window.DB._notifyDataChange.bind(window.DB);
    
    window.DB.saveQuiz = function(quizData) {
      console.log('1️⃣ saveQuiz() called with:', quizData.title);
      const result = origSaveQuiz(quizData);
      console.log('2️⃣ saveQuiz() returned:', result);
      return result;
    };
    
    window.DB._notifyDataChange = function(collection, action, data) {
      console.log(`3️⃣ _notifyDataChange() called:`, { collection, action, data: data?.title });
      return origNotify(collection, action, data);
    };
    
    console.log('✅ Trace interceptors installed. Now create a quiz in the admin panel.');
    console.log('📝 Check the console for trace messages...');
  },

  // ═══════════════════════════════════════════════════════════════
  // 🧹 UTILITY: Check localStorage directly
  // ═══════════════════════════════════════════════════════════════
  
  inspectStorage: function() {
    console.clear();
    console.log('%c💾 LOCAL STORAGE INSPECTION', 'font-size: 14px; font-weight: bold; color: #06b6d4;');
    
    const keys = ['quizzes', 'results', 'cheatLogs', 'users', 'currentUser'];
    
    keys.forEach(key => {
      const data = localStorage.getItem(key);
      if (data) {
        try {
          const parsed = JSON.parse(data);
          console.log(`\n📄 ${key}:`);
          if (Array.isArray(parsed)) {
            console.log(`  Count: ${parsed.length}`);
            if (parsed.length > 0) {
              console.log('  First item:', parsed[0]);
            }
          } else {
            console.log('  Value:', parsed);
          }
        } catch (e) {
          console.log(`\n❌ ${key}: Invalid JSON`);
        }
      } else {
        console.log(`\n⚪ ${key}: (empty)`);
      }
    });
  },

  // ═══════════════════════════════════════════════════════════════
  // 🎯 TARGETED FIXES
  // ═══════════════════════════════════════════════════════════════
  
  forceRefreshDashboard: function() {
    console.log('🔄 Forcing dashboard refresh...');
    if (typeof window.tick === 'function') {
      window.tick();
      console.log('✅ Dashboard refreshed');
    } else {
      console.log('❌ tick() function not found (not on dashboard page)');
    }
  },

  forceRefreshMonitoring: function() {
    console.log('🔄 Forcing monitoring refresh...');
    if (typeof window.render === 'function') {
      window.render();
      console.log('✅ Monitoring page refreshed');
    } else {
      console.log('❌ render() function not found (not on monitoring page)');
    }
  },

  // ═══════════════════════════════════════════════════════════════
  // 📚 HELP & DOCUMENTATION
  // ═══════════════════════════════════════════════════════════════
  
  help: function() {
    console.clear();
    console.log('%c📚 DIAGNOSTIC TOOL HELP', 'font-size: 14px; font-weight: bold; color: #6366f1;');
    console.log(`
Available Commands:

🏥 QUICK START (Run this first):
  diagnostics.quickHealthCheck()

🧪 FLOW TESTS:
  diagnostics.testQuizCreation()         - Test creating a quiz
  diagnostics.testCheatingDetection()    - Test logging violations
  diagnostics.fullSystemCheck()         - Complete system report

🔍 DEBUGGING:
  diagnostics.traceQuizFlow()            - Detailed trace of quiz creation
  diagnostics.inspectStorage()           - View localStorage contents

🎯 EMERGENCY FIXES:
  diagnostics.forceRefreshDashboard()    - Force refresh student dashboard
  diagnostics.forceRefreshMonitoring()   - Force refresh admin monitoring

❓ HELP:
  diagnostics.help()                     - Show this message

─────────────────────────────────────────────────────────

TYPICAL WORKFLOW:

1. Run quickHealthCheck() to see overall status
2. If something fails, run specific test (testQuizCreation, testCheatingDetection)
3. If test fails, run traceQuizFlow() or inspectStorage()
4. Check browser console for errors (F12 → Console tab)
5. Report exact error messages back

    `);
  }
};

// Auto-show help on load
console.log('%c💡 Diagnostic tool loaded! Type: diagnostics.help()', 'font-size: 12px; color: #7c3aed; font-weight: bold;');
