/**
 * ============================================================================
 * SEMESTER FINAL CODEX - APPLICATION CONTROLLER
 * Vanilla JS • Responsive Architecture • Chunked Virtualized Rendering
 * High-Performance Mobile Optimized (<1s Initial Paint at 4x CPU Throttling)
 * ============================================================================
 */

class CodexApp {
  constructor() {
    // Application State
    this.manifest = null;
    this.activeCourse = null;
    this.rawQuestions = [];
    this.filteredQuestions = [];

    // Chunked Lazy Rendering (15 cards per chunk for weak phone performance)
    this.CHUNK_SIZE = 15;
    this.renderedCount = 0;
    this.observer = null;
    this.isPrinting = false;

    // Search Engine Instance (Built lazily!)
    this.miniSearch = null;
    this.searchIndexReady = false;
    this.searchIndexPromise = null;

    // View Mode State: 'list' (sequential) or 'topic' (grouped by topic)
    this.viewMode = "list";

    // Active Filter State
    this.filters = {
      exam: "all",
      year: "2024",
      topic: "all",
      marks: "all",
      progress: "all",
      unverifiedOnly: false,
      searchQuery: ""
    };

    // Performance profiling timings
    this.profileMetrics = {};
    this.activeTermCollege = "MEC";

    // User Progress from localStorage
    this.storageKey = "du_codex_progress_v1";
    this.themeKey = "du_codex_theme_pref";
    this.userProgress = this.loadProgress();
    this.isHomeActive = true;

    // Firebase Auth & Solution Gate State
    this.ADMIN_EMAIL = "ahmeds89thdoc@gmail.com";
    this.ADMIN_EMAILS = ["ahmeds89thdoc@gmail.com", "khandakertasmiasumi@gmail.com"];
    this.VIP_CHAT_EMAIL = "marufaafroz90@gmail.com";
    this.UNBANNABLE_EMAILS = ["khandakertasmiasumi@gmail.com"];
    this.VALID_INSTITUTIONS = ["MEC", "FEC", "NITER", "ShEC", "SIMT"];
    this.currentUser = null;
    this.currentUserInstitution = null;
    this._pendingInstitutionQId = null;
    this._selectedInstitutionDraft = null;
    this._pendingCourseCode = null;
    this._adminUsersCache = [];
    this._adminStatusFilter = "all";
    this._userDocUnsub = null;
    this._adminUsersUnsub = null;
    this._userChatUnsub = null;
    this._userChatMetaUnsub = null;
    this._adminChatsUnsub = null;
    this._adminThreadMsgsUnsub = null;
    this._activeAdminChatUid = null;
    this._adminChatsCache = [];
    this._chatMessagesCache = {};
    this._presenceTimer = null;
    this._onlineTickTimer = null;
    this._presenceListenersBound = false;
    this._lastStudyBeatAt = 0;
    this._wastedTimer = null;
    this._wastedBannerTimer = null;
    this._solutionHtmlCache = {};
    this._questionObjCache = {};
    this._cookingHtmlCache = {};
    this._publishConfigUnsub = null;
    this._publishConfig = this.getDefaultPublishConfig();
    this._cursorConfigUnsub = null;
    this._cursorConfig = this.getDefaultCursorConfig();
    this._cursorCountdownTimer = null;
    this._auth = null;
    this._db = null;
    this._authReadyPromise = Promise.resolve();

    // Cache DOM Elements
    this.dom = {
      appHeader: document.getElementById("appHeader"),
      activeCourseLabel: document.getElementById("activeCourseLabel"),
      searchInput: document.getElementById("searchInput"),
      clearSearchBtn: document.getElementById("clearSearchBtn"),
      themeToggleBtn: document.getElementById("themeToggleBtn"),
      courseNavbarStrip: document.getElementById("courseNavbarStrip"),
      homePortalSection: document.getElementById("homePortalSection"),
      appLayout: document.getElementById("appLayout"),
      orbitalSatellitesGroup: document.getElementById("orbitalSatellitesGroup"),
      yearScrollspyNav: document.getElementById("yearScrollspyNav"),
      mobileScrollspyBar: document.getElementById("mobileScrollspyBar"),
      resultsCountLabel: document.getElementById("resultsCountLabel"),
      questionsContainer: document.getElementById("questionsContainer"),
      scrollSentinel: document.getElementById("scrollSentinel"),
      emptyState: document.getElementById("emptyState"),
      navbarAuthSlot: document.getElementById("navbarAuthSlot"),
      loginPromptModal: document.getElementById("loginPromptModal"),
      bannedModal: document.getElementById("bannedModal"),
      institutionGateModal: document.getElementById("institutionGateModal"),
      instConfirmBtn: document.getElementById("instConfirmBtn"),
      adminDashboardSection: document.getElementById("adminDashboardSection"),
      wastedCourseOverlay: document.getElementById("wastedCourseOverlay"),
      adminUsersList: document.getElementById("adminUsersList"),
      adminOnlineNowCount: document.getElementById("adminOnlineNowCount"),
      adminUsersCount: document.getElementById("adminUsersCount"),
      adminActiveTodayCount: document.getElementById("adminActiveTodayCount"),
      adminTotalLoginsCount: document.getElementById("adminTotalLoginsCount"),
      adminBannedCount: document.getElementById("adminBannedCount"),
      adminTopCourse: document.getElementById("adminTopCourse"),
      adminCourseBreakdown: document.getElementById("adminCourseBreakdown"),
      adminDeviceBreakdown: document.getElementById("adminDeviceBreakdown"),
      adminInstitutionBreakdown: document.getElementById("adminInstitutionBreakdown"),
      adminCalculatedInsights: document.getElementById("adminCalculatedInsights"),
      adminUserSearchInput: document.getElementById("adminUserSearchInput"),
      adminInstitutionFilterSelect: document.getElementById("adminInstitutionFilterSelect"),
      adminUserSortSelect: document.getElementById("adminUserSortSelect"),
      adminUsersTabPane: document.getElementById("adminUsersTabPane"),
      adminMessagesTabPane: document.getElementById("adminMessagesTabPane"),
      adminPublishTabPane: document.getElementById("adminPublishTabPane"),
      adminCursorTabPane: document.getElementById("adminCursorTabPane"),
      adminTabUsersBtn: document.getElementById("adminTabUsersBtn"),
      adminTabMessagesBtn: document.getElementById("adminTabMessagesBtn"),
      adminTabPublishBtn: document.getElementById("adminTabPublishBtn"),
      adminTabCursorBtn: document.getElementById("adminTabCursorBtn"),
      adminPublishControlsGrid: document.getElementById("adminPublishControlsGrid"),
      adminCursorControlPanel: document.getElementById("adminCursorControlPanel"),
      adminInboxUnreadBadge: document.getElementById("adminInboxUnreadBadge"),
      adminChatThreadsList: document.getElementById("adminChatThreadsList"),
      adminChatThreadView: document.getElementById("adminChatThreadView"),
      userChatWidget: document.getElementById("userChatWidget"),
      userChatDrawer: document.getElementById("userChatDrawer"),
      userChatLabel: document.getElementById("userChatLabel"),
      userChatHeaderTitle: document.getElementById("userChatHeaderTitle"),
      userChatUnreadBadge: document.getElementById("userChatUnreadBadge"),
      userChatMessages: document.getElementById("userChatMessages"),
      userChatInput: document.getElementById("userChatInput")
    };
  }

  /**
   * Initializes Application: Theme, Event Listeners, and Data Fetching
   */
  async init() {
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    this.initTheme();
    this.initBirdCursor();
    this.initCustomScrollbar();
    this.initAuth();
    this.initCodexSelectListeners();
    this.initScrollPositionSaver();
    this.initMermaid();
    this.bindEvents();
    this.initObserver();
    this.bindPrintEvents();
    this.initExamSchedule();

    // Check if running from file:/// (browser sandbox blocks fetch)
    if (window.location.protocol === "file:" && !window.__CODEX_DATA__) {
      this.showFileProtocolHelp();
      return;
    }

    try {
      performance.mark("manifest-fetch-start");
      await this.fetchManifest();
      performance.mark("manifest-fetch-end");

      if (this.manifest && this.manifest.courses.length > 0) {
        this.populateCourseSelect();
        this.renderOrbitalCourses();
        const rawHash = (window.location.hash || "").replace("#", "").toLowerCase();
        const matchedCourse = this.manifest.courses.find(c => c.code.toLowerCase() === rawHash);

        if (rawHash === "admin") {
          await this._authReadyPromise;
          if (this.isAdminUser()) {
            this.openAdminDashboard(false);
          } else {
            this.showHomePortal(false);
          }
        } else if (matchedCourse) {
          await this._authReadyPromise;
          if (this.currentUser) {
            await this.loadCourse(matchedCourse.code);
            this.enterCourse(matchedCourse.code, false);
          } else {
            this.showHomePortal(false);
            this._pendingCourseCode = matchedCourse.code;
            this.openLoginPromptModal();
          }
        } else {
          this.showHomePortal(false);
          const initialCourse = this.manifest.courses[0];
          const prefetchInitial = () => {
            if (this.isHomeActive && !this.activeCourse) {
              this.loadCourse(initialCourse.code);
            }
          };
          if ("requestIdleCallback" in window) {
            requestIdleCallback(prefetchInitial, { timeout: 1200 });
          } else {
            setTimeout(prefetchInitial, 150);
          }
        }
      }
    } catch (err) {
      console.error("Initialization error:", err);
      this.showFetchErrorHelp(err);
    }
  }

  /**
   * Guidance banner displayed when user opens via file:///
   */
  showFileProtocolHelp() {
    if (this.dom.activeCourseLabel) {
      this.dom.activeCourseLabel.innerText = "Local Server Required";
    }
    if (this.dom.resultsCountLabel) {
      this.dom.resultsCountLabel.innerText = "Local Security Sandbox Notice";
    }
    if (this.dom.emptyState) {
      this.dom.emptyState.hidden = true;
    }
    if (this.dom.topicNavbarStrip) {
      this.dom.topicNavbarStrip.innerHTML = `<span style="font-size:var(--text-xs); color:var(--accent-orange); font-weight:600; padding:4px 8px;">Notice: Browser blocked local fetch(). Run start_server.bat</span>`;
    }
    if (this.dom.questionsContainer) {
      this.dom.questionsContainer.innerHTML = `
        <div class="local-notice-card" style="
          background: var(--bg-surface-card);
          border: 1.5px solid var(--accent-primary);
          border-radius: var(--radius-md);
          padding: clamp(20px, 4vw, 36px);
          max-width: 680px;
          margin: 24px auto;
          box-shadow: 0 4px 20px rgba(0,0,0,0.06);
          text-align: left;
        ">
          <div style="display:flex; align-items:center; gap:12px; margin-bottom:16px;">
            <div style="width:40px; height:40px; border-radius:10px; background:rgba(30,64,175,0.1); display:flex; align-items:center; justify-content:center; color:var(--accent-primary); flex-shrink:0;" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/>
                <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>
                <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/>
                <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>
              </svg>
            </div>
            <div>
              <h2 style="font-size:var(--text-lg); font-weight:800; margin:0; color:var(--text-primary);">Just One Step to Launch</h2>
              <p style="font-size:var(--text-xs); color:var(--text-muted); margin:2px 0 0 0;">Browser Security Restriction (<code>file:///</code> protocol)</p>
            </div>
          </div>
          <p style="font-size:var(--text-sm); line-height:1.6; color:var(--text-secondary); margin-bottom:20px;">
            You opened <code>index.html</code> directly via <code>file:///</code>. Modern browsers (Chrome, Edge, Firefox) prohibit JavaScript <code>fetch()</code> requests on local files to prevent security sandbox vulnerabilities.
          </p>
          <div style="background:var(--bg-subtle); border-radius:var(--radius-sm); padding:16px; border-left:4px solid var(--accent-primary); margin-bottom:16px;">
            <h3 style="font-size:var(--text-sm); font-weight:700; margin:0 0 6px 0; color:var(--text-primary); display:flex; align-items:center; gap:6px;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--accent-primary);"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              Method 1: 1-Click Launcher (Recommended)
            </h3>
            <p style="font-size:var(--text-xs); color:var(--text-secondary); margin:0;">
              In your project folder <code>t:\\Project\\7th Semester</code>, simply double-click <strong><code>start_server.bat</code></strong>. It automatically starts Python's local server and opens <strong>http://localhost:8000</strong> with all courses and questions loaded.
            </p>
          </div>
          <div style="background:var(--bg-subtle); border-radius:var(--radius-sm); padding:16px; border-left:4px solid var(--accent-orange); margin-bottom:16px;">
            <h3 style="font-size:var(--text-sm); font-weight:700; margin:0 0 6px 0; color:var(--text-primary); display:flex; align-items:center; gap:6px;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--accent-orange);"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
              Method 2: Terminal
            </h3>
            <p style="font-size:var(--text-xs); color:var(--text-secondary); margin:0 0 6px 0;">Run this single command in this folder:</p>
            <code style="display:block; background:var(--bg-surface); padding:8px 12px; border-radius:4px; font-family:var(--font-mono); font-size:var(--text-xs); border:1px solid var(--border-light); color:var(--accent-primary); font-weight:600;">python -m http.server 8000</code>
            <p style="font-size:var(--text-xs); color:var(--text-secondary); margin:6px 0 0 0;">Then open <a href="http://localhost:8000" style="color:var(--accent-primary); font-weight:600; text-decoration:underline;">http://localhost:8000</a></p>
          </div>
          <div style="font-size:var(--text-xs); color:var(--text-muted); line-height:1.5; display:flex; align-items:center; gap:6px;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            <em>When deployed to Vercel, Netlify, or GitHub Pages, it works instantly for anyone with zero setup.</em>
          </div>
        </div>
      `;
    }
  }

  showFetchErrorHelp(err) {
    if (this.dom.emptyState) this.dom.emptyState.hidden = true;
    if (this.dom.resultsCountLabel) this.dom.resultsCountLabel.innerText = "Error Loading Data";
    if (this.dom.questionsContainer) {
      this.dom.questionsContainer.innerHTML = `
        <div style="background:var(--bg-surface-card); border:1px solid var(--accent-red); border-radius:var(--radius-md); padding:24px; max-width:600px; margin:20px auto; text-align:center;">
          <h3 style="color:var(--accent-red); margin-bottom:8px; display:flex; align-items:center; justify-content:center; gap:8px;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            Unable to load manifest data
          </h3>
          <p style="font-size:var(--text-sm); color:var(--text-secondary); margin-bottom:12px;">${err?.message || "Check if data/manifest.json exists and is valid."}</p>
          <p style="font-size:var(--text-xs); color:var(--text-muted);">If running from disk, please launch via <code>start_server.bat</code> or <code>http://localhost:8000</code>.</p>
        </div>
      `;
    }
  }

