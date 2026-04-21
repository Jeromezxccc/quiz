/* studentDashboard.js
 * Student dashboard rendering (safe, production-like; no crashes on missing data).
 * Uses DB (localStorage seeded from JSON) + required `student_progress` structure.
 */

(() => {
  const $ = (id) => document.getElementById(id);

  const safeObj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const safeArr = (v) => (Array.isArray(v) ? v : []);

  function scorePct(score, maxScore) {
    if (!maxScore || maxScore <= 0) return 0;
    return Math.round((score / maxScore) * 100);
  }

  function isWithinSchedule(quiz) {
    const start = quiz?.startDate ? new Date(quiz.startDate).getTime() : null;
    const end = quiz?.endDate ? new Date(quiz.endDate).getTime() : null;
    const now = Date.now();
    if (typeof start === 'number' && !Number.isNaN(start) && now < start) return false;
    if (typeof end === 'number' && !Number.isNaN(end) && now > end) return false;
    return true;
  }

  function isAssignedToStudent(quiz, studentId) {
    const assigned = quiz?.assignedTo;
    if (!assigned || assigned === 'ALL') return true;
    if (Array.isArray(assigned)) return assigned.includes(studentId);
    if (typeof assigned === 'string') {
      const s = assigned.trim();
      if (!s || s.toUpperCase() === 'ALL') return true;
      if (s.includes(',')) {
        return s.split(',').map((x) => x.trim()).filter(Boolean).includes(studentId);
      }
      return s === studentId;
    }
    return false;
  }

  function isQuizVisibleToStudent(quiz, studentId) {
    if (!quiz) return false;
    if (quiz.enabled === false) return false;
    if (!isWithinSchedule(quiz)) return false;
    if (!isAssignedToStudent(quiz, studentId)) return false;
    return true;
  }

  function formatDateIso(iso) {
    if (!iso || typeof iso !== "string") return "—";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    const d = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString();
  }

  function getUserSafe() {
    const user = window.API?.getCurrentUser?.();
    return user && (user.id || user.userId) ? user : null;
  }

  async function getProgressSafe() {
    const user = getUserSafe();
    if (!user) return {};
    // Progress might be stored differently in API, let's assume it's /progress/:studentId or similar
    // For now we'll stick to the provided structure if it exists
    try {
        const p = await window.API.request(`/progress/${user.id || user.userId}`);
        return safeObj(p);
    } catch (e) {
        return {};
    }
  }

  async function loadQuizzes() {
    try {
        const quizzes = safeArr(await window.API.getQuizzes());
        console.log("Loaded quizzes from API:", quizzes);
        return quizzes;
    } catch (e) {
        console.error('Error loading quizzes:', e);
        return [];
    }
  }

  async function buildProgressFromResults(studentId) {
    const quizzes = await loadQuizzes();
    const allResults = await window.API.getResults();
    const results = safeArr(allResults).filter((r) => r?.studentId === studentId);

    const mapByQuiz = new Map();
    for (const r of results) mapByQuiz.set(r.quizId, r);

    const byCategory = {};
    for (const q of quizzes) {
      const cat = q.category || "General";
      const r = mapByQuiz.get(q.id);
      if (!r) continue;

      const dateObj = new Date(r.date);
      const iso = Number.isNaN(dateObj.getTime()) ? new Date().toISOString().slice(0, 10) : dateObj.toISOString().slice(0, 10);

      const existing = byCategory[cat];
      const existingDate = existing?.date ? new Date(`${existing.date}T00:00:00`) : null;
      if (!existingDate || dateObj > existingDate) {
        byCategory[cat] = { taken: true, score: r.score ?? 0, date: iso };
      }
    }

    return byCategory;
  }

  async function syncProgress(studentId) {
    // This part might need backend support for JSON Server, or we just use results
    return await buildProgressFromResults(studentId);
  }

  async function computeLastActivity(studentId) {
    const allAttempts = await window.API.getAttempts();
    const attempts = safeArr(allAttempts).filter((a) => a?.studentId === studentId || a?.username === studentId);
    
    const allResults = await window.API.getResults();
    const results = safeArr(allResults).filter((r) => r?.studentId === studentId);
    
    const latestAttempt = attempts.slice().sort((a, b) => (b.finishedAt || b.startedAt || 0) - (a.finishedAt || a.startedAt || 0))[0];
    const latestResult = results.slice().sort((a, b) => {
      const da = new Date(a.date).getTime();
      const db = new Date(b.date).getTime();
      return (db || 0) - (da || 0);
    })[0];

    const t1 = latestAttempt ? (latestAttempt.finishedAt || latestAttempt.startedAt || 0) : 0;
    const t2 = latestResult ? (new Date(latestResult.date).getTime() || 0) : 0;
    const t = Math.max(t1, t2);
    return t ? new Date(t).toLocaleString() : "—";
  }

  async function computeWarnings(studentId) {
    const allAttempts = await window.API.getAttempts();
    const attempts = safeArr(allAttempts).filter(a => a.studentId === studentId || a.username === studentId).reverse();
    const latest = attempts[0];
    const fromAttempt = latest?.violations ?? 0;
    return Math.max(0, fromAttempt);
  }

  function setWarningPills(warnings) {
    const label = `Warnings: ${warnings}/3`;
    const els = [$("sdWarningsTop"), $("sdWarningsProfile")].filter(Boolean);
    for (const el of els) {
      el.textContent = label;
      el.classList.remove("ok", "warn", "bad");
      if (warnings >= 3) el.classList.add("bad");
      else if (warnings >= 1) el.classList.add("warn");
      else el.classList.add("ok");
    }
  }

  async function renderSummary(studentId) {
    try {
      const allQuizzes = await loadQuizzes();
      const quizzes = allQuizzes.filter((q) => isQuizVisibleToStudent(q, studentId));
      
      const allResults = await window.API.getResults();
      const results = safeArr(allResults).filter((r) => r?.studentId === studentId);

      const total = quizzes.length;
      const taken = results.length;
      const pcts = results.map((r) => {
        const score = r.score ?? 0;
        const maxScore = r.totalItems ?? r.maxScore ?? 0;
        return scorePct(score, maxScore);
      }).filter((n) => Number.isFinite(n));
      const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0;

      const totalEl = $("sdTotal");
      const takenEl = $("sdTaken");
      const avgEl = $("sdAvg");
      const actEl = $("sdLastActivity");

      if (totalEl) totalEl.textContent = String(total);
      if (takenEl) takenEl.textContent = String(taken);
      if (avgEl) avgEl.textContent = `${avg}%`;
      if (actEl) actEl.textContent = await computeLastActivity(studentId);

      const pct = total ? Math.round((taken / total) * 100) : 0;
      const progTextEl = $("sdProgressText");
      const progBarEl = $("sdProgressBar");
      if (progTextEl) progTextEl.textContent = `${pct}% complete`;
      if (progBarEl) progBarEl.style.width = `${pct}%`;
    } catch (error) {
      console.error('Error rendering summary:', error);
    }
  }

  async function renderCategoryCards(studentId) {
    try {
      const allQuizzes = await loadQuizzes();
      const quizzes = allQuizzes.filter((q) => isQuizVisibleToStudent(q, studentId));
      
      const allResults = await window.API.getResults();
      const results = safeArr(allResults).filter((r) => r?.studentId === studentId);
      
      const byQuizId = new Map();
      for (const r of results) byQuizId.set(r.quizId, r);

      const groups = {};
      for (const q of quizzes) {
        if (!q || !q.id || !q.title) continue;
        const cat = q.category || "General";
        if (!groups[cat]) groups[cat] = [];
        groups[cat].push(q);
      }

      const container = $("sdCategoryGrid");
      if (!container) return;
      container.innerHTML = '';
      
      const cats = Object.keys(groups).sort((a, b) => a.localeCompare(b));
      if (cats.length === 0) {
        container.innerHTML = `<div class="sd-card" style="text-align: center; padding: 2rem; color: rgba(226,232,240,0.6);">No quizzes available yet.</div>`;
        return;
      }

      const progress = await buildProgressFromResults(studentId);

      container.innerHTML = cats.map((cat) => {
        const list = groups[cat].slice().sort((a, b) => (a.title || "").localeCompare(b.title || ""));
        const allTaken = list.every((q) => byQuizId.has(q.id));

        const rows = list.map((q) => {
          const r = byQuizId.get(q.id);
          const taken = Boolean(r);
          const lock = taken ? `<i class="fas fa-lock" style="color: rgba(15,23,42,0.45);"></i>` : `<i class="fas fa-unlock" style="color: #2563eb;"></i>`;
          const status = taken ? `<span class="sd-pill ok"><i class="fas fa-check"></i> Already Taken</span>` : `<span class="sd-pill warn"><i class="fas fa-circle-play"></i> Available</span>`;
          
          const totalItems = r ? (r.totalItems ?? r.maxScore ?? 0) : 0;
          const scoreText = taken ? `${r.score} / ${totalItems} (${scorePct(r.score, totalItems)}%)` : "—";

          const dateIso = progress?.[cat]?.date;
          const dateText = taken ? formatDateIso(dateIso || "") : "—";

          const locked = taken || (q.oneAttempt !== false && Boolean(r));

          const btnText = locked ? "Already Taken" : "Start Quiz";
          const btnCls = locked ? "sd-btn secondary" : "sd-btn";
          const dis = locked ? "disabled" : "";

          return `
            <div class="sd-cat-row">
              <div>
                <div class="name">${lock} ${q.title}</div>
                <div class="sd-cat-meta" style="margin-top: 4px;">
                  ${status}
                  <span style="margin-left: 8px;"><strong>Score:</strong> ${scoreText}</span>
                  <span style="margin-left: 8px;"><strong>Date:</strong> ${dateText}</span>
                </div>
              </div>
              <button class="${btnCls}" data-start="${q.id}" ${dis}>${btnText}</button>
            </div>
          `;
        }).join("");

        return `
          <div class="sd-card sd-cat-card ${allTaken ? "locked" : ""}">
            <div class="sd-cat-head">
              <div>
                <div class="sd-cat-name">${cat}</div>
                <div class="sd-cat-meta">${list.length} quiz${list.length > 1 ? "zes" : ""} • ${allTaken ? "All taken" : "Available"}</div>
              </div>
              <div class="sd-pill ${allTaken ? "ok" : "warn"}">
                ${allTaken ? '<i class="fas fa-lock"></i> Locked' : '<i class="fas fa-unlock"></i> Open'}
              </div>
            </div>
            ${rows}
          </div>
        `;
      }).join("");

      container.querySelectorAll("[data-start]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const quizId = btn.getAttribute("data-start");
          if (!quizId) return;
          try {
            if (!document.fullscreenElement) {
              await document.documentElement.requestFullscreen().catch(() => {});
            }
          } catch (e) {
            console.log('Fullscreen not available');
          }
          window.location.href = new URL(`quiz.html?id=${encodeURIComponent(quizId)}`, window.location.href).toString();
        });
      });
    } catch (error) {
      console.error('Error rendering category cards:', error);
    }
  }

  async function renderHistory(studentId) {
    try {
      const quizzes = await loadQuizzes();
      const allResults = await window.API.getResults();
      const results = safeArr(allResults).filter((r) => r?.studentId === studentId).slice().reverse();
      const tbody = $("sdHistoryBody");
      
      if (!tbody) return;
      
      if (results.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="sd-muted" style="padding: 1.25rem; text-align: center;">No quiz history yet.</td></tr>`;
        return;
      }

      tbody.innerHTML = results.map((r) => {
        const q = quizzes.find((qq) => qq && qq.id === r.quizId) || {};
        const totalItems = r.totalItems ?? r.maxScore ?? 0;
        const pct = scorePct(r.score ?? 0, totalItems);
        const passed = pct >= 50;
        const quizTitle = q.title || 'Unknown Quiz';
        const date = r.date || '—';
        
        return `
          <tr>
            <td style="font-weight: 800;">${quizTitle}</td>
            <td>${r.score} / ${totalItems} <span class="sd-muted">(${pct}%)</span></td>
            <td class="sd-muted">${date}</td>
            <td><span class="sd-pill ${passed ? "ok" : "bad"}">${passed ? "Passed" : "Failed"}</span></td>
          </tr>
        `;
      }).join("");
    } catch (error) {
      console.error('Error rendering history:', error);
    }
  }

  function bindLogout() {
    const btn = $("sdLogout");
    if (!btn) return;
    btn.addEventListener("click", () => {
      window.API?.logoutUser?.();
    });
  }

  function hydrateProfile(user) {
    $("sdStudentName").textContent = `${user.firstName} ${user.lastName}`.trim();
    $("sdProfileName").textContent = `${user.firstName} ${user.lastName}`.trim();
    $("sdProfileId").textContent = user.userId || user.id;
  }

  async function renderAnnouncements() {
    try {
      const listEl = $("sdAnnouncementsList");
      const notifyEl = $("sdAnnNotification");
      if (!listEl) return;

      const announcements = await window.API.getAnnouncements();
      const items = safeArr(announcements).slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 5);

      // Check for new announcements
      const lastSeenAnn = localStorage.getItem('lastSeenAnnouncement') || '0';
      const hasNew = items.some(a => (a.createdAt || 0) > parseInt(lastSeenAnn));
      if (notifyEl) notifyEl.style.display = hasNew ? 'inline-block' : 'none';

      if (items.length === 0) {
        listEl.innerHTML = `<div class="sd-muted" style="text-align: center; padding: 1.5rem;">No announcements yet.</div>`;
        return;
      }

      listEl.innerHTML = items.map(a => {
        const createdDate = new Date(a.createdAt || Date.now());
        const timeAgo = getTimeAgoShort(createdDate);
        const isNew = (a.createdAt || 0) > parseInt(lastSeenAnn);
        return `
          <div style="padding: 0.85rem 1rem; background: ${isNew ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.04)'}; border: 1px solid ${isNew ? 'rgba(59,130,246,0.3)' : 'rgba(255,255,255,0.08)'}; border-radius: 10px; transition: all 0.2s ease;">
            <div style="display: flex; gap: 0.75rem; align-items: flex-start;">
              <div style="width: 6px; height: 6px; border-radius: 50%; background: ${isNew ? 'var(--brand)' : 'rgba(226,232,240,0.3)'}; margin-top: 0.35rem; flex-shrink: 0;"></div>
              <div style="flex: 1;">
                <div style="font-weight: 700; color: #e5e7eb; font-size: 0.95rem;">${a.title || 'Announcement'}</div>
                <div style="color: rgba(226,232,240,0.75); font-size: 0.9rem; margin-top: 0.3rem;">${a.message || ''}</div>
                <div style="color: rgba(226,232,240,0.45); font-size: 0.8rem; margin-top: 0.4rem;">${timeAgo}</div>
              </div>
              ${isNew ? '<div style="background: var(--brand); color: white; padding: 0.25rem 0.6rem; border-radius: 6px; font-size: 0.75rem; font-weight: 700;">NEW</div>' : ''}
            </div>
          </div>
        `;
      }).join('');

      // Update last seen announcement
      if (items.length > 0) {
        localStorage.setItem('lastSeenAnnouncement', String(items[0].createdAt || Date.now()));
      }
    } catch (error) {
      console.error('Error rendering announcements:', error);
    }
  }

  function getTimeAgoShort(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (seconds < 60) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  }

  const tick = async (studentId) => {
    const warnings = await computeWarnings(studentId);
    setWarningPills(warnings);

    await renderSummary(studentId);
    await renderCategoryCards(studentId);
    await renderHistory(studentId);
    await renderAnnouncements();
  };

  document.addEventListener("DOMContentLoaded", async () => {
    const user = getUserSafe();
    if (!user) {
      window.locations.href = '../login.html';
      return;
    }

    bindLogout();
    hydrateProfile(user);

    await tick(user.id || user.userId);
    
    // Auto-refresh every 5 seconds
    setInterval(() => tick(user.id || user.userId), 5000);
  });
})();