  /**
   * Safe localStorage progress handler
   */
  loadProgress() {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : {};
    } catch {
      return {};
    }
  }

  saveProgress(qId, status) {
    if (this.userProgress[qId] === status) {
      delete this.userProgress[qId]; // Toggle off
    } else {
      this.userProgress[qId] = status;
    }
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.userProgress));
    } catch (e) {
      console.warn("Storage quota exceeded", e);
    }
    this.updateProgressSummary();
  }

  /**
   * Color Theme Toggle Management
   */
  getCursorCatalog() {
    return {
      bird: {
        key: "bird",
        name: "Top-Down Emerald Hummingbird",
        upSrc: "assets/bird_up.webp",
        downSrc: "assets/bird_down.webp",
        ox: 5,
        oy: 4,
        size: 44,
        clickType: "flap"
      },
      butterfly: {
        key: "butterfly",
        name: "Emerald Swallowtail Butterfly",
        upSrc: "assets/butterfly_up.webp",
        downSrc: "assets/butterfly_down.webp",
        ox: 2,
        oy: 19,
        size: 44,
        clickType: "flap"
      },
      quill: {
        key: "quill",
        name: "Voxel Emerald Quill",
        upSrc: "assets/quill_pixel.webp",
        downSrc: "assets/quill_pixel.webp",
        ox: 1,
        oy: 0,
        size: 42,
        clickType: "quill"
      },
      default: {
        key: "default",
        name: "Default System Cursor",
        upSrc: "",
        downSrc: "",
        ox: 0,
        oy: 0,
        size: 24,
        clickType: "none"
      }
    };
  }

  getDefaultCursorConfig() {
    return {
      mode: "auto",
      fixedCursor: "bird",
      order: ["bird", "butterfly", "quill", "default"],
      enabledInLoop: { bird: true, butterfly: true, quill: true, default: false },
      intervalMinutes: 30,
      cycleAnchorMs: 0
    };
  }

  normalizeCursorOrder(rawOrder) {
    const allKeys = Object.keys(this.getCursorCatalog());
    const valid = Array.isArray(rawOrder) ? rawOrder.filter(k => allKeys.includes(k)) : [];
    allKeys.forEach(k => {
      if (!valid.includes(k)) valid.push(k);
    });
    return valid;
  }

  getLoopOrder() {
    const cfg = this._cursorConfig || this.getDefaultCursorConfig();
    const order = this.normalizeCursorOrder(cfg.order);
    const enabled = cfg.enabledInLoop || { bird: true, butterfly: true, quill: true, default: false };
    const loop = order.filter(k => enabled[k] !== false);
    return loop.length > 0 ? loop : [order[0]];
  }

  getActiveCursorKey(nowMs = Date.now()) {
    const cfg = this._cursorConfig || this.getDefaultCursorConfig();
    const order = this.normalizeCursorOrder(cfg.order);
    if (cfg.mode === "fixed" && order.includes(cfg.fixedCursor)) {
      return cfg.fixedCursor;
    }
    const loop = this.getLoopOrder();
    const intervalMs = Math.max(1, Number(cfg.intervalMinutes || 30)) * 60 * 1000;
    const anchor = Number(cfg.cycleAnchorMs || 0);
    const elapsed = Math.max(0, nowMs - anchor);
    const idx = Math.floor(elapsed / intervalMs) % loop.length;
    return loop[idx] || "bird";
  }

  getNextCursorChangeInfo(nowMs = Date.now()) {
    const cfg = this._cursorConfig || this.getDefaultCursorConfig();
    const order = this.normalizeCursorOrder(cfg.order);
    if (cfg.mode === "fixed") {
      const fixedKey = order.includes(cfg.fixedCursor) ? cfg.fixedCursor : order[0];
      return { isFixed: true, activeKey: fixedKey, nextKey: null, remainingMs: 0 };
    }
    const loop = this.getLoopOrder();
    if (loop.length === 1) {
      return { isFixed: false, activeKey: loop[0], nextKey: loop[0], remainingMs: 0, singleLoop: true };
    }
    const intervalMs = Math.max(1, Number(cfg.intervalMinutes || 30)) * 60 * 1000;
    const anchor = Number(cfg.cycleAnchorMs || 0);
    const elapsed = Math.max(0, nowMs - anchor);
    const idx = Math.floor(elapsed / intervalMs) % loop.length;
    const remainingMs = intervalMs - (elapsed % intervalMs);
    return {
      isFixed: false,
      activeKey: loop[idx],
      nextKey: loop[(idx + 1) % loop.length],
      remainingMs
    };
  }

  applyActiveCursorSprite() {
    const cursorEl = document.getElementById("birdCursor");
    const imgEl = document.getElementById("birdCursorImg");
    if (!cursorEl || !imgEl) return;
    const key = this.getActiveCursorKey();
    const meta = this.getCursorCatalog()[key] || this.getCursorCatalog().bird;
    this._activeCursorMeta = meta;
    if (meta.key === "default") {
      document.body.classList.remove("has-bird-cursor");
      cursorEl.hidden = true;
      return;
    }
    if (this._birdSpritesReady) {
      document.body.classList.add("has-bird-cursor");
    }
    cursorEl.style.width = `${meta.size}px`;
    cursorEl.style.height = `${meta.size}px`;
    if (imgEl.getAttribute("src") !== meta.upSrc) {
      imgEl.src = meta.upSrc;
    }
  }

  initBirdCursor() {
    if (this._birdCursorBound) return;
    if (!window.matchMedia("(pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const cursorEl = document.getElementById("birdCursor");
    const imgEl = document.getElementById("birdCursorImg");
    if (!cursorEl || !imgEl) return;
    this._birdCursorBound = true;

    const catalog = this.getCursorCatalog();
    const allSrcs = Array.from(new Set(
      Object.values(catalog).flatMap(c => [c.upSrc, c.downSrc]).filter(Boolean)
    ));
    const preload = (src) => new Promise((resolve) => {
      const im = new Image();
      im.src = src;
      if (typeof im.decode === "function") {
        im.decode().then(resolve).catch(resolve);
      } else {
        im.onload = resolve;
        im.onerror = resolve;
      }
    });

    Promise.all(allSrcs.map(preload)).then(() => {
      this._birdSpritesReady = true;
      this.applyActiveCursorSprite();

      let targetX = -100;
      let targetY = -100;
      let rafPending = false;
      let flapTimers = [];
      let lastMoveFlapAt = 0;
      let lastFlapX = null;
      let lastFlapY = null;
      let moveWingDown = false;
      let moveIdleTimer = null;
      let clickFlapUntil = 0;
      let lastDirX = null;
      let lastDirY = null;
      let currentAngleDeg = 0;
      let targetAngleDeg = 0;

      const renderPos = () => {
        rafPending = false;
        cursorEl.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
        if (this._activeCursorMeta?.key === "butterfly") {
          const angleDiff = ((targetAngleDeg - currentAngleDeg + 540) % 360) - 180;
          if (Math.abs(angleDiff) > 0.5) {
            currentAngleDeg += angleDiff * 0.38;
            imgEl.style.transform = `rotate(${currentAngleDeg.toFixed(1)}deg)`;
            rafPending = true;
            requestAnimationFrame(renderPos);
          } else if (Math.abs(angleDiff) > 0.01) {
            currentAngleDeg += angleDiff;
            imgEl.style.transform = `rotate(${currentAngleDeg.toFixed(1)}deg)`;
          }
        }
      };

      const clearFlaps = () => {
        flapTimers.forEach(id => clearTimeout(id));
        flapTimers = [];
      };

      const resetMoveFlap = (restoreUp = false) => {
        if (moveIdleTimer) {
          clearTimeout(moveIdleTimer);
          moveIdleTimer = null;
        }
        moveWingDown = false;
        lastFlapX = null;
        lastFlapY = null;
        lastDirX = null;
        lastDirY = null;
        if (!restoreUp && this._activeCursorMeta?.key !== "butterfly") {
          imgEl.style.transform = "";
          currentAngleDeg = 0;
          targetAngleDeg = 0;
        }
        if (restoreUp && this._activeCursorMeta?.key === "butterfly" && performance.now() >= clickFlapUntil) {
          imgEl.src = this._activeCursorMeta.upSrc;
        }
      };

      document.addEventListener("pointermove", (e) => {
        if ((e.pointerType && e.pointerType !== "mouse") || this._activeCursorMeta?.key === "default") {
          cursorEl.hidden = true;
          return;
        }
        const onTextInput = e.target && e.target.closest &&
          e.target.closest("input[type='text'], input[type='search'], textarea, [contenteditable='true']");
        if (onTextInput) {
          cursorEl.hidden = true;
          return;
        }
        const meta = this._activeCursorMeta || catalog.bird;
        targetX = e.clientX - meta.ox;
        targetY = e.clientY - meta.oy;
        if (cursorEl.hidden) cursorEl.hidden = false;

        if (meta.key !== "butterfly") {
          if (moveIdleTimer || moveWingDown || imgEl.style.transform) resetMoveFlap(false);
          if (!rafPending) {
            rafPending = true;
            requestAnimationFrame(renderPos);
          }
          return;
        }

        if (lastDirX !== null) {
          const dirDx = e.clientX - lastDirX;
          const dirDy = e.clientY - lastDirY;
          if (dirDx * dirDx + dirDy * dirDy >= 25) {
            targetAngleDeg = Math.atan2(dirDy, dirDx) * (180 / Math.PI) + 135;
            lastDirX = e.clientX;
            lastDirY = e.clientY;
          }
        } else {
          lastDirX = e.clientX;
          lastDirY = e.clientY;
        }

        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(renderPos);
        }

        if (moveIdleTimer) clearTimeout(moveIdleTimer);
        moveIdleTimer = setTimeout(() => {
          moveIdleTimer = null;
          moveWingDown = false;
          if (this._activeCursorMeta?.key === "butterfly" && performance.now() >= clickFlapUntil) {
            imgEl.src = meta.upSrc;
          }
        }, 220);

        const now = performance.now();
        if (now < clickFlapUntil) return;

        const dx = lastFlapX === null ? 999 : (e.clientX - lastFlapX);
        const dy = lastFlapY === null ? 999 : (e.clientY - lastFlapY);
        const distSq = dx * dx + dy * dy;

        if (now - lastMoveFlapAt >= 170 && distSq >= 256) {
          moveWingDown = !moveWingDown;
          imgEl.src = moveWingDown ? meta.downSrc : meta.upSrc;
          lastMoveFlapAt = now;
          lastFlapX = e.clientX;
          lastFlapY = e.clientY;
        }
      }, { passive: true });

      const spawnClickFx = (x, y, key) => {
        if (!document.body) return;
        const active = document.querySelectorAll(".cursor-click-fx");
        if (active.length >= 6) active[0].remove();
        const fx = document.createElement("span");
        fx.className = `cursor-click-fx is-${key}`;
        fx.style.left = `${x}px`;
        fx.style.top = `${y}px`;
        if (key === "quill") {
          const ring = document.createElement("i");
          ring.className = "cursor-ink-ring";
          fx.appendChild(ring);
          const drops = [[-9, -11], [11, -7], [5, 10]];
          drops.forEach(([dx, dy], idx) => {
            const dot = document.createElement("i");
            dot.className = `cursor-fx-mote mote-${idx}`;
            dot.style.setProperty("--dx", `${dx}px`);
            dot.style.setProperty("--dy", `${dy}px`);
            fx.appendChild(dot);
          });
        } else {
          const offsets = [[-13, -12], [14, -10], [-11, 12], [12, 11]];
          offsets.forEach(([dx, dy], idx) => {
            const dot = document.createElement("i");
            dot.className = `cursor-fx-mote mote-${idx}`;
            dot.style.setProperty("--dx", `${dx}px`);
            dot.style.setProperty("--dy", `${dy}px`);
            fx.appendChild(dot);
          });
        }
        document.body.appendChild(fx);
        setTimeout(() => fx.remove(), 460);
      };

      document.addEventListener("pointerdown", (e) => {
        if (e.pointerType && e.pointerType !== "mouse") return;
        const meta = this._activeCursorMeta || catalog.bird;
        if (cursorEl.hidden || meta.key === "default" || meta.clickType === "none") return;
        clearFlaps();
        spawnClickFx(e.clientX, e.clientY, meta.key);
        if (meta.clickType === "quill") {
          imgEl.classList.remove("is-quill-tap");
          void imgEl.offsetWidth;
          imgEl.classList.add("is-quill-tap");
          flapTimers.push(setTimeout(() => imgEl.classList.remove("is-quill-tap"), 140));
          return;
        }
        clickFlapUntil = performance.now() + 340;
        moveWingDown = false;
        const sequence = [
          [meta.downSrc, 0],
          [meta.upSrc, 65],
          [meta.downSrc, 130],
          [meta.upSrc, 195],
          [meta.downSrc, 260],
          [meta.upSrc, 325]
        ];
        sequence.forEach(([src, delay]) => {
          flapTimers.push(setTimeout(() => {
            imgEl.src = src;
          }, delay));
        });
      }, { passive: true });

      document.addEventListener("mouseleave", () => {
        resetMoveFlap(true);
        cursorEl.hidden = true;
      });

      setInterval(() => {
        this.applyActiveCursorSprite();
      }, 5000);
    });
  }

  initCustomScrollbar() {
    if (this._customScrollbarBound) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const track = document.getElementById("codexScrollbar");
    const thumb = document.getElementById("codexScrollbarThumb");
    if (!track || !thumb) return;
    this._customScrollbarBound = true;

    let rafId = null;
    let isDragging = false;
    let dragStartY = 0;
    let dragStartScroll = 0;

    const updateThumb = () => {
      rafId = null;
      const doc = document.documentElement;
      const scrollH = doc.scrollHeight;
      const clientH = doc.clientHeight;
      const maxScroll = scrollH - clientH;
      if (maxScroll <= 4) {
        track.hidden = true;
        return;
      }
      track.hidden = false;
      const trackH = track.clientHeight || Math.max(1, clientH - 16);
      const thumbH = Math.max(36, Math.round((clientH / scrollH) * trackH));
      const maxThumbTravel = Math.max(1, trackH - thumbH);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const thumbY = ratio * maxThumbTravel;
      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translate3d(0, ${thumbY.toFixed(1)}px, 0)`;
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateThumb);
      }
    };

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(scheduleUpdate);
      ro.observe(document.documentElement);
      ro.observe(document.body);
    }

    thumb.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      isDragging = true;
      dragStartY = e.clientY;
      dragStartScroll = window.scrollY;
      track.classList.add("is-dragging");
    });

    document.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - doc.clientHeight;
      const trackH = track.clientHeight || 1;
      const thumbH = thumb.offsetHeight || 36;
      const maxThumbTravel = Math.max(1, trackH - thumbH);
      const deltaY = e.clientY - dragStartY;
      const scrollDelta = (deltaY / maxThumbTravel) * maxScroll;
      window.scrollTo({ top: Math.min(maxScroll, Math.max(0, dragStartScroll + scrollDelta)), behavior: "instant" });
    }, { passive: true });

    document.addEventListener("pointerup", () => {
      if (!isDragging) return;
      isDragging = false;
      track.classList.remove("is-dragging");
    });

    track.addEventListener("pointerdown", (e) => {
      if (e.target === thumb) return;
      const rect = track.getBoundingClientRect();
      const clickRatio = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
      const maxScroll = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      window.scrollTo({ top: clickRatio * maxScroll, behavior: "smooth" });
    });

    scheduleUpdate();
  }

  initTheme() {
    document.documentElement.setAttribute("data-theme", "light");
    try {
      localStorage.removeItem(this.themeKey);
    } catch { }
  }

  toggleTheme() {
    // Locked to light theme
    document.documentElement.setAttribute("data-theme", "light");
  }

  /**
   * Initializes Firebase Authentication (Google Sign-In) & Firestore user tracking
   */
  initAuth() {
    [this.dom.loginPromptModal, this.dom.bannedModal].forEach(modal => {
      if (!modal) return;
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.hidden = true;
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.closeLoginPromptModal();
        this.closeBannedModal();
        this.closeProfileMenu();
      }
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#navbarAuthSlot")) {
        this.closeProfileMenu();
      }
    });

    if (typeof firebase === "undefined") {
      this._authReadyPromise = Promise.resolve();
      this.renderAuthUI();
      return;
    }

    const firebaseConfig = {
      apiKey: "AIzaSyBuepsHvVETzcM8RnZvNuCWzjRfuaECWIg",
      authDomain: "semester-final-solution.firebaseapp.com",
      projectId: "semester-final-solution",
      storageBucket: "semester-final-solution.firebasestorage.app",
      messagingSenderId: "215785406988",
      appId: "1:215785406988:web:f876ae21ff052851b96429",
      measurementId: "G-DFZ2JKBSBV"
    };

    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
      }
      this._auth = firebase.auth();
      this._db = firebase.firestore();
      this._db.enablePersistence({ synchronizeTabs: true }).catch(() => { });
      this.subscribePublishConfig();
      this.subscribeCursorConfig();

      let resolveAuthReady;
      this._authReadyPromise = new Promise((resolve) => {
        resolveAuthReady = resolve;
        setTimeout(resolve, 2500);
      });

      this._auth.getRedirectResult().catch((err) => {
        if (err && err.code !== "auth/popup-closed-by-user") {
          console.warn("Redirect sign-in error:", err);
        }
      });

      this._auth.onAuthStateChanged(async (user) => {
        if (this._userDocUnsub) {
          this._userDocUnsub();
          this._userDocUnsub = null;
        }

        if (user) {
          this.currentUser = user;
          this.currentUserInstitution = null;
          if (resolveAuthReady) {
            resolveAuthReady();
            resolveAuthReady = null;
          }

          // Restore pending course across redirect sign-ins if needed
          if (!this._pendingCourseCode) {
            try {
              const savedPending = sessionStorage.getItem("codex_pending_course");
              if (savedPending) {
                this._pendingCourseCode = savedPending;
                sessionStorage.removeItem("codex_pending_course");
              }
            } catch { }
          }

          this.renderAuthUI();
          this.syncOpenSolutionDrawers();
          this.syncUserChatWidget();
          if (this.isProtectedEmail(user.email)) {
            try { localStorage.removeItem("codex_banned_device"); } catch { }
          } else if (this.isDeviceBanned()) {
            this.handleBannedUserSession(user, true);
            return;
          }
          this.saveUserToFirestore(user);
          this.watchCurrentUserBanStatus(user);
          this.startPresenceTracking();
          this.closeLoginPromptModal(false);
          if (this._pendingCourseCode) {
            const pending = this._pendingCourseCode;
            this._pendingCourseCode = null;
            this.enterCourse(pending);
          }

          // Non-blocking ban & institution check fallback (in case onSnapshot is delayed)
          if (this._db) {
            this._db.collection("users").doc(user.uid).get().then(async (snap) => {
              if (!snap.exists) return;
              const data = snap.data() || {};
              if (data.institution && this.VALID_INSTITUTIONS.includes(data.institution)) {
                this.currentUserInstitution = data.institution;
                this.syncOpenSolutionDrawers();
              }
              if (!this.isProtectedEmail(user.email) && data.banned === true) {
                this.markDeviceBanned();
                this.handleBannedUserSession(user, false);
              }
            }).catch(() => { });
          }
        } else {
          this.stopPresenceTracking(false);
          this.currentUser = null;
          this.currentUserInstitution = null;
          this.closeInstitutionGateModal(true);
          if (resolveAuthReady) {
            resolveAuthReady();
            resolveAuthReady = null;
          }
          this.renderAuthUI();
          this.syncOpenSolutionDrawers();
          this.syncUserChatWidget();
          if (!this.isHomeActive) {
            this.showHomePortal();
          }
        }
      });
    } catch (err) {
      console.warn("Firebase Auth initialization skipped:", err);
      this._authReadyPromise = Promise.resolve();
      this.renderAuthUI();
    }
  }

  async signInWithGoogle(pendingQId = null) {
    if (!this._auth) {
      alert("Google Sign-In is unavailable offline. Please open the live site over HTTPS.");
      return;
    }
    if (/FBAN|FBAV|FB_IAB|Instagram|Messenger/i.test(navigator.userAgent || "")) {
      alert("Facebook/Messenger in-app browser blocks Google Sign-In. Please tap the menu (⋮) and select 'Open in Chrome / External Browser'.");
      return;
    }
    const targetQId = pendingQId || this._pendingSolutionQId || null;
    if (this.dom.loginPromptModal && !this.dom.loginPromptModal.hidden) {
      const chk = document.getElementById("loginRealAccountCheck");
      if (chk && !chk.checked) return;
    }
    if (this._signInInProgress) return;
    this._signInInProgress = true;
    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await this._auth.signInWithPopup(provider);
      this._pendingSolutionQId = null;
      if (targetQId) {
        const solEl = document.getElementById(`sol-${targetQId}`);
        if (solEl && !solEl.classList.contains("expanded")) {
          this.toggleSolution(targetQId);
        }
      }
    } catch (err) {
      if (err?.code === "auth/popup-blocked") {
        try {
          if (this._pendingCourseCode) {
            sessionStorage.setItem("codex_pending_course", this._pendingCourseCode);
          }
        } catch { }
        const provider = new firebase.auth.GoogleAuthProvider();
        await this._auth.signInWithRedirect(provider);
      } else if (err?.code === "auth/unauthorized-domain") {
        alert(`Domain "${window.location.hostname}" is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.`);
      } else if (err?.code === "auth/operation-not-allowed") {
        alert("Google Sign-In is not enabled in Firebase Console -> Authentication -> Sign-in method.");
      } else if (err?.code !== "auth/popup-closed-by-user" && err?.code !== "auth/cancelled-popup-request") {
        console.error("Google Sign-In error:", err);
        alert(`Sign-in error (${err?.code || "unknown"}): ${err?.message || err}`);
      }
    } finally {
      this._signInInProgress = false;
    }
  }

  async signOut() {
    if (!this._auth) return;
    try {
      await this.sendPresenceHeartbeat(false);
      this.stopPresenceTracking(false);
      await this._auth.signOut();
    } catch (err) {
      console.error("Sign-out error:", err);
    }
  }

  getClientTelemetry() {
    const ua = navigator.userAgent || "";
    const device = /Mobi|Android|iPhone|iPad/i.test(ua) ? "Mobile" : "Desktop";
    let os = "Other";
    if (/Windows/i.test(ua)) os = "Windows";
    else if (/Android/i.test(ua)) os = "Android";
    else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
    else if (/Mac OS X/i.test(ua)) os = "macOS";
    else if (/Linux/i.test(ua)) os = "Linux";

    let browser = "Browser";
    if (/Edg\//i.test(ua)) browser = "Edge";
    else if (/OPR|Opera/i.test(ua)) browser = "Opera";
    else if (/Chrome|CriOS/i.test(ua)) browser = "Chrome";
    else if (/Firefox|FxiOS/i.test(ua)) browser = "Firefox";
    else if (/Safari/i.test(ua)) browser = "Safari";

    const screenSize = `${window.screen?.width || 0}x${window.screen?.height || 0}`;
    const ref = (document.referrer || "").toLowerCase();
    let referrer = "Direct";
    if (ref.includes("facebook") || ref.includes("fb.") || ref.includes("messenger")) referrer = "Facebook";
    else if (ref.includes("whatsapp")) referrer = "WhatsApp";
    else if (ref.includes("t.me") || ref.includes("telegram")) referrer = "Telegram";
    else if (ref.includes("google")) referrer = "Google";
    else if (ref && !ref.includes(window.location.hostname.toLowerCase())) referrer = "External";

    return { device, osBrowser: `${os} · ${browser}`, screenSize, referrer };
  }

  getStudyPeriodLabel() {
    const h = new Date().getHours();
    if (h >= 23 || h < 5) return "Night Owl";
    if (h >= 5 && h < 12) return "Morning";
    if (h >= 12 && h < 17) return "Afternoon";
    return "Evening";
  }

  async fetchApproxLocationOnce() {
    if (!this._db || !this.currentUser) return;
    try {
      if (sessionStorage.getItem("codex_geo_sent")) return;
      sessionStorage.setItem("codex_geo_sent", "1");
      const res = await fetch("https://ipapi.co/json/", { signal: AbortSignal.timeout(3500) });
      if (!res.ok) return;
      const geo = await res.json();
      const loc = [geo.city, geo.country_name].filter(Boolean).join(", ");
      if (loc && this.currentUser) {
        await this._db.collection("users").doc(this.currentUser.uid).set({ location: loc }, { merge: true });
      }
    } catch { }
  }

  async saveUserToFirestore(user, extraFields = {}) {
    if (!this._db || !user) return;
    try {
      const { device, osBrowser, screenSize, referrer } = this.getClientTelemetry();
      const creationTime = user.metadata?.creationTime
        ? firebase.firestore.Timestamp.fromDate(new Date(user.metadata.creationTime))
        : firebase.firestore.FieldValue.serverTimestamp();
      await this._db.collection("users").doc(user.uid).set({
        uid: user.uid,
        name: user.displayName || "Student",
        email: user.email || "",
        photoURL: user.photoURL || "",
        deviceId: this.getOrCreateDeviceId(),
        device,
        osBrowser,
        screenSize,
        referrer,
        studyPeriod: this.getStudyPeriodLabel(),
        firstLogin: creationTime,
        lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
        loginCount: firebase.firestore.FieldValue.increment(1),
        ...extraFields
      }, { merge: true });
      this.fetchApproxLocationOnce();
    } catch (err) {
      console.warn("Could not save user profile to Firestore:", err);
    }
  }

  async trackCourseVisit(courseCode) {
    if (!this._db || !this.currentUser || !courseCode) return;
    try {
      await this._db.collection("users").doc(this.currentUser.uid).set({
        lastCourse: courseCode,
        currentPage: courseCode,
        isOnline: true,
        lastHeartbeat: firebase.firestore.FieldValue.serverTimestamp(),
        lastActive: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } catch { }
  }

  getCurrentPageLabel() {
    if (this.dom.adminDashboardSection && !this.dom.adminDashboardSection.hidden) {
      return "Admin";
    }
    if (this.isHomeActive) {
      return "Home";
    }
    return this.activeCourse?.code || "Course";
  }

  async sendPresenceHeartbeat(isOnline = true) {
    if (!this._db || !this.currentUser) return;
    const now = Date.now();
    if (isOnline && this._lastBeatSentLocalMs && (now - this._lastBeatSentLocalMs) < 30000) {
      return;
    }
    try {
      const payload = {
        isOnline: Boolean(isOnline),
        currentPage: this.getCurrentPageLabel(),
        studyPeriod: this.getStudyPeriodLabel(),
        lastHeartbeat: firebase.firestore.FieldValue.serverTimestamp()
      };
      if (isOnline && document.visibilityState === "visible") {
        if (this._lastStudyBeatAt > 0) {
          const elapsedSec = Math.min(180, Math.round((now - this._lastStudyBeatAt) / 1000));
          if (elapsedSec >= 10) {
            payload.studySeconds = firebase.firestore.FieldValue.increment(elapsedSec);
          }
        }
        this._lastStudyBeatAt = now;
      } else {
        this._lastStudyBeatAt = 0;
      }
      this._lastBeatSentLocalMs = isOnline ? now : 0;
      await this._db.collection("users").doc(this.currentUser.uid).set(payload, { merge: true });
      this._db.collection("presence").doc(this.currentUser.uid).set({
        online: Boolean(isOnline),
        lastSeen: isOnline
          ? firebase.firestore.FieldValue.serverTimestamp()
          : firebase.firestore.Timestamp.fromMillis(0)
      }, { merge: true }).catch(() => { });
    } catch { }
  }

  startPresenceTracking() {
    if (this._presenceTimer) {
      clearInterval(this._presenceTimer);
      this._presenceTimer = null;
    }
    this.sendPresenceHeartbeat(true);
    this.startLivePulseListener();
    this._presenceTimer = setInterval(() => {
      if (this.currentUser && document.visibilityState === "visible") {
        this.sendPresenceHeartbeat(true);
      }
    }, 120000);

    if (!this._presenceListenersBound) {
      this._presenceListenersBound = true;
      document.addEventListener("visibilitychange", () => {
        if (this.currentUser && document.visibilityState === "visible") {
          this.sendPresenceHeartbeat(true);
        }
      });
      window.addEventListener("pagehide", () => {
        if (this.currentUser) {
          this.sendPresenceHeartbeat(false);
        }
      });
    }
  }

  stopPresenceTracking(markOffline = true) {
    if (this._presenceTimer) {
      clearInterval(this._presenceTimer);
      this._presenceTimer = null;
    }
    if (markOffline && this.currentUser) {
      this.sendPresenceHeartbeat(false);
    }
    this.stopLivePulseListener();
  }

  startLivePulseListener() {
    const widget = document.getElementById("livePulseWidget");
    if (this.isAdminUser()) {
      this.stopLivePulseListener();
      return;
    }
    if (widget && this.currentUser) widget.hidden = false;
    this.renderLivePulseUI();
    if (!this._db || !this.currentUser) return;
    if (this._livePulseRefreshTimer) return;

    this.fetchLivePulseCount();
    this._livePulseRefreshTimer = setInterval(() => {
      if (this.currentUser && document.visibilityState === "visible") {
        this.fetchLivePulseCount();
      }
    }, 90000);
  }

  async fetchLivePulseCount() {
    if (!this._db || !this.currentUser || this.isAdminUser()) return;
    try {
      const cutoff = firebase.firestore.Timestamp.fromMillis(Date.now() - 270000);
      const q = this._db.collection("presence").where("lastSeen", ">=", cutoff);
      let count = 1;
      if (typeof q.count === "function") {
        const snap = await q.count().get();
        count = Number(snap?.data?.()?.count ?? 1);
      } else {
        const snap = await q.get();
        count = Number(snap?.size ?? 1);
      }
      this._livePresenceCount = Math.max(1, count);
    } catch {
      this._livePresenceCount = Math.max(1, this._livePresenceCount || 1);
    }
    this.renderLivePulseUI();
  }

  stopLivePulseListener() {
    if (this._livePulseRefreshTimer) {
      clearInterval(this._livePulseRefreshTimer);
      this._livePulseRefreshTimer = null;
    }
    this._livePresenceCount = 1;
    const widget = document.getElementById("livePulseWidget");
    if (widget) widget.hidden = true;
  }

  renderLivePulseUI() {
    const widget = document.getElementById("livePulseWidget");
    if (this.isAdminUser()) {
      if (widget) widget.hidden = true;
      return;
    }
    const countEl = document.getElementById("livePulseCount");
    if (!countEl) return;

    const liveTotal = Math.max(1, Number(this._livePresenceCount || 1));
    countEl.textContent = String(9 + liveTotal);
  }

  isUserOnline(u) {
    if (!u) return false;
    if (this.currentUser && u.uid === this.currentUser.uid && !u.banned) return true;
    if (!u.isOnline || !u.lastHeartbeatMs) return false;
    const serverNow = Date.now() + (this._serverTimeOffsetMs || 0);
    return (serverNow - u.lastHeartbeatMs) <= 270000;
  }

  escapeAuthText(str) {
    return String(str || "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  renderAuthUI() {
    const googleLogoSvg = `
      <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
        <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
      </svg>`;

    const signOutSvg = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
        <polyline points="16 17 21 12 16 7"></polyline>
        <line x1="21" y1="12" x2="9" y2="12"></line>
      </svg>`;

    let html = "";
    if (this.currentUser) {
      const name = this.escapeAuthText(this.currentUser.displayName || "Student");
      const email = this.escapeAuthText(this.currentUser.email || "");
      const photo = this.escapeAuthText(this.currentUser.photoURL || "assets/avatar_clean.webp");
      const dashboardItem = this.isAdminUser() ? `
        <button type="button" class="profile-menu-item" onclick="app.closeProfileMenu(); app.openAdminDashboard();">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1"></rect>
            <rect x="14" y="3" width="7" height="7" rx="1"></rect>
            <rect x="14" y="14" width="7" height="7" rx="1"></rect>
            <rect x="3" y="14" width="7" height="7" rx="1"></rect>
          </svg>
          <span>Dashboard</span>
        </button>` : "";
      html = `
        <div class="profile-menu-wrapper">
          <button type="button" class="profile-avatar-btn" id="profileAvatarBtn" onclick="app.toggleProfileMenu(event)" aria-expanded="false" aria-haspopup="menu" title="${name}">
            <img src="${photo}" alt="${name}" class="profile-avatar-img" referrerpolicy="no-referrer" width="32" height="32">
          </button>
          <div class="profile-dropdown-menu" id="profileDropdownMenu" role="menu" hidden>
            <div class="profile-menu-header">
              <div class="profile-menu-name">${name}</div>
              <div class="profile-menu-email">${email}</div>
            </div>
            <div class="profile-menu-divider"></div>
            ${dashboardItem}
            <button type="button" class="profile-menu-item profile-menu-logout" onclick="app.closeProfileMenu(); app.signOut();">
              ${signOutSvg}
              <span>Log out</span>
            </button>
          </div>
        </div>`;
    } else {
      html = `
        <button type="button" class="auth-signin-pill" onclick="app.openLoginPromptModal()" title="Sign in with Google">
          ${googleLogoSvg}
          <span>Sign in</span>
        </button>`;
    }

    if (this.dom.navbarAuthSlot) this.dom.navbarAuthSlot.innerHTML = html;
  }

  toggleProfileMenu(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById("profileDropdownMenu");
    const btn = document.getElementById("profileAvatarBtn");
    if (!menu || !btn) return;
    const willOpen = menu.hidden;
    menu.hidden = !willOpen;
    btn.setAttribute("aria-expanded", String(willOpen));
  }

  closeProfileMenu() {
    const menu = document.getElementById("profileDropdownMenu");
    const btn = document.getElementById("profileAvatarBtn");
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  isAdminUser() {
    const clean = String(this.currentUser?.email || "").trim().toLowerCase();
    if (!clean) return false;
    return Array.isArray(this.ADMIN_EMAILS)
      ? this.ADMIN_EMAILS.some(e => e.toLowerCase() === clean)
      : clean === this.ADMIN_EMAIL.toLowerCase();
  }

  isProtectedEmail(email) {
    const clean = String(email || "").trim().toLowerCase();
    if (!clean) return false;
    if (clean === this.ADMIN_EMAIL.toLowerCase()) return true;
    return Array.isArray(this.UNBANNABLE_EMAILS) && this.UNBANNABLE_EMAILS.some(e => e.toLowerCase() === clean);
  }

  getOrCreateDeviceId() {
    try {
      let id = localStorage.getItem("codex_device_id");
      if (!id) {
        id = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem("codex_device_id", id);
      }
      return id;
    } catch {
      return "dev_unknown";
    }
  }

  isDeviceBanned() {
    try {
      return localStorage.getItem("codex_banned_device") === "1";
    } catch {
      return false;
    }
  }

  markDeviceBanned() {
    try {
      localStorage.setItem("codex_banned_device", "1");
    } catch { }
  }

  async handleBannedUserSession(user, isDeviceEvasion = false) {
    if (this._userDocUnsub) {
      this._userDocUnsub();
      this._userDocUnsub = null;
    }
    this.markDeviceBanned();
    if (isDeviceEvasion && this._db && user?.uid) {
      try {
        await this._db.collection("users").doc(user.uid).set({
          uid: user.uid,
          name: user.displayName || "Student",
          email: user.email || "",
          photoURL: user.photoURL || "",
          deviceId: this.getOrCreateDeviceId(),
          banned: true,
          banReason: "Ban evasion (same device)",
          bannedAt: firebase.firestore.FieldValue.serverTimestamp(),
          lastLogin: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
      } catch { }
    }
    this.currentUser = null;
    this.currentUserInstitution = null;
    this._pendingCourseCode = null;
    this._pendingSolutionQId = null;
    this.closeLoginPromptModal();
    this.closeInstitutionGateModal(true);
    if (!this.isHomeActive) this.showHomePortal();
    this.renderAuthUI();
    this.syncOpenSolutionDrawers();
    this.syncUserChatWidget();
    try { await this._auth?.signOut(); } catch { }
    this.openBannedModal();
  }

  toggleLoginConfirmCheck(checkboxEl) {
    const btn = document.getElementById("loginGoogleBtn");
    if (btn) {
      btn.disabled = !Boolean(checkboxEl?.checked);
    }
  }

  openLoginPromptModal(pendingQId = null) {
    if (!this.dom.loginPromptModal) return;
    if (pendingQId) {
      this._pendingSolutionQId = pendingQId;
    }
    const chk = document.getElementById("loginRealAccountCheck");
    const btn = document.getElementById("loginGoogleBtn");
    if (chk) chk.checked = false;
    if (btn) btn.disabled = true;
    this.dom.loginPromptModal.hidden = false;
  }

  closeLoginPromptModal(clearPending = true) {
    if (!this.dom.loginPromptModal) return;
    this.dom.loginPromptModal.hidden = true;
    if (clearPending) {
      this._pendingCourseCode = null;
      this._pendingSolutionQId = null;
    }
  }

  openBannedModal() {
    if (!this.dom.bannedModal) return;
    this.dom.bannedModal.hidden = false;
  }

  closeBannedModal() {
    if (!this.dom.bannedModal) return;
    this.dom.bannedModal.hidden = true;
  }

  watchCurrentUserBanStatus(user) {
    if (!this._db || !user) return;
    if (this._userDocUnsub) {
      this._userDocUnsub();
      this._userDocUnsub = null;
    }
    this._userDocUnsub = this._db.collection("users").doc(user.uid).onSnapshot(async (snap) => {
      if (!snap.exists) return;
      const data = snap.data() || {};
      const nextInst = (data.institution && this.VALID_INSTITUTIONS.includes(data.institution))
        ? data.institution
        : null;
      if (this.currentUserInstitution !== nextInst) {
        this.currentUserInstitution = nextInst;
        this.syncOpenSolutionDrawers();
      }
      if (!this.isProtectedEmail(user.email) && data.banned === true) {
        this.handleBannedUserSession(user, false);
      }
    }, () => { });
  }

  openAdminDashboard(updateHistory = true) {
    if (!this.isAdminUser() || !this.dom.adminDashboardSection) return;
    this.stopAdminDashboardListeners();
    this.clearWastedEffect();
    this.isHomeActive = false;
    document.documentElement.classList.remove("direct-course-route");
    document.body.classList.remove("is-home-view");
    if (this.dom.appHeader) this.dom.appHeader.hidden = false;
    if (this.dom.homePortalSection) this.dom.homePortalSection.hidden = true;
    if (this.dom.appLayout) this.dom.appLayout.hidden = true;
    this.dom.adminDashboardSection.hidden = false;
    if (this.dom.activeCourseLabel) this.dom.activeCourseLabel.innerText = "Admin Dashboard";
    document.title = "Admin Dashboard • Semester Final Codex";
    if (updateHistory && window.location.hash !== "#admin") {
      history.pushState(null, "", window.location.pathname + "#admin");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    this.sendPresenceHeartbeat(true);
    this.loadAdminUsers();
  }

  stopAdminDashboardListeners() {
    if (this._adminUsersUnsub) {
      this._adminUsersUnsub();
      this._adminUsersUnsub = null;
    }
    if (this._adminChatsUnsub) {
      this._adminChatsUnsub();
      this._adminChatsUnsub = null;
    }
    if (this._adminThreadMsgsUnsub) {
      this._adminThreadMsgsUnsub();
      this._adminThreadMsgsUnsub = null;
    }
    if (this._onlineTickTimer) {
      clearInterval(this._onlineTickTimer);
      this._onlineTickTimer = null;
    }
  }

  switchAdminTab(tabName = "users") {
    const isMsgs = tabName === "messages";
    const isPub = tabName === "publish";
    const isCursor = tabName === "cursor";
    const isUsers = !isMsgs && !isPub && !isCursor;
    if (this.dom.adminUsersTabPane) this.dom.adminUsersTabPane.hidden = !isUsers;
    if (this.dom.adminMessagesTabPane) this.dom.adminMessagesTabPane.hidden = !isMsgs;
    if (this.dom.adminPublishTabPane) this.dom.adminPublishTabPane.hidden = !isPub;
    if (this.dom.adminCursorTabPane) this.dom.adminCursorTabPane.hidden = !isCursor;
    if (this.dom.adminTabUsersBtn) {
      this.dom.adminTabUsersBtn.classList.toggle("active", isUsers);
      this.dom.adminTabUsersBtn.setAttribute("aria-selected", String(isUsers));
    }
    if (this.dom.adminTabMessagesBtn) {
      this.dom.adminTabMessagesBtn.classList.toggle("active", isMsgs);
      this.dom.adminTabMessagesBtn.setAttribute("aria-selected", String(isMsgs));
    }
    if (this.dom.adminTabPublishBtn) {
      this.dom.adminTabPublishBtn.classList.toggle("active", isPub);
      this.dom.adminTabPublishBtn.setAttribute("aria-selected", String(isPub));
    }
    if (this.dom.adminTabCursorBtn) {
      this.dom.adminTabCursorBtn.classList.toggle("active", isCursor);
      this.dom.adminTabCursorBtn.setAttribute("aria-selected", String(isCursor));
    }
    if (this._cursorCountdownTimer) {
      clearInterval(this._cursorCountdownTimer);
      this._cursorCountdownTimer = null;
    }
    if (isPub) {
      this.renderAdminPublishControls();
    }
    if (isCursor) {
      this.renderAdminCursorPanel();
      this._cursorCountdownTimer = setInterval(() => {
        if (this.dom.adminCursorTabPane && !this.dom.adminCursorTabPane.hidden) {
          this.renderAdminCursorPanel();
        }
      }, 1000);
    }
  }

  subscribeCursorConfig() {
    if (!this._db) return;
    if (this._cursorConfigUnsub) {
      this._cursorConfigUnsub();
      this._cursorConfigUnsub = null;
    }
    this._cursorConfigUnsub = this._db.collection("settings").doc("cursorConfig").onSnapshot((snap) => {
      const defaults = this.getDefaultCursorConfig();
      if (snap.exists) {
        const remote = snap.data() || {};
        this._cursorConfig = {
          mode: remote.mode === "fixed" ? "fixed" : "auto",
          fixedCursor: remote.fixedCursor || defaults.fixedCursor,
          order: this.normalizeCursorOrder(remote.order),
          enabledInLoop: { ...defaults.enabledInLoop, ...(remote.enabledInLoop || {}) },
          intervalMinutes: Number(remote.intervalMinutes || 30),
          cycleAnchorMs: Number(remote.cycleAnchorMs || 0)
        };
      } else {
        this._cursorConfig = defaults;
      }
      this.applyActiveCursorSprite();
      if (this.dom.adminCursorTabPane && !this.dom.adminCursorTabPane.hidden) {
        this.renderAdminCursorPanel();
      }
    }, () => { });
  }

  formatCountdownMs(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}m ${String(s).padStart(2, "0")}s`;
  }

  renderAdminCursorPanel() {
    if (!this.dom.adminCursorControlPanel) return;
    const cfg = this._cursorConfig || this.getDefaultCursorConfig();
    const catalog = this.getCursorCatalog();
    const order = this.normalizeCursorOrder(cfg.order);
    const info = this.getNextCursorChangeInfo();
    const activeMeta = catalog[info.activeKey] || catalog.bird;
    const nextMeta = info.nextKey ? catalog[info.nextKey] : null;
    const thumbHtml = (meta) => meta.upSrc
      ? `<img src="${meta.upSrc}" alt="${this.escapeAuthText(meta.name)}" class="admin-cursor-preview-thumb" width="44" height="44">`
      : `<div class="admin-cursor-preview-thumb" style="display:flex;align-items:center;justify-content:center;color:#104535;"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/></svg></div>`;

    const statusLine = info.isFixed
      ? "Mode: Fixed (Auto-rotation paused)"
      : (info.singleLoop
        ? "Only 1 cursor enabled in loop (add more to rotate every 30m)"
        : `Next change: ${this.escapeAuthText(nextMeta?.name || "")} in ${this.formatCountdownMs(info.remainingMs)}`);

    const enabledMap = cfg.enabledInLoop || { bird: true, butterfly: true, quill: true, default: false };
    const loopCount = this.getLoopOrder().length;
    const orderCardsHtml = order.map((key, idx) => {
      const meta = catalog[key];
      if (!meta) return "";
      const isActive = key === info.activeKey;
      const isFixedHere = cfg.mode === "fixed" && cfg.fixedCursor === key;
      const inLoop = enabledMap[key] !== false;
      const clickDesc = meta.clickType === "none"
        ? "Native OS cursor"
        : (meta.clickType === "quill" ? "Click effect: Write tilt" : "Click effect: Wing flap");
      return `
        <div class="admin-cursor-item-card${isActive ? " is-active-cursor" : ""}">
          <div class="admin-cursor-item-left">
            <span class="admin-cursor-order-num">#${idx + 1}</span>
            ${thumbHtml(meta)}
            <div>
              <div class="admin-user-name-row">
                <span class="admin-user-name">${this.escapeAuthText(meta.name)}</span>
                ${isActive ? '<span class="admin-online-tag">Active</span>' : ""}
                ${isFixedHere ? '<span class="admin-role-tag">Fixed</span>' : ""}
              </div>
              <div class="admin-user-email">${clickDesc}</div>
            </div>
          </div>
          <div class="admin-cursor-item-actions">
            <button type="button" class="admin-cursor-mini-btn ${inLoop ? "is-primary" : ""}" onclick="app.toggleCursorInLoop('${key}')" ${inLoop && loopCount <= 1 ? "disabled" : ""} title="Include or exclude from 30-min rotation loop">
              ${inLoop ? "In Loop: ON" : "In Loop: OFF"}
            </button>
            <button type="button" class="admin-cursor-mini-btn" onclick="app.moveCursorOrder('${key}', -1)" ${idx === 0 ? "disabled" : ""}>Move Up</button>
            <button type="button" class="admin-cursor-mini-btn" onclick="app.moveCursorOrder('${key}', 1)" ${idx === order.length - 1 ? "disabled" : ""}>Move Down</button>
            <button type="button" class="admin-cursor-mini-btn" onclick="app.switchToCursorNow('${key}')">Use Now</button>
            <button type="button" class="admin-cursor-mini-btn" onclick="app.fixCursorMode('${key}')">${isFixedHere ? "Fixed" : "Fix This"}</button>
          </div>
        </div>`;
    }).join("");

    this.dom.adminCursorControlPanel.innerHTML = `
      <div class="admin-cursor-status-card">
        <div class="admin-cursor-active-info">
          ${thumbHtml(activeMeta)}
          <div>
            <h3 class="admin-publish-heading">Active Cursor: ${this.escapeAuthText(activeMeta.name)}</h3>
            <div class="admin-cursor-countdown">${statusLine}</div>
          </div>
        </div>
        <div class="admin-cursor-mode-actions">
          <button type="button" class="admin-cursor-mini-btn ${cfg.mode === "auto" ? "is-primary" : ""}" onclick="app.setCursorAutoMode()">Auto-Rotate (30m)</button>
          <button type="button" class="admin-cursor-mini-btn" onclick="app.switchToNextCursorNow()">Switch to Next Now</button>
        </div>
      </div>
      <div class="admin-cursor-order-list">${orderCardsHtml}</div>
    `;
  }

  async saveCursorConfigToFirestore() {
    if (!this._db || !this.isAdminUser()) return;
    try {
      await this._db.collection("settings").doc("cursorConfig").set(this._cursorConfig, { merge: true });
    } catch (err) {
      console.error("Cursor config save error:", err);
      alert(`Could not save cursor settings (${err?.code || "error"}).`);
    }
  }

  setCursorAutoMode() {
    if (!this.isAdminUser()) return;
    this._cursorConfig.mode = "auto";
    this._cursorConfig.cycleAnchorMs = Date.now();
    this.applyActiveCursorSprite();
    this.renderAdminCursorPanel();
    this.saveCursorConfigToFirestore();
  }

  toggleCursorInLoop(targetKey) {
    if (!this.isAdminUser()) return;
    if (!this._cursorConfig.enabledInLoop) {
      this._cursorConfig.enabledInLoop = { bird: true, butterfly: true, quill: true, default: false };
    }
    const currentlyOn = this._cursorConfig.enabledInLoop[targetKey] !== false;
    if (currentlyOn && this.getLoopOrder().length <= 1) return;
    this._cursorConfig.enabledInLoop[targetKey] = !currentlyOn;
    this.applyActiveCursorSprite();
    this.renderAdminCursorPanel();
    this.saveCursorConfigToFirestore();
  }

  switchToCursorNow(targetKey) {
    if (!this.isAdminUser()) return;
    if (!this._cursorConfig.enabledInLoop) {
      this._cursorConfig.enabledInLoop = { bird: true, butterfly: true, quill: true, default: false };
    }
    this._cursorConfig.enabledInLoop[targetKey] = true;
    const loop = this.getLoopOrder();
    const idx = loop.indexOf(targetKey);
    if (idx === -1) return;
    const intervalMs = Math.max(1, Number(this._cursorConfig.intervalMinutes || 30)) * 60 * 1000;
    this._cursorConfig.mode = "auto";
    this._cursorConfig.cycleAnchorMs = Date.now() - idx * intervalMs;
    this.applyActiveCursorSprite();
    this.renderAdminCursorPanel();
    this.saveCursorConfigToFirestore();
  }

  switchToNextCursorNow() {
    if (!this.isAdminUser()) return;
    const loop = this.getLoopOrder();
    const cur = this.getActiveCursorKey();
    const nextIdx = (loop.indexOf(cur) + 1) % loop.length;
    this.switchToCursorNow(loop[nextIdx]);
  }

  fixCursorMode(targetKey) {
    if (!this.isAdminUser()) return;
    this._cursorConfig.mode = "fixed";
    this._cursorConfig.fixedCursor = targetKey;
    this.applyActiveCursorSprite();
    this.renderAdminCursorPanel();
    this.saveCursorConfigToFirestore();
  }

  moveCursorOrder(targetKey, delta) {
    if (!this.isAdminUser()) return;
    const order = this.normalizeCursorOrder(this._cursorConfig.order);
    const idx = order.indexOf(targetKey);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= order.length) return;
    [order[idx], order[nextIdx]] = [order[nextIdx], order[idx]];
    this._cursorConfig.order = order;
    this.applyActiveCursorSprite();
    this.renderAdminCursorPanel();
    this.saveCursorConfigToFirestore();
  }

  getDefaultPublishConfig() {
    return {
      "CSE-4101": { final2023: true, final2024: true, termTest: true },
      "CSE-4102": { final2023: true, final2024: true, termTest: true },
      "SS-4103": { final2023: false, final2024: false, termTest: false },
      "CSE-4125": { final2023: true, final2024: true, termTest: true },
      "CSE-4126": { final2023: true, final2024: true, termTest: true }
    };
  }

  subscribePublishConfig() {
    if (!this._db) return;
    if (this._publishConfigUnsub) {
      this._publishConfigUnsub();
      this._publishConfigUnsub = null;
    }
    this._publishConfigUnsub = this._db.collection("settings").doc("publishConfig").onSnapshot((snap) => {
      const defaults = this.getDefaultPublishConfig();
      if (snap.exists) {
        const remote = snap.data() || {};
        Object.keys(defaults).forEach(code => {
          if (remote[code] && typeof remote[code] === "object") {
            defaults[code] = { ...defaults[code], ...remote[code] };
          }
        });
      }
      this._publishConfig = defaults;
      if (this.dom.adminPublishTabPane && !this.dom.adminPublishTabPane.hidden) {
        this.renderAdminPublishControls();
      }
      this.syncOpenSolutionDrawers();
    }, () => { });
  }

  getQuestionSectionKey(q) {
    if (!q) return "final2023";
    const id = String(q.id || "").toLowerCase();
    const examType = String(q.examType || "").toLowerCase();
    if (examType === "term" || id.includes("-term-")) return "termTest";
    if (Number(q.year) === 2024 || id.includes("-2024-")) return "final2024";
    return "final2023";
  }

  isSectionPublished(courseCode, sectionKey) {
    const cfg = this._publishConfig?.[courseCode];
    if (!cfg) return courseCode !== "SS-4103";
    return cfg[sectionKey] !== false;
  }

  getResolvedSolutionHtml(qId) {
    const q = this._questionObjCache?.[qId];
    const courseCode = this.activeCourse?.code || "";
    const secKey = this.getQuestionSectionKey(q);
    const isPub = this.isSectionPublished(courseCode, secKey);
    if (!isPub && !this.isAdminUser()) {
      return this._cookingHtmlCache?.[qId] || "";
    }
    const baseHtml = this._solutionHtmlCache?.[qId] || this._cookingHtmlCache?.[qId] || "";
    if (!isPub && this.isAdminUser() && this._solutionHtmlCache?.[qId]) {
      return `<div class="admin-draft-preview-banner">Draft • Admin Preview Only (Unpublished for Students)</div>${baseHtml}`;
    }
    return baseHtml;
  }

  renderAdminPublishControls() {
    if (!this.dom.adminPublishControlsGrid) return;
    const courses = this.manifest?.courses || [
      { code: "CSE-4101", short_name: "AI", title: "Artificial Intelligence" },
      { code: "CSE-4102", short_name: "MSA", title: "Modeling & Simulation" },
      { code: "SS-4103", short_name: "ENT", title: "Entrepreneurship" },
      { code: "CSE-4125", short_name: "ML", title: "Machine Learning" },
      { code: "CSE-4126", short_name: "DS", title: "Data Science" }
    ];
    const sections = [
      { key: "final2023", label: "2023 Final" },
      { key: "final2024", label: "2024 Final" },
      { key: "termTest", label: "Term Test" }
    ];

    this.dom.adminPublishControlsGrid.innerHTML = courses.map(c => {
      const code = this.escapeAuthText(c.code);
      const title = this.escapeAuthText(c.title || c.short_name || c.code);
      const allPub = sections.every(s => this.isSectionPublished(c.code, s.key));
      const anyDraft = !allPub;
      const rowsHtml = sections.map(s => {
        const isOn = this.isSectionPublished(c.code, s.key);
        return `
          <div class="admin-publish-section-row">
            <div class="admin-publish-sec-info">
              <span class="admin-publish-sec-label">${s.label}</span>
              <span class="admin-publish-state-pill ${isOn ? "is-live" : "is-draft"}">${isOn ? "Published" : "Draft"}</span>
            </div>
            <button type="button" class="admin-switch-btn ${isOn ? "is-on" : ""}" role="switch" aria-checked="${isOn}" aria-label="Toggle ${code} ${s.label}" onclick="app.togglePublishSection('${code}', '${s.key}')"></button>
          </div>`;
      }).join("");

      return `
        <div class="admin-publish-course-card${anyDraft ? " is-draft-course" : ""}">
          <div class="admin-publish-card-top">
            <div>
              <span class="admin-publish-course-code">${code}</span>
              <h4 class="admin-publish-course-name">${title}</h4>
            </div>
            <button type="button" class="admin-publish-bulk-btn${allPub ? " is-unpublish" : ""}" onclick="app.togglePublishAllCourse('${code}', ${!allPub})">
              ${allPub ? "Unpublish All" : "Publish All"}
            </button>
          </div>
          <div class="admin-publish-sections-list">${rowsHtml}</div>
        </div>`;
    }).join("");
  }

  async savePublishConfigToFirestore() {
    if (!this._db || !this.isAdminUser()) return;
    try {
      await this._db.collection("settings").doc("publishConfig").set(this._publishConfig, { merge: true });
    } catch (err) {
      console.error("Publish config save error:", err);
      alert(`Could not save publish settings (${err?.code || "error"}). Make sure Firestore Rules allow admin write on settings/publishConfig.`);
    }
  }

  togglePublishSection(courseCode, sectionKey) {
    if (!this.isAdminUser()) return;
    if (!this._publishConfig[courseCode]) {
      this._publishConfig[courseCode] = { final2023: true, final2024: true, termTest: true };
    }
    this._publishConfig[courseCode][sectionKey] = !this.isSectionPublished(courseCode, sectionKey);
    this.renderAdminPublishControls();
    this.syncOpenSolutionDrawers();
    this.savePublishConfigToFirestore();
  }

  togglePublishAllCourse(courseCode, shouldPublish) {
    if (!this.isAdminUser()) return;
    this._publishConfig[courseCode] = {
      final2023: Boolean(shouldPublish),
      final2024: Boolean(shouldPublish),
      termTest: Boolean(shouldPublish)
    };
    this.renderAdminPublishControls();
    this.syncOpenSolutionDrawers();
    this.savePublishConfigToFirestore();
  }

  initCodexSelectListeners() {
    if (this._codexSelectBound) return;
    this._codexSelectBound = true;
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".codex-select")) {
        this.closeAllCodexSelects();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.closeAllCodexSelects();
      }
    });
  }

  closeAllCodexSelects(exceptId = null) {
    document.querySelectorAll(".codex-select").forEach(wrap => {
      if (exceptId && wrap.id === exceptId) return;
      wrap.classList.remove("is-open");
      const btn = wrap.querySelector(".codex-select-trigger");
      const menu = wrap.querySelector(".codex-select-menu");
      if (btn) btn.setAttribute("aria-expanded", "false");
      if (menu) menu.hidden = true;
    });
  }

  toggleCodexSelect(wrapperId, event) {
    if (event) event.stopPropagation();
    const wrap = document.getElementById(wrapperId);
    if (!wrap) return;
    const willOpen = !wrap.classList.contains("is-open");
    this.closeAllCodexSelects(willOpen ? wrapperId : null);
    const btn = wrap.querySelector(".codex-select-trigger");
    const menu = wrap.querySelector(".codex-select-menu");
    wrap.classList.toggle("is-open", willOpen);
    if (btn) btn.setAttribute("aria-expanded", String(willOpen));
    if (menu) menu.hidden = !willOpen;
  }

  selectAdminInstFilter(val, btnEl) {
    if (this.dom.adminInstitutionFilterSelect) {
      this.dom.adminInstitutionFilterSelect.value = val;
    }
    const menu = document.getElementById("adminInstMenu");
    if (menu) {
      menu.querySelectorAll(".codex-select-option").forEach(o => o.classList.remove("selected"));
    }
    if (btnEl) btnEl.classList.add("selected");
    this.updateAdminFilterCounts();
    this.closeAllCodexSelects();
    this.renderAdminUsersList();
  }

  selectAdminSortOption(val, label, btnEl) {
    if (this.dom.adminUserSortSelect) {
      this.dom.adminUserSortSelect.value = val;
    }
    const menu = document.getElementById("adminSortMenu");
    if (menu) {
      menu.querySelectorAll(".codex-select-option").forEach(o => o.classList.remove("selected"));
    }
    if (btnEl) btnEl.classList.add("selected");
    const trigLabel = document.getElementById("adminSortTriggerLabel");
    if (trigLabel) trigLabel.textContent = label;
    this.closeAllCodexSelects();
    this.renderAdminUsersList();
  }

  updateAdminFilterCounts() {
    const users = this._adminUsersCache || [];
    const counts = { all: users.length, none: 0 };
    this.VALID_INSTITUTIONS.forEach(inst => { counts[inst] = 0; });
    users.forEach(u => {
      if (u.institution && Object.prototype.hasOwnProperty.call(counts, u.institution)) {
        counts[u.institution] += 1;
      } else {
        counts.none += 1;
      }
    });

    document.querySelectorAll("[data-inst-count]").forEach(el => {
      const key = el.getAttribute("data-inst-count");
      if (key && Object.prototype.hasOwnProperty.call(counts, key)) {
        el.textContent = String(counts[key]);
      }
    });

    const curVal = this.dom.adminInstitutionFilterSelect?.value || "all";
    const labelMap = {
      all: "All Institutions",
      MEC: "MEC",
      FEC: "FEC",
      NITER: "NITER",
      ShEC: "ShEC",
      SIMT: "SIMT",
      none: "Not Set"
    };
    const trigLabel = document.getElementById("adminInstTriggerLabel");
    if (trigLabel) {
      const base = labelMap[curVal] || "All Institutions";
      const cnt = counts[curVal] ?? 0;
      trigLabel.textContent = `${base} (${cnt})`;
    }

    const onlineCount = users.filter(u => this.isUserOnline(u)).length;
    const bannedCount = users.filter(u => u.banned).length;
    const activeCount = users.length - bannedCount;
    const statusMap = {
      all: `All (${users.length})`,
      online: `Online (${onlineCount})`,
      active: `Active (${activeCount})`,
      banned: `Banned (${bannedCount})`
    };
    document.querySelectorAll("#adminStatusPills .admin-status-pill").forEach(pill => {
      const onClick = pill.getAttribute("onclick") || "";
      const m = onClick.match(/setAdminStatusFilter\('([^']+)'/);
      if (m && statusMap[m[1]]) {
        pill.textContent = statusMap[m[1]];
      }
    });
  }

  setAdminStatusFilter(status, btnEl) {
    this._adminStatusFilter = status || "all";
    document.querySelectorAll(".admin-status-pill").forEach(p => p.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");
    this.renderAdminUsersList();
  }

  loadAdminUsers() {
    if (!this._db || !this.isAdminUser() || !this.dom.adminUsersList) return;
    this.stopAdminDashboardListeners();
    this.dom.adminUsersList.innerHTML = `<p class="admin-loading-text">Loading live dashboard data...</p>`;

    this._adminUsersUnsub = this._db.collection("users").orderBy("lastLogin", "desc").onSnapshot((snap) => {
      this._adminUsersCache = [];
      snap.forEach(doc => {
        const u = doc.data() || {};
        this._adminUsersCache.push({
          uid: doc.id,
          name: u.name || "Student",
          email: u.email || "",
          photoURL: u.photoURL || "assets/avatar_clean.webp",
          loginCount: Number(u.loginCount || 1),
          lastCourse: u.lastCourse || "-",
          currentPage: u.currentPage || "-",
          device: u.device || "Unknown",
          osBrowser: u.osBrowser || "",
          screenSize: u.screenSize || "",
          referrer: u.referrer || "Direct",
          location: u.location || "",
          studyPeriod: u.studyPeriod || "",
          studySeconds: Number(u.studySeconds || 0),
          solutionsViewed: Number(u.solutionsViewed || 0),
          lastQuestion: u.lastQuestion || "",
          banned: Boolean(u.banned),
          banReason: u.banReason || "",
          deviceId: u.deviceId || "",
          institution: u.institution || "",
          isOnline: Boolean(u.isOnline),
          lastHeartbeatMs: u.lastHeartbeat?.toMillis ? u.lastHeartbeat.toMillis() : 0,
          firstLoginMs: u.firstLogin?.toMillis ? u.firstLogin.toMillis() : 0,
          firstLoginDate: u.firstLogin?.toDate ? u.firstLogin.toDate() : null,
          lastLoginMs: u.lastLogin?.toMillis ? u.lastLogin.toMillis() : 0,
          lastLoginDate: u.lastLogin?.toDate ? u.lastLogin.toDate() : null
        });
      });

      this._adminUsersCache.forEach((u) => {
        if (
          this.currentUser &&
          u.uid === this.currentUser.uid &&
          u.isOnline &&
          u.lastHeartbeatMs > 0 &&
          this._lastBeatSentLocalMs &&
          (Date.now() - this._lastBeatSentLocalMs) < 20000
        ) {
          this._serverTimeOffsetMs = u.lastHeartbeatMs - this._lastBeatSentLocalMs;
        }
      });

      this.renderAdminDashboardStats();
      this.renderAdminUsersList();
      this.renderAdminChatThreadsList();
    }, (err) => {
      console.error("Admin users fetch error:", err);
      this.dom.adminUsersList.innerHTML = `<p class="admin-error-text">Could not load users (${this.escapeAuthText(err?.code || "error")}). Make sure Firestore Rules allow read for ${this.escapeAuthText(this.ADMIN_EMAIL)}.</p>`;
    });

    this._onlineTickTimer = setInterval(() => {
      if (this.dom.adminDashboardSection && !this.dom.adminDashboardSection.hidden) {
        this.renderAdminDashboardStats();
        this.renderAdminUsersList();
        this.renderAdminChatThreadsList();
      }
    }, 30000);

    this.subscribeAdminChatThreads();
  }

  computeAdminSuspectFlags() {
    const users = this._adminUsersCache || [];
    const deviceUserCounts = {};
    users.forEach(u => {
      if (u.deviceId && u.email?.toLowerCase() !== this.ADMIN_EMAIL.toLowerCase()) {
        deviceUserCounts[u.deviceId] = (deviceUserCounts[u.deviceId] || 0) + 1;
      }
    });
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    users.forEach(u => {
      if (u.email?.toLowerCase() === this.ADMIN_EMAIL.toLowerCase()) {
        u.suspectReasons = [];
        return;
      }
      const reasons = [];
      if (u.deviceId && deviceUserCounts[u.deviceId] > 1) {
        reasons.push(`Multi-Account Device (${deviceUserCounts[u.deviceId]})`);
      }
      if (u.firstLoginMs && (now - u.firstLoginMs) <= sevenDaysMs) {
        reasons.push("New Google Acc (<7d)");
      }
      const n = (u.name || "").trim();
      if (!n || n.length < 3 || /^(user|test|fake|temp|guest|anon)\d*$/i.test(n) || /\d{4,}$/.test(n)) {
        reasons.push("Suspicious Name");
      }
      u.suspectReasons = reasons;
    });
  }

  renderAdminDashboardStats() {
    this.computeAdminSuspectFlags();
    const users = this._adminUsersCache || [];
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const onlineNow = users.filter(u => this.isUserOnline(u)).length;
    const activeToday = users.filter(u => u.lastLoginMs && (now - u.lastLoginMs) <= dayMs).length;
    const totalLogins = users.reduce((sum, u) => sum + (u.loginCount || 1), 0);
    const bannedCount = users.filter(u => u.banned).length;

    const courseCounts = {};
    const deviceCounts = { Desktop: 0, Mobile: 0 };
    users.forEach(u => {
      if (u.lastCourse && u.lastCourse !== "-") {
        courseCounts[u.lastCourse] = (courseCounts[u.lastCourse] || 0) + 1;
      }
      if (u.device === "Mobile") deviceCounts.Mobile += 1;
      else if (u.device === "Desktop") deviceCounts.Desktop += 1;
    });
    const sortedCourses = Object.entries(courseCounts).sort((a, b) => b[1] - a[1]);
    const topCourse = sortedCourses[0]?.[0] || "-";

    if (this.dom.adminOnlineNowCount) this.dom.adminOnlineNowCount.textContent = String(onlineNow);
    if (this.dom.adminUsersCount) this.dom.adminUsersCount.textContent = String(users.length);
    if (this.dom.adminActiveTodayCount) this.dom.adminActiveTodayCount.textContent = String(activeToday);
    if (this.dom.adminTotalLoginsCount) this.dom.adminTotalLoginsCount.textContent = String(totalLogins);
    if (this.dom.adminBannedCount) this.dom.adminBannedCount.textContent = String(bannedCount);
    if (this.dom.adminTopCourse) this.dom.adminTopCourse.textContent = topCourse;

    if (this.dom.adminDeviceBreakdown) {
      const totalDev = Math.max(1, deviceCounts.Desktop + deviceCounts.Mobile);
      const devHtml = ["Desktop", "Mobile"].map(d => {
        const cnt = deviceCounts[d];
        const pct = Math.round((cnt / totalDev) * 100);
        return `
          <div class="admin-course-bar-item">
            <div class="admin-course-bar-top">
              <span class="admin-course-bar-label">${d}</span>
              <span class="admin-course-bar-val">${cnt} (${pct}%)</span>
            </div>
            <div class="admin-course-bar-track">
              <div class="admin-course-bar-fill" style="width: ${pct}%;"></div>
            </div>
          </div>`;
      }).join("");
      this.dom.adminDeviceBreakdown.innerHTML = `
        <div class="admin-section-title">Device Breakdown</div>
        <div class="admin-device-bars-grid">${devHtml}</div>
      `;
    }

    if (this.dom.adminCourseBreakdown) {
      const courses = this.manifest?.courses || [];
      if (courses.length === 0) {
        this.dom.adminCourseBreakdown.innerHTML = "";
      } else {
        const maxCount = Math.max(1, ...courses.map(c => courseCounts[c.code] || 0));
        const barsHtml = courses.map(c => {
          const count = courseCounts[c.code] || 0;
          const pct = Math.round((count / maxCount) * 100);
          const short = this.escapeAuthText(c.short_name || c.code);
          return `
            <div class="admin-course-bar-item">
              <div class="admin-course-bar-top">
                <span class="admin-course-bar-label">${short}</span>
                <span class="admin-course-bar-val">${count}</span>
              </div>
              <div class="admin-course-bar-track">
                <div class="admin-course-bar-fill" style="width: ${pct}%;"></div>
              </div>
            </div>`;
        }).join("");
        this.dom.adminCourseBreakdown.innerHTML = `
          <div class="admin-section-title">Course Activity (Last Visited)</div>
          <div class="admin-course-bars-grid">${barsHtml}</div>
        `;
      }
    }

    if (this.dom.adminInstitutionBreakdown) {
      const instCounts = {};
      const instLiveCounts = {};
      this.VALID_INSTITUTIONS.forEach(inst => {
        instCounts[inst] = 0;
        instLiveCounts[inst] = 0;
      });
      let notSetCount = 0;
      let notSetLiveCount = 0;
      users.forEach(u => {
        const isLive = this.isUserOnline(u);
        if (u.institution && Object.prototype.hasOwnProperty.call(instCounts, u.institution)) {
          instCounts[u.institution] += 1;
          if (isLive) instLiveCounts[u.institution] += 1;
        } else {
          notSetCount += 1;
          if (isLive) notSetLiveCount += 1;
        }
      });
      const maxInst = Math.max(1, ...Object.values(instCounts), notSetCount);
      const instItems = [
        ...this.VALID_INSTITUTIONS.map(inst => ({ label: inst, count: instCounts[inst], live: instLiveCounts[inst] })),
        ...(notSetCount > 0 ? [{ label: "Not Set", count: notSetCount, live: notSetLiveCount }] : [])
      ];
      const instBarsHtml = instItems.map(item => {
        const pct = Math.round((item.count / maxInst) * 100);
        const isLive = item.live > 0;
        const liveHtml = isLive
          ? `<span class="admin-inst-live-tag"><span class="admin-inst-live-num is-blinking">${item.live}</span> live</span>`
          : "";
        return `
          <div class="admin-inst-mini-card${isLive ? " is-live" : ""}">
            <div class="admin-inst-mini-top">
              <span class="admin-inst-mini-name">${this.escapeAuthText(item.label)}</span>
              ${liveHtml}
            </div>
            <div class="admin-inst-mini-track">
              <div class="admin-inst-mini-fill" style="width: ${pct}%;"></div>
            </div>
            <div class="admin-inst-mini-foot">${item.count} signed</div>
          </div>`;
      }).join("");
      this.dom.adminInstitutionBreakdown.innerHTML = `
        <div class="admin-section-title">Institution Breakdown</div>
        <div class="admin-inst-bars-grid">${instBarsHtml}</div>
      `;
    }

    this.updateAdminFilterCounts();

    if (this.dom.adminCalculatedInsights) {
      const totalSec = users.reduce((s, u) => s + (u.studySeconds || 0), 0);
      const totalSol = users.reduce((s, u) => s + (u.solutionsViewed || 0), 0);
      const avgMin = users.length ? Math.round((totalSec / 60) / users.length) : 0;
      const nightOwls = users.filter(u => u.studyPeriod === "Night Owl").length;
      const refCounts = {};
      users.forEach(u => {
        const r = u.referrer || "Direct";
        refCounts[r] = (refCounts[r] || 0) + 1;
      });
      const topSource = Object.entries(refCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "Direct";
      this.dom.adminCalculatedInsights.innerHTML = `
        <div class="admin-section-title">Calculated Study Insights</div>
        <div class="admin-insights-row">
          <div class="admin-insight-pill"><span>Total Study Time</span><strong>${this.formatDurationSec(totalSec)}</strong></div>
          <div class="admin-insight-pill"><span>Avg / User</span><strong>${avgMin}m</strong></div>
          <div class="admin-insight-pill"><span>Solutions Opened</span><strong>${totalSol}</strong></div>
          <div class="admin-insight-pill"><span>Night Owls (11PM-5AM)</span><strong>${nightOwls}</strong></div>
          <div class="admin-insight-pill"><span>Top Source</span><strong>${this.escapeAuthText(topSource)}</strong></div>
        </div>
      `;
    }
  }

  formatDurationSec(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const remM = m % 60;
    return remM ? `${h}h ${remM}m` : `${h}h`;
  }

  getEngagementTier(u) {
    const score = (u.loginCount || 1) * 2 + (u.solutionsViewed || 0) * 3 + Math.floor((u.studySeconds || 0) / 180);
    if (score >= 25) return { label: "Top Grinder", cls: "tier-grinder" };
    if (score >= 10) return { label: "Regular", cls: "tier-regular" };
    if (score >= 4) return { label: "Casual", cls: "tier-casual" };
    return { label: "New", cls: "tier-new" };
  }

  renderAdminUsersList() {
    if (!this.dom.adminUsersList) return;
    const query = (this.dom.adminUserSearchInput?.value || "").trim().toLowerCase();
    const instFilter = this.dom.adminInstitutionFilterSelect?.value || "all";
    const sortBy = this.dom.adminUserSortSelect?.value || "recent";

    let list = [...(this._adminUsersCache || [])];
    if (this._adminStatusFilter === "online") {
      list = list.filter(u => this.isUserOnline(u));
    } else if (this._adminStatusFilter === "banned") {
      list = list.filter(u => u.banned);
    } else if (this._adminStatusFilter === "active") {
      list = list.filter(u => !u.banned);
    }
    if (instFilter === "none") {
      list = list.filter(u => !u.institution);
    } else if (instFilter !== "all") {
      list = list.filter(u => u.institution === instFilter);
    }
    if (query) {
      list = list.filter(u =>
        u.name.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.institution.toLowerCase().includes(query) ||
        u.lastCourse.toLowerCase().includes(query)
      );
    }

    if (sortBy === "logins") {
      list.sort((a, b) => b.loginCount - a.loginCount);
    } else if (sortBy === "first") {
      list.sort((a, b) => (a.firstLoginMs || Number.MAX_SAFE_INTEGER) - (b.firstLoginMs || Number.MAX_SAFE_INTEGER));
    } else if (sortBy === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list.sort((a, b) => b.lastLoginMs - a.lastLoginMs);
    }

    if (list.length === 0) {
      this.dom.adminUsersList.innerHTML = `<p class="admin-loading-text">${query ? "No matching users found." : "No users logged in yet."}</p>`;
      return;
    }

    const joinSerialMap = {};
    [...(this._adminUsersCache || [])]
      .sort((a, b) => (a.firstLoginMs || a.lastLoginMs || Number.MAX_SAFE_INTEGER) - (b.firstLoginMs || b.lastLoginMs || Number.MAX_SAFE_INTEGER))
      .forEach((u, idx) => {
        joinSerialMap[u.uid] = String(idx + 1).padStart(2, "0");
      });

    this.dom.adminUsersList.innerHTML = list.map(u => {
      const serial = joinSerialMap[u.uid] || "--";
      const name = this.escapeAuthText(u.name);
      const email = this.escapeAuthText(u.email);
      const photo = this.escapeAuthText(u.photoURL);
      const course = this.escapeAuthText(u.lastCourse);
      const device = this.escapeAuthText(u.osBrowser || u.device);
      const currentPage = this.escapeAuthText(u.currentPage || "-");
      const onlineNow = this.isUserOnline(u);
      const studyStr = this.formatDurationSec(u.studySeconds);
      const avgSessionMin = Math.round(((u.studySeconds || 0) / 60) / Math.max(1, u.loginCount || 1));
      const isAdminRow = u.email.toLowerCase() === this.ADMIN_EMAIL.toLowerCase();
      const when = u.lastLoginDate
        ? u.lastLoginDate.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
        : "Just now";
      const firstWhen = u.firstLoginDate
        ? u.firstLoginDate.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
        : "-";
      const safeUid = this.escapeAuthText(u.uid);
      const isProtectedRow = this.isProtectedEmail(u.email);
      const banBtnHtml = isAdminRow
        ? ""
        : `
          ${u.institution ? `<button type="button" class="admin-reset-inst-btn" onclick="app.resetUserInstitution('${safeUid}')" title="Erase institution so user must select again">Reset Inst</button>` : ""}
          <button type="button" class="admin-msg-btn" onclick="app.openAdminChatWithUser('${safeUid}')">Message</button>
          ${u.banned
          ? `<button type="button" class="admin-unban-btn" onclick="app.toggleBanUser('${safeUid}', false)">Unban</button>`
          : (isProtectedRow ? "" : `<button type="button" class="admin-ban-btn" onclick="app.toggleBanUser('${safeUid}', true)">Ban</button>`)}`;
      return `
        <div class="admin-user-row${u.banned ? " is-banned-row" : (isAdminRow ? " is-admin-row" : "")}${onlineNow ? " is-online-row" : ""}">
          <div class="admin-user-lead">
            <span class="admin-join-serial" title="Join Serial #${serial}">${serial}</span>
            <div class="admin-avatar-wrap">
              <img src="${photo}" alt="${name}" class="admin-user-avatar" referrerpolicy="no-referrer" width="40" height="40">
              ${onlineNow ? '<span class="admin-avatar-online-dot" title="Tab currently open"></span>' : ""}
            </div>
          </div>
          <div class="admin-user-meta">
            <div class="admin-user-name-row">
              <span class="admin-user-name">${name}</span>
              <span class="admin-meta-chip ${u.institution ? "admin-inst-chip" : "admin-inst-chip-missing"}">${u.institution ? this.escapeAuthText(u.institution) : "No Institution"}</span>
              ${isAdminRow ? '<span class="admin-role-tag">Admin</span>' : ""}
              ${onlineNow ? '<span class="admin-online-tag">Online</span>' : ""}
              ${u.banned ? '<span class="admin-banned-tag">Banned</span>' : ""}
            </div>
            <div class="admin-user-email">${email}</div>
            <div class="admin-user-tags">
              ${onlineNow && currentPage !== "-" ? `<span class="admin-meta-chip admin-reading-chip">On: ${currentPage}</span>` : ""}
              ${u.banReason ? `<span class="admin-meta-chip admin-suspect-chip">${this.escapeAuthText(u.banReason)}</span>` : ""}
              <span class="admin-meta-chip">${course}</span>
              <span class="admin-meta-chip">${device}</span>
              ${u.location ? `<span class="admin-meta-chip">${this.escapeAuthText(u.location)}</span>` : ""}
              ${u.referrer && u.referrer !== "Direct" ? `<span class="admin-meta-chip">Via ${this.escapeAuthText(u.referrer)}</span>` : ""}
              <span class="admin-meta-chip">Study: ${studyStr} (~${avgSessionMin}m/visit)</span>
              <span class="admin-meta-chip">${u.solutionsViewed || 0} sols</span>
              ${u.lastQuestion ? `<span class="admin-meta-chip">Last Q: ${this.escapeAuthText(u.lastQuestion)}</span>` : ""}
              <span class="admin-meta-chip">Joined: ${this.escapeAuthText(firstWhen)}</span>
            </div>
          </div>
          <div class="admin-user-stats">
            <span class="admin-user-time">${onlineNow ? "Active now" : `Last: ${this.escapeAuthText(when)}`}</span>
            <div class="admin-user-actions-row">
              <span class="admin-user-logins">${u.loginCount}x logins</span>
              ${banBtnHtml}
            </div>
          </div>
        </div>`;
    }).join("");
  }

  async resetUserInstitution(uid) {
    if (!this._db || !this.isAdminUser() || !uid) return;
    try {
      await this._db.collection("users").doc(uid).update({
        institution: firebase.firestore.FieldValue.delete(),
        institutionSetAt: firebase.firestore.FieldValue.delete()
      });
      const target = this._adminUsersCache.find(u => u.uid === uid);
      if (target) target.institution = "";
      this._adminUsersCache.forEach((u) => {
        if (
          this.currentUser &&
          u.uid === this.currentUser.uid &&
          u.isOnline &&
          u.lastHeartbeatMs > 0 &&
          this._lastBeatSentLocalMs &&
          (Date.now() - this._lastBeatSentLocalMs) < 20000
        ) {
          this._serverTimeOffsetMs = u.lastHeartbeatMs - this._lastBeatSentLocalMs;
        }
      });

      this.renderAdminDashboardStats();
      this.renderAdminUsersList();
    } catch (err) {
      console.error("Reset institution error:", err);
      alert(`Could not reset institution (${err?.code || "error"}).`);
    }
  }

  async toggleBanUser(uid, shouldBan) {
    if (!this._db || !this.isAdminUser() || !uid) return;
    const target = this._adminUsersCache.find(u => u.uid === uid);
    if (shouldBan && target && this.isProtectedEmail(target.email)) {
      return;
    }
    try {
      await this._db.collection("users").doc(uid).set({
        banned: Boolean(shouldBan),
        banReason: shouldBan ? "Banned by Abokash" : firebase.firestore.FieldValue.delete(),
        bannedAt: shouldBan ? firebase.firestore.FieldValue.serverTimestamp() : null
      }, { merge: true });
      if (target) {
        target.banned = Boolean(shouldBan);
        if (!shouldBan) target.banReason = "";
      }
      this._adminUsersCache.forEach((u) => {
        if (
          this.currentUser &&
          u.uid === this.currentUser.uid &&
          u.isOnline &&
          u.lastHeartbeatMs > 0 &&
          this._lastBeatSentLocalMs &&
          (Date.now() - this._lastBeatSentLocalMs) < 20000
        ) {
          this._serverTimeOffsetMs = u.lastHeartbeatMs - this._lastBeatSentLocalMs;
        }
      });

      this.renderAdminDashboardStats();
      this.renderAdminUsersList();
    } catch (err) {
      console.error("Ban toggle error:", err);
      alert(`Could not update ban status (${err?.code || "error"}). Make sure Firestore Rules allow admin updates.`);
    }
  }

  exportAdminUsersCsv() {
    if (!this.isAdminUser() || !this._adminUsersCache?.length) return;
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["Name", "Email", "Institution", "Tier", "Online", "Current Page", "Last Course", "OS/Browser", "Location", "Source", "Study Time", "Solutions Viewed", "Last Question", "Login Count", "First Sign-In", "Last Login"].map(esc).join(",");
    const rows = this._adminUsersCache.map(u => [
      u.name,
      u.email,
      u.institution || "Not Set",
      this.getEngagementTier(u).label,
      this.isUserOnline(u) ? "Yes" : "No",
      u.currentPage || "-",
      u.lastCourse,
      u.osBrowser || u.device,
      u.location || "-",
      u.referrer || "Direct",
      this.formatDurationSec(u.studySeconds),
      u.solutionsViewed || 0,
      u.lastQuestion || "-",
      u.loginCount,
      u.firstLoginDate ? u.firstLoginDate.toISOString() : "",
      u.lastLoginDate ? u.lastLoginDate.toISOString() : ""
    ].map(esc).join(","));
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "codex_users.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /* ============================================================================
   * REAL-TIME USER <-> ADMIN CHAT SYSTEM
   * ============================================================================ */
  getChatLabelForUser(user = this.currentUser) {
    const email = (user?.email || "").toLowerCase();
    return email === this.VIP_CHAT_EMAIL.toLowerCase()
      ? "Chat with Abokash"
      : "Disturb Abokash";
  }

  syncUserChatWidget() {
    if (!this.dom.userChatWidget) return;

    if (this._userChatUnsub) {
      this._userChatUnsub();
      this._userChatUnsub = null;
    }
    if (this._userChatMetaUnsub) {
      this._userChatMetaUnsub();
      this._userChatMetaUnsub = null;
    }

    if (!this.currentUser || this.isAdminUser()) {
      this.dom.userChatWidget.hidden = true;
      if (this.dom.userChatDrawer) this.dom.userChatDrawer.hidden = true;
      return;
    }

    const label = this.getChatLabelForUser(this.currentUser);
    if (this.dom.userChatLabel) this.dom.userChatLabel.textContent = label;
    if (this.dom.userChatHeaderTitle) this.dom.userChatHeaderTitle.textContent = label;
    this.dom.userChatWidget.hidden = false;

    if (!this._db) return;
    const uid = this.currentUser.uid;

    this._userChatMetaUnsub = this._db.collection("chats").doc(uid).onSnapshot((doc) => {
      const data = doc.exists ? (doc.data() || {}) : {};
      const unread = Number(data.unreadByUser || 0);
      if (data.pendingAdminPopup && this.dom.userChatDrawer?.hidden) {
        this.toggleUserChatDrawer(true, false);
      }
      if (this.dom.userChatUnreadBadge) {
        const drawerOpen = this.dom.userChatDrawer && !this.dom.userChatDrawer.hidden;
        if (unread > 0 && !drawerOpen) {
          this.dom.userChatUnreadBadge.textContent = String(unread);
          this.dom.userChatUnreadBadge.hidden = false;
        } else {
          this.dom.userChatUnreadBadge.hidden = true;
          if (unread > 0 && drawerOpen) {
            this._db.collection("chats").doc(uid).set({
              unreadByUser: 0,
              userLastSeenAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true }).catch(() => { });
          }
        }
      }
    }, () => { });

    this._userChatUnsub = this._db.collection("chats").doc(uid)
      .collection("messages")
      .orderBy("createdAt", "asc")
      .limitToLast(40)
      .onSnapshot((snap) => {
        if (!this.dom.userChatMessages) return;
        if (snap.empty) {
          this.dom.userChatMessages.innerHTML = `<p class="chat-empty-hint">Say hi or ask anything about the questions.</p>`;
          this.saveChatCache(uid, []);
          return;
        }
        const rawList = [];
        const items = [];
        snap.forEach(d => {
          const m = d.data() || {};
          rawList.push({
            sender: m.sender || "user",
            text: m.text || "",
            ts: m.createdAt?.toMillis ? m.createdAt.toMillis() : Date.now()
          });
          items.push(this.renderChatBubble(m, "user"));
        });
        this.saveChatCache(uid, rawList);
        this.dom.userChatMessages.innerHTML = items.join("");
        this.dom.userChatMessages.scrollTop = this.dom.userChatMessages.scrollHeight;
      }, () => { });

    // Instant render from local cache while Firestore syncs
    const cachedUserMsgs = this.loadChatCache(uid);
    if (cachedUserMsgs.length > 0 && this.dom.userChatMessages) {
      this.dom.userChatMessages.innerHTML = cachedUserMsgs
        .map(m => this.renderChatBubble({ sender: m.sender, text: m.text, createdAt: { toDate: () => new Date(m.ts) } }, "user"))
        .join("");
      this.dom.userChatMessages.scrollTop = this.dom.userChatMessages.scrollHeight;
    }
  }

  saveChatCache(uid, list) {
    if (!uid) return;
    this._chatMessagesCache[uid] = list;
    try {
      localStorage.setItem(`codex_chat_${uid}`, JSON.stringify(list.slice(-40)));
    } catch { }
  }

  loadChatCache(uid) {
    if (!uid) return [];
    if (this._chatMessagesCache[uid]) return this._chatMessagesCache[uid];
    try {
      const raw = localStorage.getItem(`codex_chat_${uid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this._chatMessagesCache[uid] = parsed;
          return parsed;
        }
      }
    } catch { }
    return [];
  }

  toggleUserChatDrawer(forceState = null, clearPendingOnOpen = true) {
    if (!this.dom.userChatDrawer) return;
    const willOpen = forceState !== null ? Boolean(forceState) : this.dom.userChatDrawer.hidden;
    this.dom.userChatDrawer.hidden = !willOpen;
    if (willOpen) {
      if (this.dom.userChatUnreadBadge) this.dom.userChatUnreadBadge.hidden = true;
      if (this._db && this.currentUser) {
        const update = {
          unreadByUser: 0,
          userLastSeenAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        if (clearPendingOnOpen) update.pendingAdminPopup = false;
        this._db.collection("chats").doc(this.currentUser.uid).set(update, { merge: true }).catch(() => { });
      }
      if (this.dom.userChatMessages) {
        this.dom.userChatMessages.scrollTop = this.dom.userChatMessages.scrollHeight;
      }
      setTimeout(() => this.dom.userChatInput?.focus(), 60);
    } else if (this._db && this.currentUser) {
      this._db.collection("chats").doc(this.currentUser.uid).set({
        pendingAdminPopup: false,
        unreadByUser: 0,
        userLastSeenAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(() => { });
    }
  }

  renderChatBubble(msg, viewerRole = "user") {
    const isMe = msg?.sender === viewerRole;
    const text = this.escapeAuthText(msg?.text || "");
    const dt = msg?.createdAt?.toDate ? msg.createdAt.toDate() : null;
    const time = dt ? dt.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : "Just now";
    return `
      <div class="chat-msg-row ${isMe ? "is-me" : "is-other"}">
        <div class="chat-msg-bubble">
          <div class="chat-msg-text">${text}</div>
          <div class="chat-msg-time">${this.escapeAuthText(time)}</div>
        </div>
      </div>`;
  }

  async sendUserChatMessage(e) {
    if (e) e.preventDefault();
    if (!this._db || !this.currentUser || !this.dom.userChatInput) return;
    const text = this.dom.userChatInput.value.trim();
    if (!text) return;
    this.dom.userChatInput.value = "";

    const uid = this.currentUser.uid;
    const chatRef = this._db.collection("chats").doc(uid);

    // Optimistic UI render so sending feels instant
    if (this.dom.userChatMessages) {
      const hint = this.dom.userChatMessages.querySelector(".chat-empty-hint");
      if (hint) hint.remove();
      this.dom.userChatMessages.insertAdjacentHTML(
        "beforeend",
        this.renderChatBubble({ sender: "user", text, createdAt: { toDate: () => new Date() } }, "user")
      );
      this.dom.userChatMessages.scrollTop = this.dom.userChatMessages.scrollHeight;
    }
    try {
      await chatRef.set({
        uid,
        name: this.currentUser.displayName || "Student",
        email: this.currentUser.email || "",
        photoURL: this.currentUser.photoURL || "assets/avatar_clean.webp",
        lastMessage: text,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        unreadByAdmin: firebase.firestore.FieldValue.increment(1),
        unreadByUser: 0
      }, { merge: true });
      await chatRef.collection("messages").add({
        sender: "user",
        text,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (err) {
      console.error("Send chat error:", err);
      alert(`Could not send message (${err?.code || "error"}). Make sure Firestore Rules allow chats.`);
    }
  }

  subscribeAdminChatThreads() {
    if (!this._db || !this.isAdminUser()) return;
    if (this._adminChatsUnsub) {
      this._adminChatsUnsub();
      this._adminChatsUnsub = null;
    }

    this._adminChatsUnsub = this._db.collection("chats").orderBy("updatedAt", "desc").onSnapshot((snap) => {
      this._adminChatsCache = [];
      let totalUnread = 0;
      snap.forEach(doc => {
        const c = doc.data() || {};
        const unread = Number(c.unreadByAdmin || 0);
        totalUnread += unread;
        this._adminChatsCache.push({
          uid: doc.id,
          name: c.name || "Student",
          email: c.email || "",
          photoURL: c.photoURL || "assets/avatar_clean.webp",
          lastMessage: c.lastMessage || "",
          unreadByAdmin: unread,
          unreadByUser: Number(c.unreadByUser || 0),
          userLastSeenMs: c.userLastSeenAt?.toMillis ? c.userLastSeenAt.toMillis() : 0,
          userLastSeenDate: c.userLastSeenAt?.toDate ? c.userLastSeenAt.toDate() : null,
          updatedAtDate: c.updatedAt?.toDate ? c.updatedAt.toDate() : null
        });
      });

      if (this._activeAdminChatUid && document.getElementById("adminChatMessages")) {
        const activeMeta = this._adminChatsCache.find(c => c.uid === this._activeAdminChatUid);
        const cached = this.loadChatCache(this._activeAdminChatUid);
        if (activeMeta && cached.length > 0) {
          this.renderAdminThreadSeenFooter(cached, activeMeta);
        }
      }

      if (this.dom.adminInboxUnreadBadge) {
        if (totalUnread > 0) {
          this.dom.adminInboxUnreadBadge.textContent = String(totalUnread);
          this.dom.adminInboxUnreadBadge.hidden = false;
        } else {
          this.dom.adminInboxUnreadBadge.hidden = true;
        }
      }
      this.renderAdminChatThreadsList();
    }, () => { });
  }

  renderAdminChatThreadsList() {
    if (!this.dom.adminChatThreadsList) return;
    const threads = this._adminChatsCache || [];
    if (threads.length === 0) {
      this.dom.adminChatThreadsList.innerHTML = `<p class="admin-loading-text">No conversations yet.</p>`;
      return;
    }
    this.dom.adminChatThreadsList.innerHTML = threads.map(t => {
      const active = this._activeAdminChatUid === t.uid ? " active" : "";
      const name = this.escapeAuthText(t.name);
      const photo = this.escapeAuthText(t.photoURL);
      const preview = this.escapeAuthText(t.lastMessage || "No messages yet");
      const safeUid = this.escapeAuthText(t.uid);
      const userRec = (this._adminUsersCache || []).find(u => u.uid === t.uid);
      const onlineNow = this.isUserOnline(userRec);
      return `
        <button type="button" class="admin-thread-item${active}" onclick="app.openAdminChatWithUser('${safeUid}')">
          <div class="admin-avatar-wrap">
            <img src="${photo}" alt="${name}" class="admin-thread-avatar" referrerpolicy="no-referrer" width="36" height="36">
            ${onlineNow ? '<span class="admin-avatar-online-dot" title="Online now"></span>' : ""}
          </div>
          <div class="admin-thread-meta">
            <div class="admin-thread-top">
              <span class="admin-thread-name">${name}</span>
              ${t.unreadByAdmin > 0 ? `<span class="admin-thread-unread">${t.unreadByAdmin}</span>` : ""}
            </div>
            <div class="admin-thread-preview">${preview}</div>
          </div>
        </button>`;
    }).join("");
  }

  openAdminChatWithUser(uid) {
    if (!this.isAdminUser() || !uid) return;
    this.switchAdminTab("messages");
    this._activeAdminChatUid = uid;
    this.renderAdminChatThreadsList();

    const userObj = this._adminChatsCache.find(c => c.uid === uid)
      || this._adminUsersCache.find(u => u.uid === uid)
      || { uid, name: "Student", email: "", photoURL: "assets/avatar_clean.webp" };

    const cachedAdminMsgs = this.loadChatCache(uid);
    const initialMsgsHtml = cachedAdminMsgs.length > 0
      ? cachedAdminMsgs.map(m => this.renderChatBubble({ sender: m.sender, text: m.text, createdAt: { toDate: () => new Date(m.ts) } }, "admin")).join("")
      : `<p class="chat-empty-hint">Loading messages...</p>`;

    if (this.dom.adminChatThreadView) {
      const name = this.escapeAuthText(userObj.name || "Student");
      const email = this.escapeAuthText(userObj.email || "");
      const photo = this.escapeAuthText(userObj.photoURL || "assets/avatar_clean.webp");
      const safeUid = this.escapeAuthText(uid);
      const userRec = (this._adminUsersCache || []).find(u => u.uid === uid);
      const onlineNow = this.isUserOnline(userRec);
      this.dom.adminChatThreadView.innerHTML = `
        <div class="admin-chat-header">
          <div class="admin-avatar-wrap">
            <img src="${photo}" alt="${name}" class="admin-thread-avatar" referrerpolicy="no-referrer" width="36" height="36">
            ${onlineNow ? '<span class="admin-avatar-online-dot" title="Online now"></span>' : ""}
          </div>
          <div>
            <div class="admin-chat-peer-name">${name} ${onlineNow ? '<span class="admin-online-tag">Online</span>' : ""}</div>
            <div class="admin-chat-peer-email">${email}</div>
          </div>
        </div>
        <div class="admin-chat-messages" id="adminChatMessages">
          ${initialMsgsHtml}
        </div>
        <form class="user-chat-form" onsubmit="app.sendAdminChatMessage(event, '${safeUid}')">
          <input type="text" id="adminChatInput" placeholder="Reply to ${name}..." autocomplete="off" maxlength="600">
          <button type="submit" class="user-chat-send-btn" aria-label="Send reply">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </form>
      `;
      const boxNow = document.getElementById("adminChatMessages");
      if (boxNow) boxNow.scrollTop = boxNow.scrollHeight;
    }

    if (!this._db) return;
    if (this._adminThreadMsgsUnsub) {
      this._adminThreadMsgsUnsub();
      this._adminThreadMsgsUnsub = null;
    }

    this._db.collection("chats").doc(uid).set({ unreadByAdmin: 0 }, { merge: true }).catch(() => { });

    this._adminThreadMsgsUnsub = this._db.collection("chats").doc(uid)
      .collection("messages")
      .orderBy("createdAt", "asc")
      .limitToLast(40)
      .onSnapshot((snap) => {
        const box = document.getElementById("adminChatMessages");
        if (!box) return;
        if (snap.empty) {
          box.innerHTML = `<p class="chat-empty-hint">No messages yet. Say hello to start the conversation.</p>`;
          this.saveChatCache(uid, []);
          return;
        }
        const rawList = [];
        const items = [];
        snap.forEach(d => {
          const m = d.data() || {};
          rawList.push({
            sender: m.sender || "user",
            text: m.text || "",
            ts: m.createdAt?.toMillis ? m.createdAt.toMillis() : Date.now()
          });
          items.push(this.renderChatBubble(m, "admin"));
        });
        this.saveChatCache(uid, rawList);
        box.innerHTML = items.join("");
        const meta = this._adminChatsCache.find(c => c.uid === uid);
        this.renderAdminThreadSeenFooter(rawList, meta);
        box.scrollTop = box.scrollHeight;
        this._db.collection("chats").doc(uid).set({ unreadByAdmin: 0 }, { merge: true }).catch(() => { });
      }, () => { });
  }

  renderAdminThreadSeenFooter(msgList, chatMeta) {
    const box = document.getElementById("adminChatMessages");
    if (!box || !Array.isArray(msgList) || msgList.length === 0) return;
    const old = box.querySelector(".admin-seen-receipt");
    if (old) old.remove();

    const lastMsg = msgList[msgList.length - 1];
    if (!lastMsg || lastMsg.sender !== "admin") return;

    const seenMs = chatMeta?.userLastSeenMs || 0;
    const isSeen = Boolean(
      chatMeta &&
      chatMeta.unreadByUser === 0 &&
      (seenMs === 0 || seenMs >= (lastMsg.ts || 0))
    );
    if (!isSeen) return;

    const seenTime = (seenMs > 0 && chatMeta.userLastSeenDate)
      ? chatMeta.userLastSeenDate.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
      : "";
    box.insertAdjacentHTML("beforeend", `
      <div class="admin-seen-receipt">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="18 6 7 17 2 12"></polyline>
          <polyline points="22 10 13 19 11 17"></polyline>
        </svg>
        <span>Seen${seenTime ? ` · ${this.escapeAuthText(seenTime)}` : ""}</span>
      </div>
    `);
  }

  async sendAdminChatMessage(e, uid) {
    if (e) e.preventDefault();
    if (!this._db || !this.isAdminUser() || !uid) return;
    const input = document.getElementById("adminChatInput");
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = "";

    const userObj = this._adminChatsCache.find(c => c.uid === uid)
      || this._adminUsersCache.find(u => u.uid === uid)
      || {};
    const chatRef = this._db.collection("chats").doc(uid);
    const box = document.getElementById("adminChatMessages");
    if (box) {
      const hint = box.querySelector(".chat-empty-hint");
      if (hint) hint.remove();
      box.insertAdjacentHTML(
        "beforeend",
        this.renderChatBubble({ sender: "admin", text, createdAt: { toDate: () => new Date() } }, "admin")
      );
      box.scrollTop = box.scrollHeight;
    }
    try {
      await chatRef.set({
        uid,
        name: userObj.name || "Student",
        email: userObj.email || "",
        photoURL: userObj.photoURL || "assets/avatar_clean.webp",
        lastMessage: text,
        lastAdminMessage: text,
        pendingAdminPopup: true,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        unreadByUser: firebase.firestore.FieldValue.increment(1),
        unreadByAdmin: 0
      }, { merge: true });
      await chatRef.collection("messages").add({
        sender: "admin",
        text,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (err) {
      console.error("Admin send chat error:", err);
      alert(`Could not send reply (${err?.code || "error"}).`);
    }
  }

  getLockedSolutionHtml(qId) {
    return `
      <div class="solution-auth-gate">
        <div class="auth-gate-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <div class="auth-gate-copy">
          <p class="auth-gate-title">Sign in with your real Google account to view solutions</p>
          <p class="auth-gate-sub">Fake or throwaway accounts will be permanently banned by Abokash.</p>
        </div>
        <button type="button" class="google-signin-gate-btn" onclick="app.openLoginPromptModal('${qId}')">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
          </svg>
          <span>Continue with Google</span>
        </button>
      </div>
    `;
  }

  hasSolutionAccess() {
    return Boolean(
      this.currentUser &&
      this.currentUserInstitution &&
      this.VALID_INSTITUTIONS.includes(this.currentUserInstitution)
    );
  }

  animateCrumpleDisplacement(fromScale, toScale, durationMs = 1400) {
    if (this._crumpleRaf) {
      cancelAnimationFrame(this._crumpleRaf);
      this._crumpleRaf = null;
    }
    const disp = document.getElementById("paperCrumpleDisp");
    if (!disp) return;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const val = fromScale + (toScale - fromScale) * eased;
      disp.setAttribute("scale", val.toFixed(1));
      if (t < 1) {
        this._crumpleRaf = requestAnimationFrame(step);
      } else {
        this._crumpleRaf = null;
      }
    };
    this._crumpleRaf = requestAnimationFrame(step);
  }

  openInstitutionGateModal(qId = null) {
    if (!this.dom.institutionGateModal) return;
    if (this._instModalShowTimer) {
      clearTimeout(this._instModalShowTimer);
      this._instModalShowTimer = null;
    }
    this._pendingInstitutionQId = qId;
    this._selectedInstitutionDraft = null;
    document.querySelectorAll(".inst-option-btn").forEach(b => b.classList.remove("selected"));
    if (this.dom.instConfirmBtn) this.dom.instConfirmBtn.disabled = true;
    this.dom.institutionGateModal.hidden = true;
    document.body.classList.remove("page-unfolding");
    document.body.classList.add("page-crumpled");
    this.animateCrumpleDisplacement(0, 62, 1400);
    this._instModalShowTimer = setTimeout(() => {
      this._instModalShowTimer = null;
      if (document.body.classList.contains("page-crumpled") && this.dom.institutionGateModal) {
        this.dom.institutionGateModal.hidden = false;
      }
    }, 1400);
  }

  closeInstitutionGateModal(immediate = false) {
    if (this._instModalShowTimer) {
      clearTimeout(this._instModalShowTimer);
      this._instModalShowTimer = null;
    }
    if (this.dom.institutionGateModal) {
      this.dom.institutionGateModal.hidden = true;
    }
    if (immediate) {
      if (this._crumpleRaf) {
        cancelAnimationFrame(this._crumpleRaf);
        this._crumpleRaf = null;
      }
      document.getElementById("paperCrumpleDisp")?.setAttribute("scale", "0");
      document.body.classList.remove("page-crumpled", "page-unfolding");
      this._pendingInstitutionQId = null;
      this._selectedInstitutionDraft = null;
    }
  }

  selectInstitutionOption(inst, btnEl) {
    if (!this.VALID_INSTITUTIONS.includes(inst)) return;
    this._selectedInstitutionDraft = inst;
    document.querySelectorAll(".inst-option-btn").forEach(b => b.classList.remove("selected"));
    if (btnEl) btnEl.classList.add("selected");
    if (this.dom.instConfirmBtn) this.dom.instConfirmBtn.disabled = false;
  }

  confirmInstitutionSelection() {
    const inst = this._selectedInstitutionDraft;
    if (!this.VALID_INSTITUTIONS.includes(inst) || !this.currentUser) return;

    this.currentUserInstitution = inst;
    if (this._db) {
      try {
        this._db.collection("users").doc(this.currentUser.uid).set({
          institution: inst,
          institutionSetAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch((err) => {
          console.warn("Could not save institution to Firestore:", err);
        });
      } catch (err) {
        console.warn("Could not save institution to Firestore:", err);
      }
    }

    const pendingQId = this._pendingInstitutionQId;
    this._pendingInstitutionQId = null;
    this._selectedInstitutionDraft = null;
    if (this.dom.institutionGateModal) {
      this.dom.institutionGateModal.hidden = true;
    }

    document.body.classList.remove("page-crumpled");
    document.body.classList.add("page-unfolding");
    this.animateCrumpleDisplacement(62, 0, 1400);

    setTimeout(() => {
      document.body.classList.remove("page-unfolding");
      document.getElementById("paperCrumpleDisp")?.setAttribute("scale", "0");
      this.syncOpenSolutionDrawers();
      if (pendingQId) {
        const solEl = document.getElementById(`sol-${pendingQId}`);
        if (solEl && !solEl.classList.contains("expanded")) {
          this.toggleSolution(pendingQId);
        }
      }
    }, 1420);
  }

  syncOpenSolutionDrawers() {
    document.querySelectorAll(".solution-drawer-body").forEach(solEl => {
      const qId = solEl.id.replace(/^sol-/, "");
      if (this.hasSolutionAccess()) {
        const html = this.getResolvedSolutionHtml(qId);
        if (html) {
          solEl.innerHTML = html;
          if (solEl.classList.contains("expanded")) {
            this.renderMathOnContainer(solEl);
            this.renderDiagramsOnContainer(solEl);
          }
        }
      } else {
        solEl.classList.remove("expanded");
        const btn = solEl.previousElementSibling;
        if (btn) {
          btn.setAttribute("aria-expanded", "false");
          btn.innerHTML = '<svg class="toggle-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg><span>Reveal Solution</span>';
        }
        solEl.innerHTML = this.getLockedSolutionHtml(qId);
      }
    });
  }

  /**
   * Initializes Live Exam Countdown & Routine Popover
   */
  getCourseAutoStatus(courseCode, now = new Date()) {
    const schedule = this.examSchedule;
    if (!Array.isArray(schedule) || schedule.length === 0) return null;
    const item = schedule.find(e => e.code === courseCode);
    if (!item) return null;
    if (item.date <= now) return "passed";
    const nextExam = schedule.find(e => e.date > now);
    if (nextExam && nextExam.code === courseCode) return "next";
    return "";
  }

  initExamSchedule() {
    const SCHEDULE = [
      { code: "CSE-4101", short: "AI", name: "Artificial Intelligence", date: new Date(2026, 10, 29, 10, 0, 0), displayDate: "29 Nov", day: "Sunday" },
      { code: "CSE-4102", short: "MSA", name: "Math & Statistical Analysis", date: new Date(2026, 11, 3, 10, 0, 0), displayDate: "03 Dec", day: "Thursday" },
      { code: "CSE-4125", short: "ML", name: "Introduction to Machine Learning", date: new Date(2026, 11, 7, 10, 0, 0), displayDate: "07 Dec", day: "Monday" },
      { code: "SS-4103", short: "ENT", name: "Entrepreneurship for IT Business", date: new Date(2026, 11, 10, 10, 0, 0), displayDate: "10 Dec", day: "Thursday" },
      { code: "CSE-4126", short: "DS", name: "Introduction to Data Science", date: new Date(2026, 11, 15, 10, 0, 0), displayDate: "15 Dec", day: "Tuesday" }
    ];
    this.examSchedule = SCHEDULE;

    const updateCountdown = () => {
      const now = new Date();
      let nextExam = SCHEDULE.find(e => e.date > now) || SCHEDULE[SCHEDULE.length - 1];

      const diffMs = nextExam.date - now;
      let countdownStr = "";
      if (diffMs <= 0) {
        countdownStr = "Completed";
      } else {
        const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        countdownStr = days > 0 ? `${days}d ${hours}h` : `${hours}h ${Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))}m`;
      }

      const courseEl = document.getElementById("nextExamCourse");
      const dateEl = document.getElementById("nextExamDate");
      const countdownEl = document.getElementById("nextExamCountdown");
      if (courseEl) courseEl.innerText = nextExam.short;
      if (dateEl) dateEl.innerText = nextExam.displayDate;
      if (countdownEl) countdownEl.innerText = countdownStr;

      const listEl = document.getElementById("popoverScheduleList");
      if (listEl) {
        listEl.innerHTML = SCHEDULE.map(item => {
          const isNext = item.code === nextExam.code;
          const itemDiff = item.date - now;
          let badgeText = "";
          if (itemDiff <= 0) {
            badgeText = "Done";
          } else {
            const d = Math.floor(itemDiff / (1000 * 60 * 60 * 24));
            badgeText = isNext ? "Next Exam" : `in ${d}d`;
          }
          return `
            <div class="popover-schedule-item ${isNext ? 'is-next' : ''}" 
                 onclick="app.enterCourse('${item.code}'); document.getElementById('examSchedulePopover').hidden = true;">
              <div class="item-left">
                <div class="item-course-line">
                  <span class="item-code">${item.code}</span>
                  <span class="item-short">(${item.short})</span>
                </div>
                <span class="item-name">${item.name}</span>
              </div>
              <div class="item-right">
                <span class="item-date">${item.displayDate}</span>
                <span class="item-day">${item.day}</span>
                <span class="item-rem-badge">${badgeText}</span>
              </div>
            </div>
          `;
        }).join("");
      }
    };

    updateCountdown();
    setInterval(updateCountdown, 60000);

    const btn = document.getElementById("examCountdownBtn");
    const popover = document.getElementById("examSchedulePopover");
    if (btn && popover) {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        popover.hidden = !popover.hidden;
      });
      document.addEventListener("click", (e) => {
        if (!popover.contains(e.target) && !btn.contains(e.target)) {
          popover.hidden = true;
        }
      });
    }
  }

  /**
   * Manifest and Course Data Loading
   */
  async fetchManifest() {
    if (window.__CODEX_DATA__ && window.__CODEX_DATA__.manifest) {
      this.manifest = window.__CODEX_DATA__.manifest;
      return;
    }
    const res = await fetch("data/manifest.json");
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching manifest`);
    this.manifest = await res.json();
  }

  populateCourseSelect() {
    if (this.dom.courseSelect) {
      this.dom.courseSelect.innerHTML = this.manifest.courses
        .map(c => `<option value="${c.code}">${c.code} — ${c.name}</option>`)
        .join("");
    }
    this.renderCourseNavbar();
  }

  /**
   * Top Course Quick-Navigation Bar: Floating Centered Pill Strip (Home + 5 Courses)
   */
  renderCourseNavbar() {
    if (!this.dom.courseNavbarStrip || !this.manifest) return;

    const isHome = this.isHomeActive;

    const hubBtnHtml = `
      <button type="button" 
              class="course-nav-pill ${isHome ? 'active' : ''}" 
              title="Return to Home Hub Portal (Press [H] or [Esc])"
              onclick="app.showHomePortal()">
        <span class="nav-pill-label">Home</span>
      </button>
    `;

    const coursesHtml = this.manifest.courses.map((c, idx) => {
      const slotNum = idx + 1;
      const isActive = !isHome && this.activeCourse && this.activeCourse.code === c.code;
      const short = c.short_name || c.code.split("-")[1] || c.code;
      return `
        <button type="button" 
                class="course-nav-pill hotbar-slot ${isActive ? 'active' : ''}" 
                data-code="${c.code}"
                data-slot="${slotNum}"
                title="${c.code}: ${c.name} (Press [${slotNum}] to switch)"
                onclick="app.enterCourse('${c.code}')">
          <span class="nav-slot-key">${slotNum}</span>
          <span class="nav-pill-label">${short}</span>
        </button>
      `;
    }).join("");

    this.dom.courseNavbarStrip.innerHTML = hubBtnHtml + coursesHtml;
  }

  /**
   * Renders the 5 Courses surrounding the center Avatar in 5 cozy Bird Nests
   */
  renderOrbitalCourses() {
    if (!this.dom.orbitalSatellitesGroup || !this.manifest?.courses) return;
    const angles = [-90, -18, 54, 126, 198];
    const html = this.manifest.courses.slice(0, 5).map((c, idx) => {
      const slotNum = idx + 1;
      const angle = angles[idx] ?? (-90 + idx * 72);
      const short = c.short_name || c.code.split("-")[1] || c.code;
      const autoStatus = this.getCourseAutoStatus(c.code);
      const effectiveStatus = autoStatus !== null ? autoStatus : c.status;
      const isPassed = effectiveStatus === "passed";
      const isNext = effectiveStatus === "next";

      /* ── WASTED stamp overlay (passed courses) ─────────────────────── */
      const wastedOverlay = isPassed ? `
        <div class="wasted-stamp-overlay" aria-hidden="true">
          <span class="wasted-text">wasted</span>
        </div>` : "";

      /* ── Scribble callout (next course) ────────────────────────────── */
      const nextCallout = isNext ? `
        <div class="next-callout" aria-hidden="true">
          <svg class="next-callout-arrow" viewBox="0 0 118 68" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path class="next-arrow-path"
              d="M 112 18 C 92 4, 68 8, 56 26 C 48 38, 62 46, 68 34 C 74 22, 42 18, 10 46"
              stroke="#104535" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"
              fill="none"/>
            <!-- arrowhead pointing down-left toward the nest -->
            <path class="next-arrow-path"
              d="M 10 46 L 13 34 M 10 46 L 22 46"
              stroke="#104535" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"
              fill="none"/>
          </svg>
          <span class="next-callout-text">Click me mate,<br>I'm ready for you</span>
        </div>` : "";

      return `
        <div class="orbital-satellite-node nest-satellite-node node-slot-${slotNum}${isPassed ? " is-passed" : ""}${isNext ? " is-next" : ""}"
             style="--angle: ${angle}deg;"
             onclick="app.enterCourse('${c.code}')"
             role="button"
             tabindex="0"
             aria-label="${c.code}: ${c.name}"
             title="${c.name} (${c.code}) • Press key [${slotNum}]">
          ${nextCallout}
          <div class="nest-wrapper">
            <img src="assets/bird_nest.webp" alt="" class="nest-graphic-img" width="120" height="120" decoding="async" fetchpriority="high">
            <div class="nest-bowl-shadow"></div>
            <div class="nest-direct-label">
              <span class="nest-slot-num">${slotNum}</span>
              <span class="nest-course-short">${short}</span>
            </div>
            ${wastedOverlay}
          </div>
        </div>
      `;
    }).join("");
    this.dom.orbitalSatellitesGroup.innerHTML = html;
  }

  /**
   * Displays the Nature Catalog Home Portal view (Navbar is completely hidden on Home page)
   */
  showHomePortal(updateHistory = true) {
    this.stopAdminDashboardListeners();
    this.clearWastedEffect();
    this.isHomeActive = true;
    this.sendPresenceHeartbeat(true);
    document.documentElement.classList.remove("direct-course-route");
    document.body.classList.add("is-home-view");
    if (this.dom.appHeader) this.dom.appHeader.hidden = true;
    if (this.dom.homePortalSection) this.dom.homePortalSection.hidden = false;
    if (this.dom.appLayout) this.dom.appLayout.hidden = true;
    if (this.dom.adminDashboardSection) this.dom.adminDashboardSection.hidden = true;
    if (this.dom.activeCourseLabel) this.dom.activeCourseLabel.innerText = "DU CSE 4-1";
    document.title = "Ronaldo is the GOAT";
    this.renderCourseNavbar();
    if (updateHistory && window.location.hash && window.location.hash !== "#home" && window.location.hash !== "#") {
      history.pushState(null, "", window.location.pathname + "#home");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /**
   * Transitions from Home Portal into the Question Feed for the chosen course (Navbar is shown)
   */
  enterCourse(courseCode, updateHistory = true) {
    if (!this.currentUser) {
      this._pendingCourseCode = courseCode;
      this.openLoginPromptModal();
      return;
    }
    this.stopAdminDashboardListeners();
    this.clearWastedEffect();
    this.isHomeActive = false;
    document.documentElement.classList.add("direct-course-route");
    document.body.classList.remove("is-home-view");
    if (this.dom.appHeader) this.dom.appHeader.hidden = false;
    if (this.dom.homePortalSection) this.dom.homePortalSection.hidden = true;
    if (this.dom.appLayout) this.dom.appLayout.hidden = false;
    if (this.dom.adminDashboardSection) this.dom.adminDashboardSection.hidden = true;
    if (updateHistory) {
      const targetHash = `#${courseCode.toLowerCase()}`;
      if (window.location.hash !== targetHash) {
        history.pushState(null, "", window.location.pathname + targetHash);
      }
    }
    const loadPromise = this.loadCourse(courseCode);
    this.trackCourseVisit(courseCode);
    this.triggerWastedEffectIfPassed(courseCode);
    if (updateHistory) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      Promise.resolve(loadPromise).then(() => this.restoreCourseScroll(courseCode));
    }
  }

  initScrollPositionSaver() {
    let saveTimer = null;
    window.addEventListener("scroll", () => {
      if (this.isHomeActive || !this.activeCourse?.code) return;
      if (this.dom.appLayout?.hidden) return;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        if (this.isHomeActive || !this.activeCourse?.code || this.dom.appLayout?.hidden) return;
        try {
          sessionStorage.setItem(`codex_scroll_${this.activeCourse.code}`, JSON.stringify({
            y: Math.round(window.scrollY),
            count: this.renderedCount || 0
          }));
        } catch { }
      }, 120);
    }, { passive: true });
  }

  restoreCourseScroll(courseCode) {
    if (!courseCode || this.isHomeActive || this.dom.appLayout?.hidden) return;
    try {
      const raw = sessionStorage.getItem(`codex_scroll_${courseCode}`);
      if (!raw) return;
      const saved = JSON.parse(raw);
      const targetY = Number(saved?.y || 0);
      const targetCount = Number(saved?.count || 0);
      if (targetCount > this.renderedCount && Array.isArray(this.filteredQuestions)) {
        while (this.renderedCount < targetCount && this.renderedCount < this.filteredQuestions.length) {
          this.renderNextChunk();
        }
      }
      if (targetY > 0) {
        requestAnimationFrame(() => window.scrollTo({ top: targetY, behavior: "instant" }));
        setTimeout(() => {
          if (!this.isHomeActive && this.activeCourse?.code === courseCode) {
            window.scrollTo({ top: targetY, behavior: "instant" });
          }
        }, 160);
      }
    } catch { }
  }

  clearWastedEffect() {
    if (this._wastedTimer) {
      clearTimeout(this._wastedTimer);
      this._wastedTimer = null;
    }
    if (this._wastedBannerTimer) {
      clearTimeout(this._wastedBannerTimer);
      this._wastedBannerTimer = null;
    }
    if (this.dom.appLayout) {
      this.dom.appLayout.classList.remove("is-wasted-course");
    }
    if (this.dom.wastedCourseOverlay) {
      this.dom.wastedCourseOverlay.hidden = true;
      this.dom.wastedCourseOverlay.classList.remove("is-visible");
    }
  }

  triggerWastedEffectIfPassed(courseCode) {
    const course = this.manifest?.courses?.find(c => c.code === courseCode);
    const autoStatus = this.getCourseAutoStatus(courseCode) ?? course?.status;
    if (autoStatus !== "passed") return;

    this._wastedTimer = setTimeout(() => {
      if (this.isHomeActive || this.activeCourse?.code !== courseCode) return;
      if (this.dom.appLayout) {
        this.dom.appLayout.classList.add("is-wasted-course");
      }
    }, 2400);

    this._wastedBannerTimer = setTimeout(() => {
      if (this.isHomeActive || this.activeCourse?.code !== courseCode) return;
      if (this.dom.wastedCourseOverlay) {
        this.dom.wastedCourseOverlay.hidden = false;
        requestAnimationFrame(() => {
          this.dom.wastedCourseOverlay?.classList.add("is-visible");
        });
      }
    }, 3300);
  }

  launchFirstCourse() {
    const firstCode = this.manifest?.courses?.[0]?.code || "CSE-4101";
    this.enterCourse(firstCode);
  }

  handleRoute() {
    const rawHash = (window.location.hash || "").replace("#", "").toLowerCase();
    if (rawHash === "admin" && this.isAdminUser()) {
      this.openAdminDashboard(false);
      return;
    }
    const courseCodes = (this.manifest?.courses || []).map(c => c.code.toLowerCase());
    if (courseCodes.includes(rawHash)) {
      const matched = this.manifest.courses.find(c => c.code.toLowerCase() === rawHash);
      this.enterCourse(matched.code, false);
    } else {
      this.showHomePortal(false);
    }
  }

  async loadCourse(courseCode, customFile = null) {
    const course = (this.manifest?.courses || []).find(c => c.code === courseCode) || {
      code: courseCode,
      name: courseCode,
      file: customFile || `${courseCode.toLowerCase()}.json`,
      years: [2023, 2024],
      topics: []
    };

    this.activeCourse = course;
    if (this.dom.courseSelect) this.dom.courseSelect.value = course.code;
    if (this.dom.activeCourseLabel) this.dom.activeCourseLabel.innerText = "with Abokash";
    document.title = `${course.code} — Ronaldo is the GOAT`;
    this.renderCourseNavbar();

    // Default to recent year (2024) - exactly 2023 and 2024 toggles
    if (!this.filters.year || this.filters.year === "all") {
      this.filters.year = "2024";
    }
    this.filters.searchQuery = "";
    if (this.dom.searchInput) this.dom.searchInput.value = "";
    if (this.dom.clearSearchBtn) this.dom.clearSearchBtn.hidden = true;

    // Reset Search Engine
    this.miniSearch = null;
    this.searchIndexReady = false;
    this.searchIndexPromise = null;

    // Reset Scrollspy Navigation
    this.renderScrollspyNav();

    // Fetch Course Questions
    this.dom.resultsCountLabel.innerText = "Loading course questions...";

    // Performance Instrumentation
    performance.mark("load-course-start");

    try {
      if (window.__CODEX_DATA__?.courses?.[course.code] && !customFile) {
        this.rawQuestions = JSON.parse(JSON.stringify(window.__CODEX_DATA__.courses[course.code]));
      } else {
        const targetFile = customFile || (course.file.startsWith("dev/") ? course.file : `data/${course.file}`);

        performance.mark("fetch-json-start");
        const res = await fetch(targetFile);
        if (!res.ok) throw new Error(`Failed to load ${targetFile}`);
        this.rawQuestions = await res.json();
        performance.mark("fetch-json-end");
        performance.measure("time-fetch-json", "fetch-json-start", "fetch-json-end");
      }

      // Update Scrollspy Navigation
      this.renderScrollspyNav();

      // Symmetrize similar_to links across questions (fast in-memory map)
      performance.mark("relations-start");
      this.buildSymmetricRelations();
      performance.mark("relations-end");
      performance.measure("time-relations", "relations-start", "relations-end");

      // Render First-Paint Items: Both 2024 and 2023 with Left Middle Scrollspy
      performance.mark("first-paint-start");
      this.filteredQuestions = [...this.rawQuestions];
      this.renderQuestionsFeed(this.rawQuestions);
      performance.mark("first-paint-end");
      performance.measure("time-first-paint", "first-paint-start", "first-paint-end");
      performance.measure("time-total-initial-render", "load-course-start", "first-paint-end");

      // Save profiling results
      this.profileMetrics = {
        fetchAndParseJsonMs: performance.getEntriesByName("time-fetch-json")[0]?.duration || 0,
        relationsMs: performance.getEntriesByName("time-relations")[0]?.duration || 0,
        firstPaintMs: performance.getEntriesByName("time-first-paint")[0]?.duration || 0,
        totalInitialRenderMs: performance.getEntriesByName("time-total-initial-render")[0]?.duration || 0,
      };

      // DEFERRED BACKGROUND WORK:
      // 1. Build Topic Navbar in next idle frame
      if (window.requestIdleCallback) {
        requestIdleCallback(() => {
          this.renderTopicNavbar();
        });
      } else {
        setTimeout(() => {
          this.renderTopicNavbar();
        }, 50);
      }

      // 2. Schedule lazy search index generation when user is idle (or on first focus of search input)
      this.scheduleLazySearchIndex();

    } catch (err) {
      console.error(err);
      this.dom.resultsCountLabel.innerText = `Error loading questions for ${course.code}`;
    }
  }

  /**
   * Symmetrizes similar_to relationships: if A points to B, B also shows A
   */
  buildSymmetricRelations() {
    const idMap = new Map();
    const len = this.rawQuestions.length;
    for (let i = 0; i < len; i++) {
      idMap.set(this.rawQuestions[i].id, this.rawQuestions[i]);
    }

    for (let i = 0; i < len; i++) {
      const q = this.rawQuestions[i];
      if (Array.isArray(q.similar_to)) {
        const simLen = q.similar_to.length;
        for (let j = 0; j < simLen; j++) {
          const targetId = q.similar_to[j];
          const target = idMap.get(targetId);
          if (target) {
            if (!Array.isArray(target.similar_to)) target.similar_to = [];
            if (!target.similar_to.includes(q.id)) {
              target.similar_to.push(q.id);
            }
          }
        }
      }
    }
  }

  /**
   * LAZY SEARCH INDEXING (Critical for sub-second mobile render):
   * MiniSearch indexing is deferred until search box is focused or during idle time.
   */
  scheduleLazySearchIndex() {
    const buildIndex = () => {
      if (this.searchIndexReady || this.searchIndexPromise) return;

      this.searchIndexPromise = new Promise((resolve) => {
        performance.mark("search-index-start");
        if (typeof MiniSearch === "undefined") {
          this.searchIndexReady = true;
          return resolve();
        }

        this.miniSearch = new MiniSearch({
          fields: ["question", "topicsText", "solutionText"],
          storeFields: ["id"],
          searchOptions: {
            boost: { topicsText: 3, question: 2, solutionText: 1 },
            prefix: true,
            fuzzy: 0.2
          }
        });

        const documents = this.rawQuestions.map(q => ({
          id: q.id,
          question: q.question,
          topicsText: (q.topics || []).join(" "),
          solutionText: (q.solution?.steps || []).join(" ") + " " + (q.solution?.answer || "")
        }));

        this.miniSearch.addAll(documents);
        this.searchIndexReady = true;
        performance.mark("search-index-end");
        performance.measure("time-search-index", "search-index-start", "search-index-end");
        this.profileMetrics.searchIndexMs = performance.getEntriesByName("time-search-index")[0]?.duration || 0;
        resolve();
      });
    };

    // Trigger on focus of search input if present
    if (this.dom.searchInput) {
      this.dom.searchInput.addEventListener("focus", buildIndex, { once: true });
    }

    // Or trigger after 1.5 seconds when main thread is idle
    if (window.requestIdleCallback) {
      requestIdleCallback(buildIndex, { timeout: 2000 });
    } else {
      setTimeout(buildIndex, 1200);
    }
  }

  /**
   * Topic Repeat Count: Counts DISTINCT QUESTIONS that carry each topic
   * Displays as: "Appeared N times (2023, 2024)"
   */
  renderTopicFrequency() {
    const topicStats = new Map();

    // Initialize all controlled topics
    if (this.activeCourse && this.activeCourse.topics) {
      this.activeCourse.topics.forEach(t => {
        topicStats.set(t, { count: 0, years: new Set() });
      });
    }

    // Count distinct questions
    const qLen = this.rawQuestions.length;
    for (let i = 0; i < qLen; i++) {
      const q = this.rawQuestions[i];
      if (Array.isArray(q.topics)) {
        for (let j = 0; j < q.topics.length; j++) {
          const t = q.topics[j];
          if (!topicStats.has(t)) {
            topicStats.set(t, { count: 0, years: new Set() });
          }
          const stat = topicStats.get(t);
          stat.count += 1;
          if (q.year) stat.years.add(q.year);
        }
      }
    }

    // Sort by frequency descending
    const sorted = Array.from(topicStats.entries())
      .filter(([_, stat]) => stat.count > 0)
      .sort((a, b) => b[1].count - a[1].count);

    if (sorted.length === 0) {
      this.dom.topicFrequencyList.innerHTML = `<p style="font-size:0.8rem; color:var(--text-muted); padding:10px 0;">No topic stats available.</p>`;
      return;
    }

    this.dom.topicFrequencyList.innerHTML = sorted.map(([topic, stat]) => {
      const yearStr = Array.from(stat.years).sort().join(", ");
      return `
        <div class="topic-frequency-card" role="button" tabindex="0" onclick="app.filterByTopic('${topic.replace(/'/g, "\\'")}')">
          <div class="topic-name-wrap">
            <strong>${topic}</strong>
            <span class="topic-years-label">Appeared ${stat.count} times (${yearStr})</span>
          </div>
          <span class="topic-freq-badge">${stat.count}</span>
        </div>
      `;
    }).join("");
  }

  /**
   * Topic-Wise Horizontal Navbar Renderer
   * Shows every topic for the course with distinct question count badge
   */
  renderTopicNavbar() {
    if (!this.dom.topicNavbarStrip) return;

    const topicStats = new Map();
    (this.activeCourse?.topics || []).forEach(t => {
      topicStats.set(t, 0);
    });

    this.rawQuestions.forEach(q => {
      (q.topics || []).forEach(t => {
        topicStats.set(t, (topicStats.get(t) || 0) + 1);
      });
    });

    let html = `
      <button type="button" class="topic-nav-btn ${this.filters.topic === 'all' ? 'active' : ''}" 
              onclick="app.selectNavbarTopic('all')">
        <span>All Topics</span>
        <span class="topic-nav-badge">${this.rawQuestions.length}</span>
      </button>
    `;

    Array.from(topicStats.entries())
      .filter(([_, count]) => count > 0)
      .forEach(([topic, count]) => {
        const isActive = this.filters.topic === topic;
        html += `
          <button type="button" class="topic-nav-btn ${isActive ? 'active' : ''}" 
                  data-topic="${topic}"
                  onclick="app.selectNavbarTopic('${topic.replace(/'/g, "\\'")}')">
            <span>${topic}</span>
            <span class="topic-nav-badge">${count}</span>
          </button>
        `;
      });

    this.dom.topicNavbarStrip.innerHTML = html;
  }

  selectNavbarTopic(topic) {
    this.filters.topic = topic;
    if (this.dom.topicSelect) this.dom.topicSelect.value = topic;
    this.renderTopicNavbar();

    if (this.viewMode === "topic" && topic !== "all") {
      this.applyFilters();
      const slug = topic.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const targetSec = document.getElementById(`topic-sec-${slug}`);
      if (targetSec) {
        targetSec.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else {
      this.applyFilters();
    }
  }

  setViewMode(mode) {
    if (this.viewMode === mode) return;
    this.viewMode = mode;
    this.dom.viewModeListBtn.classList.toggle("active", mode === "list");
    this.dom.viewModeTopicBtn.classList.toggle("active", mode === "topic");
    this.applyFilters();
  }

  filterByTopic(topic) {
    this.filters.topic = topic;
    this.dom.topicSelect.value = topic;
    this.applyFilters();
  }

  /**
   * Left Rail Scrollspy Navigation Renderer (Middle of Screen)
   * Order: 2023 Final, 2024 Final, Term Test (with MEC, FEC, NITER, ShEC, SIMT)
   */
  renderScrollspyNav() {
    if (!this.dom.yearScrollspyNav) return;

    // 1. Final Exam Years (Chronological: 2023 first, then 2024)
    const years = [2023, 2024];
    const navHtml = years.map((yr, idx) => {
      const yrQuestions = this.rawQuestions.filter(q => q.year == yr && q.exam !== 'term' && !String(q.qno || '').toUpperCase().includes('TERM'));
      const isActive = idx === 0;

      const qNodes = yrQuestions.map(q => {
        const shortQ = q.qno.replace(/Question\s*/i, "Q");
        return `<button type="button" class="scrollspy-thread-node scrollspy-q-dot" data-qid="${q.id}" onclick="event.stopPropagation(); app.scrollToQuestion('${q.id}')" title="${q.qno}">${shortQ}</button>`;
      }).join("");

      return `
        <div class="scrollspy-item ${isActive ? 'active' : ''}" data-year="${yr}" onclick="app.scrollToYear('${yr}')">
          <div class="scrollspy-link">
            <span class="scrollspy-indicator-line"></span>
            <span class="scrollspy-label">${yr} FINAL</span>
          </div>
          <div class="scrollspy-thread" aria-label="${yr} Final Questions">
            ${qNodes}
          </div>
        </div>
      `;
    }).join("");

    // 2. Term Test Section (Sub-options: MEC, FEC, NITER, ShEC, SIMT)
    const colleges = ["MEC", "FEC", "NITER", "ShEC", "SIMT"];
    const collegeNodes = colleges.map(col => {
      const isColActive = this.activeTermCollege === col;

      const colTermTests = isColActive
        ? this.rawQuestions.filter(q => q.exam === 'term' && (q.college === col || (!q.college && col === 'MEC')))
        : [];

      const subNodesHtml = colTermTests.map(tt => {
        const num = String(tt.term_no || 1).padStart(2, "0");
        return `<button type="button" class="scrollspy-thread-node scrollspy-sub-tt-node scrollspy-q-dot" data-qid="${tt.id}" onclick="event.stopPropagation(); app.scrollToQuestion('${tt.id}')" title="${tt.qno}">Term Test ${num}</button>`;
      }).join("");

      return `
        <div class="college-node-group">
          <button type="button" class="scrollspy-thread-node college-thread-node college-dot ${isColActive ? 'active-college' : ''}" data-college="${col}" onclick="event.stopPropagation(); app.selectTermTestCollege('${col}')">${col}</button>
          ${subNodesHtml ? `<div class="college-subthread">${subNodesHtml}</div>` : ''}
        </div>
      `;
    }).join("");

    const termTestHtml = `
      <div class="scrollspy-item" data-year="term-test" onclick="app.scrollToSection('term-test')">
        <div class="scrollspy-link">
          <span class="scrollspy-indicator-line"></span>
          <span class="scrollspy-label">TERM TEST</span>
        </div>
        <div class="scrollspy-thread" aria-label="Term Test Engineering Colleges">
          ${collegeNodes}
        </div>
      </div>
    `;

    this.dom.yearScrollspyNav.innerHTML = navHtml + termTestHtml;

    // Mobile scrollspy bar (<900px)
    if (this.dom.mobileScrollspyBar) {
      const mobileHtml = years.map((yr, idx) => {
        const isActive = idx === 0;
        return `
          <button type="button" class="mobile-scrollspy-item ${isActive ? 'active' : ''}" data-year="${yr}" onclick="app.scrollToYear('${yr}')">
            <span class="scrollspy-indicator-line"></span>
            <span class="scrollspy-label">${yr} FINAL</span>
          </button>
        `;
      }).join("");

      const mobileTermHtml = `
        <button type="button" class="mobile-scrollspy-item" data-year="term-test" onclick="app.scrollToSection('term-test')">
          <span class="scrollspy-indicator-line"></span>
          <span class="scrollspy-label">TERM TEST</span>
        </button>
      `;

      this.dom.mobileScrollspyBar.innerHTML = mobileHtml + mobileTermHtml;
    }
  }

  /**
   * Renders All Question Sets grouped by 2023, 2024, and Term Test in the main feed
   */
  renderQuestionsFeed(questions) {
    const container = this.dom.questionsContainer;
    if (!container) return;
    container.innerHTML = "";
    if (this.dom.scrollSentinel) {
      this.dom.scrollSentinel.style.display = "none";
    }

    const list = Array.isArray(questions) ? questions : this.rawQuestions;
    this.renderedCount = list.length;
    const years = [2023, 2024]; // 2023 first, then 2024
    let totalRendered = 0;

    years.forEach(yr => {
      const yrQuestions = list.filter(q => q.year == yr && q.exam !== 'term' && !String(q.qno || '').toUpperCase().includes('TERM'));
      if (yrQuestions.length === 0) return;

      const section = document.createElement("section");
      section.className = "year-section-wrapper";
      section.id = `year-section-${yr}`;
      section.dataset.year = yr;

      section.innerHTML = `
        <div class="year-section-divider reveal-on-scroll">
          <span class="year-badge-lg">${yr} FINAL EXAMINATION</span>
          <span class="year-section-sub">${yrQuestions.length} Question Sets • Answer any 5</span>
        </div>
        <div class="year-cards-list" id="cards-list-${yr}"></div>
      `;

      const cardsContainer = section.querySelector(`#cards-list-${yr}`);
      yrQuestions.forEach(q => {
        const card = this.createQuestionCard(q);
        cardsContainer.appendChild(card);
        totalRendered++;
      });

      container.appendChild(section);
    });

    // 3. Append Term Test Section
    const termSection = document.createElement("section");
    termSection.className = "year-section-wrapper term-test-section";
    termSection.id = "year-section-term-test";
    termSection.dataset.year = "term-test";

    const currentCollege = this.activeTermCollege || "MEC";

    termSection.innerHTML = `
      <div class="year-section-divider">
        <span class="year-badge-lg">TERM TEST &amp; MIDTERM PAPERS</span>
        <span class="year-section-sub">Affiliated Engineering Colleges</span>
      </div>
      <div class="term-test-college-pills-bar">
        <button type="button" class="term-college-pill ${currentCollege === 'MEC' ? 'active' : ''}" onclick="app.selectTermTestCollege('MEC')">MEC</button>
        <button type="button" class="term-college-pill ${currentCollege === 'FEC' ? 'active' : ''}" onclick="app.selectTermTestCollege('FEC')">FEC</button>
        <button type="button" class="term-college-pill ${currentCollege === 'NITER' ? 'active' : ''}" onclick="app.selectTermTestCollege('NITER')">NITER</button>
        <button type="button" class="term-college-pill ${currentCollege === 'ShEC' ? 'active' : ''}" onclick="app.selectTermTestCollege('ShEC')">ShEC</button>
        <button type="button" class="term-college-pill ${currentCollege === 'SIMT' ? 'active' : ''}" onclick="app.selectTermTestCollege('SIMT')">SIMT</button>
      </div>
      <div id="termTestCardsContainer" class="term-test-cards-wrapper"></div>
    `;

    container.appendChild(termSection);
    this.renderTermTestCards(currentCollege);

    if (this.dom.emptyState) {
      this.dom.emptyState.hidden = totalRendered > 0;
    }

    if (this.dom.resultsCountLabel) {
      this.dom.resultsCountLabel.innerHTML = "";
    }

    // Render KaTeX and Diagrams
    container.querySelectorAll(".question-set-card").forEach(card => {
      if (card.innerHTML.includes("$") || card.innerHTML.includes("\\(") || card.innerHTML.includes("\\[")) {
        this.renderMathOnContainer(card);
      }
      if (card.querySelector(".mermaid-raw-source")) {
        this.renderDiagramsOnContainer(card);
      }
    });

    // Update Scrollspy
    this.renderScrollspyNav();
    this.initScrollspy();
    this.initScrollReveal();
  }

  /**
   * Initializes IntersectionObserver for bidirectional Scrollspy
   */
  initScrollspy() {
    if (this.scrollspyObserver) {
      this.scrollspyObserver.disconnect();
    }
    if (this.qCardObserver) {
      this.qCardObserver.disconnect();
    }
    if (this.termCollegeObserver) {
      this.termCollegeObserver.disconnect();
      this.termCollegeObserver = null;
    }

    const sections = document.querySelectorAll(".year-section-wrapper");
    if (sections.length === 0) return;

    this.scrollspyObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const yr = entry.target.dataset.year;
          this.setActiveScrollspyYear(yr);
        }
      });
    }, {
      rootMargin: "-10% 0px -75% 0px",
      threshold: 0
    });

    sections.forEach(sec => this.scrollspyObserver.observe(sec));

    if (!this._termCollegeScrollBound) {
      this._termCollegeScrollBound = true;
      let collegeRaf = false;
      window.addEventListener("scroll", () => {
        if (collegeRaf) return;
        collegeRaf = true;
        requestAnimationFrame(() => {
          collegeRaf = false;
          if (this._collegeScrollLockUntil && Date.now() < this._collegeScrollLockUntil) return;
          const termSec = document.getElementById("year-section-term-test");
          if (!termSec) return;
          const secRect = termSec.getBoundingClientRect();
          if (secRect.bottom < 100 || secRect.top > window.innerHeight * 0.55) return;

          const groups = document.querySelectorAll(".term-college-group");
          if (!groups.length) return;
          const triggerY = Math.min(260, window.innerHeight * 0.35);
          let matched = null;
          groups.forEach((g) => {
            const r = g.getBoundingClientRect();
            if (r.top <= triggerY && r.bottom >= 90) {
              matched = g.dataset.college;
            }
          });
          if (matched && matched !== this.activeTermCollege) {
            this.setActiveTermCollegeUI(matched);
          }
        });
      }, { passive: true });
    }

    // Question card observer: Focuses strictly on the card occupying the primary reading zone (12%-65% from top)
    const cards = document.querySelectorAll(".question-set-card");
    this.qCardObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const qId = entry.target.dataset.id;
          document.querySelectorAll(".scrollspy-q-dot").forEach(dot => {
            dot.classList.toggle("active-q", dot.dataset.qid === qId);
          });
        }
      });
    }, {
      rootMargin: "-12% 0px -65% 0px",
      threshold: 0
    });

    cards.forEach(c => this.qCardObserver.observe(c));
  }

  /**
   * Initializes Instant Card Display (Zero-Lag, No Sluggish Fade-in)
   */
  initScrollReveal() {
    if (this.scrollRevealObserver) {
      this.scrollRevealObserver.disconnect();
    }
    document.querySelectorAll(".reveal-on-scroll").forEach(el => el.classList.add("is-revealed"));
  }

  setActiveScrollspyYear(year) {
    document.querySelectorAll(".scrollspy-item").forEach(item => {
      const isActive = item.dataset.year == year;
      item.classList.toggle("active", isActive);
    });

    document.querySelectorAll(".mobile-scrollspy-item").forEach(item => {
      const isActive = item.dataset.year == year;
      item.classList.toggle("active", isActive);
    });
  }

  setActiveTermCollegeUI(college) {
    this.activeTermCollege = college;
    this.renderScrollspyNav();
    this.setActiveScrollspyYear("term-test");
    document.querySelectorAll(".term-college-pill").forEach(pill => {
      pill.classList.toggle("active", pill.innerText.trim() === college);
    });
  }

  renderTermTestCards() {
    const container = document.getElementById("termTestCardsContainer");
    if (!container) return;
    container.innerHTML = "";

    const list = this.rawQuestions || [];
    const courseTitle = this.activeCourse ? `${this.activeCourse.code}: ${this.activeCourse.name}` : "Core Course";
    const colleges = ["MEC", "FEC", "NITER", "ShEC", "SIMT"];

    colleges.forEach((college) => {
      const groupEl = document.createElement("div");
      groupEl.className = "term-college-group";
      groupEl.id = `term-college-${college}`;
      groupEl.dataset.college = college;

      const termQuestions = list.filter(q => q.exam === "term" && (q.college === college || (!q.college && college === "MEC")));
      const headerEl = document.createElement("div");
      headerEl.className = "term-college-group-header";
      headerEl.innerHTML = `
        <span class="term-college-group-badge">${college}</span>
        <span class="term-college-group-meta">${termQuestions.length > 0 ? `${termQuestions.length} Question Set${termQuestions.length > 1 ? "s" : ""}` : "Placeholder"}</span>
      `;
      groupEl.appendChild(headerEl);

      if (termQuestions.length > 0) {
        const listEl = document.createElement("div");
        listEl.className = "year-cards-list term-cards-list";
        termQuestions.forEach(q => {
          const card = this.createQuestionCard(q);
          listEl.appendChild(card);
        });
        groupEl.appendChild(listEl);

        listEl.querySelectorAll(".question-set-card").forEach(card => {
          if (card.innerHTML.includes("$") || card.innerHTML.includes("\\(") || card.innerHTML.includes("\\[")) {
            this.renderMathOnContainer(card);
          }
          if (card.querySelector(".mermaid-raw-source")) {
            this.renderDiagramsOnContainer(card);
          }
        });

        if (this.qCardObserver) {
          listEl.querySelectorAll(".question-set-card").forEach(card => {
            this.qCardObserver.observe(card);
          });
        }
      } else {
        const emptyWrap = document.createElement("div");
        emptyWrap.innerHTML = `
          <div class="term-test-placeholder-card reveal-on-scroll">
            <div style="width:44px; height:44px; border-radius:12px; background:rgba(16,69,53,0.08); display:flex; align-items:center; justify-content:center; margin:0 auto 10px auto; color:#104535;" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
                <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
                <path d="M9 12h6"/>
                <path d="M9 16h6"/>
              </svg>
            </div>
            <h3 style="margin:0 0 6px 0; font-size:var(--text-base); color:var(--text-primary); font-weight:800;">
              ${college} Term Test Examination
            </h3>
            <p style="margin:0; font-size:var(--text-sm); color:var(--text-muted); line-height:1.5; max-width:580px; margin-left:auto; margin-right:auto;">
              Term Test questions for <strong>${courseTitle}</strong> for <em>${college}</em> will be added here.
            </p>
          </div>
        `;
        groupEl.appendChild(emptyWrap.firstElementChild);
      }

      container.appendChild(groupEl);
    });

    this.initScrollReveal();
  }

  selectTermTestCollege(college) {
    this._collegeScrollLockUntil = Date.now() + 750;
    this.setActiveTermCollegeUI(college);

    const targetEl = document.getElementById(`term-college-${college}`);
    if (targetEl) {
      const yOffset = -85;
      const y = targetEl.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    } else {
      this.scrollToSection("term-test");
    }
  }

  scrollToSection(sectionId) {
    const sec = document.getElementById(`year-section-${sectionId}`);
    if (sec) {
      const yOffset = -85;
      const y = sec.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
      this.setActiveScrollspyYear(sectionId);
    }
  }

  scrollToYear(year) {
    this.scrollToSection(year);
  }

  scrollToQuestion(qId) {
    const card = document.getElementById(`card-${qId}`);
    if (card) {
      const yOffset = -90;
      const y = card.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
      card.classList.add("highlight-target");
      setTimeout(() => card.classList.remove("highlight-target"), 2500);
    }
  }

  async applyFilters() {
    let result = [...this.rawQuestions];
    const q = this.filters.searchQuery.trim();

    if (q) {
      if (!this.searchIndexReady && this.searchIndexPromise) {
        await this.searchIndexPromise;
      }

      if (this.miniSearch && this.searchIndexReady) {
        const searchResults = this.miniSearch.search(q);
        const matchingIds = new Set(searchResults.map(r => r.id));
        result = result.filter(item => matchingIds.has(item.id));
      } else {
        const lower = q.toLowerCase();
        result = result.filter(item =>
          item.question.toLowerCase().includes(lower) ||
          item.qno.toLowerCase().includes(lower) ||
          (item.subparts || []).some(sub => sub.question.toLowerCase().includes(lower))
        );
      }
    }

    this.filteredQuestions = result;
    this.renderQuestionsFeed(result);
  }

  /**
   * Topic-Grouped View Renderer
   * Organizes all questions under clear, distinct topic section headers
   */
  renderGroupedByTopic() {
    this.dom.scrollSentinel.style.display = "none";
    const container = this.dom.questionsContainer;
    container.innerHTML = "";

    if (this.filteredQuestions.length === 0) return;

    // Build map of Topic -> Questions
    const groups = new Map();
    this.filteredQuestions.forEach(q => {
      const primaryTopic = q.topics?.[0] || "General";
      if (!groups.has(primaryTopic)) groups.set(primaryTopic, []);
      groups.get(primaryTopic).push(q);
    });

    const createdCards = [];

    groups.forEach((qList, topic) => {
      const slug = topic.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const yearsSet = new Set(qList.map(q => q.year).filter(Boolean));
      const yearStr = Array.from(yearsSet).sort().join(", ");

      const section = document.createElement("section");
      section.className = "topic-group-section";
      section.id = `topic-sec-${slug}`;

      section.innerHTML = `
        <div class="topic-group-header">
          <h3 class="topic-group-title">${topic}</h3>
          <span class="topic-group-meta">Appeared ${qList.length} time${qList.length === 1 ? '' : 's'} (${yearStr})</span>
        </div>
        <div class="topic-group-cards" style="display:flex; flex-direction:column; gap:16px;"></div>
      `;

      const cardsContainer = section.querySelector(".topic-group-cards");
      qList.forEach(q => {
        const card = this.createQuestionCard(q);
        cardsContainer.appendChild(card);
        createdCards.push(card);
      });

      container.appendChild(section);
    });

    // Render KaTeX strictly on cards containing formulas
    createdCards.forEach(card => {
      if (card.innerHTML.includes("$") || card.innerHTML.includes("\\(") || card.innerHTML.includes("\\[")) {
        this.renderMathOnContainer(card);
      }
    });
  }

  /**
   * Chunked Infinite Scroll: Disabled in structured Year-Section view
   */
  renderNextChunk() {
    // All questions are rendered directly inside structured Year sections (2023, 2024, Term Test)
    if (this.dom.scrollSentinel) {
      this.dom.scrollSentinel.style.display = "none";
    }
    return;
  }

  /**
   * Renders KaTeX math strictly where formulas exist
   */
  renderMathOnContainer(element) {
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(element, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\[", right: "\\]", display: true },
            { left: "\\(", right: "\\)", display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        console.warn("KaTeX error", e);
      }
    }
  }

  /**
   * Initializes Mermaid with custom Forest Green theme matching site aesthetics
   */
  initMermaid() {
    if (!window.mermaid) return;
    try {
      window.mermaid.initialize({
        startOnLoad: false,
        theme: "base",
        themeVariables: {
          darkMode: false,
          background: "#FFFFFF",
          primaryColor: "#F4F8F5",
          primaryTextColor: "#104535",
          primaryBorderColor: "#104535",
          lineColor: "#104535",
          secondaryColor: "#FEF3C7",
          tertiaryColor: "#DCFCE7",
          fontSize: "14px",
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          edgeLabelBackground: "#FFFFFF"
        },
        flowchart: {
          curve: "basis",
          htmlLabels: true
        },
        securityLevel: "loose"
      });
    } catch (e) {
      console.warn("Mermaid init error:", e);
    }
  }

  /**
   * Enhances Mermaid code with high-contrast Forest Green node and edge color styling
   */
  enhanceMermaidCode(rawCode) {
    let code = rawCode.trim();
    if ((code.startsWith("graph TD") || code.startsWith("graph LR") || code.startsWith("flowchart TD")) && !code.includes("classDef")) {
      const styleDef = `
    classDef default fill:#F4F8F5,stroke:#104535,stroke-width:2px,color:#104535,font-weight:bold;
    classDef goal fill:#DCFCE7,stroke:#104535,stroke-width:2.5px,color:#064E3B,font-weight:bold;
    classDef start fill:#FEF3C7,stroke:#104535,stroke-width:2.5px,color:#78350F,font-weight:bold;
    classDef minNode fill:#FEF9C3,stroke:#A16207,stroke-width:2px,color:#713F12;
    classDef maxNode fill:#ECFDF5,stroke:#104535,stroke-width:2px,color:#064E3B;
    classDef leafNode fill:#FFFFFF,stroke:#104535,stroke-width:1.5px,color:#104535,font-weight:bold;
`;

      code += "\n" + styleDef;

      // Identify goal nodes
      const goalMatches = code.match(/([a-zA-Z0-9_]+)\(\([^)]*(?:Goal|Bucharest)[^)]*\)\)/gi);
      if (goalMatches) {
        goalMatches.forEach(m => {
          const id = m.split("(")[0].trim();
          code += `\n    class ${id} goal;`;
        });
      }

      // Identify start nodes (S, Root, Arad)
      if (code.includes("S((")) code += `\n    class S start;`;
      if (code.includes("Root((")) code += `\n    class Root start;`;
      if (code.includes("Arad ---")) code += `\n    class Arad start;`;

      // Identify Alpha-beta Min / Max nodes
      const minMatches = code.match(/([a-zA-Z0-9_]+)\(\([^)]*Min:[^)]*\)\)/gi);
      if (minMatches) {
        minMatches.forEach(m => {
          const id = m.split("(")[0].trim();
          code += `\n    class ${id} minNode;`;
        });
      }
      const maxMatches = code.match(/([a-zA-Z0-9_]+)\(\([^)]*Max:[^)]*\)\)/gi);
      if (maxMatches) {
        maxMatches.forEach(m => {
          const id = m.split("(")[0].trim();
          code += `\n    class ${id} maxNode;`;
        });
      }
      const leafMatches = code.match(/([a-zA-Z0-9_]+)\[[0-9]+\]/gi);
      if (leafMatches) {
        leafMatches.forEach(m => {
          const id = m.split("[")[0].trim();
          code += `\n    class ${id} leafNode;`;
        });
      }
    }
    return code;
  }

  /**
   * Renders dynamic Mermaid vector diagrams in target containers
   */
  async renderDiagramsOnContainer(container) {
    if (!container) return;
    const sources = container.querySelectorAll(".mermaid-raw-source");
    if (sources.length === 0) return;

    if (!window.mermaid) {
      for (let i = 0; i < 25; i++) {
        await new Promise(r => setTimeout(r, 100));
        if (window.mermaid) break;
      }
    }

    if (!window.mermaid) {
      sources.forEach(src => {
        const target = document.getElementById(src.dataset.targetId);
        if (target) {
          target.innerHTML = `<pre class="code-block-wrapper"><code>${src.value}</code></pre>`;
        }
      });
      return;
    }

    this.initMermaid();

    for (const src of sources) {
      const targetId = src.dataset.targetId;
      const targetEl = document.getElementById(targetId);
      if (!targetEl) continue;

      try {
        const rawCode = src.value.trim();
        const enhancedCode = this.enhanceMermaidCode(rawCode);
        const uniqueId = `mermaid-svg-${Math.random().toString(36).substr(2, 9)}`;
        const { svg } = await window.mermaid.render(uniqueId, enhancedCode);
        targetEl.innerHTML = svg;
      } catch (err) {
        console.warn("Mermaid diagram render error:", err);
        targetEl.innerHTML = `<pre class="code-block-wrapper"><code>${src.value}</code></pre>`;
      }
    }
  }

  getPracticeNotes(qId) {
    try {
      return localStorage.getItem(`du_practice_${qId}`) || "";
    } catch {
      return "";
    }
  }

  savePracticeNotes(qId, text) {
    try {
      localStorage.setItem(`du_practice_${qId}`, text);
    } catch (e) {
      console.warn("Storage quota exceeded", e);
    }
  }

  /**
   * Safe Markdown Formatter for Questions, Math, Tables, and Code
   */
  formatMarkdownText(text) {
    if (!text) return "";

    // Normalize Windows CRLF
    let out = text.replace(/\r\n/g, "\n");

    // Clean redundant '(Mermaid)' text from titles
    out = out.replace(/\s*\(Mermaid\)/gi, "");

    // 1. Extract Mermaid diagrams FIRST so diagram syntax is preserved
    const mermaidPlaceholders = [];
    out = out.replace(/```mermaid\n([\s\S]*?)```/gi, (match, code) => {
      const idx = mermaidPlaceholders.length;
      mermaidPlaceholders.push(code.trim());
      return `@@MERMAID_DIAGRAM_${idx}@@`;
    });

    // 2. Extract SVG and custom diagram HTML blocks so they are not entity-escaped
    const svgPlaceholders = [];
    out = out.replace(/<div class="svg-diagram-wrapper"[\s\S]*?<\/div>|<svg[\s\S]*?<\/svg>/gi, (match) => {
      const idx = svgPlaceholders.length;
      svgPlaceholders.push(match);
      return `@@SVG_PLACEHOLDER_${idx}@@`;
    });

    // 3. Extract Math blocks so internal '&', '\\' and newlines are not corrupted by HTML escaping or <br>
    const mathPlaceholders = [];
    // Display math ($$...$$ or \[...\])
    out = out.replace(/\$\$([\s\S]*?)\$\$|\\\[([\s\S]*?)\\\]/g, (match) => {
      const idx = mathPlaceholders.length;
      mathPlaceholders.push(match);
      return `@@MATH_PLACEHOLDER_${idx}@@`;
    });
    // Inline math ($...$ or \(...\))
    out = out.replace(/(?<!\\)\$([^\$\n]+?)(?<!\\)\$|\\\(([^\)]+?)\\\)/g, (match) => {
      const idx = mathPlaceholders.length;
      mathPlaceholders.push(match);
      return `@@MATH_PLACEHOLDER_${idx}@@`;
    });

    // 4. Escape raw HTML characters on remaining prose
    out = out
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // Preserve code blocks ```lang ... ```
    out = out.replace(/```([a-z0-9_-]*)\n([\s\S]*?)```/gi, (match, lang, code) => {
      return `<pre class="code-block-wrapper"><code class="language-${lang}">${code.trim()}</code></pre>`;
    });

    // Render markdown tables
    out = out.replace(/((?:\|[^\n]+\|\n?)+)/g, (match) => {
      const rows = match.trim().split("\n");
      if (rows.length < 2) return match;
      let html = '<div class="table-scroll-wrapper"><table class="data-table">';
      let tbodyOpen = false;
      rows.forEach((row, idx) => {
        if (row.includes("---")) return; // skip separator row
        const cells = row.split("|").filter((c, i, arr) => i > 0 && i < arr.length - 1);
        if (idx === 0) {
          html += "<thead><tr>" + cells.map(c => `<th>${c.trim()}</th>`).join("") + "</tr></thead><tbody>";
          tbodyOpen = true;
        } else {
          html += "<tr>" + cells.map(c => `<td>${c.trim()}</td>`).join("") + "</tr>";
        }
      });
      if (tbodyOpen) {
        html += "</tbody>";
      }
      html += "</table></div>";
      return html;
    });

    // Strip standalone markdown horizontal rules ---
    out = out.replace(/^\s*---\s*$/gm, '');

    // Subpart paragraph breaks and line breaks on prose
    out = out.replace(/\n\n+/g, '<div class="set-subpart-gap"></div>');
    out = out.replace(/\n(?!\s*<)/g, '<br>');

    // Bold text **word**
    out = out.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Horizontally align adjacent Initial State and Final State tables (e.g. 8-puzzle problems)
    const puzzlePattern = /(?:<strong>\s*Initial State:?\s*<\/strong>|Initial State:?)\s*(?:<br>|\s)*<div class="table-scroll-wrapper"><table class="data-table">([\s\S]*?)<\/table><\/div>\s*(?:<div class="set-subpart-gap"><\/div>|<br>|\s)*(?:<strong>\s*Final State:?\s*<\/strong>|Final State:?)\s*(?:<br>|\s)*<div class="table-scroll-wrapper"><table class="data-table">([\s\S]*?)<\/table><\/div>/gi;
    out = out.replace(puzzlePattern, (match, table1, table2) => {
      return `
        <div class="puzzle-states-horizontal">
          <div class="puzzle-state-col">
            <span class="puzzle-state-title">Initial State:</span>
            <div class="table-scroll-wrapper"><table class="data-table">${table1}</table></div>
          </div>
          <div class="puzzle-state-arrow">&rarr;</div>
          <div class="puzzle-state-col">
            <span class="puzzle-state-title">Final State:</span>
            <div class="table-scroll-wrapper"><table class="data-table">${table2}</table></div>
          </div>
        </div>
      `;
    });

    // 5. Restore Math placeholders
    mathPlaceholders.forEach((math, idx) => {
      out = out.replace(`@@MATH_PLACEHOLDER_${idx}@@`, math);
    });

    // 6. Restore SVG / Diagram HTML placeholders
    svgPlaceholders.forEach((svg, idx) => {
      out = out.replace(`@@SVG_PLACEHOLDER_${idx}@@`, svg);
    });

    // 7. Restore Mermaid diagrams at the VERY END so newlines remain pure \n
    mermaidPlaceholders.forEach((code, idx) => {
      const diagId = `diagram-target-${Math.random().toString(36).substr(2, 9)}`;
      const replacement = `
        <div class="diagram-wrapper">
          <div class="diagram-header-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
            <span>Question Paper Diagram (Visual Graph)</span>
          </div>
          <div class="diagram-render-target" id="${diagId}">
            <span class="diagram-loading-indicator">Rendering visual diagram...</span>
          </div>
          <textarea class="mermaid-raw-source" data-target-id="${diagId}" style="display:none;">${code}</textarea>
        </div>
      `;
      out = out.replace(`@@MERMAID_DIAGRAM_${idx}@@`, replacement);
    });

    return out;
  }

  /**
   * Constructs DOM Node for Unified Question Set Card
   * Shows all sub-parts (a, b, c, d) and diagrams together,
   * followed by solutions with question titles above each solution.
   */
  createQuestionCard(q) {
    const card = document.createElement("article");
    card.className = "question-card question-set-card reveal-on-scroll";
    card.id = `card-${q.id}`;
    card.dataset.id = q.id;

    const isUnverified = q.verified === false;

    // Subpart solutions: Each solution has its Question title above it
    let subpartsSolutionsHtml = "";
    if (Array.isArray(q.subparts) && q.subparts.length > 0) {
      subpartsSolutionsHtml = q.subparts.map(sub => {
        const subSteps = (sub.solution?.steps || [])
          .map(s => `<div class="subpart-step-item">${this.formatMarkdownText(s)}</div>`)
          .join("");

        return `
          <div class="subpart-solution-block">
            <div class="subpart-solution-header">
              <span class="subpart-badge">${sub.qno}</span>
              <span class="subpart-marks">(${sub.marks} Marks)</span>
            </div>
            <div class="subpart-q-prompt">
              <span class="q-prefix">Question ${sub.qno}:</span>
              <div class="q-prompt-text">${this.formatMarkdownText(sub.question)}</div>
            </div>
            <div class="subpart-derivation">
              <strong class="solution-heading">Solution:</strong>
              <div class="subpart-steps-content">${subSteps}</div>
              ${sub.solution?.answer ? `<div class="solution-answer-box"><strong>Final Result:</strong> ${this.formatMarkdownText(sub.solution.answer)}</div>` : ""}
            </div>
          </div>
        `;
      }).join(`
        <div class="subpart-scribble-divider" aria-hidden="true">
          <svg class="scribble-svg" viewBox="0 0 260 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path class="scribble-base-path" d="M3 8C28 2.5 52 13 78 7.5C104 2 128 12.5 154 7C180 1.5 204 12 230 6.5C242 4 252 6 257 8" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
            <path class="scribble-shimmer-tail" d="M3 8C28 2.5 52 13 78 7.5C104 2 128 12.5 154 7C180 1.5 204 12 230 6.5C242 4 252 6 257 8" stroke="#22C55E" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
            <path class="scribble-shimmer-head" d="M3 8C28 2.5 52 13 78 7.5C104 2 128 12.5 154 7C180 1.5 204 12 230 6.5C242 4 252 6 257 8" stroke="#c8d94d" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
          </svg>
        </div>
      `);
    } else {
      const stepsHtml = (q.solution?.steps || [])
        .map(s => `<div class="subpart-step-item">${this.formatMarkdownText(s)}</div>`)
        .join("");
      subpartsSolutionsHtml = `
        <div class="subpart-steps-content">${stepsHtml}</div>
        ${q.solution?.answer ? `<div class="solution-answer-box"><strong>Final Result:</strong> ${this.formatMarkdownText(q.solution.answer)}</div>` : ""}
      `;
    }

    const endMarkerHtml = `
      <div class="solution-set-end-tag" aria-hidden="true">
        <span class="end-tag-line"></span>
        <span class="end-tag-badge">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span>End of Solution</span>
        </span>
        <span class="end-tag-line"></span>
      </div>
      <div class="solution-bottom-actions">
        <button type="button" class="solution-toggle-btn solution-bottom-hide-btn" onclick="app.toggleSolution('${q.id}', true)">
          <svg class="toggle-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
          <span>Hide Solution</span>
        </button>
      </div>
    `;

    const hasValidSolution = (Array.isArray(q.subparts) && q.subparts.some(s => s.solution?.steps?.length > 0)) ||
      (q.solution?.steps?.length > 0);

    const cookingHtml = `
          <div class="solution-chat-bubble-container">
            <div class="chat-avatar-wrapper">
              <img src="assets/avatar_clean.webp" alt="Abokash" class="chat-sender-avatar" width="38" height="38" decoding="async">
              <span class="chat-online-badge" title="Active now"></span>
            </div>
            <div class="chat-speech-bubble">
              <div class="chat-bubble-header">
                <span class="chat-sender-name">Abokash</span>
                <span class="chat-author-pill">Author</span>
              </div>
              <div class="chat-bubble-content">
                <p class="chat-msg-title">Solution still cooking...</p>
                <p class="chat-msg-text">In a desperate rush? Go spam Abokash's inbox.</p>
              </div>
              <div class="chat-bubble-footer">
                <a href="https://www.facebook.com/abokash89/" target="_blank" rel="noopener noreferrer" class="bother-abokash-btn" title="Send a message to Abokash on Facebook (Opens in new tab)">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  </svg>
                  <span>Bother Abokash</span>
                </a>
              </div>
            </div>
          </div>
      `;

    this._questionObjCache[q.id] = q;
    this._cookingHtmlCache[q.id] = cookingHtml;
    this._solutionHtmlCache[q.id] = hasValidSolution
      ? `<div class="subparts-solutions-wrapper">${subpartsSolutionsHtml}${endMarkerHtml}</div>`
      : "";
    const initialDrawerHtml = this.hasSolutionAccess()
      ? this.getResolvedSolutionHtml(q.id)
      : this.getLockedSolutionHtml(q.id);

    card.innerHTML = `
      <div class="card-header-row">
        <div class="card-title-group">
          <span class="q-label">${q.qno}</span>
        </div>
        <button type="button" class="split-view-btn" onclick="app.openSplitStudyModal('${q.id}')" title="Open side-by-side Question &amp; Solution view">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="12" y1="3" x2="12" y2="21"></line>
          </svg>
          <span>Split View</span>
        </button>
      </div>

      <!-- Question Set Content: All subquestions (a, b, c, d) and diagrams together -->
      <div class="q-body-text question-set-body">${this.formatMarkdownText(q.question)}</div>

      <!-- Solution Drawer for this entire Set (Hidden by default) -->
      <div class="solution-section">
        <button type="button" class="solution-toggle-btn" aria-expanded="false" onclick="app.toggleSolution('${q.id}')">
          <svg class="toggle-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          <span>Reveal Solution</span>
        </button>
        <div class="solution-drawer-body" id="sol-${q.id}">
          ${initialDrawerHtml}
        </div>
      </div>
    `;

    return card;
  }

  toggleSolution(qId, anchorBottom = false) {
    const solEl = document.getElementById(`sol-${qId}`);
    if (!solEl) return;
    const btn = solEl.previousElementSibling;
    const card = anchorBottom ? solEl.closest(".question-card") : null;
    const bottomBefore = card ? card.getBoundingClientRect().bottom : null;

    if (this.currentUser && !this.hasSolutionAccess()) {
      solEl.classList.remove("expanded");
      solEl.innerHTML = this.getLockedSolutionHtml(qId);
      this.openInstitutionGateModal(qId);
      return;
    }

    const isOpen = solEl.classList.toggle("expanded");
    btn.setAttribute("aria-expanded", isOpen);
    btn.innerHTML = isOpen
      ? '<svg class="toggle-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg><span>Hide Solution</span>'
      : '<svg class="toggle-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg><span>Reveal Solution</span>';

    if (isOpen) {
      if (this.hasSolutionAccess()) {
        const resolved = this.getResolvedSolutionHtml(qId);
        if (resolved && solEl.querySelector(".solution-auth-gate")) {
          solEl.innerHTML = resolved;
        }
        this.renderMathOnContainer(solEl);
        this.renderDiagramsOnContainer(solEl);
        this.trackSolutionView(qId);
      } else {
        solEl.innerHTML = this.getLockedSolutionHtml(qId);
      }
    } else if (anchorBottom && card && bottomBefore !== null) {
      const bottomAfter = card.getBoundingClientRect().bottom;
      const delta = bottomAfter - bottomBefore;
      if (delta !== 0) {
        window.scrollBy({ top: delta, behavior: "instant" });
      }
    }
  }

  openSplitStudyModal(qId) {
    if (this.currentUser && !this.hasSolutionAccess()) {
      this.openInstitutionGateModal(qId);
      return;
    }
    const modal = document.getElementById("splitStudyModal");
    const qContent = document.getElementById("splitStudyQuestionContent");
    const sContent = document.getElementById("splitStudySolutionContent");
    const badge = document.getElementById("splitStudyCourseBadge");
    const titleEl = document.getElementById("splitStudyTitle");
    if (!modal || !qContent || !sContent) return;

    const qObj = this._questionObjCache?.[qId] || this.rawQuestions?.find(q => q.id === qId);
    const card = document.querySelector(`.question-card[data-id="${qId}"], .question-set-card[data-id="${qId}"]`);
    const cardQuestionBody = card?.querySelector(".question-set-body");

    if (badge) badge.textContent = this.activeCourse?.code || "COURSE";
    if (titleEl) {
      const yearLabel = qObj?.exam === "term" ? `${qObj.college || "Term Test"}` : (qObj?.year ? `${qObj.year} Final` : "");
      titleEl.textContent = [qObj?.qno || "Question", yearLabel].filter(Boolean).join(" • ");
    }

    qContent.innerHTML = cardQuestionBody
      ? cardQuestionBody.innerHTML
      : this.formatMarkdownText(qObj?.question || "");

    if (this.hasSolutionAccess()) {
      sContent.innerHTML = this.getResolvedSolutionHtml(qId) || `<p class="split-study-empty">Solution not available yet.</p>`;
      this.trackSolutionView(qId);
    } else {
      sContent.innerHTML = this.getLockedSolutionHtml(qId);
    }

    this.renderMathOnContainer(qContent);
    this.renderDiagramsOnContainer(qContent);
    this.renderMathOnContainer(sContent);
    this.renderDiagramsOnContainer(sContent);

    qContent.scrollTop = 0;
    sContent.scrollTop = 0;
    modal.hidden = false;
    document.body.style.overflow = "hidden";

    if (!this._splitStudyEscBound) {
      this._splitStudyEscBound = true;
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          const m = document.getElementById("splitStudyModal");
          if (m && !m.hidden) this.closeSplitStudyModal();
        }
      });
    }
  }

  closeSplitStudyModal() {
    const modal = document.getElementById("splitStudyModal");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  trackSolutionView(qId) {
    if (!this._db || !this.currentUser) return;
    try {
      const qObj = this.rawQuestions?.find(q => q.id === qId);
      const label = qObj ? `${this.activeCourse?.short_name || this.activeCourse?.code || ""} ${qObj.qno || qId}`.trim() : qId;
      this._db.collection("users").doc(this.currentUser.uid).set({
        solutionsViewed: firebase.firestore.FieldValue.increment(1),
        lastQuestion: label
      }, { merge: true }).catch(() => { });
    } catch { }
  }

  markProgress(qId, status) {
    this.saveProgress(qId, status);
    const card = document.getElementById(`card-${qId}`);
    if (!card) return;

    const btns = card.querySelectorAll(".prog-btn");
    btns.forEach(btn => btn.classList.remove("active"));

    const newStatus = this.userProgress[qId];
    if (newStatus) {
      const activeBtn = card.querySelector(`.prog-${newStatus.substring(0, 4)}`);
      if (activeBtn) activeBtn.classList.add("active");
    }
  }

  /**
   * Jumps to linked question from similar_to badge:
   * If target question is hidden by active filter, resets filter, renders up to target index,
   * scrolls smoothly, and applies flash highlight.
   */
  jumpToQuestion(targetId) {
    const existingCard = document.getElementById(`card-${targetId}`);
    if (existingCard) {
      existingCard.scrollIntoView({ behavior: "smooth", block: "center" });
      existingCard.classList.add("highlight-target");
      setTimeout(() => existingCard.classList.remove("highlight-target"), 2000);
      return;
    }

    // Target is either filtered out or not yet rendered in infinite scroll
    const targetIndex = this.rawQuestions.findIndex(q => q.id === targetId);
    if (targetIndex === -1) {
      alert(`Question ${targetId} not found in this course.`);
      return;
    }

    // Reset filters to reveal target
    this.resetFilters();

    // Immediately scroll to target and flash highlight
    const targetCard = document.getElementById(`card-${targetId}`);
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
      targetCard.classList.add("highlight-target");
      setTimeout(() => targetCard.classList.remove("highlight-target"), 2500);
    }
  }

  /**
   * Infinite Scroll Observer Initialization (Disabled in Year-Section layout)
   */
  initObserver() {
    if (this.dom.scrollSentinel) {
      this.dom.scrollSentinel.style.display = "none";
    }
  }

  /**
   * Print View Lifecycle Hook:
   * On beforeprint, expands all solutions.
   */
  bindPrintEvents() {
    window.addEventListener("beforeprint", () => {
      this.isPrinting = true;
      // Expand all solutions
      document.querySelectorAll(".solution-drawer-body").forEach(el => {
        el.classList.add("expanded");
      });
    });

    window.addEventListener("afterprint", () => {
      this.isPrinting = false;
    });
  }

  /**
   * Updates Header Counts, Progress Bar, Empty States
   */
  updateResultsHeader() {
    const total = this.filteredQuestions.length;
    const currentYear = this.filters.year || 2024;
    if (this.dom.resultsCountLabel) {
      this.dom.resultsCountLabel.innerText = `${currentYear} Final Exam — ${total} Question Set${total === 1 ? '' : 's'} (Answer any 5)`;
    }
    if (this.dom.emptyState) {
      this.dom.emptyState.hidden = total > 0;
    }
  }

  updateProgressSummary() {
    if (this.rawQuestions.length === 0) return;
    const doneCount = this.rawQuestions.filter(q => this.userProgress[q.id] === "done").length;
    const pct = Math.round((doneCount / this.rawQuestions.length) * 100);
    this.dom.progressSummaryLabel.innerText = `Done: ${doneCount}/${this.rawQuestions.length} (${pct}%)`;
  }

  updateActiveChips() {
    let chips = [];
    if (this.filters.exam !== "all") chips.push({ label: `Exam: ${this.filters.exam}`, key: "exam" });
    if (this.filters.year !== "all") chips.push({ label: `Year: ${this.filters.year}`, key: "year" });
    if (this.filters.topic !== "all") chips.push({ label: `Topic: ${this.filters.topic}`, key: "topic" });
    if (this.filters.marks !== "all") chips.push({ label: `Marks: ${this.filters.marks}`, key: "marks" });
    if (this.filters.progress !== "all") chips.push({ label: `Status: ${this.filters.progress}`, key: "progress" });
    if (this.filters.unverifiedOnly) chips.push({ label: `Unverified Only`, key: "unverifiedOnly" });

    const count = chips.length + (this.filters.searchQuery ? 1 : 0);
    this.dom.activeFilterCount.innerText = count;
    this.dom.activeFilterCount.hidden = count === 0;
    this.dom.mobileFabCount.innerText = count;
    this.dom.mobileFabCount.hidden = count === 0;

    this.dom.activeFilterChips.innerHTML = chips.map(c => `
      <span class="filter-chip">
        ${c.label}
        <button type="button" class="chip-remove-btn" onclick="app.removeFilter('${c.key}')" aria-label="Remove filter">&times;</button>
      </span>
    `).join("");
  }

  removeFilter(key) {
    if (key === "unverifiedOnly") {
      this.filters.unverifiedOnly = false;
      this.dom.unverifiedOnlyToggle.checked = false;
    } else {
      this.filters[key] = "all";
      if (key === "topic") this.dom.topicSelect.value = "all";
      // Update pill button UI
      const groupMap = {
        exam: this.dom.examFilterGroup,
        year: this.dom.yearFilterGroup,
        marks: this.dom.marksFilterGroup,
        progress: this.dom.progressFilterGroup
      };
      if (groupMap[key]) {
        groupMap[key].querySelectorAll(".pill-btn").forEach(btn => {
          btn.classList.toggle("active", btn.dataset[key] === "all");
        });
      }
    }
    this.applyFilters();
  }

  resetFilters() {
    this.filters.exam = "all";
    this.filters.year = "all";
    this.filters.topic = "all";
    this.filters.marks = "all";
    this.filters.progress = "all";
    this.filters.unverifiedOnly = false;
    this.filters.searchQuery = "";

    if (this.dom.searchInput) this.dom.searchInput.value = "";
    if (this.dom.clearSearchBtn) this.dom.clearSearchBtn.hidden = true;
    if (this.dom.topicSelect) this.dom.topicSelect.value = "all";
    if (this.dom.unverifiedOnlyToggle) this.dom.unverifiedOnlyToggle.checked = false;

    // Reset pill button active states
    [this.dom.examFilterGroup, this.dom.yearFilterGroup, this.dom.marksFilterGroup, this.dom.progressFilterGroup].forEach(group => {
      if (!group) return;
      group.querySelectorAll(".pill-btn").forEach(btn => {
        btn.classList.toggle("active", Object.values(btn.dataset)[0] === "all");
      });
    });

    this.applyFilters();
  }

  /**
   * Event Handlers and Accessibility Listeners
   */
  bindEvents() {
    // Theme toggle
    if (this.dom.themeToggleBtn) {
      this.dom.themeToggleBtn.addEventListener("click", () => this.toggleTheme());
    }

    // Search events
    if (this.dom.searchInput) {
      this.dom.searchInput.addEventListener("input", (e) => {
        this.filters.searchQuery = e.target.value;
        if (this.dom.clearSearchBtn) this.dom.clearSearchBtn.hidden = !e.target.value;
        this.applyFilters();
      });
    }

    if (this.dom.clearSearchBtn) {
      this.dom.clearSearchBtn.addEventListener("click", () => {
        if (this.dom.searchInput) this.dom.searchInput.value = "";
        this.filters.searchQuery = "";
        this.dom.clearSearchBtn.hidden = true;
        this.applyFilters();
      });
    }

    // Hotbar keyboard shortcuts: Keys '1'..'5' to switch course, 'H' or 'Escape' for Home Hub
    window.addEventListener("keydown", (e) => {
      if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
      if (e.key === "Escape" || e.key.toLowerCase() === "h") {
        this.showHomePortal();
        return;
      }
      const keyNum = parseInt(e.key, 10);
      if (keyNum >= 1 && keyNum <= 5 && this.manifest?.courses) {
        const targetCourse = this.manifest.courses[keyNum - 1];
        if (targetCourse) {
          e.preventDefault();
          this.enterCourse(targetCourse.code);
        }
      }
    });

    // Browser URL hash and History Routing
    window.addEventListener("hashchange", () => this.handleRoute());
    window.addEventListener("popstate", () => this.handleRoute());
  }

  setupPillGroup(groupEl, filterKey) {
    if (!groupEl) return;
    groupEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".pill-btn");
      if (!btn) return;
      groupEl.querySelectorAll(".pill-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      this.filters[filterKey] = btn.dataset[filterKey];
      this.applyFilters();
    });
  }
}

// Global App Instance
const app = new CodexApp();
document.addEventListener("DOMContentLoaded", () => app.init());
