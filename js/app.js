// ============================================================================
// CONTROLADOR PRINCIPAL UI - WORLD OF WANOS PORTAL DE RAIDEOS
// ============================================================================

const store = window.wanosStore;

const TZ_STORAGE_KEY = "wanos_user_tz";
const SOUND_MUTED_KEY = "wanos_sound_muted";
const PARTICLES_OFF_KEY = "wanos_particles_off";
const TUTORIAL_SEEN_KEY = "wanos_raids_tutorial_seen_v1";

const state = {
  activeTab: "calendar",
  calendarFilter: "all",
  calendarWeekOffset: 0,
  selectedDayKey: null,
  selectedRaidId: null,
  showCompletedRaids: false,
  coachReportExpanded: false,
  loreReportExpanded: false,
  scrollToReportKey: null,
  coachReportCache: {},
  loreCoverCache: {},
  unlockedFinishedRaids: {},
  raidViewMode: "roles", // 'roles' | 'groups'
  censusSearch: "",
  censusRoleFilter: "all",
  censusGuildOnly: false,
  attSearch: "",
  attPeriod: "all", // 'all' | '30' | '90'
  attInstance: "all", // 'all' | 'icc' | 'rs' | 'toc' | 'other'
  attShowZero: false,
  reportsSearch: "",
  reportsFilter: "all", // 'all' | 'coach' | 'lore' | 'both'
  reportsShowPending: false,
  tzPref: localStorage.getItem(TZ_STORAGE_KEY) || "auto",
  soundMuted: localStorage.getItem(SOUND_MUTED_KEY) === "1",
  particlesOff: localStorage.getItem(PARTICLES_OFF_KEY) === "1",
  addonManifest: null,
  addonManifestPromise: null,
  addonManifestFetchedAt: 0
};

let audioCtx = null;
let lastHoverSoundAt = 0;
let countdownTimerId = null;
let particlesRafId = null;

// ----------------------------------------------------------------------------
// MOTOR DE ZONA HORARIA (SIN UBICACIÓN) & SONIDO WEB AUDIO
// ----------------------------------------------------------------------------
function getDetectedSystemTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function getActiveLocalTimeZone() {
  return state.tzPref && state.tzPref !== "auto" ? state.tzPref : getDetectedSystemTimeZone();
}

function getZoneParts(dateInput, timeZone) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
  const parts = {};
  for (const p of fmt.formatToParts(d)) {
    if (p.type !== "literal") parts[p.type] = p.value;
  }
  if (parts.hour === "24") parts.hour = "00";
  return parts;
}

function toZoneDatetimeLocalValue(iso, timeZone) {
  const parts = getZoneParts(iso || new Date().toISOString(), timeZone);
  if (!parts) return "";
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

function fromZoneDatetimeLocalValue(dtVal, timeZone) {
  if (!dtVal || !dtVal.includes("T")) return null;
  const [datePart, timePart] = dtVal.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm] = timePart.split(":").map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return null;

  if (timeZone === "UTC") {
    return new Date(Date.UTC(y, m - 1, d, hh, mm, 0, 0)).toISOString();
  }

  // Conversión exacta muro -> UTC iterando offset IANA (respeta horario verano/invierno)
  let utcGuess = Date.UTC(y, m - 1, d, hh, mm, 0, 0);
  for (let i = 0; i < 2; i++) {
    const p = getZoneParts(utcGuess, timeZone);
    if (!p) break;
    const renderedUtc = Date.UTC(
      Number(p.year),
      Number(p.month) - 1,
      Number(p.day),
      Number(p.hour),
      Number(p.minute),
      0,
      0
    );
    const desiredUtc = Date.UTC(y, m - 1, d, hh, mm, 0, 0);
    const diff = desiredUtc - renderedUtc;
    if (diff === 0) break;
    utcGuess += diff;
  }
  return new Date(utcGuess).toISOString();
}

function formatDateInZone(iso, timeZone) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Fecha por definir";
  return new Intl.DateTimeFormat("es-ES", {
    timeZone,
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(d);
}

function formatTimeOnlyInZone(iso, timeZone) {
  const parts = getZoneParts(iso, timeZone);
  if (!parts) return "";
  return `${parts.hour}:${parts.minute}`;
}

function getShortTzAbbr(iso, timeZone) {
  if (timeZone === "UTC") return "UTC / Zulú";
  try {
    const parts = new Intl.DateTimeFormat("es-ES", {
      timeZone,
      timeZoneName: "short"
    }).formatToParts(new Date(iso));
    return parts.find((p) => p.type === "timeZoneName")?.value || timeZone;
  } catch {
    return timeZone;
  }
}

function unlockAudioContext() {
  if (state.soundMuted) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playCardHoverSound(cardIndex = 0) {
  if (state.soundMuted) return;
  const nowMs = performance.now();
  if (nowMs - lastHoverSoundAt < 75) return;
  lastHoverSoundAt = nowMs;

  const ctx = unlockAudioContext();
  if (!ctx || ctx.state !== "running") return;

  try {
    const notes = [523.25, 587.33, 659.25, 698.46, 783.99];
    const freq = notes[cardIndex % notes.length];
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.055);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.032, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.095);
  } catch {
    // Silencioso si el navegador bloquea audio sin gesto previo
  }
}

function playClickSound() {
  if (state.soundMuted) return;
  const ctx = unlockAudioContext();
  if (!ctx || ctx.state !== "running") return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(659.25, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.07);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.04, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  } catch {
    // noop
  }
}

// ----------------------------------------------------------------------------
// HELPERS DE FORMATO Y SEGURIDAD
// ----------------------------------------------------------------------------
function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getClassColor(classKey) {
  return (WOW_CLASSES[classKey] && WOW_CLASSES[classKey].color) || "#94a3b8";
}

function getClassName(classKey) {
  return (WOW_CLASSES[classKey] && WOW_CLASSES[classKey].name) || "Por definir";
}

function formatRaidDate(iso) {
  return formatDateInZone(iso, getActiveLocalTimeZone());
}

function formatRaidServerDate(iso) {
  return formatDateInZone(iso, "UTC");
}

function toDatetimeLocalValue(iso) {
  return toZoneDatetimeLocalValue(iso, getActiveLocalTimeZone());
}

function getCountdownLabel(iso) {
  const diffMs = new Date(iso).getTime() - Date.now();
  const absH = Math.round(Math.abs(diffMs) / 3600000);
  if (diffMs < 0) {
    if (absH < 24) return `Hace ${absH}h`;
    if (absH < 72) {
      const d = Math.floor(absH / 24);
      const h = absH % 24;
      return h ? `Hace ${d}d ${h}h` : `Hace ${d}d`;
    }
    return `Hace ${Math.round(absH / 24)}d`;
  }
  if (absH < 1) return "¡En breve!";
  if (absH < 24) return `En ${absH}h`;
  if (absH < 72) {
    const d = Math.floor(absH / 24);
    const h = absH % 24;
    return h ? `En ${d}d ${h}h` : `En ${d} días`;
  }
  return `En ${Math.round(absH / 24)} días`;
}

function getGsBadgeClass(gs, minGs = 5400) {
  if (!gs) return "";
  if (gs >= 5800) return "high";
  if (gs >= minGs) return "ready";
  return "low";
}

function showToast(msg, isError = false) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = `toast ${isError ? "error" : ""}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3600);
}

// ----------------------------------------------------------------------------
// SISTEMA DE MODALES
// ----------------------------------------------------------------------------
function openModal({ title, bodyHtml, footerHtml = "", wide = false, onMount = null }) {
  const backdrop = document.getElementById("modal-backdrop");
  const dialog = document.getElementById("modal-dialog");
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").innerHTML = bodyHtml;
  document.getElementById("modal-footer").innerHTML = footerHtml;
  dialog.classList.toggle("wide", Boolean(wide));
  backdrop.classList.remove("hidden");
  if (typeof onMount === "function") onMount();
}

function closeModal() {
  document.getElementById("modal-backdrop").classList.add("hidden");
}

// ----------------------------------------------------------------------------
// INICIALIZACIÓN Y EVENTOS GLOBALES
// ----------------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", async () => {
  bindStaticEvents();
  initWowParticles();
  store.subscribe(renderApp);
  await store.init();
  startCountdownLoop();

  const urlParams = new URLSearchParams(window.location.search);
  const deepRaidId = urlParams.get("raid");
  const deepReportKey = urlParams.get("report");
  const deepTabRaw = (urlParams.get("tab") || "").trim().toLowerCase();
  const deepTabAlias = { informes: "reports", relatos: "reports" };
  const deepTab = deepTabAlias[deepTabRaw] || deepTabRaw;
  const allowedDeepTabs = new Set([
    "calendar",
    "raid-room",
    "roster",
    "attendance",
    "reports",
    "addons",
    "permissions"
  ]);
  const hasDeepRaid = Boolean(deepRaidId && store.raids.some((r) => r.id === deepRaidId));
  const hasDeepTab = Boolean(!hasDeepRaid && allowedDeepTabs.has(deepTab));
  if (hasDeepRaid) {
    state.selectedRaidId = deepRaidId;
    if (deepReportKey && RAID_REPORT_SLOTS[deepReportKey]) {
      const slot = RAID_REPORT_SLOTS[deepReportKey];
      state[slot.stateExpandedKey] = true;
      state.scrollToReportKey = deepReportKey;
    }
    switchTab("raid-room");
  } else if (hasDeepTab) {
    switchTab(deepTab);
  }

  const isOAuthCallback =
    window.location.hash.includes("access_token=") ||
    window.location.search.includes("code=");
  if (!isOAuthCallback && !hasDeepRaid && !hasDeepTab && !localStorage.getItem(TUTORIAL_SEEN_KEY)) {
    setTimeout(() => {
      startTutorial();
    }, 650);
  }
});

// ----------------------------------------------------------------------------
// PARTÍCULAS LIGERAS WOTLK (ESCARCHA CORONA DE HIELO + ASCUAS DORADAS)
// ----------------------------------------------------------------------------
function createParticleSprite(innerColor, midColor) {
  const c = document.createElement("canvas");
  c.width = 24;
  c.height = 24;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(12, 12, 0.5, 12, 12, 11);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, midColor);
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 24, 24);
  return c;
}

function initWowParticles() {
  const backCanvas = document.getElementById("wow-particles-canvas");
  const frontCanvas = document.getElementById("wow-particles-front");
  if (!backCanvas || !frontCanvas) return;
  const backCtx = backCanvas.getContext("2d", { alpha: true });
  const frontCtx = frontCanvas.getContext("2d", { alpha: true });
  if (!backCtx || !frontCtx) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || state.particlesOff) {
    backCanvas.classList.add("hidden");
    frontCanvas.classList.add("hidden");
    return;
  }
  backCanvas.classList.remove("hidden");
  frontCanvas.classList.remove("hidden");

  if (particlesRafId) {
    cancelAnimationFrame(particlesRafId);
    particlesRafId = null;
  }

  const frostSprite = createParticleSprite("rgba(224, 242, 254, 0.95)", "rgba(56, 189, 248, 0.42)");
  const emberSprite = createParticleSprite("rgba(254, 240, 138, 0.95)", "rgba(245, 158, 11, 0.38)");

  let width = 0;
  let height = 0;
  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    // Renderizado a 1x CSS px para máximo rendimiento y consumo mínimo
    backCanvas.width = width;
    backCanvas.height = height;
    frontCanvas.width = width;
    frontCanvas.height = height;
  };
  resize();

  if (!backCanvas.dataset.boundResize) {
    backCanvas.dataset.boundResize = "1";
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !state.particlesOff && !particlesRafId) {
        lastTs = performance.now();
        particlesRafId = requestAnimationFrame(tick);
      }
    });
  }

  const count = width < 768 ? 20 : 34;
  const particles = Array.from({ length: count }, (_, i) => {
    const isEmber = i % 3 === 0; // ~33% ascuas doradas subiendo, ~67% escarcha cayendo suave
    const isFront = (i % 5) < 2; // ~40% por encima (tanto ascuas como escarcha), ~60% por detrás
    const speedScale = isFront ? 1.18 : 0.92;
    return {
      isEmber,
      isFront,
      x: Math.random() * width,
      y: Math.random() * height,
      size: (isEmber ? 7 + Math.random() * 8 : 8 + Math.random() * 10) * (isFront ? 1.15 : 0.95),
      vy: (isEmber ? -(14 + Math.random() * 20) : 10 + Math.random() * 16) * speedScale,
      vx: (Math.random() - 0.5) * 10 * speedScale,
      phase: Math.random() * Math.PI * 2,
      alpha: isFront ? (isEmber ? 0.45 + Math.random() * 0.35 : 0.34 + Math.random() * 0.32) : 0.35 + Math.random() * 0.45
    };
  });

  let lastTs = performance.now();
  const tick = (now) => {
    if (document.hidden || state.particlesOff) {
      particlesRafId = null;
      return;
    }
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    // Cap a ~36 FPS para mantener el uso de CPU casi a 0%
    if (dt < 0.026) {
      particlesRafId = requestAnimationFrame(tick);
      return;
    }
    lastTs = now;

    backCtx.clearRect(0, 0, width, height);
    frontCtx.clearRect(0, 0, width, height);

    for (const p of particles) {
      p.phase += dt * 1.1;
      p.x += (p.vx + Math.sin(p.phase) * 8) * dt;
      p.y += p.vy * dt;

      if (p.isEmber && p.y < -20) {
        p.y = height + 16;
        p.x = Math.random() * width;
      } else if (!p.isEmber && p.y > height + 20) {
        p.y = -16;
        p.x = Math.random() * width;
      }
      if (p.x < -20) p.x = width + 16;
      else if (p.x > width + 20) p.x = -16;

      const targetCtx = p.isFront ? frontCtx : backCtx;
      targetCtx.globalAlpha = p.alpha;
      targetCtx.drawImage(p.isEmber ? emberSprite : frostSprite, p.x, p.y, p.size, p.size);
    }
    backCtx.globalAlpha = 1;
    frontCtx.globalAlpha = 1;
    particlesRafId = requestAnimationFrame(tick);
  };

  particlesRafId = requestAnimationFrame(tick);
}

function bindStaticEvents() {
  const unlock = () => {
    unlockAudioContext();
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);

  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.tab);
    });
  });

  document.getElementById("calendar-filters").addEventListener("click", (e) => {
    const pill = e.target.closest(".filter-pill");
    if (!pill) return;
    state.calendarFilter = pill.dataset.filter;
    document.querySelectorAll("#calendar-filters .filter-pill").forEach((p) =>
      p.classList.toggle("active", p === pill)
    );
    renderCalendarView();
  });

  document.getElementById("btn-new-raid").addEventListener("click", () => {
    if (!store.isStaff()) {
      showToast("Solo Oficiales / Guild Master pueden programar raids.", true);
      return;
    }
    openRaidModal(null);
  });

  document.getElementById("modal-close-btn").addEventListener("click", closeModal);
  document.getElementById("modal-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "modal-backdrop") closeModal();
  });

  document.getElementById("tutorial-btn-close")?.addEventListener("click", () => endTutorial(true));
  document.getElementById("tutorial-btn-skip")?.addEventListener("click", () => endTutorial(true));
  document.getElementById("tutorial-btn-prev")?.addEventListener("click", prevTutorialStep);
  document.getElementById("tutorial-btn-next")?.addEventListener("click", nextTutorialStep);

  window.addEventListener("keydown", (e) => {
    const overlay = document.getElementById("tutorial-overlay");
    if (!overlay || overlay.style.display === "none") return;
    if (e.key === "Escape") endTutorial(true);
    else if (e.key === "ArrowRight") nextTutorialStep();
    else if (e.key === "ArrowLeft") prevTutorialStep();
  });

  bindCoachReportGlobalEvents();
  bindNovelHotspotPopovers();
}

function switchTab(tabId) {
  const isMaintainerOnly = tabId === "visits" || tabId === "announcements";
  const safeTabId = isMaintainerOnly && !store.isMaintainer() ? "calendar" : tabId;
  state.activeTab = safeTabId;
  document.querySelectorAll(".nav-tab").forEach((b) =>
    b.classList.toggle("active", b.dataset.tab === safeTabId)
  );
  document.querySelectorAll(".view-section").forEach((sec) =>
    sec.classList.toggle("active", sec.id === `view-${safeTabId}`)
  );
  if (safeTabId === "visits" && store.isMaintainer()) {
    store.loadSiteVisits().catch(() => {});
  }
  if (safeTabId === "addons") {
    loadAddonManifest(true).catch(() => {});
  }
  renderActiveView();
}

// ----------------------------------------------------------------------------
// RENDER PRINCIPAL
// ----------------------------------------------------------------------------
function renderApp() {
  if (!state.selectedRaidId || !store.raids.some((r) => r.id === state.selectedRaidId)) {
    state.selectedRaidId = store.raids[0]?.id || null;
  }
  if ((state.activeTab === "visits" || state.activeTab === "announcements") && !store.isMaintainer()) {
    state.activeTab = "calendar";
    document.querySelectorAll(".nav-tab").forEach((b) =>
      b.classList.toggle("active", b.dataset.tab === "calendar")
    );
    document.querySelectorAll(".view-section").forEach((sec) =>
      sec.classList.toggle("active", sec.id === "view-calendar")
    );
  }

  renderHeaderAuth();
  renderBadgesAndBanner();
  renderActiveView();
}

function renderActiveView() {
  if (state.activeTab === "calendar") renderCalendarView();
  else if (state.activeTab === "raid-room") renderRaidRoomView();
  else if (state.activeTab === "roster") renderRosterView();
  else if (state.activeTab === "attendance") renderAttendanceView();
  else if (state.activeTab === "reports") renderReportsView();
  else if (state.activeTab === "addons") renderAddonsView();
  else if (state.activeTab === "permissions") renderPermissionsView();
  else if (state.activeTab === "visits") {
    if (store.isMaintainer()) renderVisitsView();
    else renderCalendarView();
  } else if (state.activeTab === "announcements") {
    if (store.isMaintainer()) renderAnnouncementsView();
    else renderCalendarView();
  }
}

function renderBadgesAndBanner() {
  const modeBadge = document.getElementById("connection-mode-badge");
  if (store.isOnlineMode) {
    modeBadge.textContent = "🟢 Online · Supabase + Discord";
    modeBadge.classList.add("online");
  } else {
    modeBadge.textContent = "🧪 Modo Demo Local";
    modeBadge.classList.remove("online");
  }

  document.getElementById("nav-count-raids").textContent = store.raids.filter(
    (r) => r.status === "open" || r.status === "locked"
  ).length;

  const selectedRaid = store.raids.find((r) => r.id === state.selectedRaidId);
  const tpl = selectedRaid ? INSTANCE_TEMPLATES[selectedRaid.instance_key] : null;
  document.getElementById("nav-raid-badge").textContent = tpl ? tpl.short : "Raid";
  const pendingClaimsCount = store.isCensusEditor()
    ? store.claimRequests.filter((r) => r.status === "pending").length
    : 0;
  document.getElementById("nav-count-chars").textContent = pendingClaimsCount
    ? `${store.characters.length} · 📩${pendingClaimsCount}`
    : String(store.characters.length);
  const logsCountEl = document.getElementById("nav-count-logs");
  if (logsCountEl) {
    logsCountEl.textContent = String((store.raidLogs || []).length);
  }
  const reportsCountEl = document.getElementById("nav-count-reports");
  if (reportsCountEl) {
    reportsCountEl.textContent = String(
      store.raids.filter((r) => Boolean((r.coach_report || "").trim() || (r.lore_report || "").trim())).length
    );
  }

  const visitsTabBtn = document.getElementById("tab-btn-visits");
  if (visitsTabBtn) {
    const canSeeVisits = store.isMaintainer();
    visitsTabBtn.classList.toggle("hidden", !canSeeVisits);
    const visitsCountEl = document.getElementById("nav-count-visits");
    if (visitsCountEl && canSeeVisits) {
      visitsCountEl.textContent = String((store.siteVisits || []).length);
    }
  }

  const announcementsTabBtn = document.getElementById("tab-btn-announcements");
  if (announcementsTabBtn) {
    announcementsTabBtn.classList.toggle("hidden", !store.isMaintainer());
  }

  const newRaidBtn = document.getElementById("btn-new-raid");
  if (newRaidBtn) {
    newRaidBtn.classList.toggle("hidden", !store.isStaff());
  }

  const banner = document.getElementById("demo-banner");
  if (!store.isOnlineMode) {
    banner.classList.remove("hidden");
    banner.innerHTML = `
      <div>
        <strong>🧪 Estás en Modo Demo Local (con el censo real de World of Wanos).</strong>
        Usa el selector de rango Discord arriba a la derecha para probar qué ve cada rol.
        Cuando quieras subirlo a GitHub Pages para toda la hermandad, sigue
        <a href="SETUP_GITHUB_SUPABASE.md" target="_blank" style="color: var(--gold); text-decoration: underline;">SETUP_GITHUB_SUPABASE.md</a>.
      </div>
      <button class="btn btn-sm btn-ice" id="btn-banner-reset-demo">Restaurar datos demo</button>
    `;
    document.getElementById("btn-banner-reset-demo")?.addEventListener("click", () => {
      store.resetLocalDemo(true);
      showToast("Datos demo restaurados.");
    });
  } else if (store.profile && !store.profile.guild_member) {
    banner.classList.remove("hidden");
    banner.innerHTML = `
      <div>
        <strong>⚠️ Tu cuenta de Discord aún figura como Externo / Sin rango de hermandad.</strong>
        Si ya estás en el Discord de World of Wanos, pulsa <em>Sincronizar roles</em> o pide a un Oficial que configure los Role IDs.
      </div>
      <button class="btn btn-sm btn-discord" id="btn-banner-sync">🔄 Sincronizar roles</button>
    `;
    document.getElementById("btn-banner-sync")?.addEventListener("click", handleManualRoleSync);
  } else {
    banner.classList.add("hidden");
  }
}

function renderHeaderAuth() {
  const container = document.getElementById("auth-panel");
  const profile = store.profile;
  const appRole = store.getAppRole();
  const roleInfo = APP_ROLES_INFO[appRole] || APP_ROLES_INFO.guest;

  const tzOptionsHtml = (COMMON_TIMEZONES || [])
    .map((tz) => {
      const label =
        tz.id === "auto"
          ? `Auto (${getDetectedSystemTimeZone()})`
          : tz.label;
      return `<option value="${escapeHtml(tz.id)}" ${state.tzPref === tz.id ? "selected" : ""}>${escapeHtml(
        label
      )}</option>`;
    })
    .join("");

  const utilityControlsHtml = `
    <button class="btn btn-sm btn-ice" id="btn-start-tutorial" title="Ver tutorial paso a paso">❓ Tutorial</button>
    <div class="tz-control-pill" title="Zona horaria detectada automáticamente sin pedir ubicación (puedes cambiarla aquí)">
      <span>🕒</span>
      <select class="tz-select" id="tz-pref-select" aria-label="Tu zona horaria">
        ${tzOptionsHtml}
      </select>
    </div>
    <button class="btn btn-sm" id="btn-toggle-sound" title="${
      state.soundMuted ? "Activar sonido de tarjetas" : "Silenciar sonido de tarjetas"
    }">${state.soundMuted ? "🔇" : "🔊"}</button>
    <button class="btn btn-sm" id="btn-toggle-particles" title="${
      state.particlesOff ? "Activar partículas de escarcha y ascuas" : "Desactivar partículas"
    }">${state.particlesOff ? "🌑" : "✨"}</button>
  `;

  if (store.isOnlineMode && !store.user) {
    container.innerHTML = `
      ${utilityControlsHtml}
      <button class="btn btn-discord" id="btn-discord-login">
        <span>💬 Entrar con Discord</span>
      </button>
    `;
    bindHeaderUtilityEvents();
    document.getElementById("btn-discord-login").addEventListener("click", async () => {
      try {
        await store.signInWithDiscord();
      } catch (err) {
        showToast(err.message, true);
      }
    });
    return;
  }

  const displayName = escapeHtml(
    profile?.discord_username || profile?.discord_global_name || "Aventurero"
  );
  const avatarHtml = profile?.avatar_url
    ? `<img class="user-avatar" src="${escapeHtml(profile.avatar_url)}" alt="${displayName}" />`
    : `<div class="user-avatar">${displayName.slice(0, 2).toUpperCase()}</div>`;

  const demoPreset = profile?.demo_preset || appRole;
  const demoSwitcherHtml = !store.isOnlineMode
    ? `
      <select class="demo-role-select" id="demo-role-switcher" title="Simular rango de Discord">
        <option value="admin" ${demoPreset === "admin" ? "selected" : ""}>Simular: 👑 Admin / GM</option>
        <option value="officer_admin" ${demoPreset === "officer_admin" ? "selected" : ""}>Simular: 🎖️ Coronel (Creador Web)</option>
        <option value="coronel" ${demoPreset === "coronel" ? "selected" : ""}>Simular: 🎖️ Coronel</option>
        <option value="officer" ${demoPreset === "officer" ? "selected" : ""}>Simular: ⚔️ Oficial</option>
        <option value="member" ${demoPreset === "member" ? "selected" : ""}>Simular: 🌿 Miembro</option>
        <option value="guest" ${demoPreset === "guest" ? "selected" : ""}>Simular: 🌐 Invitado</option>
      </select>
    `
    : `
      <button class="btn btn-sm btn-ice" id="btn-sync-discord" title="Releer roles desde Discord">🔄 Roles</button>
      <button class="btn btn-sm btn-ghost" id="btn-discord-logout">Salir</button>
    `;

  const rankLabel = profile?.guild_rank_label || roleInfo.label;
  const chipClass =
    appRole === "admin" && /coronel/i.test(rankLabel)
      ? "coronel"
      : appRole === "admin" && /oficial/i.test(rankLabel)
      ? "officer"
      : appRole;
  const chipIcon = /coronel/i.test(rankLabel)
    ? "🎖️"
    : chipClass === "officer"
    ? "⚔️"
    : roleInfo.icon;

  container.innerHTML = `
    ${utilityControlsHtml}
    <div class="user-pill">
      ${avatarHtml}
      <div class="user-meta">
        <span class="user-name">${displayName}</span>
        <span class="role-chip ${escapeHtml(chipClass)}">${chipIcon} ${escapeHtml(rankLabel)}</span>
      </div>
    </div>
    ${demoSwitcherHtml}
  `;

  bindHeaderUtilityEvents();

  document.getElementById("demo-role-switcher")?.addEventListener("change", (e) => {
    store.setDemoRole(e.target.value);
    showToast(`Simulando rango Discord: ${store.profile?.guild_rank_label || e.target.value}`);
  });

  document.getElementById("btn-sync-discord")?.addEventListener("click", handleManualRoleSync);
  document.getElementById("btn-discord-logout")?.addEventListener("click", () => store.signOut());
}

function bindCoachReportGlobalEvents() {
  if (bindCoachReportGlobalEvents._bound) return;
  bindCoachReportGlobalEvents._bound = true;

  // Saltos de capítulo para reproductores de audiorelato dentro de informes
  document.addEventListener("click", (e) => {
    const seekBtn = e.target.closest(".coach-report-body [data-audio-seek]");
    if (!seekBtn) return;
    const body = seekBtn.closest(".coach-report-body");
    const audioEl = body?.querySelector("audio");
    if (!audioEl) return;
    e.preventDefault();
    const targetSec = Number(seekBtn.dataset.audioSeek);
    if (!Number.isFinite(targetSec) || targetSec < 0) return;

    body.querySelectorAll("[data-audio-seek].is-active").forEach((el) => el.classList.remove("is-active"));
    seekBtn.classList.add("is-active");

    const startAtTarget = () => {
      try {
        audioEl.currentTime = targetSec;
      } catch {
        // ignorar si el navegador aún bloquea seek
      }
      audioEl.play().catch(() => {});
    };

    if (audioEl.readyState >= 1) {
      startAtTarget();
    } else {
      audioEl.addEventListener("loadedmetadata", startAtTarget, { once: true });
      audioEl.load();
    }
  });

  // Protección anti-descarga ligera en ilustraciones de informes, relatos y portadas
  const protectedImgSelector =
    ".coach-report-body img, .coach-report-body .wr-novel-img-stage, .report-lore-cover-frame img, .report-lore-cover-overlay, .report-slot-preview img";
  document.addEventListener("contextmenu", (e) => {
    if (e.target instanceof Element && e.target.closest(protectedImgSelector)) {
      e.preventDefault();
    }
  });
  document.addEventListener("dragstart", (e) => {
    if (e.target instanceof Element && e.target.closest(protectedImgSelector)) {
      e.preventDefault();
    }
  });
}

function bindNovelHotspotPopovers() {
  if (bindNovelHotspotPopovers._bound) return;
  bindNovelHotspotPopovers._bound = true;

  let popoverEl = null;
  let activePoly = null;
  let openedByTouchAt = 0;

  const ensurePopover = () => {
    if (popoverEl && popoverEl.isConnected) return popoverEl;
    popoverEl = document.createElement("aside");
    popoverEl.id = "wr-pj-popover";
    popoverEl.className = "wr-pj-popover";
    popoverEl.setAttribute("role", "tooltip");
    popoverEl.setAttribute("aria-hidden", "true");
    document.body.appendChild(popoverEl);
    return popoverEl;
  };

  const positionPopover = (clientX, clientY, isTouch = false) => {
    if (!popoverEl) return;
    const pad = 12;
    const rect = popoverEl.getBoundingClientRect();
    let left;
    let top;

    if (isTouch || window.innerWidth <= 640) {
      left = Math.max(pad, Math.round((window.innerWidth - rect.width) / 2));
      const preferAbove = clientY - rect.height - 20;
      const preferBelow = clientY + 22;
      if (preferAbove >= pad) {
        top = preferAbove;
      } else if (preferBelow + rect.height + pad <= window.innerHeight) {
        top = preferBelow;
      } else {
        top = Math.max(pad, window.innerHeight - rect.height - pad);
      }
    } else {
      left = clientX + 18;
      top = clientY - 14;
      if (left + rect.width + pad > window.innerWidth) {
        left = clientX - rect.width - 18;
      }
      if (left < pad) left = pad;
      if (top + rect.height + pad > window.innerHeight) {
        top = window.innerHeight - rect.height - pad;
      }
      if (top < pad) top = pad;
    }
    popoverEl.style.left = `${left}px`;
    popoverEl.style.top = `${top}px`;
  };

  const resolvePjData = (poly) => {
    const key = poly.dataset.pj || "";
    const body = poly.closest(".coach-report-body");
    let recEl = null;
    if (body && key) {
      for (const el of body.querySelectorAll(".wr-novel-pj-db [data-pj-id]")) {
        if (el.dataset.pjId === key) {
          recEl = el;
          break;
        }
      }
    }
    const d = recEl ? recEl.dataset : poly.dataset;
    return {
      nombre: d.nombre || key || "Personaje",
      clase: d.clase || "",
      color: d.color || (poly.dataset.kind === "boss" ? "#fb7185" : "#ffd100"),
      raza: d.raza || "",
      spec: d.spec || "",
      ilvl: d.ilvl || "",
      gs: d.gs || "",
      hermandad: d.hermandad || "",
      equipo: d.equipo || "",
      scene: poly.dataset.scene || ""
    };
  };

  const closePopover = () => {
    if (activePoly) activePoly.classList.remove("is-active");
    activePoly = null;
    if (popoverEl) {
      popoverEl.classList.remove("is-open");
      popoverEl.setAttribute("aria-hidden", "true");
    }
  };

  const openPopover = (poly, clientX, clientY, isTouch = false) => {
    const pj = resolvePjData(poly);
    const pop = ensurePopover();
    if (activePoly && activePoly !== poly) activePoly.classList.remove("is-active");
    activePoly = poly;
    poly.classList.add("is-active");
    if (isTouch) openedByTouchAt = Date.now();

    const badges = [
      pj.gs ? `<span class="wr-pj-pop-gs">${escapeHtml(pj.gs)}</span>` : "",
      pj.ilvl ? `<span class="wr-pj-pop-ilvl">${escapeHtml(pj.ilvl)}</span>` : ""
    ].filter(Boolean).join("");
    const subLine = [
      pj.raza ? escapeHtml(pj.raza) : "",
      pj.clase ? `<strong>${escapeHtml(pj.clase)}</strong>` : "",
      pj.spec ? escapeHtml(pj.spec) : ""
    ].filter(Boolean).join(" · ");

    pop.style.setProperty("--wr-pj-accent", pj.color);
    pop.innerHTML = `
      <div class="wr-pj-pop-head">
        <span class="wr-pj-pop-name">${escapeHtml(pj.nombre)}</span>
        ${badges ? `<div class="wr-pj-pop-badges">${badges}</div>` : ""}
      </div>
      ${subLine ? `<div class="wr-pj-pop-sub">${subLine}</div>` : ""}
      ${pj.hermandad ? `<span class="wr-pj-pop-guild">${escapeHtml(pj.hermandad)}</span>` : ""}
      ${pj.scene ? `<p class="wr-pj-pop-scene">${escapeHtml(pj.scene)}</p>` : ""}
      ${pj.equipo ? `<div class="wr-pj-pop-gear"><strong>Equipo clave:</strong> ${escapeHtml(pj.equipo)}</div>` : ""}
    `;
    pop.classList.add("is-open");
    pop.setAttribute("aria-hidden", "false");
    positionPopover(clientX, clientY, isTouch);
  };

  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    if (!(e.target instanceof Element)) return;
    const poly = e.target.closest(".coach-report-body .wr-novel-hotspot");
    if (!poly) {
      if (activePoly) closePopover();
      return;
    }
    if (poly !== activePoly) {
      openPopover(poly, e.clientX, e.clientY, false);
    } else {
      positionPopover(e.clientX, e.clientY, false);
    }
  });

  document.addEventListener("click", (e) => {
    if (!(e.target instanceof Element)) return;
    const poly = e.target.closest(".coach-report-body .wr-novel-hotspot");
    if (poly) {
      const isTouchClick = window.matchMedia?.("(hover: none), (pointer: coarse)")?.matches || e.pointerType === "touch";
      if (isTouchClick && poly === activePoly && popoverEl?.classList.contains("is-open")) {
        closePopover();
        return;
      }
      const rect = poly.getBoundingClientRect();
      const cx = e.clientX || (rect.left + rect.width / 2);
      const cy = e.clientY || (rect.top + rect.height / 2);
      openPopover(poly, cx, cy, Boolean(isTouchClick));
      return;
    }
    if (activePoly && !e.target.closest("#wr-pj-popover")) {
      closePopover();
    }
  });

  window.addEventListener("scroll", () => {
    if (!activePoly) return;
    if (Date.now() - openedByTouchAt < 300) return;
    closePopover();
  }, { passive: true });
}

function bindHeaderUtilityEvents() {
  document.getElementById("btn-start-tutorial")?.addEventListener("click", () => startTutorial());

  document.getElementById("tz-pref-select")?.addEventListener("change", (e) => {
    state.tzPref = e.target.value;
    localStorage.setItem(TZ_STORAGE_KEY, state.tzPref);
    renderApp();
    showToast(`Hora local ajustada a: ${getActiveLocalTimeZone()}`);
  });

  document.getElementById("btn-toggle-sound")?.addEventListener("click", () => {
    state.soundMuted = !state.soundMuted;
    localStorage.setItem(SOUND_MUTED_KEY, state.soundMuted ? "1" : "0");
    if (!state.soundMuted) {
      unlockAudioContext();
      playClickSound();
    }
    renderHeaderAuth();
  });

  document.getElementById("btn-toggle-particles")?.addEventListener("click", () => {
    state.particlesOff = !state.particlesOff;
    localStorage.setItem(PARTICLES_OFF_KEY, state.particlesOff ? "1" : "0");
    if (state.particlesOff && particlesRafId) {
      cancelAnimationFrame(particlesRafId);
      particlesRafId = null;
      document.getElementById("wow-particles-canvas")?.classList.add("hidden");
      document.getElementById("wow-particles-front")?.classList.add("hidden");
    } else {
      initWowParticles();
    }
    renderHeaderAuth();
  });
}

async function handleManualRoleSync() {
  showToast("Sincronizando roles con Discord...");
  const res = await store.syncDiscordRoles();
  if (res.ok) {
    showToast(`Rango actualizado: ${res.profile.guild_rank_label}`);
  } else {
    showToast(`No se pudieron refrescar roles: ${res.error}`, true);
  }
}

// ----------------------------------------------------------------------------
// VISTA 1: CALENDARIO DE RAIDS
// ----------------------------------------------------------------------------
function toLocalDateKey(dateInput) {
  const parts = getZoneParts(dateInput, getActiveLocalTimeZone());
  if (!parts) return "";
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function addDaysToDateKey(dateKey, days) {
  const [y, m, d] = String(dateKey || "").split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  const pad = (n) => String(n).padStart(2, "0");
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

function toRaidNightDateKey(dateInput) {
  const t = new Date(dateInput).getTime();
  if (Number.isNaN(t)) return "";
  // Las raids de madrugada (00:00–04:59 hora local) pertenecen a la noche del día anterior en el calendario
  return toLocalDateKey(new Date(t - 5 * 3600000));
}

function formatDateKeyShort(dateKey) {
  const [y, m, d] = String(dateKey || "").split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short"
  }).format(new Date(Date.UTC(y, m - 1, d, 12, 0, 0)));
}

const NO_ENTRY_SVG = `<svg class="recruit-conflict-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
  <circle cx="12" cy="12" r="9.6" fill="#dc2626" stroke="#fca5a5" stroke-width="1.4"/>
  <rect x="6.4" y="10.3" width="11.2" height="3.4" rx="1.2" fill="#ffffff"/>
</svg>`;

function getCharacterIdConflict(charObj, targetRaid) {
  if (!charObj || !targetRaid) return null;
  const lockKey = typeof getRaidLockoutKey === "function" ? getRaidLockoutKey(targetRaid.instance_key) : null;
  const win = typeof getWotlkResetWindow === "function" ? getWotlkResetWindow(targetRaid.raid_date) : null;
  if (!lockKey || !win) return null;

  const targetMs = new Date(targetRaid.raid_date).getTime();
  const nowMs = Date.now();
  const cId = charObj.id || charObj.character_id || null;
  const cNameLower = (charObj.char_name || "").trim().toLowerCase();

  const matchingRaids = store.raids
    .filter((other) => {
      if (other.id === targetRaid.id || other.status === "cancelled") return false;
      if (getRaidLockoutKey(other.instance_key) !== lockKey) return false;
      const otherMs = new Date(other.raid_date).getTime();
      if (Number.isNaN(otherMs) || otherMs < win.start || otherMs >= win.end) return false;
      const alreadyHappened = other.status === "completed" || otherMs <= nowMs;
      return alreadyHappened || otherMs <= targetMs;
    })
    .sort((a, b) => new Date(b.raid_date) - new Date(a.raid_date));

  for (const other of matchingRaids) {
    const participated = store.signups.some((s) => {
      if (s.raid_id !== other.id) return false;
      if (s.status === "absent" || s.roster_bucket !== "core") return false;
      return (
        (cId && s.character_id === cId) ||
        (cNameLower && (s.char_name || "").trim().toLowerCase() === cNameLower)
      );
    });
    if (!participated) continue;

    const otherMs = new Date(other.raid_date).getTime();
    const alreadyHappened = other.status === "completed" || otherMs <= nowMs;
    const dayKey = toRaidNightDateKey(other.raid_date) || toLocalDateKey(other.raid_date);
    const dayLabel = formatDateKeyShort(dayKey);
    return {
      raidTitle: other.title,
      dayLabel,
      alreadyHappened
    };
  }
  return null;
}

function buildIdConflictTextHtml(idConflict) {
  if (!idConflict) return "";
  return idConflict.alreadyHappened
    ? `Este PJ parece haber estado en <strong>${escapeHtml(idConflict.raidTitle)}</strong> el <strong>${escapeHtml(
        idConflict.dayLabel
      )}</strong> y probablemente tenga ID`
    : `Este PJ está en <strong>${escapeHtml(idConflict.raidTitle)}</strong> el <strong>${escapeHtml(
        idConflict.dayLabel
      )}</strong> y tendría ID para esta raid`;
}

function formatShortTime(iso) {
  return formatTimeOnlyInZone(iso, getActiveLocalTimeZone());
}

function getNextUpcomingRaid() {
  const now = Date.now();
  const candidates = store.raids
    .filter((r) => (r.status === "open" || r.status === "locked") && new Date(r.raid_date).getTime() > now - 3600000)
    .sort((a, b) => new Date(a.raid_date) - new Date(b.raid_date));
  return candidates[0] || null;
}

function computeCountdownParts(targetIso) {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) {
    return { live: true, days: "00", hours: "00", mins: "00", secs: "00", totalMs: diff };
  }
  const secTotal = Math.floor(diff / 1000);
  const days = Math.floor(secTotal / 86400);
  const hours = Math.floor((secTotal % 86400) / 3600);
  const mins = Math.floor((secTotal % 3600) / 60);
  const secs = secTotal % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return {
    live: false,
    days: pad(days),
    hours: pad(hours),
    mins: pad(mins),
    secs: pad(secs),
    totalMs: diff
  };
}

function renderNextRaidCountdown() {
  const banner = document.getElementById("next-raid-countdown");
  if (!banner) return;
  const nextRaid = getNextUpcomingRaid();
  if (!nextRaid) {
    banner.className = "next-raid-banner hidden";
    banner.innerHTML = "";
    return;
  }

  const tpl = INSTANCE_TEMPLATES[nextRaid.instance_key] || { short: nextRaid.instance_key, heroic: false };
  const activeTz = getActiveLocalTimeZone();
  const tzAbbr = getShortTzAbbr(nextRaid.raid_date, activeTz);
  const cd = computeCountdownParts(nextRaid.raid_date);
  const isImminent = cd.live || cd.totalMs < 3600000 * 6;

  banner.className = `next-raid-banner ${isImminent ? "imminent" : ""}`;
  banner.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:5px;">
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <span class="raid-instance-badge ${tpl.heroic ? "heroic" : ""}">⏳ PRÓXIMA RAID · ${escapeHtml(tpl.short)}</span>
        <strong style="font-family:'Cinzel', serif; font-size:1.05rem; color:#fff;">${escapeHtml(
          nextRaid.title
        )}</strong>
      </div>
      <div style="display:flex; gap:12px; flex-wrap:wrap; font-size:12.5px; color:var(--text-muted);">
        <span><span class="time-tag server">Server (UTC)</span> <strong>${escapeHtml(
          formatRaidServerDate(nextRaid.raid_date)
        )}</strong></span>
        <span><span class="time-tag local">Tu Hora (${escapeHtml(tzAbbr)})</span> <strong>${escapeHtml(
          formatRaidDate(nextRaid.raid_date)
        )}</strong></span>
      </div>
    </div>

    <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
      ${
        cd.live
          ? `<div class="raid-status-pill open" style="font-size:13px; padding:7px 14px;">🔥 ¡EN DIRECTO / HORA DE PULL!</div>`
          : `<div class="countdown-clock" data-countdown-target="${escapeHtml(nextRaid.raid_date)}">
               <div class="countdown-unit"><strong id="cd-days">${cd.days}</strong><span>Días</span></div>
               <div class="countdown-unit"><strong id="cd-hours">${cd.hours}</strong><span>Horas</span></div>
               <div class="countdown-unit"><strong id="cd-mins">${cd.mins}</strong><span>Min</span></div>
               <div class="countdown-unit"><strong id="cd-secs">${cd.secs}</strong><span>Seg</span></div>
             </div>`
      }
      <button class="btn btn-gold btn-sm" id="btn-next-raid-enter">⚔️ Entrar a la Sala</button>
    </div>
  `;

  document.getElementById("btn-next-raid-enter")?.addEventListener("click", () => {
    playClickSound();
    state.selectedRaidId = nextRaid.id;
    switchTab("raid-room");
  });
}

function startCountdownLoop() {
  if (countdownTimerId) clearInterval(countdownTimerId);
  countdownTimerId = setInterval(() => {
    const clock = document.querySelector(".countdown-clock[data-countdown-target]");
    if (!clock) return;
    const targetIso = clock.dataset.countdownTarget;
    const cd = computeCountdownParts(targetIso);
    if (cd.live) {
      renderNextRaidCountdown();
      return;
    }
    const dEl = document.getElementById("cd-days");
    const hEl = document.getElementById("cd-hours");
    const mEl = document.getElementById("cd-mins");
    const sEl = document.getElementById("cd-secs");
    if (dEl) dEl.textContent = cd.days;
    if (hEl) hEl.textContent = cd.hours;
    if (mEl) mEl.textContent = cd.mins;
    if (sEl) sEl.textContent = cd.secs;
  }, 1000);
}

function bindRaidCardsTilt3D(grid) {
  const cards = grid.querySelectorAll(".raid-card");
  cards.forEach((card, idx) => {
    card.addEventListener("mouseenter", () => {
      card.classList.add("is-tilting");
      playCardHoverSound(idx);
    });
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const px = Math.max(0, Math.min(1, x / rect.width));
      const py = Math.max(0, Math.min(1, y / rect.height));
      const rotateY = (px - 0.5) * 11; // ±5.5 deg
      const rotateX = (0.5 - py) * 10; // ±5 deg
      card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      card.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px) scale(1.012)`;
    });
    card.addEventListener("mouseleave", () => {
      card.classList.remove("is-tilting");
      card.style.transform = "";
    });
  });
}

function renderTwoWeekCalendar() {
  const host = document.getElementById("two-week-calendar");
  if (!host) return;

  const activeTz = getActiveLocalTimeZone();
  // Margen de madrugada (hasta las 05:00 AM): la noche del domingo (ej. 00:30 del lunes)
  // sigue contando como la semana que termina para que no desaparezca antes de la raid.
  const logicalNow = new Date(Date.now() - 5 * 3600000);
  const logicalParts = getZoneParts(logicalNow, activeTz);
  const todayMidnight = new Date(
    Number(logicalParts.year),
    Number(logicalParts.month) - 1,
    Number(logicalParts.day)
  );
  const todayKey = toLocalDateKey(logicalNow);

  // Lunes de la semana actual (en España la semana empieza en lunes: 1..7)
  const dayOfWeek = todayMidnight.getDay(); // 0=Dom, 1=Lun...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const startOfCurrentWeek = new Date(todayMidnight);
  startOfCurrentWeek.setDate(todayMidnight.getDate() + diffToMonday + state.calendarWeekOffset * 7);

  // Agrupar raids por "noche de raideo" YYYY-MM-DD (madrugada 00:00–04:59 local cuenta en el día anterior)
  const raidsByDay = new Map();
  for (const r of store.raids) {
    const key = toRaidNightDateKey(r.raid_date);
    if (!key) continue;
    if (!raidsByDay.has(key)) raidsByDay.set(key, []);
    raidsByDay.get(key).push(r);
  }

  const weeks =
    state.calendarWeekOffset === 0
      ? [
          { title: "Semana Actual", offsetDays: 0 },
          { title: "Próxima Semana", offsetDays: 7 }
        ]
      : [
          {
            title:
              state.calendarWeekOffset < 0
                ? `Hace ${Math.abs(state.calendarWeekOffset)} sem.`
                : `En ${state.calendarWeekOffset} sem.`,
            offsetDays: 0
          },
          {
            title:
              state.calendarWeekOffset + 1 === 0
                ? "Semana Actual"
                : state.calendarWeekOffset + 1 < 0
                ? `Hace ${Math.abs(state.calendarWeekOffset + 1)} sem.`
                : `En ${state.calendarWeekOffset + 1} sem.`,
            offsetDays: 7
          }
        ];

  const dayNames = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

  const weeksHtml = weeks
    .map((wk) => {
      const days = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(startOfCurrentWeek);
        d.setDate(startOfCurrentWeek.getDate() + wk.offsetDays + i);
        days.push(d);
      }

      const rangeLabel = `${days[0].toLocaleDateString("es-ES", {
        day: "numeric",
        month: "short"
      })} – ${days[6].toLocaleDateString("es-ES", { day: "numeric", month: "short" })}`;

      const cellsHtml = days
        .map((d) => {
          const pad = (n) => String(n).padStart(2, "0");
          const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
          const dayRaids = (raidsByDay.get(key) || []).sort(
            (a, b) => new Date(a.raid_date) - new Date(b.raid_date)
          );
          const hasRaids = dayRaids.length > 0;
          const isToday = key === todayKey;
          const isPast = d.getTime() < todayMidnight.getTime();
          const hasHeroic = dayRaids.some((r) => INSTANCE_TEMPLATES[r.instance_key]?.heroic);
          const allFinished =
            hasRaids && dayRaids.every((r) => r.status === "completed" || r.status === "cancelled");
          const hasCompleted = dayRaids.some((r) => r.status === "completed");
          const allRaidOff = hasRaids && dayRaids.every((r) => r.status === "cancelled");
          const isSelected = state.selectedDayKey === key;
          const canCreateHere = !hasRaids && store.isStaff();
          const isClickable = hasRaids || canCreateHere;

          const pillsHtml = hasRaids
            ? `<div class="day-raid-pills">
                ${dayRaids
                  .map((r) => {
                    const tpl = INSTANCE_TEMPLATES[r.instance_key] || {
                      short: r.instance_key.toUpperCase(),
                      heroic: false
                    };
                    const mine =
                      store.profile &&
                      store.signups.some(
                        (s) => s.raid_id === r.id && s.profile_id === store.profile.id && s.status !== "absent"
                      );
                    const serverTime = formatTimeOnlyInZone(r.raid_date, "UTC");
                    const localTime = formatShortTime(r.raid_date);
                    const isIccRaid =
                      /^icc/i.test(r.instance_key || "") || /\bicc\b/i.test(r.title || "");
                    const isFarmRun = /\bfarm\b/i.test(r.title || "");
                    const iccBadgeHtml = isIccRaid
                      ? `<span class="day-pill-mode ${isFarmRun ? "farm" : "lk"}">${isFarmRun ? "FARM" : "x LK"}</span>`
                      : "";
                    const isRaidCompleted = r.status === "completed";
                    const isRaidOff = r.status === "cancelled";
                    const isRaidElapsed = new Date(r.raid_date).getTime() < Date.now();
                    const pillStateClass = isRaidOff
                      ? "is-raidoff"
                      : isRaidCompleted
                      ? "is-completed"
                      : isRaidElapsed || isPast
                      ? "is-elapsed"
                      : "";
                    const stateTagHtml = isRaidOff
                      ? `<span class="day-pill-status raidoff">RAID-OFF</span>`
                      : isRaidCompleted
                      ? `<span class="day-pill-status completed">COMPLETADA</span>`
                      : isRaidElapsed || isPast
                      ? `<span class="day-pill-status elapsed">PASADA</span>`
                      : "";
                    const rightIcon = isRaidOff
                      ? "🚫"
                      : isRaidCompleted
                      ? "🏁"
                      : mine
                      ? "✅"
                      : "⚔️";
                    const titleParts = [
                      r.title,
                      isRaidOff
                        ? `🚫 RAID-OFF${r.raidoff_reason ? `: ${r.raidoff_reason}` : ""}`
                        : isRaidCompleted
                        ? "🏁 Completada"
                        : isRaidElapsed || isPast
                        ? "⌛ Fecha pasada (pendiente de cerrar)"
                        : mine
                        ? "✅ Apuntado"
                        : "⚔️ Abierta",
                      `${serverTime} Server (UTC) / ${localTime} Local`
                    ];
                    return `
                      <span class="day-raid-pill ${tpl.heroic ? "heroic" : ""} ${pillStateClass}" data-cal-raid="${escapeHtml(r.id)}" title="${escapeHtml(titleParts.join(" · "))}">
                        <span class="day-raid-pill-main">${escapeHtml(localTime)} ${escapeHtml(tpl.short)}${iccBadgeHtml}${stateTagHtml}</span>
                        <span>${rightIcon}</span>
                      </span>
                    `;
                  })
                  .join("")}
              </div>`
            : `<span class="day-empty-hint">${canCreateHere ? "+ Programar" : "Sin raids"}</span>`;

          const titleAttr = hasRaids
            ? dayRaids.length === 1
              ? `Abrir sala: ${dayRaids[0].title}`
              : `${dayRaids.length} raids este día · Clic para filtrar o elige una banda`
            : canCreateHere
            ? `Programar raid el ${d.toLocaleDateString("es-ES")}`
            : "Sin raids programadas";

          return `
            <button
              type="button"
              class="day-btn ${hasRaids ? "has-raids" : ""} ${hasHeroic ? "has-heroic" : ""} ${
            allFinished ? "is-finished-day" : ""
          } ${allRaidOff ? "has-raidoff" : hasCompleted && allFinished ? "has-completed" : ""} ${
            isToday ? "is-today" : ""
          } ${isPast ? "is-past" : ""} ${isSelected ? "is-selected-day" : ""} ${isClickable ? "clickable" : ""}"
              data-cal-day="${key}"
              title="${escapeHtml(titleAttr)}"
              ${!isClickable ? "disabled" : ""}
            >
              <div class="day-btn-top">
                <span class="day-name">${dayNames[d.getDay()]}</span>
                <div style="display:flex; align-items:center; gap:4px;">
                  ${isToday ? `<span class="today-tag">HOY</span>` : ""}
                  <span class="day-num">${d.getDate()}</span>
                </div>
              </div>
              ${pillsHtml}
            </button>
          `;
        })
        .join("");

      return `
        <div class="week-block">
          <div class="week-label">
            <span>${wk.title}</span>
            <span style="font-weight:500; color:var(--text-dim);">${escapeHtml(rangeLabel)}</span>
          </div>
          <div class="week-days-grid">${cellsHtml}</div>
        </div>
      `;
    })
    .join("");

  host.innerHTML = `
    <div class="two-week-header">
      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <h3>📆 Agenda de Raideos</h3>
        <div style="display:flex; align-items:center; gap:5px;">
          <button type="button" class="btn btn-sm" id="btn-cal-prev-week" title="Semana anterior">◀</button>
          <button type="button" class="btn btn-sm ${state.calendarWeekOffset === 0 ? "btn-ice" : ""}" id="btn-cal-today-week">Hoy</button>
          <button type="button" class="btn btn-sm" id="btn-cal-next-week" title="Semana siguiente">▶</button>
        </div>
      </div>
      <div class="calendar-legend">
        <span>🟦 Hoy</span>
        <span>🟨 Próxima Raid</span>
        <span>🟥 Heroico</span>
        <span>✅ Apuntado</span>
        <span>🏁 Completada</span>
        <span>🚫 Raid-Off</span>
      </div>
    </div>
    ${weeksHtml}
  `;

  document.getElementById("btn-cal-prev-week")?.addEventListener("click", () => {
    state.calendarWeekOffset -= 1;
    renderTwoWeekCalendar();
  });
  document.getElementById("btn-cal-today-week")?.addEventListener("click", () => {
    state.calendarWeekOffset = 0;
    renderTwoWeekCalendar();
  });
  document.getElementById("btn-cal-next-week")?.addEventListener("click", () => {
    state.calendarWeekOffset += 1;
    renderTwoWeekCalendar();
  });

  // Clic directo en una pill de raid dentro del día -> abre la Sala de Raid
  host.querySelectorAll("[data-cal-raid]").forEach((pill) => {
    pill.addEventListener("click", (e) => {
      e.stopPropagation();
      playClickSound();
      state.selectedRaidId = pill.dataset.calRaid;
      switchTab("raid-room");
    });
  });

  // Clic en el botón del día
  host.querySelectorAll(".day-btn[data-cal-day]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dayKey = btn.dataset.calDay;
      const dayRaids = raidsByDay.get(dayKey) || [];
      if (dayRaids.length === 1) {
        playClickSound();
        state.selectedRaidId = dayRaids[0].id;
        switchTab("raid-room");
      } else if (dayRaids.length > 1) {
        playClickSound();
        state.selectedDayKey = state.selectedDayKey === dayKey ? null : dayKey;
        if (state.selectedDayKey && dayRaids.every((r) => r.status === "completed" || r.status === "cancelled")) {
          state.showCompletedRaids = true;
        }
        renderCalendarView();
      } else if (store.isStaff()) {
        playClickSound();
        // Al programar en un día (ej. MAR 15), por defecto se prepara la noche de ese día (00:00 Server = madrugada siguiente)
        const preset = fromZoneDatetimeLocalValue(`${addDaysToDateKey(dayKey, 1)}T00:00`, "UTC");
        openRaidModal(null, preset);
      }
    });
  });
}

function renderCalendarView() {
  renderNextRaidCountdown();
  renderTwoWeekCalendar();

  const dayFilterBar = document.getElementById("calendar-day-filter-bar");
  if (state.selectedDayKey) {
    const [y, m, d] = state.selectedDayKey.split("-").map(Number);
    const label = new Date(y, m - 1, d).toLocaleDateString("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long"
    });
    dayFilterBar.className = "day-filter-bar";
    dayFilterBar.innerHTML = `
      <span>📅 Mostrando raids del <strong>${escapeHtml(label)}</strong></span>
      <button class="btn btn-sm" id="btn-clear-day-filter">Ver todos los días ✕</button>
    `;
    document.getElementById("btn-clear-day-filter")?.addEventListener("click", () => {
      state.selectedDayKey = null;
      renderCalendarView();
    });
  } else {
    dayFilterBar.className = "hidden";
    dayFilterBar.innerHTML = "";
  }

  const raids = store.raids.filter((r) => {
    if (state.selectedDayKey && toRaidNightDateKey(r.raid_date) !== state.selectedDayKey) return false;
    if (state.calendarFilter === "open") return r.status === "open";
    if (state.calendarFilter === "25") return r.size === 25;
    if (state.calendarFilter === "10") return r.size === 10;
    if (state.calendarFilter === "mine") {
      return store.signups.some(
        (s) => s.raid_id === r.id && store.profile && s.profile_id === store.profile.id
      );
    }
    return true;
  });

  const openRaidsCount = store.raids.filter((r) => r.status === "open").length;
  const mySignupsCount = store.profile
    ? store.signups.filter((s) => s.profile_id === store.profile.id && s.status !== "absent").length
    : 0;
  const totalGuildChars = store.characters.filter((c) => c.is_guild).length;

  document.getElementById("calendar-kpis").innerHTML = `
    <div class="kpi-card">
      <span class="kpi-label">Raids Abiertas</span>
      <span class="kpi-value">${openRaidsCount}</span>
      <span class="kpi-sub">${store.raids.length} programadas en total</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Tus Inscripciones</span>
      <span class="kpi-value">${mySignupsCount}</span>
      <span class="kpi-sub">${escapeHtml(store.profile?.guild_rank_label || "Sin sesión")}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">PJs en Hermandad</span>
      <span class="kpi-value">${totalGuildChars}</span>
      <span class="kpi-sub">${store.characters.length} fichas totales en censo</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Estándar ICC Core</span>
      <span class="kpi-value" style="color: var(--gold);">5.4 / 5.8</span>
      <span class="kpi-sub">GS recomendado 25N / 25H</span>
    </div>
  `;

  const isFinishedRaid = (r) => r.status === "completed" || r.status === "cancelled";
  const activeRaids = raids.filter((r) => !isFinishedRaid(r));
  const finishedRaids = raids
    .filter((r) => isFinishedRaid(r))
    .sort((a, b) => new Date(b.raid_date) - new Date(a.raid_date));

  const grid = document.getElementById("raids-grid");
  const completedHost = document.getElementById("completed-raids-section");

  if (activeRaids.length === 0 && finishedRaids.length === 0) {
    if (completedHost) {
      completedHost.className = "completed-raids-section hidden";
      completedHost.innerHTML = "";
    }
    const isFreshEmptyDb =
      store.isOnlineMode &&
      store.isAdmin() &&
      store.raids.length === 0 &&
      store.characters.length === 0;
    const canProgramHere = store.raids.length === 0 && store.isStaff();

    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <h3>${store.raids.length === 0 ? "No hay raids programadas todavía" : "No hay raids para este filtro"}</h3>
        <p style="margin-top:6px;">
          ${
            isFreshEmptyDb
              ? "La base de datos está lista. Puedes cargar ahora el censo oficial de World of Wanos y las raids de ejemplo en 1 clic:"
              : canProgramHere
              ? "El censo ya está cargado. Pulsa en + Programar Raid (o haz clic en un día del calendario de arriba) para crear la primera banda real."
              : "Prueba otro filtro o espera a que un Oficial / Coronel programe la próxima banda."
          }
        </p>
        ${
          isFreshEmptyDb
            ? `<button class="btn btn-gold" id="btn-empty-seed-supabase" style="margin-top:12px;">🌱 Cargar Censo Oficial y Raids en Supabase</button>`
            : canProgramHere
            ? `<button class="btn btn-gold" id="btn-empty-create-raid" style="margin-top:12px;">+ Programar Raid</button>`
            : ""
        }
      </div>
    `;
    document.getElementById("btn-empty-seed-supabase")?.addEventListener("click", async () => {
      try {
        await store.seedOfficialDataToSupabase();
        showToast("¡Censo oficial y raids iniciales subidos a Supabase!");
      } catch (err) {
        showToast(`Error cargando datos: ${err.message}`, true);
      }
    });
    document.getElementById("btn-empty-create-raid")?.addEventListener("click", () => openRaidModal(null));
    return;
  }

  if (activeRaids.length === 0) {
    if (state.selectedDayKey) {
      grid.innerHTML = "";
    } else {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>No hay raids activas o próximas para este filtro</h3>
          <p style="margin-top:6px;">
            Tienes <strong>${finishedRaids.length}</strong> raid${finishedRaids.length === 1 ? "" : "s"} finalizada${finishedRaids.length === 1 ? "" : "s"} en el historial desplegable de abajo.
          </p>
          ${
            store.isStaff()
              ? `<button class="btn btn-gold" id="btn-empty-create-raid" style="margin-top:12px;">+ Programar Raid</button>`
              : ""
          }
        </div>
      `;
      document.getElementById("btn-empty-create-raid")?.addEventListener("click", () => openRaidModal(null));
    }
  } else {
    grid.innerHTML = activeRaids.map((raid) => renderRaidCard(raid)).join("");
    bindRaidGridEvents(grid);
  }

  if (completedHost) {
    if (finishedRaids.length === 0) {
      completedHost.className = "completed-raids-section hidden";
      completedHost.innerHTML = "";
    } else {
      const isExpanded = Boolean(state.showCompletedRaids);

      completedHost.className = `completed-raids-section ${isExpanded ? "is-open" : ""}`;
      completedHost.innerHTML = `
        <button
          type="button"
          class="completed-raids-toggle"
          id="btn-toggle-completed-raids"
          aria-expanded="${isExpanded ? "true" : "false"}"
        >
          <div class="completed-raids-toggle-left">
            <span class="completed-raids-arrow">${isExpanded ? "▾" : "▸"}</span>
            <span class="completed-raids-title">🏁 Raids Finalizadas</span>
            <span class="completed-raids-count">${finishedRaids.length}</span>
          </div>
          <span class="completed-raids-hint">${isExpanded ? "Ocultar historial" : "Mostrar historial"}</span>
        </button>
        ${
          isExpanded
            ? `<div class="raids-grid completed-raids-grid" id="completed-raids-grid">
                 ${finishedRaids.map((raid) => renderRaidCard(raid)).join("")}
               </div>`
            : ""
        }
      `;

      document.getElementById("btn-toggle-completed-raids")?.addEventListener("click", () => {
        playClickSound();
        state.showCompletedRaids = !isExpanded;
        renderCalendarView();
      });

      const completedGrid = document.getElementById("completed-raids-grid");
      if (completedGrid) {
        bindRaidGridEvents(completedGrid);
      }
    }
  }
}

function bindRaidGridEvents(containerEl) {
  bindRaidCardsTilt3D(containerEl);

  containerEl.querySelectorAll("[data-open-raid]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playClickSound();
      state.selectedRaidId = btn.dataset.openRaid;
      switchTab("raid-room");
    });
  });

  containerEl.querySelectorAll("[data-open-raid-report]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playClickSound();
      openRaidReportInRoom(btn.dataset.openRaidReport, btn.dataset.reportKey || "coach");
    });
  });

  containerEl.querySelectorAll("[data-edit-raid]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const raid = store.raids.find((r) => r.id === btn.dataset.editRaid);
      if (raid) openRaidModal(raid);
    });
  });

  containerEl.querySelectorAll("[data-quick-signup]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedRaidId = btn.dataset.quickSignup;
      switchTab("raid-room");
    });
  });
}

function renderRaidCard(raid) {
  const tpl = INSTANCE_TEMPLATES[raid.instance_key] || {
    label: raid.instance_key.toUpperCase(),
    short: raid.instance_key.toUpperCase(),
    heroic: false
  };
  const slots = raid.slots_config || { tank: 2, healer: 5, ranged: 9, melee: 9 };
  const signups = store.signups.filter((s) => s.raid_id === raid.id);
  const core = signups.filter((s) => s.roster_bucket === "core" && s.status !== "absent");

  const counts = {
    tank: core.filter((s) => s.role === "tank").length,
    healer: core.filter((s) => s.role === "healer").length,
    ranged: core.filter((s) => s.role === "ranged").length,
    melee: core.filter((s) => s.role === "melee").length
  };

  const pct = Math.min(100, Math.round((core.length / raid.size) * 100));
  const statusLabels = {
    open: "Abierta",
    locked: "Cerrada / Lista",
    completed: "Completada",
    cancelled: "🚫 Raid-Off"
  };

  const mySignup = store.profile
    ? signups.find((s) => s.profile_id === store.profile.id)
    : null;

  const myBanner = mySignup
    ? `<div class="my-signup-banner">
        <span>✅ Apuntado: <strong style="color:${getClassColor(mySignup.class_key)}">${escapeHtml(
        mySignup.char_name
      )}</strong> (${escapeHtml(mySignup.spec)})</span>
        <span>${mySignup.roster_bucket === "bench" ? "Banquillo" : `G${mySignup.group_number}`}</span>
       </div>`
    : "";

  const activeTz = getActiveLocalTimeZone();
  const tzAbbr = getShortTzAbbr(raid.raid_date, activeTz);
  const nightKey = toRaidNightDateKey(raid.raid_date);
  const literalKey = toLocalDateKey(raid.raid_date);
  const nightTagHtml =
    nightKey && literalKey && nightKey !== literalKey
      ? `<div style="font-size:11.5px; color:#c4b5fd; margin-top:2px;">🌙 Noche del <strong>${escapeHtml(
          formatDateKeyShort(nightKey)
        )}</strong> (madrugada siguiente)</div>`
      : "";

  const isFinished = raid.status === "completed" || raid.status === "cancelled";

  const raidOffCardNote =
    raid.status === "cancelled"
      ? `<div class="raidoff-card-note">
           <strong>🚫 Raid-Off (sin ID semanal):</strong> ${escapeHtml(
             (raid.raidoff_reason || "").trim() || "No se pudo montar la banda."
           )}
         </div>`
      : "";

  return `
    <article class="raid-card ${tpl.heroic ? "heroic" : ""} ${raid.status === "locked" ? "locked" : ""} ${isFinished ? "finished" : ""} ${raid.status === "cancelled" ? "raidoff" : ""}">
      <div>
        <div class="raid-card-top">
          <span class="raid-instance-badge ${tpl.heroic ? "heroic" : ""}">${escapeHtml(tpl.short)} · ${raid.size}J</span>
          <span class="raid-status-pill ${escapeHtml(raid.status)}">${statusLabels[raid.status] || raid.status}</span>
        </div>
        <h3 class="raid-card-title">${escapeHtml(raid.title)}</h3>
      </div>

      ${raidOffCardNote}

      <div class="dual-time-box">
        <div class="time-line">
          <span><span class="time-tag server">Server (UTC)</span> <strong>${escapeHtml(
            formatRaidServerDate(raid.raid_date)
          )}</strong></span>
          <span class="raid-countdown">${escapeHtml(getCountdownLabel(raid.raid_date))}</span>
        </div>
        <div class="time-line">
          <span><span class="time-tag local">Local (${escapeHtml(tzAbbr)})</span> <strong>${escapeHtml(
            formatRaidDate(raid.raid_date)
          )}</strong></span>
        </div>
        ${nightTagHtml}
      </div>

      <div class="raid-meta-line">
        <span>⚔️ GS mín: <strong>${formatGsShort(raid.min_gs)}</strong></span>
        <span>🎲 ${escapeHtml((raid.loot_rules && raid.loot_rules.trim()) || tpl.defaultLoot || "MS > OS")}</span>
      </div>

      <div class="role-progress-grid">
        <div class="role-mini-box">🛡️ Tank<strong>${counts.tank}/${slots.tank}</strong></div>
        <div class="role-mini-box">💚 Heal<strong>${counts.healer}/${slots.healer}</strong></div>
        <div class="role-mini-box">🏹 Ranged<strong>${counts.ranged}/${slots.ranged}</strong></div>
        <div class="role-mini-box">🗡️ Melee<strong>${counts.melee}/${slots.melee}</strong></div>
      </div>

      <div>
        <div style="display:flex; justify-content:space-between; font-size:12px; color:var(--text-muted); margin-bottom:4px;">
          <span>Core ocupado</span>
          <strong>${core.length} / ${raid.size} (${pct}%)</strong>
        </div>
        <div class="raid-progress-bar">
          <div class="raid-progress-fill" style="width:${pct}%"></div>
        </div>
      </div>

      ${myBanner}

      <div class="raid-card-actions">
        <button class="btn ${isFinished ? "" : "btn-gold"} btn-sm" data-open-raid="${escapeHtml(raid.id)}" style="flex:1;">
          ${isFinished ? "👁️ Ver Sala" : "⚔️ Abrir Sala & Apuntarme"}
        </button>
        ${
          isFinished
            ? Object.entries(RAID_REPORT_SLOTS)
                .filter(([, slot]) => (raid[slot.field] || "").trim())
                .map(
                  ([key, slot]) =>
                    `<button class="btn ${key === "lore" ? "btn-lore" : "btn-ice"} btn-sm" data-open-raid-report="${escapeHtml(
                      raid.id
                    )}" data-report-key="${escapeHtml(key)}" title="${escapeHtml(slot.cardBtnTitle)}">${escapeHtml(
                      slot.cardBtnLabel
                    )}</button>`
                )
                .join("")
            : ""
        }
        ${
          store.isStaff() && (!isFinished || isRaidAdminUnlocked(raid))
            ? `<button class="btn btn-sm" data-edit-raid="${escapeHtml(raid.id)}" title="Editar raid">✏️</button>`
            : ""
        }
      </div>
    </article>
  `;
}

// ----------------------------------------------------------------------------
// VISTA 2: SALA DE RAID (INSCRIPCIÓN + ROLES + GRUPOS 5x5 + SINERGIAS)
// ----------------------------------------------------------------------------
function isRaidArchived(raid) {
  return Boolean(raid && (raid.status === "completed" || raid.status === "cancelled"));
}

function isRaidAdminUnlocked(raid) {
  return Boolean(raid && store.isMaintainer() && state.unlockedFinishedRaids[raid.id]);
}

function canEditRaidNow(raid) {
  if (!raid) return false;
  if (isRaidArchived(raid)) return isRaidAdminUnlocked(raid);
  return store.isStaff();
}

function renderRaidRoomView() {
  const container = document.getElementById("raid-room-container");
  const raid =
    store.raids.find((r) => r.id === state.selectedRaidId) ||
    store.raids.find((r) => r.status !== "completed" && r.status !== "cancelled") ||
    store.raids[0];

  if (!raid) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>No hay ninguna raid seleccionada</h3>
        <p style="margin-top:6px;">Crea una nueva raid desde el Calendario para empezar a organizar la banda.</p>
      </div>
    `;
    return;
  }

  state.selectedRaidId = raid.id;
  const tpl = INSTANCE_TEMPLATES[raid.instance_key] || { short: raid.instance_key, heroic: false };
  const signups = store.signups.filter((s) => s.raid_id === raid.id);
  const core = signups.filter((s) => s.roster_bucket === "core" && s.status !== "absent");
  const bench = signups.filter((s) => s.roster_bucket === "bench" && s.status !== "absent");
  const absent = signups.filter((s) => s.roster_bucket === "absent" || s.status === "absent");

  const gsValues = core.map((s) => Number(s.gs)).filter((v) => !Number.isNaN(v) && v > 0);
  const avgGs = gsValues.length
    ? Math.round(gsValues.reduce((a, b) => a + b, 0) / gsValues.length)
    : 0;
  const aptBadge =
    avgGs >= 5800
      ? `<span class="gs-badge high">Apto 25H ⚔️</span>`
      : avgGs >= 5400
      ? `<span class="gs-badge ready">Apto 25N 🛡️</span>`
      : `<span class="gs-badge low">Bajo GS ⚠️</span>`;

  const syn = evaluateRaidSynergies(raid, core);
  const synOk = syn.requiredCount > 0 && syn.requiredCovered === syn.requiredCount;

  const raidOptionsHtml = store.raids
    .map(
      (r) =>
        `<option value="${escapeHtml(r.id)}" ${r.id === raid.id ? "selected" : ""}>${escapeHtml(
          r.title
        )} (${escapeHtml(formatRaidDate(r.raid_date))})</option>`
    )
    .join("");

  const isArchived = isRaidArchived(raid);
  const adminUnlocked = isRaidAdminUnlocked(raid);
  const canEdit = canEditRaidNow(raid);
  const isRaidOff = raid.status === "cancelled";

  const staffControls = canEdit
    ? `
      <select class="select" id="raid-status-select" style="width:auto;">
        <option value="open" ${raid.status === "open" ? "selected" : ""}>🟢 Abierta</option>
        <option value="locked" ${raid.status === "locked" ? "selected" : ""}>🔒 Cerrada / Lista</option>
        <option value="completed" ${raid.status === "completed" ? "selected" : ""}>🏁 Completada</option>
        <option value="cancelled" ${raid.status === "cancelled" ? "selected" : ""}>🚫 Raid-Off</option>
      </select>
      ${
        !isRaidOff && store.isStaff()
          ? `<button class="btn btn-danger btn-sm" id="btn-mark-raidoff" title="Marcar que la raid no se montó y anular su bloqueo de ID semanal">🚫 Raid-Off</button>`
          : ""
      }
      <button class="btn btn-sm" id="btn-edit-active-raid" title="Editar detalles, fecha u hora de esta raid">✏️ Editar Raid</button>
      <button class="btn btn-ice btn-sm" id="btn-import-mrt" title="Importar XML exportado por Mizus RaidTracker">📥 Importar Log MRT</button>
      <button class="btn btn-gold btn-sm" id="btn-recruit-from-census">+ Reclutar del Censo</button>
    `
    : "";

  const raidOffActionBtn = isRaidOff
    ? store.isCensusEditor()
      ? `<button class="btn btn-warn btn-sm" id="btn-edit-raidoff" title="Editar comentario o revertir Raid-Off (Coroneles y Admin)">✏️ Modificar Raid-Off</button>`
      : ""
    : !canEdit && !isArchived && store.isStaff()
    ? `<button class="btn btn-danger btn-sm" id="btn-mark-raidoff" title="Marcar que la raid no se montó y anular su bloqueo de ID semanal">🚫 Raid-Off</button>`
    : "";

  const adminUnlockBtn =
    isArchived && store.isMaintainer()
      ? adminUnlocked
        ? `<button class="btn btn-sm btn-danger" id="btn-toggle-admin-raid-unlock" title="Volver a bloquear edición de esta raid finalizada">🔒 Bloquear edición</button>`
        : `<button class="btn btn-sm btn-gold" id="btn-toggle-admin-raid-unlock" title="Exclusivo del creador/mantenedor: activar temporalmente los controles de reclutamiento y edición de esta raid finalizada">🔓 Activar edición</button>`
      : "";

  const effectiveLoot = (raid.loot_rules && raid.loot_rules.trim()) || tpl.defaultLoot || "MS > OS";
  const fullRules = typeof getFullLootRulesForRaid === "function" ? getFullLootRulesForRaid(raid) : [];
  const fullRulesHtml = fullRules
    .map((rule, idx) => `<li><strong>(${idx + 1})</strong> ${escapeHtml(rule)}</li>`)
    .join("");

  container.innerHTML = `
    <div class="raid-selector-bar">
      <label style="font-size:12.5px; color:var(--text-muted); font-weight:600;">Raid activa:</label>
      <select class="select" id="room-raid-switcher" style="max-width:440px;">${raidOptionsHtml}</select>
      <button class="btn btn-sm" id="btn-back-calendar">← Volver al Calendario</button>
    </div>

    <div class="raid-room-header">
      <div style="min-width:0; flex:1;">
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:6px;">
          <span class="raid-instance-badge ${tpl.heroic ? "heroic" : ""}">${escapeHtml(tpl.short)} · ${raid.size} Jugadores</span>
          <span class="raid-status-pill ${escapeHtml(raid.status)}">${
            isRaidOff ? "🚫 RAID-OFF" : escapeHtml(raid.status.toUpperCase())
          }</span>
          <span class="time-tag server">Server: ${escapeHtml(formatRaidServerDate(raid.raid_date))} (UTC)</span>
          <span class="time-tag local">Local: ${escapeHtml(formatRaidDate(raid.raid_date))}</span>
        </div>
        <h2 class="section-title" style="font-size:1.4rem;">${escapeHtml(raid.title)}</h2>
        <p style="font-size:13px; color:var(--text-muted); margin-top:4px;">
          <strong>🎲 Botín (resumen):</strong> <span style="color:#e6edf7;">${escapeHtml(effectiveLoot)}</span> · <strong>GS mín:</strong> ${formatGsShort(raid.min_gs)}
        </p>
        ${
          raid.description
            ? `<p style="font-size:13px; color:#cbd5e1; margin-top:4px;">${escapeHtml(raid.description)}</p>`
            : ""
        }
        ${
          fullRules.length
            ? `<details class="raid-rules-box">
                 <summary>
                   <span>📜 Ver reglas completas de ${escapeHtml(tpl.short)} (${fullRules.length} normas)</span>
                   <button type="button" class="btn btn-sm" id="btn-copy-loot-rules" title="Copiar reglas completas para Discord" style="padding:2px 8px; font-size:11px;">📋 Copiar reglas</button>
                 </summary>
                 <ol class="raid-rules-list">${fullRulesHtml}</ol>
               </details>`
            : ""
        }
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
        ${staffControls}
        ${raidOffActionBtn}
        <button class="btn btn-ice btn-sm" id="btn-open-synergies">✨ Sinergias (${syn.requiredCovered}/${syn.requiredCount} esenciales)</button>
        <button class="btn btn-sm" id="btn-copy-discord">📋 Copiar Discord</button>
        ${
          canEdit
            ? `<button class="btn btn-discord btn-sm" id="btn-webhook-discord">📣 Anunciar Discord</button>`
            : ""
        }
        ${adminUnlockBtn}
      </div>
    </div>

    ${
      isArchived && adminUnlocked
        ? `<div class="admin-unlock-banner">
             🔓 <strong>Modo edición Admin activo:</strong> puedes reclutar, mover grupos o ajustar jugadores en esta raid finalizada. Pulsa <strong>🔒 Bloquear edición</strong> cuando termines.
           </div>`
        : ""
    }

    ${
      isRaidOff
        ? `<div class="raidoff-banner">
             <div class="raidoff-banner-main">
               <div class="raidoff-banner-title">🚫 RAID-OFF — Esta banda no se montó</div>
               <p class="raidoff-banner-reason">${escapeHtml(
                 (raid.raidoff_reason || "").trim() || "No se especificó motivo."
               )}</p>
               <div class="raidoff-banner-meta">
                 <span>✅ Los jugadores apuntados <strong>no cuentan con ID semanal</strong> por esta convocatoria.</span>
                 ${
                   raid.raidoff_by_name
                     ? (() => {
                         const myDiscord = [
                           store.profile?.discord_global_name,
                           store.profile?.discord_username
                         ]
                           .filter(Boolean)
                           .map((s) => String(s).toLowerCase());
                         const resolvedAuthor = myDiscord.includes(String(raid.raidoff_by_name).toLowerCase())
                           ? store.getCurrentPlayerDisplayName()
                           : raid.raidoff_by_name;
                         return `<span> · Marcada por <strong>${escapeHtml(resolvedAuthor)}</strong>${
                           raid.raidoff_at ? ` (${escapeHtml(formatRaidDate(raid.raidoff_at))})` : ""
                         }</span>`;
                       })()
                     : ""
                 }
               </div>
             </div>
             ${
               store.isCensusEditor()
                 ? `<button type="button" class="btn btn-warn btn-sm" id="btn-banner-edit-raidoff">✏️ Editar / Revertir</button>`
                 : ""
             }
           </div>`
        : ""
    }

    ${renderPlayerSignupBox(raid, signups, adminUnlocked)}

    ${renderRaidMrtBanner(raid)}

    <div class="kpi-strip">
      <div class="kpi-card">
        <span class="kpi-label">Core Banda</span>
        <span class="kpi-value">${core.length} / ${raid.size}</span>
        <span class="kpi-sub">${bench.length} banquillo · ${absent.length} ausentes</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">GS Medio Core</span>
        <span class="kpi-value">${avgGs ? formatGsShort(avgGs) : "—"}</span>
        <span class="kpi-sub">${avgGs ? aptBadge : "Sin datos"}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Sinergias (${escapeHtml(tpl.short)} · ${raid.size}J)</span>
        <span class="kpi-value" style="color:${synOk ? "#6ee7b7" : "#fcd34d"}">${syn.requiredCovered} / ${syn.requiredCount}</span>
        <span class="kpi-sub">${syn.totalCovered}/${syn.totalCount} totales (adaptado a ${raid.size}J)</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Vista de Banda</span>
        <div style="display:flex; gap:6px; margin-top:4px;">
          <button class="btn btn-sm ${state.raidViewMode === "roles" ? "btn-gold" : ""}" id="btn-mode-roles">📋 Roles</button>
          <button class="btn btn-sm ${state.raidViewMode === "groups" ? "btn-gold" : ""}" id="btn-mode-groups">🛡️ Grupos 5x5</button>
        </div>
      </div>
    </div>

    ${
      state.raidViewMode === "groups"
        ? renderGroups5x5View(raid, core, bench)
        : renderRolesTablesView(raid, core, bench, absent)
    }

    ${renderAllRaidReportSections(raid)}

    ${renderRaidCommentsSection(raid)}
  `;

  bindRaidRoomEvents(raid, core, bench);
  if (state.scrollToReportKey && RAID_REPORT_SLOTS[state.scrollToReportKey]) {
    const slot = RAID_REPORT_SLOTS[state.scrollToReportKey];
    state.scrollToReportKey = null;
    state[slot.stateExpandedKey] = true;
    const reportEl = document.getElementById(slot.detailsId);
    if (reportEl) {
      reportEl.open = true;
      setTimeout(() => reportEl.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
  }
}

function renderPlayerSignupBox(raid, signups, adminUnlock = false) {
  if (!store.profile) {
    return `
      <div class="signup-box">
        <div class="signup-box-title"><span>💬 Inicia sesión con Discord para apuntarte a esta raid</span></div>
        <p style="font-size:13px; color:var(--text-muted);">Una vez conectado podrás elegir cualquiera de tus PJs, indicar tu especialización y confirmar asistencia.</p>
      </div>
    `;
  }

  if (!store.canSignupRaid(raid, adminUnlock)) {
    const reason =
      raid.status === "completed"
        ? "Esta raid ya ha finalizado y su composición quedó bloqueada tal como se configuró."
        : raid.status === "cancelled"
        ? `Esta raid fue marcada como Raid-Off${
            raid.raidoff_reason ? `: ${raid.raidoff_reason}` : "."
          } Los apuntados no acumulan ID semanal por ella.`
        : raid.status !== "open"
        ? "Las inscripciones están cerradas por un Oficial / Raid Leader."
        : "Necesitas rango de Miembro en el Discord de World of Wanos para apuntarte a esta raid (no admite externos).";
    const lockTitle =
      raid.status === "completed"
        ? "🏁 Raid finalizada"
        : raid.status === "cancelled"
        ? "🚫 Raid-Off (no se montó)"
        : "🔒 Inscripción bloqueada";
    return `
      <div class="signup-box">
        <div class="signup-box-title"><span>${lockTitle}</span></div>
        <p style="font-size:13px; color:var(--text-muted);">${escapeHtml(reason)}</p>
      </div>
    `;
  }

  const myChars = store.characters.filter((c) => c.owner_profile_id === store.profile.id);
  const availableChars = myChars.length ? myChars : [];
  const existingMine = signups.find((s) => s.profile_id === store.profile.id);

  if (availableChars.length === 0) {
    return `
      <div class="signup-box">
        <div class="signup-box-title">
          <span>🧙 Aún no tienes ningún PJ vinculado a tu cuenta</span>
          <button class="btn btn-gold btn-sm" id="btn-go-my-chars">Ir a Mis PJs / Reclamar del Censo</button>
        </div>
        <p style="font-size:13px; color:var(--text-muted);">
          Crea tu personaje o reclama tu ficha existente del censo de World of Wanos para apuntarte en 1 clic.
        </p>
      </div>
    `;
  }

  const defaultChar =
    availableChars.find((c) => existingMine && c.id === existingMine.character_id) ||
    availableChars.find((c) => c.is_main) ||
    availableChars[0];

  const charOptions = availableChars
    .map(
      (c) =>
        `<option value="${escapeHtml(c.id)}" ${c.id === defaultChar.id ? "selected" : ""}>${escapeHtml(
          c.char_name
        )} (${escapeHtml(getClassName(c.class_key))} · ${formatGsShort(c.gs)} GS)</option>`
    )
    .join("");

  const activeSpecs = (WOW_CLASSES[defaultChar.class_key] || WOW_CLASSES.none).specs;
  const currentSpec = existingMine?.spec || defaultChar.spec;
  const specOptions = activeSpecs
    .map((sp) => `<option value="${escapeHtml(sp)}" ${sp === currentSpec ? "selected" : ""}>${escapeHtml(sp)}</option>`)
    .join("");

  const defaultIdConflict = getCharacterIdConflict(defaultChar, raid);

  return `
    <div class="signup-box">
      <div class="signup-box-title">
        <span>⚔️ Inscribirme en ${escapeHtml(raid.title)}</span>
        ${
          existingMine
            ? `<span class="status-pill ${escapeHtml(existingMine.status)}">Ya inscrito como ${escapeHtml(
                existingMine.char_name
              )}</span>`
            : `<span style="font-size:12px; color:var(--text-muted);">Elige tu PJ, spec y estado</span>`
        }
      </div>
      <div class="signup-form-row">
        <div class="form-group">
          <label for="signup-char-select">Personaje</label>
          <select class="select" id="signup-char-select">${charOptions}</select>
        </div>
        <div class="form-group">
          <label for="signup-spec-select">Especialización para la raid</label>
          <select class="select" id="signup-spec-select">${specOptions}</select>
        </div>
        <div class="form-group">
          <label for="signup-status-select">Estado</label>
          <select class="select" id="signup-status-select">
            <option value="confirmed" ${existingMine?.status === "confirmed" ? "selected" : ""}>✅ Confirmado</option>
            <option value="tentative" ${existingMine?.status === "tentative" ? "selected" : ""}>🕒 Duda / Tarde</option>
            <option value="absent" ${existingMine?.status === "absent" ? "selected" : ""}>❌ Ausente</option>
          </select>
        </div>
        <div class="form-group">
          <label for="signup-note-input">Nota (dual, logros, hora...)</label>
          <input class="input" type="text" id="signup-note-input" placeholder="Ej. Puedo ir de heal si falta" value="${escapeHtml(
            existingMine?.notes || ""
          )}" />
        </div>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-gold" id="btn-submit-signup">${existingMine ? "Actualizar" : "Apuntarme"}</button>
        </div>
      </div>
      <div id="signup-id-warning" class="${defaultIdConflict ? "recruit-conflict-badge id-lockout" : "hidden"}" style="margin-top:8px;">
        ${
          defaultIdConflict
            ? `${NO_ENTRY_SVG}<span class="recruit-conflict-text">${buildIdConflictTextHtml(defaultIdConflict)}</span>`
            : ""
        }
      </div>
    </div>
  `;
}

function renderRolesTablesView(raid, core, bench, absent) {
  const slots = raid.slots_config || { tank: 2, healer: 5, ranged: 9, melee: 9 };
  const roleKeys = ["tank", "healer", "ranged", "melee"];

  const rolePanels = roleKeys
    .map((roleKey) => {
      const meta = ROLE_META[roleKey];
      const list = core.filter((s) => s.role === roleKey);
      const cap = slots[roleKey] || 0;
      const isFull = list.length >= cap;

      return `
        <div class="role-panel">
          <div class="role-panel-header">
            <h3>${meta.icon} ${meta.label}</h3>
            <span class="role-count-badge ${isFull ? "full" : ""}">${list.length} / ${cap}</span>
          </div>
          ${renderRosterTable(list, raid, roleKey, cap)}
        </div>
      `;
    })
    .join("");

  const benchPanel = `
    <div class="role-panel full-span">
      <div class="role-panel-header">
        <h3>👥 Reservas / Banquillo</h3>
        <span class="role-count-badge">${bench.length}</span>
      </div>
      ${renderRosterTable(bench, raid)}
    </div>
  `;

  const absentPanel = absent.length
    ? `
      <div class="role-panel full-span">
        <div class="role-panel-header">
          <h3>❌ Ausentes</h3>
          <span class="role-count-badge">${absent.length}</span>
        </div>
        ${renderRosterTable(absent, raid)}
      </div>
    `
    : "";

  return `<div class="roster-sections">${rolePanels}${benchPanel}${absentPanel}</div>`;
}

function renderRosterTable(list, raid, roleKey = null, targetCap = 0) {
  const openSlots =
    roleKey && typeof getRecommendedOpenSlots === "function"
      ? getRecommendedOpenSlots(raid.instance_key, roleKey, list, targetCap)
      : [];

  if (list.length === 0 && openSlots.length === 0) {
    return `<div style="padding:18px; text-align:center; color:var(--text-dim); font-size:13px;">Sin jugadores asignados en este bloque.</div>`;
  }

  const archived = isRaidArchived(raid);
  const canEdit = canEditRaidNow(raid);

  const rows = list
    .map((s, idx) => {
      const color = getClassColor(s.class_key);
      const gsClass = getGsBadgeClass(s.gs, raid.min_gs);
      const statusText = {
        confirmed: "✅ Listo",
        tentative: "🕒 Duda",
        bench: "👥 Reserva",
        absent: "❌ Ausente"
      }[s.status] || s.status;

      const canModify = archived ? canEdit : store.canModifySignup(s, raid);
      const groupNums = Array.from(
        { length: raid.size === 10 ? 2 : raid.size === 40 ? 8 : 5 },
        (_, i) => i + 1
      );
      const staffBtns = canEdit
        ? `
          <select class="select" data-move-group="${escapeHtml(s.id)}" style="width:62px; padding:3px 5px; font-size:11.5px;">
            ${groupNums.map((g) => `<option value="${g}" ${s.group_number === g ? "selected" : ""}>G${g}</option>`).join("")}
          </select>
          <button class="btn btn-sm" data-toggle-bucket="${escapeHtml(s.id)}" title="${
            s.roster_bucket === "core" ? "Pasar a Banquillo" : "Subir a Core"
          }">${s.roster_bucket === "core" ? "⬇️" : "⬆️"}</button>
        `
        : `<span class="rank-tag">G${s.group_number}</span>`;

      const removeBtn = canModify
        ? `<button class="btn btn-sm btn-danger" data-delete-signup="${escapeHtml(s.id)}" title="Quitar inscripción">✕</button>`
        : "";

      const idConflict = s.roster_bucket === "core" && s.status !== "absent" ? getCharacterIdConflict(s, raid) : null;
      const idWarnBadge = idConflict
        ? `<span title="${escapeHtml(
            `${s.char_name} parece haber estado en ${idConflict.raidTitle} el ${idConflict.dayLabel} y probablemente tenga ID`
          )}" style="display:inline-flex; vertical-align:middle; margin-left:5px;">${NO_ENTRY_SVG}</span>`
        : "";

      return `
        <tr>
          <td style="width:32px; color:var(--text-dim);">${idx + 1}</td>
          <td class="char-name-cell">
            <span style="color:${color};">${escapeHtml(s.char_name)}</span>${idWarnBadge}
            ${s.player_name ? `<span class="player-sub">${escapeHtml(s.player_name)}</span>` : ""}
          </td>
          <td>${escapeHtml(s.spec)}</td>
          <td><span class="gs-badge ${gsClass}" title="${s.gs ? `${formatGsShort(s.gs)} GS` : "N/A"}">${formatGsShort(s.gs)}</span></td>
          <td><span class="status-pill ${escapeHtml(s.status)}">${statusText}</span></td>
          <td style="color:var(--text-muted); font-size:12px;">${escapeHtml(s.notes || "—")}</td>
          <td>
            <div style="display:flex; gap:5px; align-items:center; justify-content:flex-end;">
              ${staffBtns}
              ${removeBtn}
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  const emptyRows = openSlots
    .map((slot, idx) => {
      const slotNum = list.length + idx + 1;
      const recColor = getClassColor(slot.classKey);
      const actionCell = canEdit
        ? `<button class="btn btn-sm btn-ice"
              data-recruit-hint="${escapeHtml(slot.spec)}"
              data-recruit-role="${escapeHtml(roleKey || "")}"
              data-recruit-class="${escapeHtml(slot.classKey || "")}"
              data-recruit-alts="${escapeHtml((slot.altClassKeys || []).join(","))}"
              data-recruit-reason="${escapeHtml(slot.reason || "")}"
              title="Reclutar del censo para este hueco">+ Reclutar</button>`
        : `<span style="font-size:11.5px; color:var(--text-dim);">${archived ? "Sin cubrir" : "Abierto"}</span>`;

      return `
        <tr class="roster-empty-slot-row">
          <td style="width:32px; color:var(--text-dim);">${slotNum}</td>
          <td class="char-name-cell">
            <span class="slot-open-label">Hueco libre</span>
            <span class="player-sub">Recomendado</span>
          </td>
          <td><strong style="color:${recColor}; font-size:12.5px;">${escapeHtml(slot.spec)}</strong></td>
          <td><span class="gs-badge slot-req-gs" title="GS mínimo recomendado">≥ ${formatGsShort(raid.min_gs)}</span></td>
          <td><span class="slot-open-pill">Vacante</span></td>
          <td><span class="slot-recommend-reason">${escapeHtml(slot.reason)}</span></td>
          <td style="text-align:right;">
            <div style="display:flex; gap:5px; align-items:center; justify-content:flex-end;">
              ${actionCell}
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  return `
    <div style="overflow-x:auto;">
      <table class="roster-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Personaje</th>
            <th>Especialización</th>
            <th>GS</th>
            <th>Estado</th>
            <th>Notas</th>
            <th style="text-align:right;">Grupo / Acción</th>
          </tr>
        </thead>
        <tbody>${rows}${emptyRows}</tbody>
      </table>
    </div>
  `;
}

function renderGroups5x5View(raid, core, bench) {
  const numGroups = raid.size === 10 ? 2 : raid.size === 40 ? 8 : 5;
  const archived = isRaidArchived(raid);
  const canEdit = canEditRaidNow(raid);
  const groupsHtml = [];

  for (let g = 1; g <= numGroups; g++) {
    const members = core.filter((s) => s.group_number === g);
    const hasShaman = members.some((m) => m.class_key === "shaman");
    const slotsHtml = [];

    for (let i = 0; i < 5; i++) {
      const m = members[i];
      if (m) {
        slotsHtml.push(`
          <div class="group-slot-card ${canEdit ? "draggable" : ""}"
               ${canEdit ? `draggable="true" data-drag-signup="${escapeHtml(m.id)}"` : ""}>
            <div>
              <strong style="color:${getClassColor(m.class_key)}">${escapeHtml(m.char_name)}</strong>
              <span style="display:block; font-size:11px; color:var(--text-muted);">${escapeHtml(m.spec)}</span>
            </div>
            <div style="display:flex; align-items:center; gap:5px;">
              <span class="gs-badge ${getGsBadgeClass(m.gs, raid.min_gs)}">${formatGsShort(m.gs)}</span>
              ${
                canEdit
                  ? `<button class="btn btn-sm" data-toggle-bucket="${escapeHtml(m.id)}" title="Mover a banquillo">⬇️</button>`
                  : ""
              }
            </div>
          </div>
        `);
      } else {
        slotsHtml.push(`<div class="group-slot-empty">${archived && !canEdit ? "Sin cubrir" : "Hueco libre"}</div>`);
      }
    }

    groupsHtml.push(`
      <div class="raid-group-box" data-drop-group="${g}">
        <div class="raid-group-header">
          <span>Grupo ${g} ${hasShaman ? "⚡" : ""}</span>
          <span>${members.length}/5</span>
        </div>
        <div class="raid-group-slots">${slotsHtml.join("")}</div>
      </div>
    `);
  }

  return `
    <div>
      <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:10px;">
        ${
          canEdit
            ? `💡 Como Oficial / Raid Leader, arrastra cualquier jugador entre grupos (G1–G${numGroups}) para optimizar tótems y auras.`
            : archived
            ? "🔒 Distribución final de grupos de banda (raid finalizada en modo solo lectura)."
            : "Distribución oficial de grupos de banda (⚡ indica presencia de Chamán en el grupo)."
        }
      </p>
      <div class="groups-grid-5x5">${groupsHtml.join("")}</div>
      ${
        bench.length
          ? `<div class="role-panel" style="margin-top:16px;">
               <div class="role-panel-header"><h3>👥 Banquillo (${bench.length})</h3></div>
               ${renderRosterTable(bench, raid)}
             </div>`
          : ""
      }
    </div>
  `;
}

function bindRaidRoomEvents(raid, core) {
  document.getElementById("room-raid-switcher")?.addEventListener("change", (e) => {
    state.selectedRaidId = e.target.value;
    renderRaidRoomView();
  });

  document.getElementById("btn-back-calendar")?.addEventListener("click", () => switchTab("calendar"));
  document.getElementById("btn-go-my-chars")?.addEventListener("click", () => switchTab("roster"));

  document.getElementById("btn-mode-roles")?.addEventListener("click", () => {
    state.raidViewMode = "roles";
    renderRaidRoomView();
  });
  document.getElementById("btn-mode-groups")?.addEventListener("click", () => {
    state.raidViewMode = "groups";
    renderRaidRoomView();
  });

  document.getElementById("raid-status-select")?.addEventListener("change", async (e) => {
    const nextVal = e.target.value;
    if (nextVal === "cancelled") {
      e.target.value = raid.status;
      openRaidOffModal(raid);
      return;
    }
    if (raid.status === "cancelled") {
      if (!store.isCensusEditor()) {
        e.target.value = raid.status;
        showToast("Solo Coroneles y Admin pueden revertir un Raid-Off.", true);
        return;
      }
      try {
        await store.setRaidOffStatus(raid.id, { isRaidOff: false, nextStatus: nextVal });
        showToast(`Raid-Off revertido · Estado cambiado a ${nextVal}.`);
      } catch (err) {
        e.target.value = raid.status;
        showToast(`Error: ${err.message}`, true);
      }
      return;
    }
    await store.saveRaid({ ...raid, status: nextVal });
    showToast(`Estado de la raid cambiado a ${nextVal}`);
  });

  document.getElementById("btn-mark-raidoff")?.addEventListener("click", () => openRaidOffModal(raid));
  document.getElementById("btn-edit-raidoff")?.addEventListener("click", () => openRaidOffModal(raid));
  document.getElementById("btn-banner-edit-raidoff")?.addEventListener("click", () => openRaidOffModal(raid));

  bindRaidCommentsEvents(raid);

  document.getElementById("btn-toggle-admin-raid-unlock")?.addEventListener("click", () => {
    if (!store.isMaintainer()) return;
    playClickSound();
    const next = !state.unlockedFinishedRaids[raid.id];
    state.unlockedFinishedRaids[raid.id] = next;
    showToast(
      next
        ? "🔓 Modo edición activado para esta raid finalizada."
        : "🔒 Controles de esta raid finalizada bloqueados de nuevo."
    );
    renderRaidRoomView();
  });

  Object.entries(RAID_REPORT_SLOTS).forEach(([slotKey, slot]) => {
    const detailsEl = document.getElementById(slot.detailsId);
    const bodyEl = detailsEl?.querySelector(".coach-report-body");
    const fileRef = detailsEl?.dataset?.reportFile || "";
    const scopeSelector = slot.cssScope || `#${slot.detailsId} .coach-report-body`;
    if (bodyEl) {
      hydrateCoachReportTimes(bodyEl);
    }
    if (detailsEl?.open && fileRef) {
      loadCoachReportFileInto(fileRef, bodyEl, scopeSelector);
    }
    detailsEl?.addEventListener("toggle", () => {
      state[slot.stateExpandedKey] = detailsEl.open;
      if (detailsEl.open && fileRef) {
        loadCoachReportFileInto(fileRef, bodyEl, scopeSelector);
      } else if (detailsEl.open && bodyEl) {
        hydrateCoachReportTimes(bodyEl);
      }
    });

    document.getElementById(slot.shareBtnId)?.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const shareUrl = buildRaidReportShareUrl(raid.id, slotKey);
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("🔗 Enlace directo copiado para compartir en Discord.");
      } catch {
        openModal({
          title: `🔗 Enlace directo — ${slot.title}`,
          bodyHtml: `<input class="input" value="${escapeHtml(shareUrl)}" readonly onclick="this.select()" />`,
          footerHtml: `<button type="button" class="btn btn-gold btn-sm" onclick="document.getElementById('modal-close-btn').click()">Cerrar</button>`
        });
      }
    });

    document.getElementById(slot.editBtnId)?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openRaidReportModal(raid, slotKey);
    });
  });

  document.getElementById("btn-open-synergies")?.addEventListener("click", () => openSynergiesModal(raid, core));
  document.getElementById("btn-copy-discord")?.addEventListener("click", () => copyRosterForDiscord(raid));
  document.getElementById("btn-webhook-discord")?.addEventListener("click", () => announceRaidWebhook(raid));
  document.getElementById("btn-edit-active-raid")?.addEventListener("click", () => openRaidModal(raid));
  document.getElementById("btn-import-mrt")?.addEventListener("click", () => openMrtImportModal(raid));
  document.getElementById("btn-view-mrt-attendance")?.addEventListener("click", () => switchTab("attendance"));
  document.getElementById("btn-copy-loot-rules")?.addEventListener("click", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const tpl = INSTANCE_TEMPLATES[raid.instance_key] || { short: raid.instance_key };
    const rules = typeof getFullLootRulesForRaid === "function" ? getFullLootRulesForRaid(raid) : [];
    const txt = `📜 **REGLAS DE LOOT — ${raid.title} (${tpl.short})**\n` + rules.map((r, i) => `(${i + 1}) ${r}`).join("\n");
    try {
      await navigator.clipboard.writeText(txt);
      showToast("¡Reglas completas copiadas para pegar en Discord!");
    } catch {
      openModal({
        title: `📜 Reglas — ${raid.title}`,
        bodyHtml: `<textarea class="textarea" rows="14">${escapeHtml(txt)}</textarea>`,
        footerHtml: `<button class="btn btn-gold" onclick="document.getElementById('modal-close-btn').click()">Cerrar</button>`
      });
    }
  });
  document.getElementById("btn-recruit-from-census")?.addEventListener("click", () => openRecruitModal(raid));
  document.querySelectorAll("[data-recruit-hint]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openRecruitModal(raid, {
        spec: btn.dataset.recruitHint,
        roleKey: btn.dataset.recruitRole,
        classKey: btn.dataset.recruitClass,
        altClassKeys: (btn.dataset.recruitAlts || "").split(",").filter(Boolean),
        reason: btn.dataset.recruitReason
      });
    });
  });

  // Cambio de personaje en caja de inscripción -> actualiza opciones de spec
  const charSelect = document.getElementById("signup-char-select");
  const specSelect = document.getElementById("signup-spec-select");
  charSelect?.addEventListener("change", () => {
    const ch = store.characters.find((c) => c.id === charSelect.value);
    if (!ch || !specSelect) return;
    const specs = (WOW_CLASSES[ch.class_key] || WOW_CLASSES.none).specs;
    specSelect.innerHTML = specs
      .map((sp) => `<option value="${escapeHtml(sp)}" ${sp === ch.spec ? "selected" : ""}>${escapeHtml(sp)}</option>`)
      .join("");
    const idWarnEl = document.getElementById("signup-id-warning");
    if (idWarnEl) {
      const idConflict = getCharacterIdConflict(ch, raid);
      if (idConflict) {
        idWarnEl.className = "recruit-conflict-badge id-lockout";
        idWarnEl.innerHTML = `${NO_ENTRY_SVG}<span class="recruit-conflict-text">${buildIdConflictTextHtml(idConflict)}</span>`;
      } else {
        idWarnEl.className = "hidden";
        idWarnEl.innerHTML = "";
      }
    }
  });

  document.getElementById("btn-submit-signup")?.addEventListener("click", async () => {
    const ch = store.characters.find((c) => c.id === charSelect.value);
    if (!ch) return;
    const chosenSpec = specSelect.value;
    const chosenStatus = document.getElementById("signup-status-select").value;
    const chosenNotes = document.getElementById("signup-note-input").value.trim();

    try {
      await store.upsertSignup({
        raid_id: raid.id,
        profile_id: store.profile.id,
        character_id: ch.id,
        player_name: ch.player_name,
        char_name: ch.char_name,
        class_key: ch.class_key,
        spec: chosenSpec,
        role: resolveCanonicalRole(chosenSpec, ch.role),
        gs: ch.gs,
        status: chosenStatus,
        roster_bucket: chosenStatus === "absent" ? "absent" : "core",
        notes: chosenNotes
      });
      showToast(`¡Inscripción guardada para ${ch.char_name}!`);
    } catch (err) {
      showToast(`Error al apuntarte: ${err.message}`, true);
    }
  });

  // Controles de tabla / grupos
  document.querySelectorAll("[data-move-group]").forEach((sel) => {
    sel.addEventListener("change", async () => {
      const sup = store.signups.find((s) => s.id === sel.dataset.moveGroup);
      if (!sup) return;
      await store.upsertSignup({ ...sup, group_number: Number(sel.value) });
      showToast(`${sup.char_name} movido al Grupo ${sel.value}`);
    });
  });

  document.querySelectorAll("[data-toggle-bucket]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const sup = store.signups.find((s) => s.id === btn.dataset.toggleBucket);
      if (!sup) return;
      const nextBucket = sup.roster_bucket === "core" ? "bench" : "core";
      const nextStatus = nextBucket === "bench" ? "bench" : "confirmed";
      await store.upsertSignup({ ...sup, roster_bucket: nextBucket, status: nextStatus });
      showToast(`${sup.char_name} movido a ${nextBucket === "core" ? "Core" : "Banquillo"}`);
    });
  });

  document.querySelectorAll("[data-delete-signup]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await store.deleteSignup(btn.dataset.deleteSignup);
      showToast("Inscripción eliminada.");
    });
  });

  // Drag & Drop en Grupos 5x5
  if (canEditRaidNow(raid)) {
    let draggedSignupId = null;
    document.querySelectorAll("[data-drag-signup]").forEach((card) => {
      card.addEventListener("dragstart", () => {
        draggedSignupId = card.dataset.dragSignup;
      });
    });
    document.querySelectorAll("[data-drop-group]").forEach((box) => {
      box.addEventListener("dragover", (e) => {
        e.preventDefault();
        box.classList.add("drag-over");
      });
      box.addEventListener("dragleave", () => box.classList.remove("drag-over"));
      box.addEventListener("drop", async (e) => {
        e.preventDefault();
        box.classList.remove("drag-over");
        if (!draggedSignupId) return;
        const sup = store.signups.find((s) => s.id === draggedSignupId);
        const targetGroup = Number(box.dataset.dropGroup);
        if (sup && sup.group_number !== targetGroup) {
          await store.upsertSignup({ ...sup, group_number: targetGroup });
          showToast(`${sup.char_name} asignado a Grupo ${targetGroup}`);
        }
        draggedSignupId = null;
      });
    });
  }
}

// ----------------------------------------------------------------------------
// VISTA 3: MIS PJS Y CENSO DE HERMANDAD
// ----------------------------------------------------------------------------
function getFilteredCensusCardsHtml() {
  const query = state.censusSearch.toLowerCase().trim();
  const sortedChars = [...store.characters].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const grouped = new Map();

  for (const ch of sortedChars) {
    if (state.censusGuildOnly && !ch.is_guild) continue;
    if (state.censusRoleFilter !== "all" && ch.role !== state.censusRoleFilter) continue;

    const key = getCharacterOwnerClusterKey(ch) || (ch.player_name || "Sin jugador").toLowerCase();
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(ch);
  }

  // Si hay búsqueda de texto, mostramos la ficha completa del jugador siempre que
  // coincida el jugador o cualquiera de sus PJs (sin ocultar sus otros alters).
  if (query) {
    for (const [clusterKey, chars] of Array.from(grouped.entries())) {
      const displayPlayer = getClusterDisplayName(chars);
      const playerMatches =
        displayPlayer.toLowerCase().includes(query) ||
        chars.some((ch) => (ch.player_name || "").toLowerCase().includes(query));
      const anyCharMatches = chars.some((ch) => {
        const officerNote = store.getOfficerNote(ch.id);
        return (
          ch.char_name.toLowerCase().includes(query) ||
          ch.spec.toLowerCase().includes(query) ||
          (ch.notes || "").toLowerCase().includes(query) ||
          officerNote.toLowerCase().includes(query)
        );
      });
      if (!playerMatches && !anyCharMatches) {
        grouped.delete(clusterKey);
      }
    }
  }

  const canReorder = store.canReorderCensus();
  const canOfficerNotes = store.canReadWriteOfficerNotes();
  const isAdmin = store.isAdmin();
  const entries = Array.from(grouped.values()).map((chars) => [getClusterDisplayName(chars), chars]);

  return (
    entries
      .map(([playerName, chars], cardIdx) => {
        const mains = chars.filter((c) => c.is_main);
        const alters = chars.filter((c) => !c.is_main);
        const orderedChars = [...mains, ...alters];

        const rank = orderedChars[0]?.guild_rank || "Miembro";
        const isMine = store.profile && orderedChars.some((c) => c.owner_profile_id === store.profile.id);
        const allExternal = orderedChars.every((c) => !c.is_guild);

        const rowsHtml = orderedChars
          .map((ch) => {
            const altIdx = alters.findIndex((a) => a.id === ch.id);
            const officerNote = canOfficerNotes ? store.getOfficerNote(ch.id) : "";

            const moveButtons =
              canReorder && !ch.is_main
                ? `
                  <button class="btn move-btn" data-move-char="${escapeHtml(ch.id)}" data-dir="-1" ${
                    altIdx <= 0 ? "disabled" : ""
                  } title="Subir alter">▲</button>
                  <button class="btn move-btn" data-move-char="${escapeHtml(ch.id)}" data-dir="1" ${
                    altIdx >= alters.length - 1 ? "disabled" : ""
                  } title="Bajar alter">▼</button>
                  <button class="btn move-btn" data-make-main="${escapeHtml(ch.id)}" title="Convertir en Main">⭐</button>
                `
                : "";

            return `
              <div class="char-row ${ch.is_main ? "main-row" : ""}" style="flex-direction:column; align-items:stretch;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
                  <div style="min-width:0; flex:1;">
                    <span style="color:${getClassColor(ch.class_key)}; font-weight:700;">${escapeHtml(ch.char_name)}</span>
                    ${ch.is_main ? `<span class="rank-tag" style="margin-left:4px;">MAIN</span>` : ""}
                    ${!ch.is_guild ? `<span style="font-size:11px; color:#fdba74; margin-left:4px;">🌐 Fuera</span>` : ""}
                    <span style="display:block; font-size:11.5px; color:var(--text-muted);">${escapeHtml(ch.spec)} ${
              ch.notes ? `· ${escapeHtml(ch.notes)}` : ""
            }</span>
                  </div>
                  <div class="char-row-actions">
                    <div class="char-row-actions-main">
                      <span class="gs-badge ${getGsBadgeClass(ch.gs, 5400)}" title="${ch.gs ? `${formatGsShort(ch.gs)} GS` : "N/A"}">${formatGsShort(
              ch.gs
            )}</span>
                      ${
                        store.isStaff()
                          ? `<button class="btn btn-sm btn-ice" data-recruit-char="${escapeHtml(ch.id)}" title="Añadir a la raid activa">⚔️</button>`
                          : ""
                      }
                      ${
                        store.canManageCharacter(ch)
                          ? `<button class="btn btn-sm" data-edit-char="${escapeHtml(ch.id)}" title="Editar PJ">✏️</button>`
                          : ""
                      }
                      ${
                        store.canDeleteCharacter(ch)
                          ? `<button class="btn btn-sm btn-danger" data-delete-char="${escapeHtml(ch.id)}" title="Eliminar PJ">🗑️</button>`
                          : ""
                      }
                    </div>
                    ${moveButtons ? `<div class="char-row-actions-move">${moveButtons}</div>` : ""}
                  </div>
                </div>
                ${
                  canOfficerNotes
                    ? `<div class="officer-note-strip">
                         <span>🔒 <strong>Oficiales:</strong> ${
                           officerNote ? escapeHtml(officerNote) : "<em style='opacity:0.7;'>Sin comentario privado</em>"
                         }</span>
                         <button class="btn move-btn" data-edit-officer-note="${escapeHtml(ch.id)}" title="Editar comentario privado de oficiales">📝</button>
                       </div>`
                    : ""
                }
              </div>
            `;
          })
          .join("");

        const cardMoveControls = canReorder
          ? `
            <span class="drag-handle" title="Arrastrar ficha para reordenar">⠿</span>
            <button class="btn move-btn" data-move-player="${escapeHtml(playerName)}" data-dir="-1" ${
              cardIdx === 0 ? "disabled" : ""
            } title="Mover ficha antes">◀</button>
            <button class="btn move-btn" data-move-player="${escapeHtml(playerName)}" data-dir="1" ${
              cardIdx === entries.length - 1 ? "disabled" : ""
            } title="Mover ficha después">▶</button>
          `
          : "";

        const canRenamePlayer =
          store.isMaintainer() || (isMine && store.isGuildMember());
        const renamePlayerBtn = canRenamePlayer
          ? `<button class="btn btn-sm" data-rename-player-key="${escapeHtml(
              orderedChars.map((c) => c.id).join(",")
            )}" data-rename-current="${escapeHtml(
              playerName
            )}" title="Cambiar nombre visible de la ficha">✏️</button>`
          : "";

        const deletePlayerBtn = isAdmin
          ? `<button class="btn btn-sm btn-danger" data-delete-player="${escapeHtml(playerName)}" title="Eliminar ficha completa del censo">🗑️</button>`
          : "";

        return `
          <article class="census-card ${isMine ? "is-mine" : ""} ${allExternal ? "is-external" : ""}"
                   data-census-player="${escapeHtml(playerName)}"
                   ${canReorder ? `draggable="true"` : ""}>
            <div class="census-card-head">
              <div>
                <div class="player-title">${escapeHtml(playerName)}</div>
                <span class="rank-tag">${escapeHtml(rank)}</span>
                <span style="font-size:11.5px; color:var(--text-dim); margin-left:6px;">${orderedChars.length} PJ${
          orderedChars.length > 1 ? "s" : ""
        }</span>
              </div>
              <div style="display:flex; align-items:center; gap:4px;">
                ${cardMoveControls}
                ${renamePlayerBtn}
                ${deletePlayerBtn}
              </div>
            </div>
            <div style="display:flex; flex-direction:column; gap:6px;">${rowsHtml}</div>
          </article>
        `;
      })
      .join("") || `<div class="empty-state" style="grid-column:1 / -1;">No se encontraron personajes con esos filtros.</div>`
  );
}

function bindCensusCardActions(root) {
  root.querySelectorAll("[data-edit-char]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ch = store.characters.find((c) => c.id === btn.dataset.editChar);
      if (ch) openCharModal(ch);
    });
  });

  root.querySelectorAll("[data-delete-char]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const ch = store.characters.find((c) => c.id === btn.dataset.deleteChar);
      if (!ch || !store.canDeleteCharacter(ch)) return;
      if (!window.confirm(`¿Eliminar al personaje "${ch.char_name}" (${ch.player_name}) del censo?`)) return;
      await store.deleteCharacter(ch.id);
      showToast(`PJ ${ch.char_name} eliminado del censo.`);
    });
  });

  root.querySelectorAll("[data-rename-player-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const charIds = (btn.dataset.renamePlayerKey || "").split(",").filter(Boolean);
      const currentName = btn.dataset.renameCurrent || "";
      if (charIds.length) openRenamePlayerModal(charIds, currentName);
    });
  });

  root.querySelectorAll("[data-delete-player]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const pName = btn.dataset.deletePlayer;
      if (!store.isAdmin()) return;
      if (!window.confirm(`¿Eliminar la ficha completa de "${pName}" y todos sus PJs del censo?`)) return;
      await store.deletePlayerGroup(pName);
      showToast(`Ficha de ${pName} eliminada.`);
    });
  });

  root.querySelectorAll("[data-edit-officer-note]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ch = store.characters.find((c) => c.id === btn.dataset.editOfficerNote);
      if (ch) openOfficerNoteModal(ch);
    });
  });

  root.querySelectorAll("[data-move-player]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await store.movePlayerOrder(btn.dataset.movePlayer, Number(btn.dataset.dir));
      showToast(`Ficha "${btn.dataset.movePlayer}" reordenada.`);
    });
  });

  root.querySelectorAll("[data-move-char]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await store.moveCharacterWithinPlayer(btn.dataset.moveChar, Number(btn.dataset.dir));
      showToast("Alter reordenado.");
    });
  });

  root.querySelectorAll("[data-make-main]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await store.setMainCharacter(btn.dataset.makeMain);
      showToast("Personaje marcado como Main.");
    });
  });

  root.querySelectorAll("[data-recruit-char]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const ch = store.characters.find((c) => c.id === btn.dataset.recruitChar);
      const raid = store.raids.find((r) => r.id === state.selectedRaidId) || store.raids[0];
      if (!ch || !raid) return;
      await store.upsertSignup({
        raid_id: raid.id,
        profile_id: ch.owner_profile_id || null,
        character_id: ch.id,
        player_name: ch.player_name,
        char_name: ch.char_name,
        class_key: ch.class_key,
        spec: ch.spec,
        role: ch.role,
        gs: ch.gs,
        status: "confirmed",
        roster_bucket: "core",
        notes: ch.notes || ""
      });
      showToast(`${ch.char_name} reclutado en ${raid.title}`);
    });
  });

  if (store.canReorderCensus()) {
    let draggedPlayer = null;
    root.querySelectorAll(".census-card[data-census-player]").forEach((card) => {
      card.addEventListener("dragstart", (e) => {
        draggedPlayer = card.dataset.censusPlayer;
        if (e.dataTransfer) e.dataTransfer.setData("text/plain", draggedPlayer);
      });
      card.addEventListener("dragover", (e) => {
        e.preventDefault();
        const rect = card.getBoundingClientRect();
        const before = e.clientY - rect.top < rect.height / 2;
        card.classList.toggle("drag-over-top", before);
        card.classList.toggle("drag-over-bottom", !before);
      });
      card.addEventListener("dragleave", () => {
        card.classList.remove("drag-over-top", "drag-over-bottom");
      });
      card.addEventListener("drop", async (e) => {
        e.preventDefault();
        card.classList.remove("drag-over-top", "drag-over-bottom");
        const src = draggedPlayer || (e.dataTransfer ? e.dataTransfer.getData("text/plain") : null);
        const target = card.dataset.censusPlayer;
        if (!src || !target || src === target) return;
        const rect = card.getBoundingClientRect();
        const insertBefore = e.clientY - rect.top < rect.height / 2;
        await store.reorderPlayerBeforeOrAfter(src, target, insertBefore);
        showToast(`Ficha "${src}" recolocada.`);
        draggedPlayer = null;
      });
    });
  }
}

function renderRosterView() {
  const container = document.getElementById("roster-container");
  const myChars = store.profile
    ? store.characters.filter((c) => c.owner_profile_id === store.profile.id)
    : [];

  const myCardsHtml = myChars.length
    ? myChars
        .map(
          (ch) => `
      <div class="char-row ${ch.is_main ? "main-row" : ""}">
        <div>
          <strong style="color:${getClassColor(ch.class_key)}">${escapeHtml(ch.char_name)}</strong>
          ${ch.is_main ? `<span class="rank-tag" style="margin-left:5px;">MAIN</span>` : ""}
          <span style="display:block; font-size:12px; color:var(--text-muted);">${escapeHtml(ch.spec)} ${
            ch.notes ? `· ${escapeHtml(ch.notes)}` : ""
          }</span>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <span class="gs-badge ready">${formatGsShort(ch.gs)} GS</span>
          <button class="btn btn-sm" data-edit-char="${escapeHtml(ch.id)}">✏️</button>
        </div>
      </div>
    `
        )
        .join("")
    : `<p style="font-size:13px; color:var(--text-muted);">No tienes PJs vinculados todavía. Crea uno nuevo o reclama tus fichas del censo.</p>`;

  const myPendingClaims = store.profile
    ? store.claimRequests.filter(
        (r) => r.requester_profile_id === store.profile.id && r.status === "pending"
      )
    : [];

  const allPendingClaims = store.isCensusEditor()
    ? store.claimRequests.filter((r) => r.status === "pending")
    : [];

  const adminClaimsPanelHtml = allPendingClaims.length
    ? `
      <div class="panel-card" style="border-color: rgba(255, 209, 0, 0.55); background: linear-gradient(135deg, rgba(255, 209, 0, 0.08), var(--bg-card));">
        <h3 style="margin-bottom:8px;">📩 Solicitudes de Reclamación Pendientes (${allPendingClaims.length})</h3>
        <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:10px;">
          Comprueba que el usuario de Discord corresponde con la ficha solicitada antes de aprobar.
        </p>
        <div style="display:flex; flex-direction:column; gap:8px;">
          ${allPendingClaims
            .map((req) => {
              const targetCharsList = store.characters.filter((c) => c.player_name === req.player_name);
              const targetChars = targetCharsList
                .map((c) => `<span style="color:${getClassColor(c.class_key)}">${escapeHtml(c.char_name)}</span>`)
                .join(", ");
              const alreadyOwnedByRequester = store.characters.filter(
                (c) => c.owner_profile_id === req.requester_profile_id && c.player_name !== req.player_name
              );
              const requesterOwnedHtml = alreadyOwnedByRequester.length
                ? `<span style="display:block; margin-top:4px; padding:3px 7px; border-radius:6px; background:rgba(245,158,11,0.14); border:1px solid rgba(245,158,11,0.45); color:#fde68a; font-size:11.5px;">⚠️ <strong>Atención:</strong> Este Discord ya tiene vinculados a ${alreadyOwnedByRequester
                    .map((c) => `${escapeHtml(c.char_name)} (${escapeHtml(c.player_name)})`)
                    .join(", ")}</span>`
                : "";
              const targetAlreadyClaimed = targetCharsList.some((c) => c.owner_profile_id);
              const targetClaimedHtml = targetAlreadyClaimed
                ? `<span style="display:block; margin-top:4px; padding:3px 7px; border-radius:6px; background:rgba(244,63,94,0.14); border:1px solid rgba(244,63,94,0.45); color:#fecdd3; font-size:11.5px;">🚫 Esta ficha ya está vinculada a otro usuario de Discord.</span>`
                : "";
              return `
                <div class="char-row" style="background: rgba(10, 15, 26, 0.75);">
                  <div style="display:flex; align-items:center; gap:10px;">
                    ${
                      req.requester_avatar_url
                        ? `<img class="user-avatar" style="width:32px; height:32px;" src="${escapeHtml(
                            req.requester_avatar_url
                          )}" alt="" />`
                        : `<div class="user-avatar" style="width:32px; height:32px; font-size:12px;">${escapeHtml(
                            req.requester_discord_name.slice(0, 2).toUpperCase()
                          )}</div>`
                    }
                    <div>
                      <strong>${escapeHtml(req.requester_discord_name)}</strong>
                      <span style="color:var(--text-muted); font-size:12.5px;"> solicita vincular la ficha de </span>
                      <strong style="color:var(--gold);">${escapeHtml(req.player_name)}</strong>
                      <span style="display:block; font-size:11.5px; color:var(--text-dim);">PJs: ${targetChars || "—"}</span>
                      ${requesterOwnedHtml}
                      ${targetClaimedHtml}
                    </div>
                  </div>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button class="btn btn-sm btn-success" data-approve-claim="${escapeHtml(req.id)}">✅ Aprobar</button>
                    <button class="btn btn-sm btn-danger" data-reject-claim="${escapeHtml(req.id)}">❌ Rechazar</button>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `
    : "";

  const myPendingHtml = myPendingClaims.length
    ? `
      <div style="display:flex; flex-direction:column; gap:6px; margin-top:10px;">
        ${myPendingClaims
          .map(
            (req) => `
          <div class="officer-note-strip" style="background:rgba(56, 189, 248, 0.1); border-color:rgba(56, 189, 248, 0.45); color:#bae6fd;">
            <span>⏳ <strong>Solicitud pendiente:</strong> esperando validación de un Coronel / Admin para vincular la ficha de <strong>${escapeHtml(
              req.player_name
            )}</strong>.</span>
            <button class="btn btn-sm" data-cancel-claim="${escapeHtml(req.id)}">Cancelar</button>
          </div>
        `
          )
          .join("")}
      </div>
    `
    : "";

  container.innerHTML = `
    ${adminClaimsPanelHtml}

    <div class="panel-card" id="my-chars-panel">
      <div class="section-toolbar" style="margin-bottom:10px;">
        <h3 style="margin:0;">🧙 Mis Personajes (${myChars.length})</h3>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${
            store.isGuildMember()
              ? `<button class="btn btn-ice btn-sm" id="btn-claim-census">${
                  store.isCensusEditor() ? "🔗 Reclamar / Vincular Ficha" : "📩 Solicitar mi Ficha del Censo"
                }</button>
                 <button class="btn btn-gold btn-sm" id="btn-add-char">+ Nuevo PJ</button>`
              : `<span style="font-size:12.5px; color:var(--text-muted);">Conecta con Discord (rango Miembro+) para gestionar tus PJs.</span>`
          }
        </div>
      </div>
      <div id="my-chars-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(310px, 1fr)); gap:8px;">
        ${myCardsHtml}
      </div>
      ${myPendingHtml}
    </div>

    <div class="section-toolbar">
      <div class="toolbar-left">
        <h2 class="section-title">📜 Censo de Hermandad World of Wanos</h2>
      </div>
      <div class="toolbar-right">
        <div style="display:flex; align-items:center; gap:5px;">
          <input class="input" type="text" id="census-search-input" name="census-search-filter" autocomplete="off" placeholder="Buscar jugador, PJ, spec..." value="${escapeHtml(
            state.censusSearch
          )}" style="width:230px;" />
          <button class="btn btn-sm ${state.censusSearch ? "" : "hidden"}" id="btn-clear-census-search" title="Limpiar búsqueda">✕</button>
        </div>
        <select class="select" id="census-role-filter" style="width:150px;">
          <option value="all" ${state.censusRoleFilter === "all" ? "selected" : ""}>Todos los roles</option>
          <option value="tank" ${state.censusRoleFilter === "tank" ? "selected" : ""}>🛡️ Tanques</option>
          <option value="healer" ${state.censusRoleFilter === "healer" ? "selected" : ""}>💚 Healers</option>
          <option value="ranged" ${state.censusRoleFilter === "ranged" ? "selected" : ""}>🏹 Ranged</option>
          <option value="melee" ${state.censusRoleFilter === "melee" ? "selected" : ""}>🗡️ Melee</option>
        </select>
        <label style="display:flex; align-items:center; gap:6px; font-size:12.5px; color:var(--text-muted); cursor:pointer;">
          <input type="checkbox" id="census-guild-only" ${state.censusGuildOnly ? "checked" : ""} />
          Solo en hermandad
        </label>
      </div>
    </div>

    <div class="cards-grid" id="census-cards-grid">
      ${getFilteredCensusCardsHtml()}
    </div>
  `;

  document.getElementById("btn-add-char")?.addEventListener("click", () => openCharModal(null));
  document.getElementById("btn-claim-census")?.addEventListener("click", openClaimModal);

  container.querySelectorAll("[data-approve-claim]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await store.approveClaimRequest(btn.dataset.approveClaim);
        showToast("✅ Ficha vinculada correctamente al usuario de Discord.");
      } catch (err) {
        showToast(`Error al aprobar: ${err.message}`, true);
      }
    });
  });

  container.querySelectorAll("[data-reject-claim]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await store.rejectClaimRequest(btn.dataset.rejectClaim);
        showToast("Solicitud rechazada.");
      } catch (err) {
        showToast(`Error al rechazar: ${err.message}`, true);
      }
    });
  });

  container.querySelectorAll("[data-cancel-claim]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await store.cancelClaimRequest(btn.dataset.cancelClaim);
      showToast("Solicitud cancelada.");
    });
  });

  const censusGrid = document.getElementById("census-cards-grid");
  const refreshGridOnly = () => {
    censusGrid.innerHTML = getFilteredCensusCardsHtml();
    bindCensusCardActions(censusGrid);
  };

  const searchInput = document.getElementById("census-search-input");
  const clearSearchBtn = document.getElementById("btn-clear-census-search");

  searchInput?.addEventListener("input", (e) => {
    state.censusSearch = e.target.value;
    clearSearchBtn?.classList.toggle("hidden", !state.censusSearch);
    refreshGridOnly();
  });
  clearSearchBtn?.addEventListener("click", () => {
    state.censusSearch = "";
    if (searchInput) searchInput.value = "";
    clearSearchBtn.classList.add("hidden");
    refreshGridOnly();
  });
  document.getElementById("census-role-filter")?.addEventListener("change", (e) => {
    state.censusRoleFilter = e.target.value;
    refreshGridOnly();
  });
  document.getElementById("census-guild-only")?.addEventListener("change", (e) => {
    state.censusGuildOnly = e.target.checked;
    refreshGridOnly();
  });

  bindCensusCardActions(container);
}

// ----------------------------------------------------------------------------
// VISTA 4: PERMISOS DISCORD & DATOS
// ----------------------------------------------------------------------------
function renderPermissionsView() {
  const container = document.getElementById("permissions-container");
  const isAdmin = store.isAdmin();

  const tiersHtml = Object.entries(APP_ROLES_INFO)
    .map(
      ([key, info]) => `
      <div class="perm-tier-card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${info.icon} ${escapeHtml(info.label)}</strong>
          <span class="role-chip ${key}">${key}</span>
        </div>
        <ul>${info.permissions.map((p) => `<li>• ${escapeHtml(p)}</li>`).join("")}</ul>
      </div>
    `
    )
    .join("");

  const mappingsRows = store.roleMappings
    .map(
      (m) => `
      <tr>
        <td><code>${escapeHtml(m.discord_role_id)}</code></td>
        <td><strong>${escapeHtml(m.discord_role_name)}</strong></td>
        <td><span class="role-chip ${escapeHtml(m.app_role)}">${escapeHtml(m.app_role)}</span></td>
        <td>${escapeHtml(m.guild_rank_label)}</td>
        <td>${m.priority}</td>
        <td style="text-align:right;">
          ${
            isAdmin
              ? `<button class="btn btn-sm btn-danger" data-del-mapping="${escapeHtml(m.discord_role_id)}">✕</button>`
              : "—"
          }
        </td>
      </tr>
    `
    )
    .join("");

  container.innerHTML = `
    <div class="panel-card" id="my-chars-panel">
      <h3>🛡️ Niveles de Privilegio en la Web según Discord</h3>
      <p style="font-size:13px; color:var(--text-muted); margin-bottom:12px;">
        Al iniciar sesión con Discord, Supabase consulta tus roles dentro del servidor de <strong>World of Wanos</strong> y aplica estas capacidades tanto en la interfaz como en la base de datos (Row Level Security).
      </p>
      <div class="perm-grid">${tiersHtml}</div>
    </div>

    <div class="panel-card" id="my-chars-panel">
      <div class="section-toolbar" style="margin-bottom:10px;">
        <h3 style="margin:0;">🔗 Mapeo de Role IDs de tu Servidor Discord</h3>
        ${isAdmin ? `<button class="btn btn-gold btn-sm" id="btn-add-mapping">+ Añadir Rol de Discord</button>` : ""}
      </div>
      <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:10px;">
        En Discord activa <em>Ajustes -> Avanzado -> Modo Desarrollador</em>, haz clic derecho sobre cada rol en tu servidor y pulsa <strong>Copiar ID del rol</strong>.
      </p>
      <div style="overflow-x:auto;">
        <table class="roster-table">
          <thead>
            <tr>
              <th>Discord Role ID</th>
              <th>Nombre del Rol en Discord</th>
              <th>Privilegio Web</th>
              <th>Etiqueta visible</th>
              <th>Prioridad</th>
              <th style="text-align:right;">Acción</th>
            </tr>
          </thead>
          <tbody>${mappingsRows}</tbody>
        </table>
      </div>
    </div>

    <div class="panel-card" id="my-chars-panel">
      <h3>💾 Copias de Seguridad, Importación JSON y Semilla Supabase</h3>
      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:10px;">
        <button class="btn btn-ice" id="btn-export-json">⬇️ Exportar Censo y Raids (JSON)</button>
        ${
          isAdmin
            ? `<label class="btn" style="cursor:pointer;">
                 ⬆️ Importar Censo JSON (formato World of Wanos)
                 <input type="file" id="input-import-json" accept=".json" class="hidden" />
               </label>`
            : ""
        }
        ${
          store.isOnlineMode && isAdmin
            ? `<button class="btn btn-gold" id="btn-seed-supabase">🌱 Subir Censo y Raids Iniciales a Supabase</button>`
            : ""
        }
      </div>
    </div>
  `;

  document.getElementById("btn-add-mapping")?.addEventListener("click", openMappingModal);

  container.querySelectorAll("[data-del-mapping]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await store.deleteRoleMapping(btn.dataset.delMapping);
      showToast("Mapeo eliminado.");
    });
  });

  document.getElementById("btn-export-json")?.addEventListener("click", () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            exported_at: new Date().toISOString(),
            guild: "World of Wanos",
            characters: store.characters,
            raids: store.raids,
            signups: store.signups
          },
          null,
          2
        )
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `world_of_wanos_raideos_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("input-import-json")?.addEventListener("change", handleImportJson);

  document.getElementById("btn-seed-supabase")?.addEventListener("click", async () => {
    try {
      await store.seedOfficialDataToSupabase();
      showToast("¡Censo oficial y raids iniciales subidos a Supabase!");
    } catch (err) {
      showToast(`Error subiendo semilla: ${err.message}`, true);
    }
  });
}

async function handleImportJson(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    let importedCount = 0;

    const upsertFromImport = async (rawChar) => {
      const cleanName = String(rawChar.char_name || "").trim();
      if (!cleanName) return;
      const existing = store.characters.find((c) => c.char_name.toLowerCase() === cleanName.toLowerCase());
      await store.saveCharacter({
        ...rawChar,
        id: existing?.id || rawChar.id,
        owner_profile_id:
          rawChar.owner_profile_id !== undefined
            ? rawChar.owner_profile_id
            : existing?.owner_profile_id ?? null,
        sort_order: existing?.sort_order ?? rawChar.sort_order
      });
      importedCount++;
    };

    if (Array.isArray(parsed)) {
      // Formato clásico de censo_world_of_wanos_*.json
      for (const player of parsed) {
        if (player.main) {
          await upsertFromImport({
            id: player.main.id || `char_${player.playerName}_${player.main.name}`.toLowerCase(),
            player_name: player.playerName,
            char_name: player.main.name,
            is_main: true,
            is_guild: player.isGuild !== false,
            guild_rank: player.guildRank || "Miembro",
            class_key: player.main.classKey,
            spec: player.main.spec,
            role: resolveCanonicalRole(player.main.spec, player.main.role),
            gs: player.main.gs || null,
            notes: player.main.notes || ""
          });
        }
        for (const alt of player.alters || []) {
          await upsertFromImport({
            id: alt.id || `alt_${player.playerName}_${alt.name}`.toLowerCase(),
            player_name: player.playerName,
            char_name: alt.name,
            is_main: false,
            is_guild: alt.isGuild !== undefined ? alt.isGuild : player.isGuild !== false,
            guild_rank: player.guildRank || "Miembro",
            class_key: alt.classKey,
            spec: alt.spec,
            role: resolveCanonicalRole(alt.spec, alt.role),
            gs: alt.gs || null,
            notes: alt.notes || ""
          });
        }
      }
    } else if (Array.isArray(parsed.characters)) {
      for (const ch of parsed.characters) {
        await upsertFromImport(ch);
      }
    }
    showToast(`Importados ${importedCount} personajes correctamente (listos para reclamar en el censo).`);
  } catch (err) {
    showToast(`Error leyendo JSON: ${err.message}`, true);
  } finally {
    e.target.value = "";
  }
}

// ----------------------------------------------------------------------------
// MODALES: CREAR/EDITAR RAID, PJ, RECLAMAR, RECLUTAR, SINERGIAS, MAPEO
// ----------------------------------------------------------------------------
function openRaidModal(existingRaid, presetDateIso = null) {
  const activeTz = getActiveLocalTimeZone();
  const r = existingRaid || {
    title: "ICC 25N — Core Hermandad",
    instance_key: "icc25n",
    size: 25,
    raid_date: presetDateIso || buildFutureUtcIso(2, 0, 0),
    min_gs: 5400,
    loot_rules: INSTANCE_TEMPLATES.icc25n.defaultLoot,
    description: "",
    status: "open",
    allow_guests: false,
    slots_config: { tank: 2, healer: 5, ranged: 9, melee: 9 }
  };

  const tplOptions = Object.entries(INSTANCE_TEMPLATES)
    .map(
      ([k, t]) =>
        `<option value="${k}" ${r.instance_key === k ? "selected" : ""}>${escapeHtml(t.label)} (${t.size}J)</option>`
    )
    .join("");

  const initialIso = r.raid_date || buildFutureUtcIso(2, 0, 0);
  const initialDayKey = toRaidNightDateKey(initialIso) || toLocalDateKey(new Date());
  const initialServerTime = formatTimeOnlyInZone(initialIso, "UTC") || "00:00";
  const initialLocalTime = formatTimeOnlyInZone(initialIso, activeTz) || "00:00";
  const initServerHour = Number(initialServerTime.split(":")[0]);
  const initLocalHour = Number(initialLocalTime.split(":")[0]);
  const initialOvernight = initLocalHour < 5 || initServerHour < 5;
  const tzAbbr = getShortTzAbbr(initialIso, activeTz);

  openModal({
    title: existingRaid ? "✏️ Editar Raid" : "📅 Programar Nueva Raid",
    bodyHtml: `
      <div class="form-group">
        <label>Plantilla de Banda</label>
        <select class="select" id="m-raid-instance">${tplOptions}</select>
      </div>
      <div style="padding:11px 12px; border-radius:10px; background:rgba(255,255,255,0.03); border:1px solid var(--border-color); display:flex; flex-direction:column; gap:10px;">
        <div class="form-group">
          <label>📅 Día de la Raid (en el Calendario)</label>
          <input class="input" type="date" id="m-raid-day" value="${escapeHtml(initialDayKey)}" />
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <label style="color:#fde047;">🌐 Hora Server (UTC / Zulú)</label>
              <button type="button" class="btn btn-sm" id="m-btn-00-server" style="padding:2px 7px; font-size:11px;">⚡ 00:00 Server</button>
            </div>
            <input class="input" type="time" id="m-raid-time-server" value="${escapeHtml(initialServerTime)}" />
          </div>
          <div class="form-group">
            <label style="color:#7dd3fc;">🕒 Tu Hora Local (${escapeHtml(tzAbbr)})</label>
            <input class="input" type="time" id="m-raid-time-local" value="${escapeHtml(initialLocalTime)}" />
          </div>
        </div>
        <label style="display:flex; align-items:flex-start; gap:8px; font-size:12.5px; color:#e9d5ff; cursor:pointer; line-height:1.35;">
          <input type="checkbox" id="m-raid-overnight" style="margin-top:2px;" ${initialOvernight ? "checked" : ""} />
          <span>🌙 <strong>Noche de ese día (madrugada siguiente)</strong> — Si la hora cae entre 00:00 y 04:59, pertenece a la noche de ese día (ej. Martes 00:00 Server = madrugada del Miércoles).</span>
        </label>
        <div id="m-raid-time-preview" style="font-size:12px; padding:7px 10px; border-radius:8px; background:rgba(10,15,26,0.75); border:1px solid rgba(56,189,248,0.25);"></div>
      </div>
      <div class="form-group">
        <label>Título de la Raid</label>
        <input class="input" type="text" id="m-raid-title" value="${escapeHtml(r.title)}" />
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>GearScore Mínimo (ej. 5.4 o 5400)</label>
          <input class="input" type="text" id="m-raid-mings" value="${r.min_gs != null ? formatGsShort(r.min_gs) : "5.4"}" placeholder="Ej. 5.4 o 5400" />
        </div>
        <div class="form-group">
          <label>Tamaño de Banda</label>
          <select class="select" id="m-raid-size">
            <option value="25" ${r.size === 25 ? "selected" : ""}>25 Jugadores</option>
            <option value="10" ${r.size === 10 ? "selected" : ""}>10 Jugadores</option>
            <option value="40" ${r.size === 40 ? "selected" : ""}>40 Jugadores (Evento)</option>
          </select>
        </div>
      </div>
      <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:8px;">
        <div class="form-group">
          <label>🛡️ Tanks</label>
          <input class="input" type="number" min="0" id="m-slot-tank" value="${r.slots_config?.tank ?? 2}" />
        </div>
        <div class="form-group">
          <label>💚 Healers</label>
          <input class="input" type="number" min="0" id="m-slot-healer" value="${r.slots_config?.healer ?? 5}" />
        </div>
        <div class="form-group">
          <label>🏹 Ranged</label>
          <input class="input" type="number" min="0" id="m-slot-ranged" value="${r.slots_config?.ranged ?? 9}" />
        </div>
        <div class="form-group">
          <label>🗡️ Melee</label>
          <input class="input" type="number" min="0" id="m-slot-melee" value="${r.slots_config?.melee ?? 9}" />
        </div>
      </div>
      <div class="form-group">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <label>Reglas de Loot (resumen)</label>
          <button type="button" class="btn btn-sm" id="m-btn-default-loot" style="padding:2px 7px; font-size:11px;">⚡ Reglas Hermandad</button>
        </div>
        <input class="input" type="text" id="m-raid-loot" value="${escapeHtml(r.loot_rules || "")}" placeholder="Resumen corto de normas de botín..." />
      </div>
      <div class="form-group">
        <label>Descripción / Indicaciones</label>
        <textarea class="textarea" rows="2" id="m-raid-desc">${escapeHtml(r.description || "")}</textarea>
      </div>
      <label style="display:flex; align-items:center; gap:8px; font-size:13px; cursor:pointer;">
        <input type="checkbox" id="m-raid-guests" ${r.allow_guests ? "checked" : ""} />
        Permitir que usuarios sin rol de hermandad (Externos) puedan apuntarse
      </label>
    `,
    footerHtml: `
      ${existingRaid ? `<button class="btn btn-danger" id="m-raid-delete" style="margin-right:auto;">🗑️ Eliminar</button>` : ""}
      <button class="btn" id="m-raid-cancel">Cancelar</button>
      <button class="btn btn-gold" id="m-raid-save">Guardar Raid</button>
    `,
    onMount: () => {
      const dayInput = document.getElementById("m-raid-day");
      const serverTimeInput = document.getElementById("m-raid-time-server");
      const localTimeInput = document.getElementById("m-raid-time-local");
      const overnightCheck = document.getElementById("m-raid-overnight");
      const previewEl = document.getElementById("m-raid-time-preview");
      let currentIso = initialIso;
      let lastSource = "server";
      let syncingTime = false;

      const updatePreview = (iso) => {
        if (!previewEl || !iso) return;
        const calKey = toRaidNightDateKey(iso);
        const calLabel = formatDateKeyShort(calKey);
        const srvLabel = formatRaidServerDate(iso);
        const locLabel = formatRaidDate(iso);
        const locAbbr = getShortTzAbbr(iso, activeTz);
        const cdLabel = getCountdownLabel(iso);
        previewEl.innerHTML = `
          <div>📌 En el calendario saldrá en: <strong style="color:#fde047;">${escapeHtml(calLabel)}</strong> · <span style="color:#6ee7b7; font-weight:700;">${escapeHtml(cdLabel)}</span></div>
          <div style="margin-top:3px; color:var(--text-muted);">
            Inicio real: <strong>${escapeHtml(srvLabel)}</strong> UTC &nbsp;/&nbsp; <strong>${escapeHtml(locLabel)}</strong> (${escapeHtml(locAbbr)})
          </div>
        `;
      };

      const syncFromServer = (autoUpdateOvernight = true) => {
        if (syncingTime) return;
        const dayKey = dayInput.value || initialDayKey;
        const sTime = serverTimeInput.value;
        if (!sTime || !sTime.includes(":")) return;
        const sHour = Number(sTime.split(":")[0]);
        if (Number.isNaN(sHour)) return;

        syncingTime = true;
        if (autoUpdateOvernight) {
          overnightCheck.checked = sHour < 5;
        }
        const utcDateKey = overnightCheck.checked && sHour < 5 ? addDaysToDateKey(dayKey, 1) : dayKey;
        const iso = fromZoneDatetimeLocalValue(`${utcDateKey}T${sTime}`, "UTC");
        if (iso) {
          currentIso = iso;
          const syncedLocal = formatTimeOnlyInZone(iso, activeTz);
          if (syncedLocal) localTimeInput.value = syncedLocal;
          if (autoUpdateOvernight) {
            const lHour = Number((syncedLocal || "12:00").split(":")[0]);
            if (lHour < 5) overnightCheck.checked = true;
          }
          updatePreview(iso);
        }
        syncingTime = false;
      };

      const syncFromLocal = (autoUpdateOvernight = true) => {
        if (syncingTime) return;
        const dayKey = dayInput.value || initialDayKey;
        const lTime = localTimeInput.value;
        if (!lTime || !lTime.includes(":")) return;
        const lHour = Number(lTime.split(":")[0]);
        if (Number.isNaN(lHour)) return;

        syncingTime = true;
        if (autoUpdateOvernight) {
          overnightCheck.checked = lHour < 5;
        }
        const localDateKey = overnightCheck.checked && lHour < 5 ? addDaysToDateKey(dayKey, 1) : dayKey;
        const iso = fromZoneDatetimeLocalValue(`${localDateKey}T${lTime}`, activeTz);
        if (iso) {
          currentIso = iso;
          const syncedServer = formatTimeOnlyInZone(iso, "UTC");
          if (syncedServer) serverTimeInput.value = syncedServer;
          if (autoUpdateOvernight) {
            const sHour = Number((syncedServer || "12:00").split(":")[0]);
            if (sHour < 5) overnightCheck.checked = true;
          }
          updatePreview(iso);
        }
        syncingTime = false;
      };

      updatePreview(currentIso);

      dayInput.addEventListener("change", () => {
        if (lastSource === "local") syncFromLocal(false);
        else syncFromServer(false);
      });

      serverTimeInput.addEventListener("input", () => {
        lastSource = "server";
        syncFromServer(true);
      });

      localTimeInput.addEventListener("input", () => {
        lastSource = "local";
        syncFromLocal(true);
      });

      overnightCheck.addEventListener("change", () => {
        const lHour = Number((localTimeInput.value || "12:00").split(":")[0]);
        const sHour = Number((serverTimeInput.value || "12:00").split(":")[0]);
        if (lastSource === "local" && lHour < 5) {
          syncFromLocal(false);
        } else if (sHour < 5) {
          syncFromServer(false);
        } else {
          syncFromLocal(false);
        }
      });

      document.getElementById("m-btn-00-server").addEventListener("click", () => {
        lastSource = "server";
        serverTimeInput.value = "00:00";
        syncFromServer(true);
      });

      document.getElementById("m-btn-default-loot")?.addEventListener("click", () => {
        const instKey = document.getElementById("m-raid-instance").value;
        const tpl = INSTANCE_TEMPLATES[instKey];
        if (tpl?.defaultLoot) {
          document.getElementById("m-raid-loot").value = tpl.defaultLoot;
        }
      });

      document.getElementById("m-raid-instance").addEventListener("change", (e) => {
        const tpl = INSTANCE_TEMPLATES[e.target.value];
        if (!tpl || existingRaid) return;
        document.getElementById("m-raid-title").value = `${tpl.label} — World of Wanos`;
        document.getElementById("m-raid-mings").value = formatGsShort(tpl.minGs);
        document.getElementById("m-raid-size").value = String(tpl.size);
        document.getElementById("m-raid-loot").value = tpl.defaultLoot;
        if (tpl.slots) {
          document.getElementById("m-slot-tank").value = tpl.slots.tank;
          document.getElementById("m-slot-healer").value = tpl.slots.healer;
          document.getElementById("m-slot-ranged").value = tpl.slots.ranged;
          document.getElementById("m-slot-melee").value = tpl.slots.melee;
        }
      });
      document.getElementById("m-raid-cancel").addEventListener("click", closeModal);
      document.getElementById("m-raid-delete")?.addEventListener("click", async () => {
        await store.deleteRaid(existingRaid.id);
        closeModal();
        showToast("Raid eliminada.");
      });
      document.getElementById("m-raid-save").addEventListener("click", async () => {
        const instanceKey = document.getElementById("m-raid-instance").value;
        const size = Number(document.getElementById("m-raid-size").value);
        const slots = {
          tank: Number(document.getElementById("m-slot-tank").value) || 0,
          healer: Number(document.getElementById("m-slot-healer").value) || 0,
          ranged: Number(document.getElementById("m-slot-ranged").value) || 0,
          melee: Number(document.getElementById("m-slot-melee").value) || 0
        };
        if (lastSource === "local") syncFromLocal(false);
        else syncFromServer(false);
        const resolvedIso = currentIso || r.raid_date || new Date().toISOString();

        const saved = await store.saveRaid({
          ...r,
          id: existingRaid?.id,
          instance_key: instanceKey,
          size,
          slots_config: slots,
          title: document.getElementById("m-raid-title").value.trim() || "Nueva Raid",
          raid_date: resolvedIso,
          min_gs: parseGsInput(document.getElementById("m-raid-mings").value) || 5400,
          loot_rules: document.getElementById("m-raid-loot").value.trim(),
          description: document.getElementById("m-raid-desc").value.trim(),
          allow_guests: document.getElementById("m-raid-guests").checked
        });
        state.selectedRaidId = saved.id;
        closeModal();
        showToast("Raid guardada correctamente.");
      });
    }
  });
}

function openRenamePlayerModal(charIds, currentName) {
  openModal({
    title: "✏️ Renombrar Ficha de Jugador",
    bodyHtml: `
      <p style="font-size:13px; color:var(--text-muted); margin-bottom:12px;">
        Actualiza el nombre visible de esta ficha en <strong>${charIds.length}</strong> personaje${charIds.length === 1 ? "" : "s"} del censo y sus inscripciones activas (ideal si cambió su nick en Discord).
      </p>
      <div class="form-group">
        <label>Nuevo nombre de jugador</label>
        <input class="input" type="text" id="m-rename-player-input" value="${escapeHtml(currentName)}" maxlength="40" placeholder="Ej. PAOLON" />
      </div>
    `,
    footerHtml: `
      <button class="btn btn-sm" id="m-rename-cancel">Cancelar</button>
      <button class="btn btn-gold btn-sm" id="m-rename-save">💾 Guardar Nombre</button>
    `
  });

  document.getElementById("m-rename-cancel")?.addEventListener("click", closeModal);
  const inputEl = document.getElementById("m-rename-player-input");
  inputEl?.focus();
  inputEl?.select();

  document.getElementById("m-rename-save")?.addEventListener("click", async () => {
    const newName = (inputEl?.value || "").trim();
    if (!newName) return showToast("Escribe un nombre válido.", true);
    try {
      await store.renamePlayerCluster(charIds, newName);
      closeModal();
      showToast(`Ficha renombrada a "${newName}".`);
    } catch (err) {
      showToast(`Error renombrando ficha: ${err.message}`, true);
    }
  });
}

function openCharModal(existingChar) {
  const myOwnedChars = store.profile
    ? store.characters.filter((c) => c.owner_profile_id === store.profile.id)
    : [];
  const defaultOwnerName = myOwnedChars.length
    ? getClusterDisplayName(myOwnedChars)
    : store.profile?.discord_username || store.profile?.discord_global_name || "Aventurero";

  const ch = existingChar || {
    player_name: defaultOwnerName,
    char_name: "",
    is_main: false,
    is_guild: true,
    guild_rank: store.profile?.guild_rank_label || "Miembro",
    class_key: "paladin",
    spec: "Pala Sagrado",
    gs: 5600,
    gs_raw: "5.6",
    notes: ""
  };

  const classOptions = Object.entries(WOW_CLASSES)
    .filter(([k]) => k !== "none")
    .map(([k, v]) => `<option value="${k}" ${ch.class_key === k ? "selected" : ""}>${escapeHtml(v.name)}</option>`)
    .join("");

  const canOfficerNotes = store.canReadWriteOfficerNotes();
  const currentOfficerNote = existingChar && canOfficerNotes ? store.getOfficerNote(existingChar.id) : "";
  const canDeleteThisChar = existingChar && store.canDeleteCharacter(existingChar);
  const canUnlinkThisChar = Boolean(existingChar && existingChar.owner_profile_id && store.isCensusEditor());

  openModal({
    title: existingChar ? `✏️ Editar PJ: ${existingChar.char_name}` : "🧙 Añadir Nuevo Personaje",
    bodyHtml: `
      <div class="form-grid-2">
        <div class="form-group">
          <label>Nombre del PJ (In-game)</label>
          <input class="input" type="text" id="m-char-name" value="${escapeHtml(ch.char_name)}" placeholder="Ej. FranFranco" />
        </div>
        <div class="form-group">
          <label>Jugador (Dueño / Discord)</label>
          <input class="input" type="text" id="m-char-player" value="${escapeHtml(ch.player_name)}" />
        </div>
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>Clase</label>
          <select class="select" id="m-char-class">${classOptions}</select>
        </div>
        <div class="form-group">
          <label>Especialización Principal</label>
          <select class="select" id="m-char-spec"></select>
        </div>
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>GearScore (ej. 5.9 o 5860)</label>
          <input class="input" type="text" id="m-char-gs" value="${escapeHtml(
            ch.gs ? formatGsShort(ch.gs) : ch.gs_raw ? formatGsShort(parseGsInput(ch.gs_raw)) : ""
          )}" placeholder="Ej. 5.9 o 5860" />
        </div>
        <div class="form-group">
          <label>Rango Hermandad</label>
          <input class="input" type="text" id="m-char-rank" value="${escapeHtml(ch.guild_rank)}" ${store.isCensusEditor() ? "" : "readonly"} />
        </div>
      </div>
      <div class="form-group">
        <label>Notas públicas (Dual spec, profesiones, gemas...)</label>
        <input class="input" type="text" id="m-char-notes" value="${escapeHtml(ch.notes || "")}" placeholder="Ej. Dual Tank 5.5k" />
      </div>
      ${
        canOfficerNotes
          ? `<div class="form-group">
               <label style="color:#d8b4fe;">🔒 Comentario privado (solo Oficiales y Guild Master)</label>
               <textarea class="textarea" rows="2" id="m-char-officer-note" placeholder="Evaluación interna, asistencia, actitud, prioridades...">${escapeHtml(
                 currentOfficerNote
               )}</textarea>
             </div>`
          : ""
      }
      <div style="display:flex; gap:18px; flex-wrap:wrap;">
        <label style="display:flex; align-items:center; gap:6px; font-size:13px; cursor:pointer;">
          <input type="checkbox" id="m-char-main" ${ch.is_main ? "checked" : ""} /> Es personaje Main
        </label>
        <label style="display:flex; align-items:center; gap:6px; font-size:13px; cursor:pointer;">
          <input type="checkbox" id="m-char-guild" ${ch.is_guild ? "checked" : ""} /> Está dentro de la hermandad
        </label>
      </div>
    `,
    footerHtml: `
      ${canDeleteThisChar ? `<button class="btn btn-danger" id="m-char-del">🗑️ Eliminar PJ</button>` : ""}
      ${canUnlinkThisChar ? `<button class="btn" id="m-char-unlink" title="Deja esta ficha libre sin dueño de Discord para que pueda reclamarla su propietario real">🔓 Desvincular</button>` : ""}
      <button class="btn" id="m-char-cancel" style="margin-left:auto;">Cancelar</button>
      <button class="btn btn-gold" id="m-char-save">Guardar PJ</button>
    `,
    onMount: () => {
      const classSel = document.getElementById("m-char-class");
      const specSel = document.getElementById("m-char-spec");
      const fillSpecs = (selectedSpec) => {
        const specs = (WOW_CLASSES[classSel.value] || WOW_CLASSES.none).specs;
        specSel.innerHTML = specs
          .map((sp) => `<option value="${escapeHtml(sp)}" ${sp === selectedSpec ? "selected" : ""}>${escapeHtml(sp)}</option>`)
          .join("");
      };
      fillSpecs(ch.spec);
      classSel.addEventListener("change", () => fillSpecs(""));

      document.getElementById("m-char-cancel").addEventListener("click", closeModal);
      document.getElementById("m-char-unlink")?.addEventListener("click", async () => {
        if (
          !window.confirm(
            `¿Desvincular "${existingChar.char_name}" de su usuario actual de Discord?\n\nQuedará libre en el censo para que su dueño real pueda reclamarla.`
          )
        ) {
          return;
        }
        await store.saveCharacter({ ...existingChar, owner_profile_id: null });
        closeModal();
        showToast(`🔓 ${existingChar.char_name} desvinculado. Ya aparece libre en el censo.`);
      });
      document.getElementById("m-char-del")?.addEventListener("click", async () => {
        if (!window.confirm(`¿Eliminar al personaje "${existingChar.char_name}"?`)) return;
        await store.deleteCharacter(existingChar.id);
        closeModal();
        showToast("Personaje eliminado.");
      });
      document.getElementById("m-char-save").addEventListener("click", async () => {
        const charName = document.getElementById("m-char-name").value.trim();
        if (!charName) return showToast("Escribe el nombre del PJ.", true);
        const gsRaw = document.getElementById("m-char-gs").value.trim();
        const parsedGs = parseGsInput(gsRaw);
        const spec = specSel.value;

        const savedChar = await store.saveCharacter({
          ...ch,
          id: existingChar?.id,
          char_name: charName,
          player_name: document.getElementById("m-char-player").value.trim() || "Aventurero",
          class_key: classSel.value,
          spec,
          role: resolveCanonicalRole(spec, ch.role),
          gs: parsedGs,
          gs_raw: parsedGs ? formatGsShort(parsedGs) : gsRaw,
          guild_rank: document.getElementById("m-char-rank").value.trim() || "Miembro",
          notes: document.getElementById("m-char-notes").value.trim(),
          is_main: document.getElementById("m-char-main").checked,
          is_guild: document.getElementById("m-char-guild").checked
        });

        if (canOfficerNotes) {
          const noteEl = document.getElementById("m-char-officer-note");
          if (noteEl) {
            await store.saveOfficerNote(savedChar.id, noteEl.value);
          }
        }
        closeModal();
        showToast(`PJ ${charName} guardado.`);
      });
    }
  });
}

function openOfficerNoteModal(ch) {
  if (!store.canReadWriteOfficerNotes()) return;
  const current = store.getOfficerNote(ch.id);
  openModal({
    title: `🔒 Nota Privada de Oficiales — ${ch.char_name}`,
    bodyHtml: `
      <p style="font-size:12.5px; color:var(--text-muted);">
        Visible y editable exclusivamente por <strong>Oficiales</strong> y <strong>Guild Master</strong>. Los miembros normales no pueden ver este comentario.
      </p>
      <div class="form-group">
        <label>Comentario sobre ${escapeHtml(ch.char_name)} (${escapeHtml(ch.player_name)})</label>
        <textarea class="textarea" rows="4" id="m-off-note-text" placeholder="Ej. Cumple mecánicas en Profano/LK, pendiente de revisar gemas...">${escapeHtml(
          current
        )}</textarea>
      </div>
    `,
    footerHtml: `
      <button class="btn" id="m-off-note-cancel">Cancelar</button>
      <button class="btn btn-gold" id="m-off-note-save">Guardar Nota Privada</button>
    `,
    onMount: () => {
      document.getElementById("m-off-note-cancel").addEventListener("click", closeModal);
      document.getElementById("m-off-note-save").addEventListener("click", async () => {
        await store.saveOfficerNote(ch.id, document.getElementById("m-off-note-text").value);
        closeModal();
        showToast(`Nota privada actualizada para ${ch.char_name}.`);
      });
    }
  });
}

function openClaimModal() {
  const isEditor = store.isCensusEditor();
  const unclaimed = store.characters.filter((c) => !c.owner_profile_id || isEditor);
  const players = Array.from(new Set(unclaimed.map((c) => c.player_name)));
  const myChars = store.characters.filter((c) => store.profile && c.owner_profile_id === store.profile.id);
  const myPendingSet = new Set(
    store.claimRequests
      .filter((r) => store.profile && r.requester_profile_id === store.profile.id && r.status === "pending")
      .map((r) => r.player_name)
  );
  const alreadyHasCharsNotice =
    !isEditor && myChars.length
      ? `<div class="officer-note-strip" style="background:rgba(245,158,11,0.1); border-color:rgba(245,158,11,0.45); color:#fde68a; margin-bottom:4px;">
           <span>⚠️ Ya tienes vinculados <strong>${myChars.length} PJ(s)</strong> (${myChars
          .map((c) => escapeHtml(c.char_name))
          .join(", ")}). Solo reclama otra ficha de abajo si esos personajes también son tuyos. Para crear un alter nuevo, usa <strong>+ Nuevo PJ</strong>.</span>
         </div>`
      : "";

  openModal({
    title: isEditor
      ? "🔗 Reclamar / Vincular Ficha del Censo"
      : "📩 Solicitar Reclamación de Ficha del Censo",
    bodyHtml: `
      <p style="font-size:13px; color:var(--text-muted);">
        ${
          isEditor
            ? "Como Coronel / Admin puedes vincular directamente una ficha a tu Discord o esperar solicitudes de los miembros."
            : "Elige tu ficha del censo oficial para enviar una solicitud de vinculación. Un Coronel o Admin la validará para proteger tu cuenta."
        }
      </p>
      ${alreadyHasCharsNotice}
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${
          players.length
            ? players
                .map((p) => {
                  const pChars = store.characters.filter((c) => c.player_name === p);
                  const alreadyPending = myPendingSet.has(p);
                  const actionBtn = isEditor
                    ? `<button class="btn btn-gold btn-sm" data-claim-player="${escapeHtml(p)}">Vincular a mi Discord</button>`
                    : alreadyPending
                    ? `<span class="status-pill tentative">⏳ Solicitud pendiente</span>`
                    : `<button class="btn btn-ice btn-sm" data-request-claim="${escapeHtml(p)}">📩 Solicitar ficha</button>`;

                  return `
                    <div class="char-row">
                      <div>
                        <strong>${escapeHtml(p)}</strong>
                        <span style="display:block; font-size:12px; color:var(--text-muted);">
                          ${pChars.map((c) => escapeHtml(c.char_name)).join(", ")}
                        </span>
                      </div>
                      ${actionBtn}
                    </div>
                  `;
                })
                .join("")
            : `<p style="font-size:13px; color:var(--text-dim);">Todas las fichas del censo ya tienen dueño asignado. Si eres nuevo, usa el botón <strong>+ Nuevo PJ</strong>.</p>`
        }
      </div>
    `,
    footerHtml: `<button class="btn" id="m-claim-close">Cerrar</button>`,
    onMount: () => {
      document.getElementById("m-claim-close").addEventListener("click", closeModal);
      document.querySelectorAll("[data-claim-player]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const pName = btn.dataset.claimPlayer;
          const targets = store.characters.filter((c) => c.player_name === pName);
          for (const ch of targets) {
            await store.saveCharacter({ ...ch, owner_profile_id: store.profile.id });
          }
          closeModal();
          showToast(`Vinculados ${targets.length} PJs de ${pName} a tu perfil.`);
        });
      });
      document.querySelectorAll("[data-request-claim]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            const pName = btn.dataset.requestClaim;
            if (myChars.length) {
              const ok = window.confirm(
                `Ya tienes vinculados a: ${myChars.map((c) => c.char_name).join(", ")}.\n\n¿Seguro que la ficha de "${pName}" también te pertenece? (Si quieres añadir un PJ nuevo tuyo, usa "+ Nuevo PJ").`
              );
              if (!ok) return;
            }
            await store.submitClaimRequest(pName);
            closeModal();
            showToast(`📩 Solicitud enviada para "${pName}". Un Coronel / Admin la aprobará pronto.`);
          } catch (err) {
            showToast(`No se pudo enviar la solicitud: ${err.message}`, true);
          }
        });
      });
    }
  });
}

function openRecruitModal(raid, slotHint = null) {
  const already = new Set(
    store.signups.filter((s) => s.raid_id === raid.id).map((s) => s.char_name.toLowerCase())
  );
  const candidates = store.characters.filter((c) => !already.has(c.char_name.toLowerCase()));
  const addedInModal = new Set();

  const normalizeOwnerName = (name) => {
    const n = String(name || "").trim().toLowerCase();
    if (!n || n === "aventurero" || n === "pendiente") return "";
    return n;
  };

  const getOwnerConflict = (c) => {
    const cOwnerId = c.owner_profile_id || null;
    const cOwnerName = normalizeOwnerName(c.player_name);
    const cNameLower = (c.char_name || "").toLowerCase();
    const activeSignups = store.signups.filter(
      (s) => s.raid_id === raid.id && s.status !== "absent"
    );

    for (const s of activeSignups) {
      if ((s.char_name || "").toLowerCase() === cNameLower) continue;
      const sChar = store.characters.find(
        (x) => x.id === s.character_id || x.char_name.toLowerCase() === (s.char_name || "").toLowerCase()
      );
      const sOwnerId = s.profile_id || sChar?.owner_profile_id || null;
      const sOwnerName = normalizeOwnerName(s.player_name || sChar?.player_name);

      const sameProfile = Boolean(cOwnerId && sOwnerId && cOwnerId === sOwnerId);
      const samePlayerName = Boolean(cOwnerName && sOwnerName && cOwnerName === sOwnerName);

      if (sameProfile || samePlayerName) {
        return {
          ownerLabel: c.player_name || s.player_name || "Este jugador",
          charName: s.char_name,
          isBench: s.roster_bucket === "bench"
        };
      }
    }
    return null;
  };

  const getMatchLevel = (c) => {
    if (!slotHint) return "none";
    const pSpec = (c.spec || "").trim().toLowerCase();
    const specParts = String(slotHint.spec || "")
      .split("/")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (pSpec && specParts.some((sp) => pSpec === sp || (sp.length > 4 && pSpec.includes(sp)))) {
      return "exact";
    }
    const validClasses = [slotHint.classKey, ...(slotHint.altClassKeys || [])].filter(Boolean);
    if (validClasses.includes(c.class_key) && (!slotHint.roleKey || c.role === slotHint.roleKey)) {
      return "class";
    }
    return "none";
  };

  const sortCandidates = () => {
    const score = (c) => {
      let s = 0;
      if (slotHint) {
        const m = getMatchLevel(c);
        if (m === "exact") s += 300;
        else if (m === "class") s += 150;
        else if (slotHint.roleKey && c.role === slotHint.roleKey) s += 30;
      }
      if (!getOwnerConflict(c)) s += 50;
      if (!getCharacterIdConflict(c, raid)) s += 80;
      return s;
    };
    candidates.sort((a, b) => score(b) - score(a) || (b.gs || 0) - (a.gs || 0));
  };
  sortCandidates();

  const hintBanner = slotHint
    ? `<div style="padding:8px 11px; border-radius:8px; background:rgba(56,189,248,0.1); border:1px solid rgba(56,189,248,0.3); font-size:12.5px;">
         🎯 Hueco recomendado: <strong style="color:${getClassColor(slotHint.classKey)};">${escapeHtml(
        slotHint.spec
      )}</strong>${slotHint.reason ? ` — <span style="color:var(--text-muted);">${escapeHtml(slotHint.reason)}</span>` : ""}
       </div>`
    : "";

  openModal({
    title: `⚔️ Reclutar desde Censo -> ${raid.title}`,
    wide: true,
    bodyHtml: `
      ${hintBanner}
      <input class="input" type="text" id="m-recruit-search" placeholder="Filtrar por nombre, jugador o clase..." />
      <div id="m-recruit-list" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:8px; max-height:420px; overflow-y:auto;"></div>
    `,
    footerHtml: `<button class="btn" id="m-recruit-close">Cerrar</button>`,
    onMount: () => {
      const searchEl = document.getElementById("m-recruit-search");
      const renderList = (q = "") => {
        const listEl = document.getElementById("m-recruit-list");
        const filtered = candidates.filter(
          (c) =>
            !q ||
            c.char_name.toLowerCase().includes(q) ||
            c.player_name.toLowerCase().includes(q) ||
            c.spec.toLowerCase().includes(q)
        );
        listEl.innerHTML = filtered
          .map((c) => {
            const matchLevel = getMatchLevel(c);
            const conflict = getOwnerConflict(c);
            const idConflict = getCharacterIdConflict(c, raid);
            const isAdded = addedInModal.has(c.id);
            const rowClass =
              matchLevel === "exact"
                ? "recruit-match-exact"
                : matchLevel === "class"
                ? "recruit-match-class"
                : "";
            const matchTag =
              matchLevel === "exact"
                ? `<span class="recruit-match-tag">★ Ideal</span>`
                : matchLevel === "class"
                ? `<span class="recruit-match-tag soft">★ Rol/Clase</span>`
                : "";

            const alertsHtml = [];
            if (conflict) {
              alertsHtml.push(`
                <div class="recruit-conflict-badge">
                  <svg class="recruit-conflict-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path d="M12 2.6L1.8 20.4h20.4L12 2.6z" fill="rgba(244, 63, 94, 0.22)" stroke="#f43f5e" stroke-width="2.1" stroke-linejoin="round"/>
                    <line x1="12" y1="9" x2="12" y2="14.2" stroke="#ffe4e6" stroke-width="2.2" stroke-linecap="round"/>
                    <circle cx="12" cy="17.5" r="1.25" fill="#ffe4e6"/>
                  </svg>
                  <span class="recruit-conflict-text">${escapeHtml(conflict.ownerLabel)} ya está en esta raid con el PJ <strong>${escapeHtml(conflict.charName)}</strong>${conflict.isBench ? " (Banquillo)" : ""}</span>
                </div>
              `);
            }
            if (idConflict) {
              alertsHtml.push(`
                <div class="recruit-conflict-badge id-lockout">
                  ${NO_ENTRY_SVG}
                  <span class="recruit-conflict-text">${buildIdConflictTextHtml(idConflict)}</span>
                </div>
              `);
            }

            return `
            <div class="char-row ${rowClass} ${conflict || idConflict ? "has-owner-conflict" : ""}" style="flex-direction:column; align-items:stretch; gap:6px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div style="min-width:0; flex:1;">
                  <strong style="color:${getClassColor(c.class_key)}">${escapeHtml(c.char_name)}</strong>${matchTag}
                  <span style="display:block; font-size:11.5px; color:var(--text-muted);">${escapeHtml(c.spec)} · ${formatGsShort(c.gs)} GS (${escapeHtml(c.player_name)})</span>
                </div>
                <button class="btn btn-sm btn-gold" data-do-recruit="${escapeHtml(c.id)}" ${isAdded ? "disabled" : ""} style="flex-shrink:0; white-space:nowrap;">${isAdded ? "✓" : "+ Añadir"}</button>
              </div>
              ${alertsHtml.length ? `<div class="recruit-conflict-corner" style="flex-direction:column; gap:4px;">${alertsHtml.join("")}</div>` : ""}
            </div>
          `;
          })
          .join("");

        listEl.querySelectorAll("[data-do-recruit]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const ch = store.characters.find((x) => x.id === btn.dataset.doRecruit);
            if (!ch) return;
            await store.upsertSignup({
              raid_id: raid.id,
              profile_id: ch.owner_profile_id || null,
              character_id: ch.id,
              player_name: ch.player_name,
              char_name: ch.char_name,
              class_key: ch.class_key,
              spec: ch.spec,
              role: ch.role,
              gs: ch.gs,
              status: "confirmed",
              roster_bucket: "core",
              notes: ch.notes || ""
            });
            addedInModal.add(ch.id);
            showToast(`${ch.char_name} añadido a ${raid.title}`);
            renderList(searchEl?.value.toLowerCase().trim() || "");
          });
        });
      };
      renderList();
      searchEl.addEventListener("input", (e) =>
        renderList(e.target.value.toLowerCase().trim())
      );
      document.getElementById("m-recruit-close").addEventListener("click", closeModal);
    }
  });
}

function openSynergiesModal(raid, core) {
  const tpl = INSTANCE_TEMPLATES[raid.instance_key] || { label: raid.title, short: raid.instance_key };
  const syn = evaluateRaidSynergies(raid, core);
  const priorityOrder = { required: 0, recommended: 1, optional: 2 };
  const sortedItems = syn.items
    .map((item, idx) => ({ ...item, idx }))
    .sort((a, b) => {
      if (a.covered !== b.covered) return a.covered ? 1 : -1;
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

  const prioMeta = {
    required: { label: "Esencial", cls: "required" },
    recommended: { label: "Recomendado", cls: "recommended" },
    optional: { label: `Opcional (${raid.size}J)`, cls: "optional" }
  };

  const cards = sortedItems
    .map(({ buff, providers, covered, priority, idx }) => {
      const pInfo = prioMeta[priority] || prioMeta.recommended;
      const cardClass = covered ? "covered" : priority === "optional" ? "optional" : "missing";
      const statusPill = covered
        ? `<span class="status-pill confirmed">Cubierto ✓</span>`
        : priority === "optional"
        ? `<span class="status-pill" style="background:rgba(148,163,184,0.16); color:#cbd5e1;">Opcional</span>`
        : `<span class="status-pill absent">Faltante ✗</span>`;

      return `
        <div class="buff-card ${cardClass}">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
            <div>
              <strong>${buff.icon} ${escapeHtml(buff.name)}</strong>
              <div style="margin-top:3px;"><span class="priority-pill ${pInfo.cls}">${pInfo.label}</span></div>
            </div>
            ${statusPill}
          </div>
          <p style="font-size:12px; color:var(--text-muted);">${escapeHtml(buff.desc)}</p>
          <div style="font-size:12px;">
            ${
              covered
                ? providers
                    .map(
                      (p) =>
                        `<span style="color:${getClassColor(p.class_key)}; font-weight:700; margin-right:6px;">${escapeHtml(
                          p.char_name
                        )} <span style="opacity:0.8; font-weight:500;">(${escapeHtml(p.spec)})</span></span>`
                    )
                    .join("")
                : priority === "optional"
                ? `<span style="color:var(--text-dim);">No obligatorio en formato ${raid.size} jugadores.</span>`
                : `<span style="color:#fda4af;">⚠️ Ningún jugador del Core lo aporta.</span>`
            }
          </div>
          <div style="margin-top:auto; padding-top:6px; display:flex; justify-content:flex-end;">
            <button class="btn btn-sm btn-ice" data-buff-detail-idx="${idx}">ℹ️ ¿Quién lo da y qué hace?</button>
          </div>
        </div>
      `;
    })
    .join("");

  openModal({
    title: `✨ Sinergias y Utilidades — ${tpl.short} (${raid.size}J)`,
    wide: true,
    bodyHtml: `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:10px 12px; border-radius:10px; background:rgba(255,255,255,0.03); border:1px solid var(--border-color);">
        <div style="font-size:13px; color:var(--text-muted);">
          Adaptado a <strong>${escapeHtml(tpl.label)}</strong> (${raid.size}J · ${core.length} activos en Core)
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <span class="priority-pill required">Esenciales: ${syn.requiredCovered}/${syn.requiredCount}</span>
          <span class="priority-pill recommended">Totales: ${syn.totalCovered}/${syn.totalCount}</span>
        </div>
      </div>
      <div class="buffs-grid">${cards}</div>
    `,
    footerHtml: `<button class="btn btn-gold" id="m-syn-close">Cerrar</button>`,
    onMount: () => {
      document.getElementById("m-syn-close").addEventListener("click", closeModal);
      document.querySelectorAll("[data-buff-detail-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          openBuffDetailModal(raid, core, Number(btn.dataset.buffDetailIdx), syn.items);
        });
      });
    }
  });
}

function openBuffDetailModal(raid, core, index, raidItems = null) {
  const items = raidItems || evaluateRaidSynergies(raid, core).items;
  const safeIdx = ((index % items.length) + items.length) % items.length;
  const { buff, providers: activeProviders, covered, priority } = items[safeIdx];
  const prioText =
    priority === "required"
      ? "🔥 Esencial en esta banda"
      : priority === "recommended"
      ? "⭐ Recomendado en esta banda"
      : `🔹 Opcional en ${raid.size}J`;

  const statusHtml = covered
    ? `
      <div class="buff-detail-status-box active">
        <div style="font-size:22px; line-height:1;">✅</div>
        <div>
          <strong style="color:#a7f3d0;">CUBIERTO EN ESTE CORE (${activeProviders.length})</strong>
          <div style="font-size:12.5px; margin-top:3px;">
            Aportado por: ${activeProviders
              .map(
                (p) =>
                  `<strong style="color:${getClassColor(p.class_key)}">${escapeHtml(p.char_name)}</strong> (${escapeHtml(
                    p.spec
                  )})`
              )
              .join(", ")}
          </div>
        </div>
      </div>
    `
    : `
      <div class="buff-detail-status-box ${priority === "optional" ? "" : "missing"}">
        <div style="font-size:22px; line-height:1;">${priority === "optional" ? "ℹ️" : "⚠️"}</div>
        <div>
          <strong style="color:${priority === "optional" ? "#cbd5e1" : "#fecdd3"};">${
      priority === "optional" ? `NO CUBIERTO (OPCIONAL EN ${raid.size}J)` : "FALTANTE EN ESTE CORE"
    }</strong>
          <div style="font-size:12.5px; margin-top:3px; color:${priority === "optional" ? "var(--text-muted)" : "#fecdd3"};">
            ${
              priority === "optional"
                ? "Este bufo no es obligatorio en formato de 10 jugadores, aunque suma si encaja en la composición."
                : "Ningún jugador del Core actual aporta esta sinergia/utilidad. Revisa abajo qué clases pueden cubrirlo."
            }
          </div>
        </div>
      </div>
    `;

  const providersHtml = (buff.providers || [])
    .map((pr) => {
      const clsColor = getClassColor(pr.classKey);
      const clsName = getClassName(pr.classKey);
      return `
        <div class="buff-provider-card" style="border-left-color:${clsColor};">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
            <strong style="color:${clsColor}; font-size:13px;">${escapeHtml(pr.specName)}</strong>
            <span class="rank-tag">${escapeHtml(clsName)}</span>
          </div>
          <div style="font-size:12.5px; color:#f8fafc; font-weight:600;">🔹 ${escapeHtml(pr.spellName)}</div>
          <div style="font-size:12px; color:var(--text-muted);">${escapeHtml(pr.talentNote)}</div>
        </div>
      `;
    })
    .join("");

  openModal({
    title: `${buff.icon} ${buff.name}`,
    wide: true,
    bodyHtml: `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          <span class="badge-server">${escapeHtml(buff.category || "Bufo de Banda WotLK 3.3.5a")}</span>
          <span class="priority-pill ${priority}">${escapeHtml(prioText)}</span>
        </div>
        <span style="font-size:12px; color:var(--text-dim);">${safeIdx + 1} de ${items.length} para esta banda</span>
      </div>
      ${statusHtml}
      <div class="buff-explanation-box">${escapeHtml(buff.detailedDesc || buff.desc)}</div>
      <div>
        <h4 style="font-family:'Cinzel', serif; color:var(--gold); margin-bottom:8px;">Clases, Ramas y Talentos que lo aportan</h4>
        <div class="buff-providers-grid">${providersHtml}</div>
      </div>
    `,
    footerHtml: `
      <button class="btn btn-ice" id="m-buff-back" style="margin-right:auto;">← Volver a Sinergias</button>
      <button class="btn" id="m-buff-prev">◀ Anterior</button>
      <button class="btn" id="m-buff-next">Siguiente ▶</button>
      <button class="btn btn-gold" id="m-buff-close">Cerrar</button>
    `,
    onMount: () => {
      document.getElementById("m-buff-back").addEventListener("click", () => openSynergiesModal(raid, core));
      document.getElementById("m-buff-prev").addEventListener("click", () => openBuffDetailModal(raid, core, safeIdx - 1, items));
      document.getElementById("m-buff-next").addEventListener("click", () => openBuffDetailModal(raid, core, safeIdx + 1, items));
      document.getElementById("m-buff-close").addEventListener("click", closeModal);
    }
  });
}

function openMappingModal() {
  openModal({
    title: "🔗 Añadir Mapeo de Rol de Discord",
    bodyHtml: `
      <div class="form-group">
        <label>ID numérico del Rol en Discord</label>
        <input class="input" type="text" id="m-map-id" placeholder="Ej. 112233445566778899" />
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>Nombre del Rol en Discord</label>
          <input class="input" type="text" id="m-map-name" placeholder="Ej. Oficial Raid" />
        </div>
        <div class="form-group">
          <label>Privilegio en la Web</label>
          <select class="select" id="m-map-role">
            <option value="admin">👑 admin (Guild Master)</option>
            <option value="coronel">🎖️ coronel (Coronel · edita censo)</option>
            <option value="officer">⚔️ officer (Oficial / RL)</option>
            <option value="raider">🛡️ raider (Core Raider)</option>
            <option value="member">🌿 member (Miembro)</option>
            <option value="guest">🌐 guest (Invitado)</option>
          </select>
        </div>
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>Etiqueta visible en ficha</label>
          <input class="input" type="text" id="m-map-label" placeholder="Ej. Oficial / RL" />
        </div>
        <div class="form-group">
          <label>Prioridad (mayor gana si tiene varios roles)</label>
          <input class="input" type="number" id="m-map-prio" value="70" />
        </div>
      </div>
    `,
    footerHtml: `
      <button class="btn" id="m-map-cancel">Cancelar</button>
      <button class="btn btn-gold" id="m-map-save">Guardar Mapeo</button>
    `,
    onMount: () => {
      document.getElementById("m-map-cancel").addEventListener("click", closeModal);
      document.getElementById("m-map-save").addEventListener("click", async () => {
        const id = document.getElementById("m-map-id").value.trim();
        if (!id) return showToast("Introduce el Role ID de Discord.", true);
        await store.saveRoleMapping({
          discord_role_id: id,
          discord_role_name: document.getElementById("m-map-name").value.trim() || "Rol Hermandad",
          app_role: document.getElementById("m-map-role").value,
          guild_rank_label: document.getElementById("m-map-label").value.trim() || "Miembro",
          priority: Number(document.getElementById("m-map-prio").value) || 10
        });
        closeModal();
        showToast("Mapeo guardado.");
      });
    }
  });
}

// ----------------------------------------------------------------------------
// EXPORTACIÓN Y ANUNCIO EN DISCORD
// ----------------------------------------------------------------------------
function buildDiscordSummaryText(raid) {
  const signups = store.signups.filter((s) => s.raid_id === raid.id);
  const core = signups.filter((s) => s.roster_bucket === "core" && s.status !== "absent");
  const bench = signups.filter((s) => s.roster_bucket === "bench" && s.status !== "absent");

  const byRole = (roleKey) =>
    core
      .filter((s) => s.role === roleKey)
      .map((s) => `• **${s.char_name}** — ${s.spec} (${formatGsShort(s.gs)} GS)${s.notes ? ` · _${s.notes}_` : ""}`)
      .join("\n") || "• _Libre_";

  const unixTs = Math.floor(new Date(raid.raid_date).getTime() / 1000);
  const timeDisplay = Number.isNaN(unixTs)
    ? formatRaidServerDate(raid.raid_date)
    : `${formatRaidServerDate(raid.raid_date)} UTC (<t:${unixTs}:F> · <t:${unixTs}:R>)`;

  const tpl = INSTANCE_TEMPLATES[raid.instance_key] || { short: raid.instance_key };
  const effectiveLoot = (raid.loot_rules && raid.loot_rules.trim()) || tpl.defaultLoot || "MS > OS";

  return [
    `# ⚔️ ${raid.title}`,
    `📅 **Hora Server:** ${timeDisplay} | 🛡️ **GS mín:** ${formatGsShort(raid.min_gs)}`,
    `🎲 **Botín:** ${effectiveLoot}`,
    `👥 **Core:** ${core.length}/${raid.size} | **Banquillo:** ${bench.length}`,
    "",
    `### 🛡️ Tanques\n${byRole("tank")}`,
    `### 💚 Sanadores\n${byRole("healer")}`,
    `### 🏹 Ranged\n${byRole("ranged")}`,
    `### 🗡️ Melee\n${byRole("melee")}`,
    bench.length
      ? `\n### 👥 Banquillo\n${bench.map((s) => `• ${s.char_name} (${s.spec} · ${formatGsShort(s.gs)})`).join("\n")}`
      : ""
  ]
    .filter(Boolean)
    .join("\n");
}

async function copyRosterForDiscord(raid) {
  const txt = buildDiscordSummaryText(raid);
  try {
    await navigator.clipboard.writeText(txt);
    showToast("¡Roster copiado en formato Discord Markdown!");
  } catch {
    openModal({
      title: "📋 Copiar para Discord",
      bodyHtml: `<textarea class="textarea" rows="14">${escapeHtml(txt)}</textarea>`,
      footerHtml: `<button class="btn btn-gold" onclick="document.getElementById('modal-close-btn').click()">Cerrar</button>`
    });
  }
}

async function announceRaidWebhook(raid) {
  const webhookUrl = window.WANOS_CONFIG?.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    showToast("Configura DISCORD_WEBHOOK_URL en config.js para anunciar directo en tu canal.", true);
    return;
  }
  const content = buildDiscordSummaryText(raid);
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "World of Wanos · Raids",
        content: content.slice(0, 1950)
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    showToast("¡Anuncio enviado al canal de Discord!");
  } catch (err) {
    showToast(`No se pudo enviar al Webhook: ${err.message}`, true);
  }
}

// ----------------------------------------------------------------------------
// TUTORIAL INTERACTIVO PASO A PASO (PRIMER ACCESO Y GUÍA RÁPIDA)
// ----------------------------------------------------------------------------
const TUTORIAL_STEPS = [
  {
    badge: "Paso 1 de 6 · Bienvenida",
    title: "⚔️ ¡Bienvenido al Portal de Raideos!",
    desc: () => `
      <p>Aquí organizamos las bandas de <strong>World of Wanos (WotLK 3.3.5a)</strong>:</p>
      <ul>
        <li>📅 <strong>Calendario de 2 semanas</strong> adaptado automáticamente a tu zona horaria.</li>
        <li>🧙 <strong>Tus PJs y Censo</strong> sincronizados con tu cuenta de Discord.</li>
        <li>⚔️ <strong>Inscripción en 1 clic</strong>, reglas de loot y matriz de bufos/sinergias.</li>
      </ul>
      <p style="margin-top:8px; font-size:12.5px; color:var(--text-muted);">
        Sigue esta guía rápida para dejar tu cuenta lista en menos de 1 minuto (puedes repetirla cuando quieras desde <strong>❓ Tutorial</strong>).
      </p>
    `,
    tab: "calendar",
    target: null
  },
  {
    badge: "Paso 2 de 6 · Paso 1: Discord",
    title: "💬 Entra con tu cuenta de Discord",
    desc: () => {
      const loggedIn = store.isOnlineMode ? Boolean(store.user) : Boolean(store.profile);
      const name = store.profile?.discord_username || store.profile?.discord_global_name || "tu cuenta";
      const rank = store.profile?.guild_rank_label || "";
      const statusChip = loggedIn && store.user
        ? `<div class="tutorial-status-chip">✅ Sesión iniciada como ${escapeHtml(name)}${rank ? ` (${escapeHtml(rank)})` : ""}</div>`
        : `<div class="tutorial-status-chip pending">👉 Paso recomendado: pulsa "💬 Entrar con Discord" arriba a la derecha</div>`;
      return `
        <p>Lo primero es iniciar sesión arriba a la derecha pulsando <strong>💬 Entrar con Discord</strong>:</p>
        <ul>
          <li>La web detecta automáticamente tu <strong>rango de hermandad</strong> (Miembro, Raider, Oficial, Coronel o GM).</li>
          <li>Justo al lado tienes tu <strong>zona horaria (🕒)</strong> ajustada sin pedir ubicación, además de controles para sonido y partículas.</li>
        </ul>
        ${statusChip}
      `;
    },
    tab: "calendar",
    target: "#auth-panel"
  },
  {
    badge: "Paso 3 de 6 · Paso 2: Tus PJs",
    title: "🧙 Reclama tu ficha o crea tus PJs",
    desc: () => {
      const myCount = store.profile
        ? store.characters.filter((c) => c.owner_profile_id === store.profile.id).length
        : 0;
      const claimBtnLabel = store.isCensusEditor() ? "🔗 Reclamar / Vincular Ficha" : "📩 Solicitar mi Ficha del Censo";
      const statusChip = myCount > 0
        ? `<div class="tutorial-status-chip">✅ Ya tienes ${myCount} PJ${myCount > 1 ? "s" : ""} vinculado${myCount > 1 ? "s" : ""}</div>`
        : `<div class="tutorial-status-chip pending">👉 Vincula tu ficha del censo o añade tu PJ con "+ Nuevo PJ"</div>`;
      return `
        <p>En la pestaña <strong>Mis PJs y Censo</strong> preparas tus personajes para poder apuntarte a las bandas:</p>
        <ul>
          <li><strong>¿Ya estás en el censo de World of Wanos?</strong> Pulsa <strong>${claimBtnLabel}</strong> y elige tu nombre. Un Coronel o GM validará tu solicitud para vincular todos tus alters de golpe.</li>
          <li><strong>¿Eres nuevo o te falta algún alter?</strong> Pulsa <strong>+ Nuevo PJ</strong> e indica nombre, clase, especialización y <strong>GearScore</strong> (ej. <code>5.9</code> o <code>5900</code>).</li>
        </ul>
        ${statusChip}
      `;
    },
    tab: "roster",
    target: "#my-chars-panel"
  },
  {
    badge: "Paso 4 de 6 · Paso 3: Calendario",
    title: "📅 Agenda de Raideos y Horarios",
    desc: () => `
      <p>En <strong>Calendario de Raids</strong> ves la semana actual y la siguiente de un vistazo:</p>
      <ul>
        <li>Las horas del calendario ya salen en <strong>tu hora local</strong> (las tarjetas muestran también la <strong>Hora Server UTC</strong> y la cuenta atrás).</li>
        <li>En las ICC verás si la run es <strong style="color:#6ee7b7;">FARM</strong> o <strong style="color:#bae6fd;">x LK</strong>.</li>
        <li>Haz clic en un día con raid o en <strong>⚔️ Abrir Sala &amp; Apuntarme</strong> para entrar.</li>
      </ul>
    `,
    tab: "calendar",
    target: "#two-week-calendar"
  },
  {
    badge: "Paso 5 de 6 · Paso 4: Inscripción y Reglas",
    title: "⚔️ Apúntate y revisa las Reglas de Loot",
    desc: () => `
      <p>Dentro de la <strong>Sala de Raid</strong> encontrarás todo listo para la banda:</p>
      <ul>
        <li><strong>Inscripción rápida</strong>: elige tu <em>Personaje</em>, tu <em>Especialización</em> para esa raid, tu <em>Estado</em> (Confirmado / Duda / Ausente), añade una nota si tienes dual y pulsa <strong>Apuntarme</strong>.</li>
        <li><strong>📜 Reglas completas</strong>: justo debajo del título tienes el resumen de botín y el desplegable con las <strong>normas completas de hermandad</strong> (mínimo DPS, marcas, requisitos de abalorios y normas en Discord).</li>
      </ul>
    `,
    tab: "raid-room",
    target: "#raid-room-container .signup-box, #raid-room-container .raid-room-header"
  },
  {
    badge: "Paso 6 de 6 · Huecos y Sinergias",
    title: "✨ Huecos recomendados, Sinergias y Ayuda",
    desc: () => `
      <p>Antes de empezar la banda puedes consultar el estado del grupo completo:</p>
      <ul>
        <li><strong>Huecos libres recomendados</strong>: en cada rol verás qué clase/spec falta y por qué, por si quieres ayudar entrando con un alter.</li>
        <li><strong>✨ Sinergias y Grupos 5×5</strong>: comprueba los bufos cubiertos y cómo se reparten los grupos.</li>
        <li><strong>❓ Tutorial</strong>: siempre disponible arriba a la derecha por si quieres repasar estos pasos.</li>
      </ul>
    `,
    tab: "raid-room",
    target: "#raid-room-container .kpi-strip, #btn-open-synergies, #btn-start-tutorial"
  }
];

let currentTutorialStep = 0;
let tutorialReturnTab = "calendar";

function startTutorial() {
  tutorialReturnTab = state.activeTab || "calendar";
  currentTutorialStep = 0;
  const overlay = document.getElementById("tutorial-overlay");
  if (!overlay) return;

  overlay.style.display = "flex";
  renderTutorialStep();

  window.addEventListener("resize", updateTutorialPosition);
  window.addEventListener("scroll", updateTutorialPosition, true);
}

function renderTutorialStep() {
  if (currentTutorialStep < 0 || currentTutorialStep >= TUTORIAL_STEPS.length) return;
  const step = TUTORIAL_STEPS[currentTutorialStep];

  if (step.tab && state.activeTab !== step.tab) {
    switchTab(step.tab);
  }

  const indicator = document.getElementById("tutorial-step-indicator");
  if (indicator) indicator.textContent = step.badge;

  const titleEl = document.getElementById("tutorial-title");
  if (titleEl) titleEl.innerHTML = step.title;

  const descEl = document.getElementById("tutorial-description");
  if (descEl) descEl.innerHTML = typeof step.desc === "function" ? step.desc() : step.desc;

  const btnPrev = document.getElementById("tutorial-btn-prev");
  if (btnPrev) {
    btnPrev.style.display = currentTutorialStep > 0 ? "inline-flex" : "none";
  }

  const btnNext = document.getElementById("tutorial-btn-next");
  if (btnNext) {
    btnNext.textContent =
      currentTutorialStep === TUTORIAL_STEPS.length - 1 ? "¡Comenzar! ✓" : "Siguiente →";
  }

  requestAnimationFrame(() => {
    updateTutorialPosition();
  });
}

function findFirstVisibleTarget(selectorList) {
  if (!selectorList) return null;
  const selectors = selectorList.split(",").map((s) => s.trim()).filter(Boolean);
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && el.offsetParent !== null) {
      return el;
    }
  }
  return null;
}

function updateTutorialPosition() {
  const overlay = document.getElementById("tutorial-overlay");
  if (!overlay || overlay.style.display === "none") return;

  const step = TUTORIAL_STEPS[currentTutorialStep];
  const card = document.getElementById("tutorial-card");
  const highlight = document.getElementById("tutorial-highlight");
  if (!step || !card || !highlight) return;

  const targetEl = findFirstVisibleTarget(step.target);
  if (!targetEl) {
    overlay.classList.remove("has-highlight");
    highlight.style.display = "none";
    card.style.top = "50%";
    card.style.left = "50%";
    card.style.transform = "translate(-50%, -50%)";
    return;
  }

  overlay.classList.add("has-highlight");
  targetEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  const rect = targetEl.getBoundingClientRect();

  highlight.style.display = "block";
  const pad = 6;
  const hTop = Math.max(4, rect.top - pad);
  const hLeft = Math.max(4, rect.left - pad);
  const hWidth = Math.min(window.innerWidth - 8, rect.width + pad * 2);
  const hHeight = Math.min(window.innerHeight - 8, rect.height + pad * 2);

  highlight.style.top = `${hTop}px`;
  highlight.style.left = `${hLeft}px`;
  highlight.style.width = `${hWidth}px`;
  highlight.style.height = `${hHeight}px`;

  card.style.transform = "none";
  const cardRect = card.getBoundingClientRect();
  const cardWidth = cardRect.width || 470;
  const cardHeight = cardRect.height || 300;

  let cardLeft = rect.left + (rect.width - cardWidth) / 2;
  cardLeft = Math.max(14, Math.min(window.innerWidth - cardWidth - 14, cardLeft));

  if (rect.bottom + 14 + cardHeight < window.innerHeight - 10) {
    card.style.top = `${Math.max(14, rect.bottom + 14)}px`;
    card.style.left = `${cardLeft}px`;
  } else if (rect.top - 14 - cardHeight > 10) {
    card.style.top = `${Math.max(14, rect.top - 14 - cardHeight)}px`;
    card.style.left = `${cardLeft}px`;
  } else {
    card.style.top = "50%";
    card.style.left = "50%";
    card.style.transform = "translate(-50%, -50%)";
  }
}

function nextTutorialStep() {
  if (currentTutorialStep < TUTORIAL_STEPS.length - 1) {
    currentTutorialStep++;
    renderTutorialStep();
  } else {
    endTutorial(true);
  }
}

function prevTutorialStep() {
  if (currentTutorialStep > 0) {
    currentTutorialStep--;
    renderTutorialStep();
  }
}

function endTutorial(markAsSeen = true) {
  if (markAsSeen) {
    try {
      localStorage.setItem(TUTORIAL_SEEN_KEY, "true");
    } catch {
      // noop
    }
  }

  const overlay = document.getElementById("tutorial-overlay");
  if (overlay) {
    overlay.style.display = "none";
    overlay.classList.remove("has-highlight");
  }

  const highlight = document.getElementById("tutorial-highlight");
  if (highlight) highlight.style.display = "none";

  window.removeEventListener("resize", updateTutorialPosition);
  window.removeEventListener("scroll", updateTutorialPosition, true);

  if (state.activeTab !== tutorialReturnTab) {
    switchTab(tutorialReturnTab || "calendar");
  }

  showToast("💡 Puedes volver a ver la guía cuando quieras pulsando '❓ Tutorial'");
}

// ============================================================================
// ASISTENCIA REAL, IMPORTADOR MRT Y HISTORIAL DE BOTÍN
// ============================================================================

function resolveCensusCharacterByName(charName) {
  const clean = String(charName || "").trim().toLowerCase();
  if (!clean) return null;
  return store.characters.find((c) => c.char_name.toLowerCase() === clean) || null;
}

function getCharacterOwnerClusterKey(ch) {
  if (!ch) return "";
  return ch.owner_profile_id ? `profile:${ch.owner_profile_id}` : `player:${(ch.player_name || ch.char_name).toLowerCase()}`;
}

function getClusterDisplayName(chars) {
  if (!chars || !chars.length) return "Sin jugador";
  const mainNamed = chars.find((c) => c.is_main && c.player_name && c.player_name !== "Aventurero");
  if (mainNamed) return mainNamed.player_name;
  const anyNamed = chars.find((c) => c.player_name && c.player_name !== "Aventurero");
  if (anyNamed) return anyNamed.player_name;
  return chars[0].player_name || "Sin jugador";
}

function classifyLogZoneCategory(zoneName) {
  const z = String(zoneName || "").toLowerCase();
  if (z.includes("corona de hielo") || z.includes("icecrown")) return "icc";
  if (z.includes("sagrario rub") || z.includes("ruby sanctum")) return "rs";
  if (z.includes("cruzado") || z.includes("crusader") || z.includes("champion")) return "toc";
  return "other";
}

function formatMrtDuration(startIso, endIso) {
  if (!startIso || !endIso) return "";
  const diffMin = Math.max(0, Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000));
  if (!diffMin) return "";
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function getWowItemColorHex(argb) {
  const raw = String(argb || "").trim().toLowerCase();
  const hex = raw.length === 8 ? raw.slice(2) : raw.length === 6 ? raw : "";
  if (!hex || hex === "a335ee") return "#c084fc";
  if (hex === "0070dd") return "#38bdf8";
  if (hex === "ff8000") return "#fb923c";
  if (hex === "1eff00") return "#4ade80";
  if (hex === "e6cc80") return "#fde68a";
  return `#${hex}`;
}

function renderRaidMrtBanner(raid) {
  const log = (store.raidLogs || []).find((l) => l.raid_id === raid.id);
  if (!log) return "";

  const bosses = log.boss_kills || [];
  const attendees = log.attendees || [];
  const wanosCount = attendees.filter((a) => resolveCensusCharacterByName(a.char_name)).length;
  const lootCount = (log.loot_items || []).length;
  const diffMeta = getMrtDifficultyMeta(log.difficulty);

  return `
    <div class="mrt-imported-banner">
      <div>
        <div style="font-weight:700; color:#6ee7b7; font-size:13.5px;">
          📊 Log real importado (MRT · ${escapeHtml(log.zone_name)} ${escapeHtml(diffMeta.label)})
        </div>
        <div style="font-size:12.5px; color:var(--text-muted); margin-top:2px;">
          <strong>${bosses.length}</strong> bosses derrotados ·
          <strong>${attendees.length}</strong> asistentes (${wanosCount} World of Wanos · ${attendees.length - wanosCount} púgs) ·
          <strong>${lootCount}</strong> objetos registrados
        </div>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="btn btn-sm btn-ice" id="btn-view-mrt-attendance">📊 Ver Asistencia & Loot</button>
      </div>
    </div>
  `;
}

function openMrtImportModal(targetRaid = null) {
  if (!store.isStaff()) {
    return showToast("Solo Oficiales, Coroneles y Admin pueden importar logs de MRT.", true);
  }

  const sortedRaids = [...store.raids].sort(
    (a, b) => new Date(b.raid_date).getTime() - new Date(a.raid_date).getTime()
  );
  const raidOptionsHtml = [
    `<option value="">— Raid libre / improvisada (sin vincular a evento del calendario) —</option>`,
    ...sortedRaids.map(
      (r) =>
        `<option value="${escapeHtml(r.id)}" ${targetRaid?.id === r.id ? "selected" : ""}>${escapeHtml(
          r.title
        )} (${escapeHtml(formatRaidServerDate(r.raid_date))})</option>`
    )
  ].join("");

  let parsedPreview = null;

  openModal({
    title: "📥 Importar Log de Mizus RaidTracker (XML)",
    wide: true,
    bodyHtml: `
      <p style="font-size:12.5px; color:var(--text-muted);">
        En el juego escribe <code>/mrt</code> → selecciona la raid → <strong>Exportar</strong> (formato <em>Compatible con CT RaidTracker</em>) → <code>Ctrl+C</code> y pega aquí el bloque completo <code>&lt;RaidInfo&gt;...&lt;/RaidInfo&gt;</code>.
      </p>
      <div class="form-grid-2">
        <div class="form-group">
          <label for="m-mrt-raid-id">Vincular a raid del calendario</label>
          <select class="select" id="m-mrt-raid-id">${raidOptionsHtml}</select>
        </div>
        <div class="form-group">
          <label for="m-mrt-title">Nombre visible en el historial</label>
          <input class="input" type="text" id="m-mrt-title" value="${escapeHtml(
            targetRaid?.title || ""
          )}" placeholder="Se rellena solo si dejas vacío (ej. Prueba del Cruzado 25N)" />
        </div>
      </div>
      <div class="form-group">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <label for="m-mrt-xml">XML exportado por Mizus RaidTracker</label>
          <div style="display:flex; gap:6px; align-items:center;">
            <input type="file" id="m-mrt-file" accept=".txt,.xml" class="hidden" />
            <button type="button" class="btn btn-sm" id="m-mrt-load-file">📂 Cargar archivo .txt/.xml</button>
          </div>
        </div>
        <textarea class="textarea" rows="6" id="m-mrt-xml" placeholder="<RaidInfo><key>...</key>...</RaidInfo>"></textarea>
      </div>
      <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; cursor:pointer;">
        <input type="checkbox" id="m-mrt-mark-completed" ${targetRaid ? "checked" : ""} />
        Marcar la raid vinculada del calendario como <strong>🏁 Completada</strong> al guardar
      </label>
      <div id="m-mrt-preview" class="mrt-preview-box hidden"></div>
    `,
    footerHtml: `
      <button class="btn" id="m-mrt-cancel">Cancelar</button>
      <button class="btn btn-ice" id="m-mrt-analyze">🔍 Analizar XML</button>
      <button class="btn btn-gold" id="m-mrt-save" disabled>💾 Guardar Asistencia & Loot</button>
    `,
    onMount: () => {
      const raidSel = document.getElementById("m-mrt-raid-id");
      const titleInput = document.getElementById("m-mrt-title");
      const xmlEl = document.getElementById("m-mrt-xml");
      const markChk = document.getElementById("m-mrt-mark-completed");
      const previewEl = document.getElementById("m-mrt-preview");
      const saveBtn = document.getElementById("m-mrt-save");
      const fileEl = document.getElementById("m-mrt-file");

      raidSel.addEventListener("change", () => {
        const chosen = store.raids.find((r) => r.id === raidSel.value);
        if (chosen) {
          titleInput.value = chosen.title;
          markChk.checked = true;
        } else {
          markChk.checked = false;
        }
      });

      const runPreview = () => {
        try {
          const parsed = parseMrtXml(xmlEl.value);
          parsedPreview = parsed;
          const matched = [];
          const pugs = [];
          for (const a of parsed.attendees) {
            const ch = resolveCensusCharacterByName(a.char_name);
            if (ch) matched.push({ ...a, owner: ch.player_name, censusClass: ch.class_key });
            else pugs.push(a);
          }

          if (!titleInput.value.trim()) {
            titleInput.value = `${parsed.zone_name} ${parsed.difficulty_label}`;
          }

          const bossesHtml = parsed.boss_kills.length
            ? parsed.boss_kills
                .map(
                  (b) =>
                    `<span class="boss-pill">💀 ${escapeHtml(b.name)} <small>(${(b.attendees || []).length}J)</small></span>`
                )
                .join("")
            : `<span style="font-size:12px; color:var(--text-dim);">Sin jefes derrotados (solo registro de asistentes).</span>`;

          previewEl.classList.remove("hidden");
          previewEl.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <strong style="color:var(--gold);">✅ XML válido: ${escapeHtml(parsed.zone_name)} (${escapeHtml(
                parsed.difficulty_label
              )})${parsed.realm ? ` · ${escapeHtml(parsed.realm)}` : ""}</strong>
              <span class="time-tag server">${escapeHtml(formatRaidServerDate(parsed.started_at))} UTC${
                formatMrtDuration(parsed.started_at, parsed.ended_at)
                  ? ` · ${escapeHtml(formatMrtDuration(parsed.started_at, parsed.ended_at))}`
                  : ""
              }</span>
            </div>
            <div style="font-size:12.5px; color:var(--text-muted);">
              <strong>${parsed.boss_kills.length}</strong> bosses ·
              <strong>${parsed.attendees.length}</strong> asistentes (
              <span style="color:#6ee7b7;">${matched.length} de World of Wanos</span> ·
              <span style="color:#cbd5e1;">${pugs.length} externos</span>) ·
              <strong>${parsed.loot_items.length}</strong> objetos épicos/raros
            </div>
            <div class="boss-pills-row">${bossesHtml}</div>
            <div style="font-size:12px; color:var(--text-muted);">
              <strong>Hermandad detectados:</strong>
              ${
                matched.length
                  ? matched
                      .map(
                        (m) =>
                          `<span style="color:${getClassColor(m.censusClass || m.class_key)}">${escapeHtml(
                            m.char_name
                          )}</span>${
                            m.owner && m.owner.toLowerCase() !== m.char_name.toLowerCase()
                              ? ` <small style="color:var(--text-dim);">(${escapeHtml(m.owner)})</small>`
                              : ""
                          }`
                      )
                      .join(", ")
                  : "Ninguno coincide todavía con el censo."
              }
            </div>
          `;
          saveBtn.disabled = false;
        } catch (err) {
          parsedPreview = null;
          saveBtn.disabled = true;
          previewEl.classList.remove("hidden");
          previewEl.innerHTML = `<span style="color:#fda4af; font-size:12.5px;">⚠️ ${escapeHtml(err.message)}</span>`;
        }
      };

      document.getElementById("m-mrt-load-file").addEventListener("click", () => fileEl.click());
      fileEl.addEventListener("change", async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        xmlEl.value = await f.text();
        runPreview();
      });

      xmlEl.addEventListener("paste", () => setTimeout(runPreview, 30));
      document.getElementById("m-mrt-analyze").addEventListener("click", runPreview);
      document.getElementById("m-mrt-cancel").addEventListener("click", closeModal);

      saveBtn.addEventListener("click", async () => {
        if (!parsedPreview) return;
        try {
          await store.importRaidLog(
            {
              ...parsedPreview,
              raid_id: raidSel.value || null,
              raid_title: titleInput.value.trim() || `${parsedPreview.zone_name} ${parsedPreview.difficulty_label}`
            },
            Boolean(raidSel.value && markChk.checked)
          );
          closeModal();
          showToast("✅ Registro MRT importado correctamente.");
          switchTab("attendance");
        } catch (err) {
          showToast(`No se pudo guardar el registro: ${err.message}`, true);
        }
      });
    }
  });
}

function openLootReassignModal(logId, lootIndex) {
  if (!store.isStaff()) return;
  const log = (store.raidLogs || []).find((l) => l.id === logId);
  const item = log?.loot_items?.[lootIndex];
  if (!log || !item) return;

  const rosterNames = Array.from(
    new Set([
      ...(log.attendees || []).map((a) => a.char_name),
      ...store.characters.map((c) => c.char_name)
    ])
  ).sort((a, b) => a.localeCompare(b, "es"));

  const datalistHtml = rosterNames.map((n) => `<option value="${escapeHtml(n)}"></option>`).join("");

  openModal({
    title: "✏️ Reasignar Receptor de Botín",
    bodyHtml: `
      <p style="font-size:13px; color:var(--text-muted);">
        Útil cuando el <em>Master Looter</em> guardó el objeto para rollearlo al final y luego se lo entregó al ganador real.
      </p>
      <div class="mrt-preview-box" style="padding:10px 12px;">
        <strong style="color:${getWowItemColorHex(item.color)};">${escapeHtml(item.item_name)}</strong>
        <span style="font-size:12px; color:var(--text-muted);">Boss: ${escapeHtml(item.boss || "—")} · Receptor actual: <strong>${escapeHtml(item.player || "—")}</strong></span>
      </div>
      <div class="form-group">
        <label for="m-loot-new-player">Nuevo receptor (PJ ganador o "disenchanted")</label>
        <input class="input" type="text" id="m-loot-new-player" list="m-loot-players-list" value="${escapeHtml(
          item.player || ""
        )}" />
        <datalist id="m-loot-players-list">${datalistHtml}</datalist>
      </div>
    `,
    footerHtml: `
      <button class="btn" id="m-loot-cancel">Cancelar</button>
      <button class="btn btn-gold" id="m-loot-save">Guardar Cambio</button>
    `,
    onMount: () => {
      document.getElementById("m-loot-cancel").addEventListener("click", closeModal);
      document.getElementById("m-loot-save").addEventListener("click", async () => {
        const nextPlayer = document.getElementById("m-loot-new-player").value.trim() || item.player;
        const nextLoot = (log.loot_items || []).map((li, idx) =>
          idx === lootIndex
            ? { ...li, player: nextPlayer, is_disenchanted: nextPlayer.toLowerCase() === "disenchanted" }
            : li
        );
        try {
          await store.updateRaidLogLoot(log.id, nextLoot);
          closeModal();
          showToast(`Botín reasignado a ${nextPlayer}.`);
        } catch (err) {
          showToast(`Error al actualizar botín: ${err.message}`, true);
        }
      });
    }
  });
}

function renderAttendanceView() {
  const container = document.getElementById("attendance-container");
  const allLogs = [...(store.raidLogs || [])].sort(
    (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
  );

  const nowMs = Date.now();
  const periodDays = state.attPeriod === "30" ? 30 : state.attPeriod === "90" ? 90 : 0;
  const filteredLogs = allLogs.filter((log) => {
    if (periodDays) {
      const ageDays = (nowMs - new Date(log.started_at).getTime()) / 86400000;
      if (ageDays > periodDays) return false;
    }
    if (state.attInstance !== "all" && classifyLogZoneCategory(log.zone_name) !== state.attInstance) {
      return false;
    }
    return true;
  });

  // Agrupar censo por jugador real (sumando todos sus alters)
  const rosterClusters = new Map();
  for (const ch of store.characters) {
    const key = getCharacterOwnerClusterKey(ch);
    if (!rosterClusters.has(key)) {
      rosterClusters.set(key, {
        key,
        player_name: ch.player_name,
        main_char: ch.is_main ? ch : null,
        chars: [],
        raidsAttended: 0,
        bossesKilled: 0,
        lastRaidIso: null,
        usedChars: {}
      });
    }
    const cluster = rosterClusters.get(key);
    cluster.chars.push(ch);
    if (ch.is_main && !cluster.main_char) cluster.main_char = ch;
    cluster.player_name = getClusterDisplayName(cluster.chars);
  }

  for (const log of filteredLogs) {
    const seenClustersInLog = new Set();
    const seenBossClusters = new Map(); // clusterKey -> Set(bossIdx)
    const attendees = log.attendees || [];
    const bossKills = log.boss_kills || [];

    for (const att of attendees) {
      const ch = resolveCensusCharacterByName(att.char_name);
      if (!ch) continue;
      const key = getCharacterOwnerClusterKey(ch);
      const cluster = rosterClusters.get(key);
      if (!cluster) continue;
      seenClustersInLog.add(key);
      cluster.usedChars[ch.char_name] = (cluster.usedChars[ch.char_name] || 0) + 1;
      if (!cluster.lastRaidIso || log.started_at > cluster.lastRaidIso) {
        cluster.lastRaidIso = log.started_at;
      }
    }

    bossKills.forEach((bk, bIdx) => {
      for (const bAttName of bk.attendees || []) {
        const ch = resolveCensusCharacterByName(bAttName);
        if (!ch) continue;
        const key = getCharacterOwnerClusterKey(ch);
        if (!seenBossClusters.has(key)) seenBossClusters.set(key, new Set());
        seenBossClusters.get(key).add(bIdx);
      }
    });

    for (const key of seenClustersInLog) {
      const cluster = rosterClusters.get(key);
      cluster.raidsAttended += 1;
      cluster.bossesKilled += seenBossClusters.get(key)?.size || 0;
    }
  }

  const q = state.attSearch.trim().toLowerCase();
  const totalFilteredRaids = filteredLogs.length;

  let rankingRows = Array.from(rosterClusters.values())
    .filter((cl) => state.attShowZero || cl.raidsAttended > 0)
    .filter((cl) => {
      if (!q) return true;
      return (
        cl.player_name.toLowerCase().includes(q) ||
        cl.chars.some((c) => c.char_name.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      if (b.raidsAttended !== a.raidsAttended) return b.raidsAttended - a.raidsAttended;
      if (b.bossesKilled !== a.bossesKilled) return b.bossesKilled - a.bossesKilled;
      return a.player_name.localeCompare(b.player_name, "es");
    });

  const totalBossesCount = filteredLogs.reduce((acc, l) => acc + (l.boss_kills?.length || 0), 0);
  const totalLootCount = filteredLogs.reduce((acc, l) => acc + (l.loot_items?.length || 0), 0);
  const activePlayersCount = Array.from(rosterClusters.values()).filter((cl) => cl.raidsAttended > 0).length;

  const rankingHtml = totalFilteredRaids
    ? rankingRows.length
      ? rankingRows
          .map((cl) => {
            const pct = Math.round((cl.raidsAttended / totalFilteredRaids) * 100);
            const barClass = pct >= 70 ? "high" : pct >= 40 ? "mid" : "low";
            const leadChar = cl.main_char || cl.chars[0];
            const usedHtml = Object.entries(cl.usedChars)
              .sort((a, b) => b[1] - a[1])
              .map(([name, cnt]) => {
                const cObj = cl.chars.find((c) => c.char_name === name);
                return `<span style="color:${getClassColor(cObj?.class_key)}; font-weight:600;">${escapeHtml(
                  name
                )}</span>${cnt > 1 ? ` <small style="color:var(--text-dim);">×${cnt}</small>` : ""}`;
              })
              .join(", ");

            return `
              <tr>
                <td>
                  <strong style="color:${getClassColor(leadChar?.class_key)};">${escapeHtml(cl.player_name)}</strong>
                  <span class="player-sub">${usedHtml || "Sin participación en el periodo"}</span>
                </td>
                <td>
                  <strong>${cl.raidsAttended}</strong> / ${totalFilteredRaids} <span style="color:var(--text-muted);">(${pct}%)</span>
                  <div class="att-progress-wrap"><div class="att-progress-fill ${barClass}" style="width:${pct}%"></div></div>
                </td>
                <td><strong>${cl.bossesKilled}</strong></td>
                <td style="font-size:12px; color:var(--text-muted);">${
                  cl.lastRaidIso ? escapeHtml(formatRaidServerDate(cl.lastRaidIso)) : "—"
                }</td>
              </tr>
            `;
          })
          .join("")
      : `<tr><td colspan="4" style="text-align:center; color:var(--text-dim); padding:18px;">Ningún jugador coincide con el filtro actual.</td></tr>`
    : `<tr><td colspan="4" style="text-align:center; color:var(--text-dim); padding:18px;">Todavía no hay logs importados de Mizus RaidTracker.</td></tr>`;

  const logsForDisplay = filteredLogs.filter((log) => {
    if (!q) return true;
    const inTitle =
      (log.raid_title || "").toLowerCase().includes(q) || (log.zone_name || "").toLowerCase().includes(q);
    const inAtt = (log.attendees || []).some((a) => a.char_name.toLowerCase().includes(q));
    const inLoot = (log.loot_items || []).some(
      (i) => (i.item_name || "").toLowerCase().includes(q) || (i.player || "").toLowerCase().includes(q)
    );
    return inTitle || inAtt || inLoot;
  });

  const logsHtml = logsForDisplay.length
    ? logsForDisplay
        .map((log, logIdx) => {
          const diffMeta = getMrtDifficultyMeta(log.difficulty);
          const bosses = log.boss_kills || [];
          const attendees = log.attendees || [];
          const loot = log.loot_items || [];
          const wanosAtt = attendees.filter((a) => resolveCensusCharacterByName(a.char_name));
          const dur = formatMrtDuration(log.started_at, log.ended_at);

          const bossesHtml = bosses.length
            ? bosses
                .map(
                  (b) =>
                    `<span class="boss-pill">💀 ${escapeHtml(b.name)} <small>(${(b.attendees || []).length}J)</small></span>`
                )
                .join("")
            : `<span style="font-size:12px; color:var(--text-dim);">Sin bosses registrados</span>`;

          const attendeesHtml = attendees
            .map((a) => {
              const ch = resolveCensusCharacterByName(a.char_name);
              const cls = ch?.class_key || a.class_key || "none";
              const isAlt = ch && ch.player_name.toLowerCase() !== ch.char_name.toLowerCase();
              return `
                <span class="att-chip ${ch ? "" : "pug"}">
                  <span style="color:${getClassColor(cls)}; font-weight:600;">${escapeHtml(a.char_name)}</span>
                  ${isAlt ? `<small style="color:var(--text-dim);">(${escapeHtml(ch.player_name)})</small>` : ""}
                  ${!ch ? `<span class="pug-badge">Púg</span>` : ""}
                  ${bosses.length ? `<small style="color:var(--text-muted);">${a.boss_count}/${bosses.length}</small>` : ""}
                </span>
              `;
            })
            .join("");

          const lootRowsHtml = loot.length
            ? loot
                .map((item, idx) => {
                  const recChar = resolveCensusCharacterByName(item.player);
                  const whUrl = getWowheadWotlkItemUrl(item.item_id);
                  const itemColor = getWowItemColorHex(item.color);
                  const itemHtml = whUrl
                    ? `<a class="loot-item-link" href="${whUrl}" target="_blank" rel="noopener" style="color:${itemColor};">${escapeHtml(
                        item.item_name
                      )}</a>`
                    : `<span style="color:${itemColor}; font-weight:600;">${escapeHtml(item.item_name)}</span>`;

                  const playerHtml = item.is_disenchanted
                    ? `<span style="color:var(--text-dim); font-style:italic;">Desencantado</span>`
                    : `<span style="color:${getClassColor(recChar?.class_key)}; font-weight:600;">${escapeHtml(
                        item.player || "—"
                      )}</span>`;

                  return `
                    <tr>
                      <td style="font-size:12px; color:var(--text-muted);">${escapeHtml(item.boss || "—")}</td>
                      <td>${itemHtml}${item.count > 1 ? ` <small>×${item.count}</small>` : ""}</td>
                      <td>
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                          ${playerHtml}
                          ${
                            store.isStaff()
                              ? `<button type="button" class="btn btn-sm" style="padding:2px 6px; font-size:11px;" data-reassign-loot="${escapeHtml(
                                  log.id
                                )}" data-loot-idx="${idx}" title="Reasignar ganador real del botín">✏️</button>`
                              : ""
                          }
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join("")
            : `<tr><td colspan="3" style="text-align:center; color:var(--text-dim);">Sin botín épico registrado en este log.</td></tr>`;

          const linkedRaid = log.raid_id ? store.raids.find((r) => r.id === log.raid_id) : null;
          const reportJumpButtons = linkedRaid
            ? Object.entries(RAID_REPORT_SLOTS)
                .filter(([, slot]) => (linkedRaid[slot.field] || "").trim())
                .map(
                  ([key, slot]) =>
                    `<button type="button" class="btn ${key === "lore" ? "btn-lore" : "btn-ice"} btn-sm" data-att-open-report="${escapeHtml(
                      linkedRaid.id
                    )}" data-report-key="${escapeHtml(key)}" title="${escapeHtml(slot.cardBtnTitle)}">${escapeHtml(
                      slot.cardBtnLabel
                    )}</button>`
                )
                .join("")
            : "";

          return `
            <details class="log-card" ${logIdx === 0 ? "open" : ""}>
              <summary>
                <div>
                  <span class="raid-instance-badge ${diffMeta.isHeroic ? "heroic" : ""}" style="margin-right:6px;">${escapeHtml(
                    diffMeta.label
                  )}</span>
                  <strong>${escapeHtml(log.raid_title || log.zone_name)}</strong>
                  <span style="display:block; font-size:12px; color:var(--text-muted); margin-top:3px;">
                    ${escapeHtml(formatRaidServerDate(log.started_at))} UTC${dur ? ` · ${escapeHtml(dur)}` : ""} ·
                    <strong>${bosses.length}</strong> bosses ·
                    <strong>${wanosAtt.length}</strong> Wanos / ${attendees.length - wanosAtt.length} púgs ·
                    <strong>${loot.length}</strong> ítems
                  </span>
                </div>
                <div style="display:flex; gap:6px; align-items:center;">
                  ${reportJumpButtons}
                  ${
                    store.isStaff()
                      ? `<button type="button" class="btn btn-danger btn-sm" data-delete-log="${escapeHtml(
                          log.id
                        )}" title="Eliminar registro">🗑️</button>`
                      : ""
                  }
                </div>
              </summary>
              <div class="log-card-body">
                <div>
                  <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:6px;">💀 Bosses Derrotados (${bosses.length})</div>
                  <div class="boss-pills-row">${bossesHtml}</div>
                </div>
                <div>
                  <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:6px;">👥 Asistentes Reales (${attendees.length})</div>
                  <div class="attendee-chips-row">${attendeesHtml}</div>
                </div>
                <div>
                  <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:6px;">🎁 Botín Registrado (${loot.length})</div>
                  <div class="role-panel">
                    <table class="roster-table">
                      <thead><tr><th>Boss</th><th>Objeto</th><th>Receptor</th></tr></thead>
                      <tbody>${lootRowsHtml}</tbody>
                    </table>
                  </div>
                </div>
              </div>
            </details>
          `;
        })
        .join("")
    : `<div class="empty-state">
         <h3>📊 Sin registros todavía</h3>
         <p>${
           store.isStaff()
             ? "Pulsa <strong>«📥 Importar Log MRT»</strong> después de cada raid para guardar la asistencia real y el botín."
             : "Cuando un Oficial importe el registro de Mizus RaidTracker tras una banda, aparecerá aquí tu historial de asistencia y loot."
         }</p>
       </div>`;

  container.innerHTML = `
    <div class="section-toolbar">
      <div class="toolbar-left">
        <h2 class="section-title">📊 Asistencia Real & Botín (MRT)</h2>
      </div>
      <div class="toolbar-right">
        <input class="input" type="text" id="att-search-input" placeholder="Buscar jugador, PJ u objeto..." value="${escapeHtml(
          state.attSearch
        )}" style="width:220px;" />
        <select class="select" id="att-period-select" style="width:155px;">
          <option value="all" ${state.attPeriod === "all" ? "selected" : ""}>Todo el histórico</option>
          <option value="30" ${state.attPeriod === "30" ? "selected" : ""}>Últimos 30 días</option>
          <option value="90" ${state.attPeriod === "90" ? "selected" : ""}>Últimos 90 días</option>
        </select>
        <select class="select" id="att-instance-select" style="width:155px;">
          <option value="all" ${state.attInstance === "all" ? "selected" : ""}>Todas las bandas</option>
          <option value="icc" ${state.attInstance === "icc" ? "selected" : ""}>ICC</option>
          <option value="rs" ${state.attInstance === "rs" ? "selected" : ""}>Sagrario Rubí</option>
          <option value="toc" ${state.attInstance === "toc" ? "selected" : ""}>Prueba del Cruzado</option>
          <option value="other" ${state.attInstance === "other" ? "selected" : ""}>Otras</option>
        </select>
        ${
          store.isStaff()
            ? `<button class="btn btn-gold btn-sm" id="btn-att-import-mrt">📥 Importar Log MRT</button>`
            : ""
        }
      </div>
    </div>

    <div class="kpi-strip">
      <div class="kpi-card">
        <span class="kpi-label">Raids Registradas</span>
        <span class="kpi-value">${totalFilteredRaids}</span>
        <span class="kpi-sub">Logs reales de MRT</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Bosses Tirados</span>
        <span class="kpi-value">${totalBossesCount}</span>
        <span class="kpi-sub">Encuentros completados</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Miembros Activos</span>
        <span class="kpi-value">${activePlayersCount}</span>
        <span class="kpi-sub">Del censo (agrupando alters)</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Botín Registrado</span>
        <span class="kpi-value">${totalLootCount}</span>
        <span class="kpi-sub">Objetos con enlace Wowhead</span>
      </div>
    </div>

    <div class="att-layout-grid">
      <div class="role-panel">
        <div class="role-panel-header" style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <h3>🏆 Participación por Jugador (Main + Alters)</h3>
          <label style="display:flex; align-items:center; gap:6px; font-size:12px; color:var(--text-muted); cursor:pointer;">
            <input type="checkbox" id="att-show-zero" ${state.attShowZero ? "checked" : ""} />
            Mostrar 0%
          </label>
        </div>
        <table class="roster-table">
          <thead>
            <tr>
              <th>Jugador / PJs usados</th>
              <th>Asistencia</th>
              <th>Bosses</th>
              <th>Última</th>
            </tr>
          </thead>
          <tbody>${rankingHtml}</tbody>
        </table>
      </div>

      <div>
        ${logsHtml}
      </div>
    </div>
  `;

  document.getElementById("btn-att-import-mrt")?.addEventListener("click", () => openMrtImportModal(null));

  const attSearchEl = document.getElementById("att-search-input");
  attSearchEl?.addEventListener("input", (e) => {
    const pos = e.target.selectionStart;
    state.attSearch = e.target.value;
    renderAttendanceView();
    const nextEl = document.getElementById("att-search-input");
    if (nextEl) {
      nextEl.focus();
      if (typeof pos === "number") nextEl.setSelectionRange(pos, pos);
    }
  });

  document.getElementById("att-period-select")?.addEventListener("change", (e) => {
    state.attPeriod = e.target.value;
    renderAttendanceView();
  });
  document.getElementById("att-instance-select")?.addEventListener("change", (e) => {
    state.attInstance = e.target.value;
    renderAttendanceView();
  });
  document.getElementById("att-show-zero")?.addEventListener("change", (e) => {
    state.attShowZero = e.target.checked;
    renderAttendanceView();
  });

  container.querySelectorAll("[data-reassign-loot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openLootReassignModal(btn.dataset.reassignLoot, Number(btn.dataset.lootIdx));
    });
  });

  container.querySelectorAll("[data-att-open-report]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      playClickSound();
      openRaidReportInRoom(btn.dataset.attOpenReport, btn.dataset.reportKey || "coach");
    });
  });

  container.querySelectorAll("[data-delete-log]").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!window.confirm("¿Eliminar este registro de raid importado?")) return;
      try {
        await store.deleteRaidLog(btn.dataset.deleteLog);
        showToast("Registro eliminado.");
      } catch (err) {
        showToast(`Error al eliminar: ${err.message}`, true);
      }
    });
  });
}

// ----------------------------------------------------------------------------
// INFORME POST-RAID (MARKDOWN + HTML SANITIZADO INTEGRADO EN LA WEB)
// ----------------------------------------------------------------------------
function scopeCoachCss(cssText, baseHref = null, scopeSelector = ".coach-report-body") {
  const scope = String(scopeSelector || ".coach-report-body").trim() || ".coach-report-body";
  let safeCss = String(cssText || "")
    .replace(/@import[^;]*;?/gi, "")
    .replace(/expression\s*\(/gi, "invalid(");

  if (baseHref) {
    safeCss = safeCss.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (m, q, urlVal) => {
      const val = String(urlVal || "").trim();
      if (!val || /^([a-z][a-z0-9+.-]*:|\/\/|#|\/)/i.test(val)) return m;
      try {
        return `url("${new URL(val, baseHref).href}")`;
      } catch {
        return m;
      }
    });
  }

  // Encapsular selectores normales dentro del contenedor específico sin romper @media/@keyframes/@font-face
  return safeCss.replace(/(^|[}{\n])\s*([^{}@]+)\s*\{/g, (match, prefix, selectorList) => {
    const trimmed = selectorList.trim();
    if (!trimmed || /^(from|to|\d+%)$/i.test(trimmed)) return match;
    const scoped = trimmed
      .split(",")
      .map((s) => {
        const part = s.trim();
        if (!part) return "";
        if (/^(html|body|:root)\b/i.test(part)) {
          return part.replace(/^(html|body|:root)\b/i, scope);
        }
        if (/^\.coach-report-body\b/i.test(part)) {
          return part.replace(/^\.coach-report-body\b/i, scope);
        }
        return `${scope} ${part}`;
      })
      .filter(Boolean)
      .join(", ");
    return `${prefix} ${scoped} {`;
  });
}

function sanitizeCoachHtml(rawHtml, baseHref = null, scopeSelector = ".coach-report-body") {
  const str = String(rawHtml || "").trim();
  if (!str) return "";

  const doc = new DOMParser().parseFromString(str, "text/html");
  const blockedTags = new Set([
    "SCRIPT",
    "IFRAME",
    "OBJECT",
    "EMBED",
    "LINK",
    "META",
    "BASE",
    "FORM",
    "INPUT",
    "TEXTAREA",
    "BUTTON",
    "SELECT"
  ]);

  const cleanNodeTree = (rootEl) => {
    const stylesCollected = [];
    const walk = (node) => {
      const children = Array.from(node.children || []);
      for (const el of children) {
        const tag = el.tagName.toUpperCase();
        if (tag === "STYLE") {
          stylesCollected.push(scopeCoachCss(el.textContent || "", baseHref, scopeSelector));
          el.remove();
          continue;
        }
        if (blockedTags.has(tag)) {
          el.remove();
          continue;
        }
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          const val = (attr.value || "").trim();
          if (name.startsWith("on") || name === "srcdoc") {
            el.removeAttribute(attr.name);
            continue;
          }
          if (name === "href" || name === "src") {
            const unsafeScheme = /^(javascript|vbscript|file):/i.test(val);
            const unsafeData =
              /^data:/i.test(val) &&
              !(name === "src" && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(val));
            if (unsafeScheme || unsafeData) {
              el.removeAttribute(attr.name);
              continue;
            }
            if (baseHref && val && !/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(val)) {
              try {
                el.setAttribute(attr.name, new URL(val, baseHref).href);
              } catch {
                // conservar tal cual si no se puede resolver
              }
            }
          }
        }
        if (tag === "IMG" && el.getAttribute("src")) {
          el.setAttribute("loading", "lazy");
          el.setAttribute("draggable", "false");
        }
        if (tag === "A" && el.getAttribute("href") && !el.getAttribute("href").startsWith("#")) {
          el.setAttribute("target", "_blank");
          el.setAttribute("rel", "noopener noreferrer");
        }
        if (tag === "TABLE" && !el.closest(".coach-table-scroll")) {
          const wrap = doc.createElement("div");
          wrap.className = "coach-table-scroll";
          el.parentNode.insertBefore(wrap, el);
          wrap.appendChild(el);
        }
        walk(el);
      }
    };
    walk(rootEl);
    return {
      stylesHtml: stylesCollected.length ? `<style>${stylesCollected.join("\n")}</style>` : "",
      bodyHtml: rootEl.innerHTML
    };
  };

  // Si es documento completo, recoger estilos del <head> y contenido de <body>
  const headStyles = Array.from(doc.head?.querySelectorAll("style") || [])
    .map((st) => scopeCoachCss(st.textContent || "", baseHref, scopeSelector))
    .filter(Boolean);
  const cleaned = cleanNodeTree(doc.body);
  const allStyles = [...headStyles, ...(cleaned.stylesHtml ? [cleaned.stylesHtml.replace(/^<style>|<\/style>$/g, "")] : [])]
    .filter(Boolean)
    .join("\n");

  return `${allStyles ? `<style>${allStyles}</style>` : ""}${cleaned.bodyHtml}`;
}

function formatCoachTimeValue(iso, timeZone) {
  const parts = getZoneParts(iso, timeZone);
  return parts ? `${parts.hour}:${parts.minute}` : "";
}

function hydrateCoachReportTimes(rootEl) {
  if (!rootEl) return;
  const localTz = getActiveLocalTimeZone();

  rootEl.querySelectorAll("time[datetime]").forEach((el) => {
    const startIso = el.getAttribute("datetime");
    if (!startIso || Number.isNaN(new Date(startIso).getTime())) return;
    const endIso = el.getAttribute("data-end") || "";
    const hasEnd = Boolean(endIso && !Number.isNaN(new Date(endIso).getTime()));
    const showMode = el.getAttribute("data-tz-show") || "local";
    const isLore = el.getAttribute("data-tz-lore") === "1";

    const locStart = formatCoachTimeValue(startIso, localTz);
    const svStart = formatCoachTimeValue(startIso, "UTC");
    const locEnd = hasEnd ? formatCoachTimeValue(endIso, localTz) : "";
    const svEnd = hasEnd ? formatCoachTimeValue(endIso, "UTC") : "";
    if (!locStart || !svStart) return;

    const abbr = getShortTzAbbr(startIso, localTz);
    const locText = hasEnd && locEnd ? `${locStart} – ${locEnd}` : locStart;
    const svText = hasEnd && svEnd ? `${svStart} – ${svEnd}` : svStart;
    const sameClock = locText === svText;

    if (isLore) {
      el.setAttribute("title", `Tu hora (${abbr}): ${locText} · Hora de Azeroth: ${svText}`);
    } else {
      el.setAttribute("title", `Hora Local (${abbr}): ${locText} · Hora Server (UTC): ${svText}`);
    }
    el.setAttribute("data-tz-ready", "1");

    if (showMode === "both") {
      if (isLore) {
        if (localTz === "UTC" || sameClock) {
          el.innerHTML = `${escapeHtml(svText)} <span class="wr-tz-sv">(hora de Azeroth)</span>`;
        } else {
          el.innerHTML = `${escapeHtml(locText)} ${escapeHtml(abbr)} <span class="wr-tz-sv">(${escapeHtml(svText)} hora de Azeroth)</span>`;
        }
      } else if (localTz === "UTC" || sameClock) {
        el.innerHTML = `${escapeHtml(svText)} <span class="wr-tz-sv">SV (UTC)</span>`;
      } else {
        el.innerHTML = `${escapeHtml(locText)} ${escapeHtml(abbr)} <span class="wr-tz-sv">(${escapeHtml(svText)} SV)</span>`;
      }
      return;
    }

    el.textContent = locText;
  });

  rootEl.querySelectorAll("[data-utc]").forEach((el) => {
    const startIso = el.getAttribute("data-utc");
    if (!startIso || Number.isNaN(new Date(startIso).getTime())) return;
    const endIso = el.getAttribute("data-utc-end") || "";
    const hasEnd = Boolean(endIso && !Number.isNaN(new Date(endIso).getTime()));
    const tpl = el.getAttribute("data-tpl") || el.textContent || "{TIME}";

    const locStart = formatCoachTimeValue(startIso, localTz);
    const svStart = formatCoachTimeValue(startIso, "UTC");
    const locEnd = hasEnd ? formatCoachTimeValue(endIso, localTz) : "";
    const svEnd = hasEnd ? formatCoachTimeValue(endIso, "UTC") : "";
    if (!locStart) return;

    const abbr = getShortTzAbbr(startIso, localTz);
    const locText = hasEnd && locEnd ? `${locStart} – ${locEnd}` : locStart;
    const svText = hasEnd && svEnd ? `${svStart} – ${svEnd}` : svStart;
    const displayRange =
      localTz === "UTC" || locText === svText
        ? `${svText} SV`
        : `${locText} ${abbr} / ${svText} SV`;

    el.textContent = tpl.replace(/\{RANGE\}|\{TIME\}/g, displayRange);
  });

  rootEl.querySelectorAll("[data-tz-badge]").forEach((el) => {
    const nowIso = new Date().toISOString();
    const abbr = getShortTzAbbr(nowIso, localTz);
    const isLoreBadge = el.getAttribute("data-tz-badge") === "lore";
    if (isLoreBadge) {
      if (localTz === "UTC") {
        el.textContent = "🕰️ Relato según los relojes de Azeroth";
      } else {
        el.textContent = `🕰️ Relato adaptado a tu reloj (${abbr}) · Base: hora de Azeroth`;
      }
    } else if (localTz === "UTC") {
      el.textContent = "🕒 Horario en Hora Server (UTC)";
    } else {
      el.textContent = `🕒 Tu hora local (${localTz} · ${abbr}) · Base: Hora Server (UTC)`;
    }
  });
}

function renderInlineMarkdown(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(
    /!\[([^\]]*)\]\(((?:https?:\/\/|data:image\/(?:png|jpe?g|gif|webp);base64,)[^\s)]+)\)/g,
    `<img src="$2" alt="$1" loading="lazy" />`
  );
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, `<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  out = out.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, "$1<em>$2</em>");
  return out;
}

function renderMarkdownBasic(mdText) {
  const lines = String(mdText || "").replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Bloque de código ```
    if (trimmed.startsWith("```")) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(escapeHtml(lines[i]));
        i += 1;
      }
      if (i < lines.length) i += 1;
      html.push(`<pre><code>${codeLines.join("\n")}</code></pre>`);
      continue;
    }

    // Línea horizontal
    if (/^(\-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      html.push(`<hr />`);
      i += 1;
      continue;
    }

    // Encabezados #..####
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      html.push(`<h${level}>${renderInlineMarkdown(hMatch[2])}</h${level}>`);
      i += 1;
      continue;
    }

    // Citas >
    if (trimmed.startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(renderInlineMarkdown(lines[i].trim().replace(/^>\s?/, "")));
        i += 1;
      }
      html.push(`<blockquote>${quoteLines.join("<br />")}</blockquote>`);
      continue;
    }

    // Tablas Markdown | col | col |
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1].trim())
    ) {
      const parseCells = (rowStr) =>
        rowStr
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => renderInlineMarkdown(c.trim()));

      const headers = parseCells(lines[i]);
      i += 2; // saltar header y separador ---
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().includes("|")) {
        bodyRows.push(parseCells(lines[i]));
        i += 1;
      }
      html.push(
        `<div class="coach-table-scroll"><table class="coach-md-table"><thead><tr>${headers
          .map((h) => `<th>${h}</th>`)
          .join("")}</tr></thead><tbody>${bodyRows
          .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
          .join("")}</tbody></table></div>`
      );
      continue;
    }

    // Listas no ordenadas (- / * / •)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^[-*•]\s+/, ""))}</li>`);
        i += 1;
      }
      html.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Listas ordenadas (1. / 2.)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^\d+\.\s+/, ""))}</li>`);
        i += 1;
      }
      html.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Párrafo normal
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s+|[-*•]\s+|\d+\.\s+|>|```|(\-{3,}|\*{3,})$)/.test(lines[i].trim())
    ) {
      paraLines.push(renderInlineMarkdown(lines[i].trim()));
      i += 1;
    }
    html.push(`<p>${paraLines.join("<br />")}</p>`);
  }

  return html.join("\n");
}

const coachReportInFlight = {};

function parseCoachReportFileRef(rawText) {
  const lines = String(rawText || "").split(/\r?\n/);
  for (const line of lines) {
    const match = line.trim().match(/^@file:([^\s\r\n]+)$/i);
    if (!match) continue;
    const relPath = match[1].replace(/\\/g, "/").replace(/^\.\//, "");
    if (
      !relPath.includes("..") &&
      /^informes\/[a-zA-Z0-9_.\-/]+\.(html|htm|md|txt)$/i.test(relPath)
    ) {
      return relPath;
    }
  }
  return null;
}

function clampCoverNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function parseLoreCoverConfig(rawText) {
  const cfg = { zoom: 1, x: 50, y: 35 };
  const lines = String(rawText || "").split(/\r?\n/);
  for (const line of lines) {
    const m = line.trim().match(/^@cover:(.+)$/i);
    if (!m) continue;
    m[1].split(/[;&]/).forEach((pair) => {
      const [k, v] = pair.split("=").map((s) => (s || "").trim().toLowerCase());
      if (k === "zoom") cfg.zoom = clampCoverNumber(v, 1, 3, 1);
      else if (k === "x") cfg.x = clampCoverNumber(v, 0, 100, 50);
      else if (k === "y") cfg.y = clampCoverNumber(v, 0, 100, 35);
    });
  }
  return cfg;
}

function stripReportDirectives(rawText) {
  return String(rawText || "")
    .split(/\r?\n/)
    .filter((line) => !/^\s*@cover:/i.test(line))
    .join("\n")
    .trim();
}

function buildLoreReportWithCoverConfig(rawText, coverCfg) {
  const cleanBase = stripReportDirectives(rawText);
  if (!cleanBase) return "";
  const zoom = Number(clampCoverNumber(coverCfg?.zoom, 1, 3, 1).toFixed(2));
  const x = Math.round(clampCoverNumber(coverCfg?.x, 0, 100, 50));
  const y = Math.round(clampCoverNumber(coverCfg?.y, 0, 100, 35));
  return `${cleanBase}\n@cover:zoom=${zoom};x=${x};y=${y}`;
}

const loreCoverInFlight = {};

function extractLoreCoverFromHtml(htmlText, baseHref = null) {
  try {
    const doc = new DOMParser().parseFromString(String(htmlText || ""), "text/html");
    const imgEl =
      doc.querySelector(".wr-novel-cover img") ||
      doc.querySelector(".wr-hero-media img") ||
      doc.querySelector("img");
    const rawSrc = imgEl?.getAttribute("src") || "";
    let imgSrc = "";
    if (rawSrc && !/^(javascript|vbscript|file):/i.test(rawSrc.trim())) {
      imgSrc = baseHref ? new URL(rawSrc.trim(), baseHref).href : rawSrc.trim();
    }
    const titleEl = doc.querySelector(".wr-novel-title") || doc.querySelector(".wr-title") || doc.querySelector("h1");
    const coverTitle = (titleEl?.textContent || "").trim();
    const alt = (imgEl?.getAttribute("alt") || coverTitle || "Portada del relato").trim();
    return { imgSrc, coverTitle, alt };
  } catch {
    return { imgSrc: "", coverTitle: "", alt: "Portada del relato" };
  }
}

async function loadLoreCoverMetadata(filePath) {
  if (!filePath) return { imgSrc: "", coverTitle: "", alt: "" };
  if (state.loreCoverCache[filePath]) return state.loreCoverCache[filePath];
  if (!loreCoverInFlight[filePath]) {
    const targetUrl = new URL(filePath, window.location.href).href;
    loreCoverInFlight[filePath] = fetch(targetUrl, { cache: "no-cache" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        const meta = extractLoreCoverFromHtml(text, targetUrl);
        state.loreCoverCache[filePath] = meta;
        return meta;
      })
      .catch(() => {
        const empty = { imgSrc: "", coverTitle: "", alt: "" };
        state.loreCoverCache[filePath] = empty;
        return empty;
      })
      .finally(() => {
        delete loreCoverInFlight[filePath];
      });
  }
  return loreCoverInFlight[filePath];
}

function getCoachReportCacheKey(filePath, scopeSelector = ".coach-report-body") {
  return `${scopeSelector || ".coach-report-body"}::${filePath}`;
}

async function loadCoachReportFile(filePath, scopeSelector = ".coach-report-body") {
  const cacheKey = getCoachReportCacheKey(filePath, scopeSelector);
  if (state.coachReportCache[cacheKey]) {
    return state.coachReportCache[cacheKey];
  }
  if (!coachReportInFlight[cacheKey]) {
    const targetUrl = new URL(filePath, window.location.href).href;
    coachReportInFlight[cacheKey] = fetch(targetUrl, { cache: "no-cache" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        const html = renderCoachReportHtml(text, targetUrl, scopeSelector);
        state.coachReportCache[cacheKey] = html;
        return html;
      })
      .finally(() => {
        delete coachReportInFlight[cacheKey];
      });
  }
  return coachReportInFlight[cacheKey];
}

async function loadCoachReportFileInto(filePath, targetEl, scopeSelector = ".coach-report-body") {
  if (!filePath || !targetEl) return;
  const cacheKey = getCoachReportCacheKey(filePath, scopeSelector);
  if (state.coachReportCache[cacheKey]) {
    targetEl.innerHTML = state.coachReportCache[cacheKey];
    hydrateCoachReportTimes(targetEl);
    return;
  }
  try {
    const html = await loadCoachReportFile(filePath, scopeSelector);
    if (!targetEl.isConnected) return;
    const ownerBox = targetEl.closest("[data-report-file]");
    if (ownerBox && ownerBox.dataset.reportFile !== filePath) return;
    targetEl.innerHTML = html || "<em style='color:var(--text-dim);'>Informe vacío.</em>";
    hydrateCoachReportTimes(targetEl);
  } catch (err) {
    if (!targetEl.isConnected) return;
    targetEl.innerHTML = `<div class="coach-report-empty">
      No se pudo cargar el archivo <code>${escapeHtml(filePath)}</code> (${escapeHtml(err.message)}). Comprueba que el archivo esté subido al repositorio.
    </div>`;
  }
}

function renderCoachReportHtml(rawText, baseHref = null, scopeSelector = ".coach-report-body") {
  const src = stripReportDirectives(rawText);
  if (!src) return "";

  const looksLikeHtml =
    /<!doctype\s+html/i.test(src) ||
    /<(html|body|style|div|section|article|table|details|h[1-6]|ul|ol|p|blockquote)\b[^>]*>/i.test(src);

  if (looksLikeHtml) {
    return sanitizeCoachHtml(src, baseHref, scopeSelector);
  }
  const mdHtml = renderMarkdownBasic(src);
  return baseHref ? sanitizeCoachHtml(mdHtml, baseHref, scopeSelector) : mdHtml;
}

const RAID_REPORT_SLOTS = {
  coach: {
    field: "coach_report",
    detailsId: "raid-coach-report-details",
    cssScope: "#raid-coach-report-details .coach-report-body",
    editBtnId: "btn-edit-coach-report",
    shareBtnId: "btn-share-coach-report",
    stateExpandedKey: "coachReportExpanded",
    title: "📋 Informe y Crónica de la Raid",
    modalTitlePrefix: "📋 Informe de Hermandad",
    addLabel: "➕ Añadir Informe",
    editLabel: "✏️ Editar Informe",
    emptyHint:
      "Todavía no has subido el informe para hermandad. Pulsa <strong>➕ Añadir Informe</strong> para enlazar un informe estático (<code>@file:informes/...</code>) o pegar Markdown/HTML.",
    placeholder: "@file:informes/2026-12-18_icc25n/informe.html\n\nO pega aquí Markdown / HTML directo...",
    saveToast: "📋 Informe de hermandad guardado.",
    clearToast: "Informe de hermandad eliminado.",
    cardBtnLabel: "📋 Informe",
    cardBtnTitle: "Leer informe de hermandad",
    variantClass: ""
  },
  lore: {
    field: "lore_report",
    detailsId: "raid-lore-report-details",
    cssScope: "#raid-lore-report-details .coach-report-body",
    editBtnId: "btn-edit-lore-report",
    shareBtnId: "btn-share-lore-report",
    stateExpandedKey: "loreReportExpanded",
    title: "📖 Crónica Novelesca de la Raid",
    modalTitlePrefix: "📖 Crónica Novelesca",
    addLabel: "➕ Añadir Crónica",
    editLabel: "✏️ Editar Crónica",
    emptyHint:
      "Todavía no has subido el relato novelesco de esta raid. Pulsa <strong>➕ Añadir Crónica</strong> para enlazar un archivo estático (<code>@file:informes/...</code>) o pegar Markdown/HTML.",
    placeholder: "@file:informes/2026-12-18_icc25n_relato/relato.html\n\nO pega aquí la crónica novelesca...",
    saveToast: "📖 Crónica novelesca guardada.",
    clearToast: "Crónica novelesca eliminada.",
    cardBtnLabel: "📖 Crónica",
    cardBtnTitle: "Leer crónica novelesca de la raid",
    variantClass: "lore-variant"
  }
};

function getLoreChapterMap() {
  const loreRaids = store.raids
    .filter((r) => Boolean((r.lore_report || "").trim()))
    .slice()
    .sort((a, b) => {
      const diff = new Date(a.raid_date).getTime() - new Date(b.raid_date).getTime();
      return diff !== 0 ? diff : String(a.id || "").localeCompare(String(b.id || ""));
    });
  const map = {};
  loreRaids.forEach((r, idx) => {
    map[r.id] = idx + 1;
  });
  return map;
}

function openRaidReportInRoom(raidId, reportKey = "coach") {
  const safeKey = RAID_REPORT_SLOTS[reportKey] ? reportKey : "coach";
  state.selectedRaidId = raidId;
  Object.entries(RAID_REPORT_SLOTS).forEach(([k, slot]) => {
    state[slot.stateExpandedKey] = k === safeKey;
  });
  state.scrollToReportKey = safeKey;
  switchTab("raid-room");
}

function buildRaidReportShareUrl(raidId, reportKey = "coach") {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("raid", raidId);
  if (reportKey) url.searchParams.set("report", reportKey);
  return url.toString();
}

function renderRaidReportSection(raid, slotKey = "coach") {
  const slot = RAID_REPORT_SLOTS[slotKey];
  if (!slot) return "";

  const rawReport = (raid?.[slot.field] || "").trim();
  const isArchived = isRaidArchived(raid);
  const canManage = store.isMaintainer();

  if (!rawReport && (!isArchived || !canManage)) {
    return "";
  }

  const fileRef = parseCoachReportFileRef(rawReport);
  const isOpen = Boolean(state[slot.stateExpandedKey] || state.scrollToReportKey === slotKey);

  const badgeHtml = rawReport
    ? `<span class="coach-report-badge ready">Disponible</span>`
    : `<span class="coach-report-badge empty">Sin redactar</span>`;

  const shareBtnHtml = rawReport
    ? `<button type="button" class="btn btn-sm" id="${escapeHtml(
        slot.shareBtnId
      )}" title="Copiar enlace directo para Discord">🔗 Enlace</button>`
    : "";

  const editBtnHtml = canManage
    ? `<button type="button" class="btn btn-sm ${rawReport ? "" : "btn-gold"}" id="${escapeHtml(
        slot.editBtnId
      )}" title="Pegar texto, cargar archivo o enlazar @file:informes/...">${
        rawReport ? slot.editLabel : slot.addLabel
      }</button>`
    : "";

  const scopeSelector = slot.cssScope || `#${slot.detailsId} .coach-report-body`;
  const loreChapterNum = slotKey === "lore" && rawReport ? getLoreChapterMap()[raid.id] : null;
  const displayTitle = loreChapterNum
    ? `📖 Capítulo ${loreChapterNum} · Crónica Novelesca de la Raid`
    : slot.title;
  let bodyHtml;
  if (!rawReport) {
    bodyHtml = `<div class="coach-report-empty">${slot.emptyHint}</div>`;
  } else if (fileRef) {
    bodyHtml =
      state.coachReportCache[getCoachReportCacheKey(fileRef, scopeSelector)] ||
      `<div class="coach-report-empty">⏳ Cargando informe estático desde <code>${escapeHtml(fileRef)}</code>…</div>`;
  } else {
    bodyHtml = renderCoachReportHtml(rawReport, null, scopeSelector);
  }

  return `
    <details class="coach-report-box ${slot.variantClass}" id="${escapeHtml(slot.detailsId)}" ${
      fileRef ? `data-report-file="${escapeHtml(fileRef)}"` : ""
    } ${isOpen ? "open" : ""}>
      <summary class="coach-report-summary">
        <div class="coach-report-summary-left">
          <span class="coach-report-title">${displayTitle}</span>
          ${badgeHtml}
        </div>
        <div class="coach-report-summary-right">
          ${shareBtnHtml}
          ${editBtnHtml}
        </div>
      </summary>
      <div class="coach-report-body">
        ${bodyHtml}
      </div>
    </details>
  `;
}

function renderAllRaidReportSections(raid) {
  return Object.keys(RAID_REPORT_SLOTS)
    .map((key) => renderRaidReportSection(raid, key))
    .join("");
}

function openRaidReportModal(raid, slotKey = "coach") {
  if (!store.isMaintainer()) {
    return showToast("Solo el mantenedor puede editar el informe post-raid.", true);
  }

  const slot = RAID_REPORT_SLOTS[slotKey] || RAID_REPORT_SLOTS.coach;
  let previewMode = false;
  const currentVal = raid?.[slot.field] || "";

  openModal({
    title: `${slot.modalTitlePrefix} — ${raid.title}`,
    bodyHtml: `
      <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:10px;">
        Recomendado si lleva imágenes: sube el HTML a GitHub dentro de <code>informes/carpeta/informe.html</code> y escribe aquí únicamente la ruta <code>@file:informes/carpeta/informe.html</code> (ocupa ~45 bytes en Supabase). También puedes pegar Markdown/HTML directo o cargar un archivo local.
      </p>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
        <div style="display:flex; gap:8px; align-items:center;">
          <label class="btn btn-sm btn-ice" style="cursor:pointer;">
            📁 Cargar archivo (.md / .html)
            <input type="file" id="m-coach-file" accept=".md,.markdown,.html,.htm,.txt" style="display:none;" />
          </label>
          <button type="button" class="btn btn-sm" id="m-coach-toggle-preview">👁️ Vista previa</button>
        </div>
        ${
          currentVal.trim()
            ? `<button type="button" class="btn btn-sm btn-danger" id="m-coach-clear">🗑️ Vaciar</button>`
            : ""
        }
      </div>
      <div id="m-coach-edit-wrap">
        <textarea class="textarea" id="m-coach-textarea" rows="15" placeholder="${escapeHtml(slot.placeholder)}">${escapeHtml(
          currentVal
        )}</textarea>
      </div>
      <div id="m-coach-preview-wrap" class="coach-report-body coach-modal-preview hidden"></div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-sm" id="m-coach-cancel">Cancelar</button>
      <button type="button" class="btn btn-gold btn-sm" id="m-coach-save">💾 Guardar</button>
    `
  });

  const textareaEl = document.getElementById("m-coach-textarea");
  const editWrap = document.getElementById("m-coach-edit-wrap");
  const previewWrap = document.getElementById("m-coach-preview-wrap");
  const previewBtn = document.getElementById("m-coach-toggle-preview");
  const fileInput = document.getElementById("m-coach-file");

  const modalScopeSelector = "#m-coach-preview-wrap";
  const renderModalPreview = () => {
    const val = textareaEl?.value || "";
    const fileRef = parseCoachReportFileRef(val);
    if (fileRef) {
      previewWrap.dataset.reportFile = fileRef;
      previewWrap.innerHTML =
        state.coachReportCache[getCoachReportCacheKey(fileRef, modalScopeSelector)] ||
        `<div class="coach-report-empty">⏳ Cargando vista previa desde <code>${escapeHtml(fileRef)}</code>…</div>`;
      loadCoachReportFileInto(fileRef, previewWrap, modalScopeSelector);
      return;
    }
    delete previewWrap.dataset.reportFile;
    previewWrap.innerHTML =
      renderCoachReportHtml(val, null, modalScopeSelector) || "<em style='color:var(--text-dim);'>Nada que previsualizar todavía.</em>";
    hydrateCoachReportTimes(previewWrap);
  };

  document.getElementById("m-coach-cancel")?.addEventListener("click", closeModal);

  fileInput?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (textareaEl) {
        textareaEl.value = String(reader.result || "");
        if (previewMode && previewWrap) {
          renderModalPreview();
        }
      }
      showToast(`Archivo "${file.name}" cargado en el editor.`);
    };
    reader.readAsText(file, "UTF-8");
  });

  previewBtn?.addEventListener("click", () => {
    previewMode = !previewMode;
    if (previewMode) {
      renderModalPreview();
      editWrap.classList.add("hidden");
      previewWrap.classList.remove("hidden");
      previewBtn.textContent = "✏️ Seguir editando";
    } else {
      previewWrap.classList.add("hidden");
      editWrap.classList.remove("hidden");
      previewBtn.textContent = "👁️ Vista previa";
    }
  });

  document.getElementById("m-coach-clear")?.addEventListener("click", async () => {
    if (!window.confirm("¿Eliminar este contenido de la raid?")) return;
    try {
      await store.saveRaidReport(raid.id, "", slot.field);
      state[slot.stateExpandedKey] = false;
      closeModal();
      showToast(slot.clearToast);
    } catch (err) {
      showToast(`Error: ${err.message}`, true);
    }
  });

  document.getElementById("m-coach-save")?.addEventListener("click", async () => {
    const text = (textareaEl?.value || "").trim();
    try {
      await store.saveRaidReport(raid.id, text, slot.field);
      state[slot.stateExpandedKey] = Boolean(text);
      closeModal();
      showToast(text ? slot.saveToast : slot.clearToast);
    } catch (err) {
      showToast(`Error guardando: ${err.message}`, true);
    }
  });
}

function openCoachReportModal(raid) {
  return openRaidReportModal(raid, "coach");
}

// ============================================================================
// MODAL DE RAID-OFF (MARCADO POR OFICIAL+, MODIFICABLE POR CORONEL+)
// ============================================================================
function openRaidOffModal(raid) {
  const wasCancelled = raid.status === "cancelled";
  if (wasCancelled && !store.isCensusEditor()) {
    showToast("Solo Coroneles y Admin pueden modificar un Raid-Off ya establecido.", true);
    return;
  }
  if (!wasCancelled && !store.isStaff()) {
    showToast("Solo Oficiales, Coroneles y Admin pueden marcar Raid-Off.", true);
    return;
  }

  const tpl = INSTANCE_TEMPLATES[raid.instance_key] || { short: raid.instance_key };

  openModal({
    title: wasCancelled ? `✏️ Modificar Raid-Off — ${raid.title}` : `🚫 Marcar Raid-Off — ${raid.title}`,
    bodyHtml: `
      <div style="display:grid; gap:12px;">
        <p style="font-size:13px; color:var(--text-muted); line-height:1.5;">
          Al marcar esta convocatoria (<strong>${escapeHtml(tpl.short)}</strong>) como <strong>🚫 Raid-Off</strong>:
          <br/>• Pasará al historial de raids finalizadas indicando que no se montó.
          <br/>• Ninguno de los apuntados contará como <strong>ID semanal ocupada</strong> para futuras bandas.
        </p>

        ${
          wasCancelled
            ? `<div class="form-row">
                 <label for="m-raidoff-action">Acción sobre la raid (Coroneles / Admin)</label>
                 <select class="select" id="m-raidoff-action">
                   <option value="keep_cancelled" selected>🚫 Mantener como Raid-Off y actualizar motivo</option>
                   <option value="open">🟢 Quitar Raid-Off y reabrir inscripciones (Abierta)</option>
                   <option value="locked">🔒 Quitar Raid-Off y dejar Cerrada / Lista</option>
                   <option value="completed">🏁 Cambiar a Completada (sí se jugó)</option>
                 </select>
               </div>`
            : ""
        }

        <div class="form-row" id="m-raidoff-reason-wrap">
          <label for="m-raidoff-reason">¿Qué pasó? (Motivo visible para toda la hermandad)</label>
          <textarea
            class="textarea"
            id="m-raidoff-reason"
            rows="4"
            maxlength="600"
            placeholder="Ej: No se pudo montar a la hora por falta de tanques y 2 healers..."
          >${escapeHtml(raid.raidoff_reason || "")}</textarea>
        </div>

        <p style="font-size:11.5px; color:var(--text-dim); margin:0;">
          ${
            wasCancelled
              ? "Solo Coroneles y Admin pueden editar este comentario o revertir el estado de Raid-Off."
              : "Una vez marcado, solo Coroneles y Admin podrán editar el motivo o revertir el Raid-Off."
          }
        </p>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-sm" id="m-raidoff-cancel">Cancelar</button>
      <button type="button" class="btn ${wasCancelled ? "btn-gold" : "btn-danger"} btn-sm" id="m-raidoff-save">
        ${wasCancelled ? "💾 Guardar cambios" : "🚫 Confirmar Raid-Off"}
      </button>
    `
  });

  const actionEl = document.getElementById("m-raidoff-action");
  const reasonWrap = document.getElementById("m-raidoff-reason-wrap");
  const syncReasonVisibility = () => {
    if (!actionEl || !reasonWrap) return;
    reasonWrap.classList.toggle("hidden", actionEl.value !== "keep_cancelled");
  };
  actionEl?.addEventListener("change", syncReasonVisibility);

  document.getElementById("m-raidoff-cancel")?.addEventListener("click", closeModal);
  document.getElementById("m-raidoff-save")?.addEventListener("click", async () => {
    const selectedAction = actionEl?.value || "keep_cancelled";
    const reasonVal = (document.getElementById("m-raidoff-reason")?.value || "").trim();
    const isRaidOff = !wasCancelled || selectedAction === "keep_cancelled";

    if (isRaidOff && !reasonVal) {
      showToast("Escribe brevemente qué pasó para informar a la hermandad.", true);
      document.getElementById("m-raidoff-reason")?.focus();
      return;
    }

    try {
      await store.setRaidOffStatus(raid.id, {
        isRaidOff,
        reason: reasonVal,
        nextStatus: selectedAction === "keep_cancelled" ? "open" : selectedAction
      });
      closeModal();
      showToast(
        isRaidOff
          ? "🚫 Raid marcada como Raid-Off (IDs liberadas)."
          : "✅ Estado Raid-Off revertido correctamente."
      );
    } catch (err) {
      showToast(`Error: ${err.message}`, true);
    }
  });
}

// ============================================================================
// COMENTARIOS PÚBLICOS EN RAIDS FINALIZADAS
// ============================================================================
function renderRaidCommentsSection(raid) {
  const comments = (store.raidComments || [])
    .filter((c) => c.raid_id === raid.id)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  const listHtml = comments.length
    ? comments
        .map((c) => {
          const canDelete =
            store.profile &&
            (c.profile_id === store.profile.id || store.isStaff());
          const authorDisplay = store.getPlayerDisplayNameByProfileId(
            c.profile_id,
            c.author_name || "Aventurero"
          );
          const avatarHtml = c.author_avatar
            ? `<img class="raid-comment-avatar" src="${escapeHtml(c.author_avatar)}" alt="" />`
            : `<span class="raid-comment-avatar placeholder">${escapeHtml(
                (authorDisplay || "?").slice(0, 1).toUpperCase()
              )}</span>`;
          return `
            <div class="raid-comment-item">
              <div class="raid-comment-head">
                <div class="raid-comment-author-wrap">
                  ${avatarHtml}
                  <div>
                    <strong class="raid-comment-author">${escapeHtml(authorDisplay)}</strong>
                    <span class="raid-comment-rank">${escapeHtml(c.author_rank || "Miembro")}</span>
                  </div>
                </div>
                <div class="raid-comment-meta">
                  <span class="raid-comment-time">${escapeHtml(formatRaidDate(c.created_at))}</span>
                  ${
                    canDelete
                      ? `<button type="button" class="btn btn-danger btn-sm raid-comment-del" data-del-comment="${escapeHtml(
                          c.id
                        )}" title="Borrar comentario">🗑️</button>`
                      : ""
                  }
                </div>
              </div>
              <div class="raid-comment-text">${escapeHtml(c.comment || "").replace(/\n/g, "<br />")}</div>
            </div>
          `;
        })
        .join("")
    : `<div class="raid-comments-empty">Todavía no hay comentarios en esta raid. ¡Sé el primero en opinar!</div>`;

  const composerHtml = store.profile
    ? `
      <form class="raid-comment-form" id="raid-comment-form">
        <textarea
          class="textarea"
          id="raid-comment-input"
          rows="2"
          maxlength="2000"
          placeholder="Deja tu comentario público sobre la raid (lo verá toda la hermandad)..."
        ></textarea>
        <div class="raid-comment-form-actions">
          <span style="font-size:11.5px; color:var(--text-dim);">Publicando como <strong>${escapeHtml(
            store.getCurrentPlayerDisplayName()
          )}</strong></span>
          <button type="submit" class="btn btn-gold btn-sm">💬 Publicar comentario</button>
        </div>
      </form>
    `
    : `<div class="raid-comment-login-hint">Inicia sesión con Discord arriba a la derecha para dejar tu comentario público.</div>`;

  return `
    <section class="raid-comments-box" id="raid-comments-section">
      <div class="raid-comments-header">
        <h3>💬 Comentarios de la Raid <span class="nav-pill">${comments.length}</span></h3>
        <span style="font-size:12px; color:var(--text-muted);">Público para toda la hermandad</span>
      </div>
      <div class="raid-comments-list">${listHtml}</div>
      ${composerHtml}
    </section>
  `;
}

function bindRaidCommentsEvents(raid) {
  const form = document.getElementById("raid-comment-form");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("raid-comment-input");
    const text = (input?.value || "").trim();
    if (!text) {
      showToast("Escribe un comentario antes de enviarlo.", true);
      input?.focus();
      return;
    }
    try {
      await store.addRaidComment(raid.id, text);
      showToast("💬 Comentario publicado.");
    } catch (err) {
      showToast(`Error: ${err.message}`, true);
    }
  });

  document.querySelectorAll("[data-del-comment]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!window.confirm("¿Eliminar este comentario?")) return;
      try {
        await store.deleteRaidComment(btn.dataset.delComment);
        showToast("Comentario eliminado.");
      } catch (err) {
        showToast(`Error: ${err.message}`, true);
      }
    });
  });
}

// ============================================================================
// VISTA 6: ESTADÍSTICAS DE VISITAS (EXCLUSIVO DEL MANTENEDOR)
// ============================================================================
function renderVisitsView() {
  const container = document.getElementById("visits-container");
  if (!container) return;

  if (!store.isMaintainer()) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>🔒 Acceso restringido</h3>
        <p style="margin-top:6px;">Esta sección es privada del administrador creador del portal.</p>
      </div>
    `;
    return;
  }

  const visits = [...(store.siteVisits || [])].sort(
    (a, b) => new Date(b.visited_at || 0) - new Date(a.visited_at || 0)
  );

  const totalSessions = visits.length;
  const totalPageViews = visits.reduce((acc, v) => acc + (Number(v.page_views) || 1), 0);
  const identifiedSessions = visits.filter((v) => Boolean(v.profile_id));
  const uniqueUsers = new Set(
    identifiedSessions.map((v) => v.profile_id || v.visitor_name)
  ).size;

  const groupCount = (items, keyFn) => {
    const map = new Map();
    for (const item of items) {
      const label = keyFn(item) || "Desconocido";
      map.set(label, (map.get(label) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  };

  const countryStats = groupCount(visits, (v) =>
    v.country_code ? `${v.country_name || v.country_code} (${v.country_code})` : v.country_name || "Desconocido"
  );
  const resolveVisitName = (v) =>
    v.profile_id
      ? store.getPlayerDisplayNameByProfileId(v.profile_id, v.visitor_name || "Usuario")
      : v.visitor_name || "Anónimo";
  const userStats = groupCount(visits, resolveVisitName);
  const deviceStats = groupCount(visits, (v) => `${v.device_type || "PC"} · ${v.os_name || "Otro"}`);
  const browserStats = groupCount(visits, (v) => v.browser_name || "Otro");

  const hourlyCounts = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, "0")}:00`,
    count: 0
  }));
  for (const v of visits) {
    const d = new Date(v.visited_at);
    if (!Number.isNaN(d.getTime())) {
      hourlyCounts[d.getHours()].count += 1;
    }
  }
  const maxHourCount = Math.max(1, ...hourlyCounts.map((h) => h.count));

  const renderBarList = (rows, emptyMsg, maxRows = 8) => {
    if (!rows.length) return `<p class="visits-empty-hint">${escapeHtml(emptyMsg)}</p>`;
    const top = rows.slice(0, maxRows);
    const maxVal = Math.max(1, ...top.map((r) => r[1]));
    return top
      .map(([label, count]) => {
        const pct = Math.round((count / Math.max(1, totalSessions)) * 100);
        const w = Math.max(6, Math.round((count / maxVal) * 100));
        return `
          <div class="visit-bar-row">
            <div class="visit-bar-top">
              <span class="visit-bar-label">${escapeHtml(label)}</span>
              <span class="visit-bar-val">${count} (${pct}%)</span>
            </div>
            <div class="visit-bar-track"><div class="visit-bar-fill" style="width:${w}%"></div></div>
          </div>
        `;
      })
      .join("");
  };

  const recentRowsHtml = visits.length
    ? visits
        .slice(0, 100)
        .map((v) => {
          const dt = new Date(v.visited_at);
          const dateStr = Number.isNaN(dt.getTime())
            ? "—"
            : dt.toLocaleString("es-ES", {
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit"
              });
          const countryText = v.country_code
            ? `${v.country_name || v.country_code} (${v.country_code})`
            : v.country_name || "Desconocido";
          const roleBadge = v.profile_id
            ? `<span class="visit-role-badge auth">${escapeHtml(v.app_role || "member")}</span>`
            : `<span class="visit-role-badge anon">anon</span>`;
          let refShort = "Directo";
          if (v.referrer) {
            try {
              refShort = new URL(v.referrer).hostname || v.referrer;
            } catch {
              refShort = v.referrer;
            }
          }
          const displayVisitorName = resolveVisitName(v);
          const showDiscordSub =
            v.profile_id &&
            v.visitor_name &&
            displayVisitorName.toLowerCase() !== String(v.visitor_name).toLowerCase();
          return `
            <tr>
              <td>
                <strong>${escapeHtml(displayVisitorName)}</strong>
                ${roleBadge}
                ${showDiscordSub ? `<span class="visit-sub">Discord: ${escapeHtml(v.visitor_name)}</span>` : ""}
              </td>
              <td>
                <span>${escapeHtml(countryText)}</span>
                <span class="visit-sub">${escapeHtml(v.timezone || v.locale || "")}</span>
              </td>
              <td>
                <span>${escapeHtml(dateStr)}</span>
                <span class="visit-sub">${Number(v.page_views) || 1} vista(s)</span>
              </td>
              <td>
                <span>${escapeHtml(v.device_type || "PC")} · ${escapeHtml(v.os_name || "—")}</span>
                <span class="visit-sub">${escapeHtml(v.browser_name || "—")} ${escapeHtml(v.screen_res || "")}</span>
              </td>
              <td>
                <span>${escapeHtml(refShort)}</span>
                <span class="visit-sub">${escapeHtml(v.entry_path || "/")}</span>
              </td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:20px;">Aún no hay visitas registradas.</td></tr>`;

  container.innerHTML = `
    <div class="section-toolbar">
      <div class="toolbar-left">
        <h2 class="section-title">📈 Estadísticas de Visitas (Privado)</h2>
        <span class="visit-private-pill">Solo visible para ti</span>
      </div>
      <div class="toolbar-right" style="display:flex; gap:8px;">
        <button type="button" class="btn btn-ice btn-sm" id="btn-refresh-visits">🔄 Actualizar</button>
        <button type="button" class="btn btn-danger btn-sm" id="btn-clear-visits">🗑️ Limpiar historial</button>
      </div>
    </div>

    <div class="kpi-strip">
      <div class="kpi-card">
        <span class="kpi-label">Sesiones registradas</span>
        <span class="kpi-value">${totalSessions}</span>
        <span class="kpi-sub">Últimas 500 sesiones máx.</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Cargas totales</span>
        <span class="kpi-value">${totalPageViews}</span>
        <span class="kpi-sub">Páginas vistas acumuladas</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Usuarios Discord</span>
        <span class="kpi-value">${uniqueUsers}</span>
        <span class="kpi-sub">${identifiedSessions.length} sesiones identificadas</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Países detectados</span>
        <span class="kpi-value">${countryStats.length}</span>
        <span class="kpi-sub">${countryStats[0] ? `Top: ${escapeHtml(countryStats[0][0])}` : "Sin datos"}</span>
      </div>
    </div>

    <div class="visits-analytics-grid">
      <div class="panel-box">
        <h3 class="visits-card-title">🌍 Nacionalidad / País</h3>
        ${renderBarList(countryStats, "Sin datos de país todavía.")}
      </div>
      <div class="panel-box">
        <h3 class="visits-card-title">👥 Usuarios más activos</h3>
        ${renderBarList(userStats, "Sin usuarios registrados todavía.")}
      </div>
      <div class="panel-box">
        <h3 class="visits-card-title">💻 Dispositivo y Sistema</h3>
        ${renderBarList(deviceStats, "Sin datos de dispositivo.")}
      </div>
      <div class="panel-box">
        <h3 class="visits-card-title">🌐 Navegadores</h3>
        ${renderBarList(browserStats, "Sin datos de navegador.")}
      </div>
    </div>

    <div class="panel-box" style="margin-top:16px;">
      <h3 class="visits-card-title">🕒 Actividad por Hora del Día (tu hora local)</h3>
      <div class="visits-hours-chart">
        ${hourlyCounts
          .map((h) => {
            const pct = h.count ? Math.max(8, Math.round((h.count / maxHourCount) * 100)) : 2;
            return `
              <div class="visits-hour-col" title="${h.label} — ${h.count} visita(s)">
                <span class="visits-hour-num">${h.count || ""}</span>
                <div class="visits-hour-track">
                  <div class="visits-hour-bar ${h.count ? "has-val" : ""}" style="height:${pct}%"></div>
                </div>
                <span class="visits-hour-lbl">${String(h.hour).padStart(2, "0")}</span>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>

    <div class="panel-box" style="margin-top:16px; overflow-x:auto;">
      <h3 class="visits-card-title">📋 Registro de últimas visitas</h3>
      <table class="roster-table visits-table">
        <thead>
          <tr>
            <th>Usuario</th>
            <th>País / Zona</th>
            <th>Hora / Vistas</th>
            <th>Dispositivo / Navegador</th>
            <th>Origen / Ruta</th>
          </tr>
        </thead>
        <tbody>${recentRowsHtml}</tbody>
      </table>
    </div>
  `;

  document.getElementById("btn-refresh-visits")?.addEventListener("click", async () => {
    await store.loadSiteVisits();
    showToast("Estadísticas de visitas actualizadas.");
  });

  document.getElementById("btn-clear-visits")?.addEventListener("click", async () => {
    if (!window.confirm("¿Vaciar todo el historial de visitas registradas?")) return;
    try {
      await store.clearSiteVisits();
      showToast("Historial de visitas limpiado.");
    } catch (err) {
      showToast(`Error: ${err.message}`, true);
    }
  });
}

// ============================================================================
// VISTA 5: ADDONS DE HERMANDAD (WANILITE)
// ============================================================================
const WANILITE_RELEASE = {
  name: "WaniLite — Reclutamiento & Banda Oficiales",
  version: "1.1.0",
  build: "2",
  wowInterface: "3.3.5a (Interface 30300)",
  sizeLabel: "167 KB",
  updatedLabel: "20 dic 2026",
  notes: "Ready Check Extendido, CDs de Banda en vivo y avisos automaticos de actualizacion.",
  zipRelativeUrl: "addons/WaniLite.zip",
  zipPublicUrl: "https://rafaswey.github.io/world-of-wanos-raids/addons/WaniLite.zip",
  tabPublicUrl: "https://rafaswey.github.io/world-of-wanos-raids/?tab=addons",
  history: []
};

async function loadAddonManifest(force = false) {
  const isFresh =
    state.addonManifest && Date.now() - state.addonManifestFetchedAt < 15000;
  if (!force && isFresh) return state.addonManifest;
  if (state.addonManifestPromise) return state.addonManifestPromise;

  state.addonManifestPromise = (async () => {
    try {
      const res = await fetch(`addons/manifest.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const parsed = await res.json();
      if (parsed && typeof parsed === "object") {
        state.addonManifest = parsed;
        state.addonManifestFetchedAt = Date.now();
        const navBadge = document.getElementById("nav-badge-addons");
        if (navBadge && parsed.version) {
          navBadge.textContent = `v${parsed.version}`;
        }
        if (state.activeTab === "addons") {
          renderAddonsView();
        }
      }
      return state.addonManifest;
    } catch {
      return state.addonManifest || WANILITE_RELEASE;
    } finally {
      state.addonManifestPromise = null;
    }
  })();

  return state.addonManifestPromise;
}

function renderAddonsView() {
  const container = document.getElementById("addons-container");
  if (!container) return;

  if (!state.addonManifest) {
    loadAddonManifest(false).catch(() => {});
  }

  const rel = { ...WANILITE_RELEASE, ...(state.addonManifest || {}) };
  const navBadge = document.getElementById("nav-badge-addons");
  if (navBadge && rel.version) {
    navBadge.textContent = `v${rel.version}`;
  }

  const features = [
    {
      icon: "📣",
      title: "Reclutamiento de Banda",
      cmd: "/wl reclutar",
      desc: "Generador rápido de anuncios LFM por plantilla de banda, spam configurable por canales, cola inteligente de susurros entrantes y sincronización bidireccional en vivo entre oficiales (WaniLite ↔ WaniCoach)."
    },
    {
      icon: "🛡️",
      title: "Inspector Táctico de Banda",
      cmd: "/wl raid",
      desc: "Tablero por grupos (1–8) con roles [T]/[H]/[D], distinción Wanos vs externos, auditoría de GearScore, encantamientos, gemas faltantes, piezas PvP, escaneo de DBM/BigWigs y Comprobador de Sinergias según plantilla (ICC/ToC/SR/Ulduar/Naxx 10/25)."
    },
    {
      icon: "✅",
      title: "Ready Check Extendido",
      cmd: "/wl ready",
      desc: "Se abre al lanzar Ready Check mostrando en tiempo real Offline / No listo / AFK / Muerto / En otra zona y auditando en barra inferior 9 bufos y consumibles WotLK (Entereza, Intelecto, Espíritu, Salvaje, Reyes, Poderío/Sabiduría, Prot. Sombras, Comida, Frasco/Elixir y Piedra de alma), con aviso compacto a banda."
    },
    {
      icon: "⏱️",
      title: "Monitor en Vivo de CDs y Battle Res",
      cmd: "/wl cds",
      desc: "Ventana flotante segura en combate para vigilar Renacer, Piedra de alma, Alzar aliado, Sacrificio divino, Maestría en auras, Himnos, Tranquilidad, Marea de maná, Heroísmo/Ansia, Zona antimagia y CDs externos/tanques, con filtros por categoría y petición rápida por Shift+Clic."
    },
    {
      icon: "🏰",
      title: "Pestaña Hermandad (GM y Coroneles)",
      cmd: "/wl hermandad",
      desc: "Filtro de miembros sin nota pública, radar de PJs sin hermandad + /who, flujo guiado de 4 plantillas por susurro y actualización de nota pública en 1 clic."
    },
    {
      icon: "🔄",
      title: "Aviso Automático P2P de Actualizaciones",
      cmd: "/wl version",
      desc: "Cuando haya una versión nueva, cualquier compañero actualizado avisa en silencio por WCRecruit y al jugador le salta en chat, en banner superior de /wl y en popup con novedades y casillas Ctrl+C apuntando a esta web y WaniLite.zip."
    }
  ];

  const commands = [
    ["/wl", "Abre, minimiza o despliega la ventana principal (también desde el botón del minimapa)."],
    ["/wl reclutar", "Abre directamente la pestaña Reclutar."],
    ["/wl raid  o  /wl banda", "Abre directamente la pestaña Banda."],
    ["/wl hermandad", "Abre la pestaña Hermandad (solo GM y Coroneles)."],
    ["/wl inspect  o  /wl sel", "Inspecciona al objetivo actual (equipo, gemas, enchants, talentos y GS)."],
    ["/wl scan", "Escanea a toda la banda/grupo y consulta DBM/BigWigs."],
    ["/wl ready  o  /wl rc", "Abre o cierra el Ready Check Extendido."],
    ["/wl cds  o  /wl bres", "Abre o cierra el monitor flotante de CDs de Banda y Battle Res."],
    ["/wl version  o  /wl ver", "Muestra tu versión instalada y consulta versiones a compañeros online."],
    ["/wl rctest / updatetest / testwhisper / testradar", "Comandos de vista previa para probar fuera de banda Ready Check/CDs, aviso de actualización, popup de susurro y radar."]
  ];

  const featuresHtml = features
    .map(
      (f) => `
      <article class="addon-feature-card">
        <div class="addon-feature-head">
          <span class="addon-feature-icon">${f.icon}</span>
          <div>
            <h3>${escapeHtml(f.title)}</h3>
            <code class="addon-cmd-chip">${escapeHtml(f.cmd)}</code>
          </div>
        </div>
        <p>${escapeHtml(f.desc)}</p>
      </article>
    `
    )
    .join("");

  const commandsHtml = commands
    .map(
      ([cmd, desc]) => `
      <div class="addon-command-row">
        <code class="addon-cmd-chip">${escapeHtml(cmd)}</code>
        <span>${escapeHtml(desc)}</span>
      </div>
    `
    )
    .join("");

  const historyList = Array.isArray(rel.history) && rel.history.length
    ? rel.history
    : [
        {
          version: rel.version,
          build: rel.build,
          date: rel.updatedLabel,
          sizeLabel: rel.sizeLabel,
          notes: rel.notes
        }
      ];

  const changelogHtml = historyList
    .map((h, idx) => {
      const isCurrent = idx === 0;
      const dateText = h.date || rel.updatedLabel || "";
      const sizeText = h.sizeLabel ? ` · ${h.sizeLabel}` : "";
      return `
        <div class="addon-changelog-item ${isCurrent ? "is-current" : "is-old"}">
          <div class="addon-changelog-head">
            <strong>Versión ${escapeHtml(h.version || rel.version)}${h.build ? ` (Build ${escapeHtml(h.build)})` : ""}</strong>
            <span class="addon-badge ${isCurrent ? "version" : "size"}">${
              isCurrent ? "Actual · " : ""
            }${escapeHtml(dateText)}${escapeHtml(sizeText)}</span>
          </div>
          ${
            h.notes
              ? `<p class="addon-changelog-notes">${escapeHtml(h.notes)}</p>`
              : `<p class="addon-changelog-notes">Actualización de mantenimiento y mejoras.</p>`
          }
        </div>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="section-toolbar">
      <div class="toolbar-left">
        <h2 class="section-title">🧩 Addons Oficiales de Hermandad</h2>
      </div>
      <div class="toolbar-right" style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn btn-sm" id="btn-copy-addons-tab-url" title="Copiar enlace directo a esta pestaña">🔗 Copiar enlace pestaña</button>
        <button type="button" class="btn btn-ice btn-sm" id="btn-copy-wanilite-url" title="Copiar enlace directo de descarga">📋 Copiar enlace .zip</button>
      </div>
    </div>

    <section class="addon-hero-card">
      <div class="addon-hero-left">
        <div class="addon-hero-logo-wrap">
          <img src="world_of_wanos_titulo.png" alt="World of Wanos" class="addon-hero-logo" />
        </div>
        <div>
          <div class="addon-badges-row">
            <span class="addon-badge version">v${escapeHtml(rel.version)} · Build ${escapeHtml(rel.build)}</span>
            <span class="addon-badge wow">WoW ${escapeHtml(rel.wowInterface)}</span>
            <span class="addon-badge size">${escapeHtml(rel.sizeLabel)} · .zip</span>
            <span class="addon-badge guild">Exclusivo &lt;World of Wanos&gt;</span>
          </div>
          <h3 class="addon-hero-title">${escapeHtml(rel.name)}</h3>
          <p class="addon-hero-desc">
            Addon propio desarrollado para la hermandad: acelera el reclutamiento por canales, audita equipo/gemas/enchants y DBM en segundos, controla Ready Checks con inventario de bufos/consumibles y monitoriza en vivo CDs de banda y Battle Res durante el combate.
          </p>
          ${
            rel.notes
              ? `<div class="addon-latest-notes"><strong>✨ Últimas novedades (v${escapeHtml(rel.version)}):</strong> ${escapeHtml(rel.notes)}</div>`
              : ""
          }
        </div>
      </div>

      <div class="addon-hero-actions">
        <a
          href="${escapeHtml(rel.zipRelativeUrl)}?v=${escapeHtml(rel.version)}-b${escapeHtml(rel.build)}"
          download="WaniLite.zip"
          class="btn btn-gold addon-download-btn"
        >
          ⬇️ Descargar WaniLite.zip
        </a>
        <div class="addon-download-meta">
          Actualizado: <strong>${escapeHtml(rel.updatedLabel)}</strong> · Carpeta final: <code>Interface\\AddOns\\WaniLite\\</code>
        </div>
      </div>
    </section>

    <section class="addon-install-panel">
      <h3 class="addon-block-title">🛠️ Cómo instalar en 3 pasos</h3>
      <div class="addon-install-steps">
        <div class="addon-step">
          <span class="addon-step-num">1</span>
          <div>
            <strong>Descarga el paquete</strong>
            <p>Pulsa en <em>Descargar WaniLite.zip</em> (o entra en <code>${escapeHtml(rel.zipPublicUrl)}</code>).</p>
          </div>
        </div>
        <div class="addon-step">
          <span class="addon-step-num">2</span>
          <div>
            <strong>Descomprime en AddOns</strong>
            <p>Extrae la carpeta <code>WaniLite</code> dentro de <code>World of Warcraft\\Interface\\AddOns\\</code>. Verifica que <code>WaniLite.toc</code> quede dentro de <code>Interface\\AddOns\\WaniLite\\WaniLite.toc</code> (sin doble carpeta).</p>
          </div>
        </div>
        <div class="addon-step">
          <span class="addon-step-num">3</span>
          <div>
            <strong>Abre en el juego y disfruta</strong>
            <p>Reinicia WoW o usa <code>/reload</code> y escribe <code>/wl</code> (o pulsa el botón del minimapa). Exclusivo para miembros de <strong>&lt;World of Wanos&gt;</strong> (los externos pueden pedir permiso temporal in-game a un admin conectado).</p>
          </div>
        </div>
      </div>
    </section>

    <section style="margin-top:18px;">
      <h3 class="addon-block-title">⚔️ Qué incluye y qué hace WaniLite</h3>
      <div class="addon-features-grid">${featuresHtml}</div>
    </section>

    <section class="addon-commands-panel">
      <h3 class="addon-block-title">⌨️ Comandos dentro del juego (<code>/wl</code> o <code>/wanilite</code>)</h3>
      <div class="addon-commands-list">${commandsHtml}</div>
    </section>

    <section class="addon-changelog-panel">
      <h3 class="addon-block-title">📝 Historial de versiones</h3>
      <div class="addon-changelog-list">${changelogHtml}</div>
    </section>
  `;

  document.getElementById("btn-copy-addons-tab-url")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(rel.tabPublicUrl);
      showToast("🔗 Enlace de la pestaña Addons copiado.");
    } catch {
      showToast(rel.tabPublicUrl);
    }
  });

  document.getElementById("btn-copy-wanilite-url")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(rel.zipPublicUrl);
      showToast("📋 Enlace directo de WaniLite.zip copiado.");
    } catch {
      showToast(rel.zipPublicUrl);
    }
  });
}

// ============================================================================
// VISTA 5: BIBLIOTECA DE INFORMES PARA HERMANDAD Y RELATOS NOVELADOS
// ============================================================================
function renderReportsView() {
  const container = document.getElementById("reports-container");
  if (!container) return;

  const hasCoach = (r) => Boolean((r.coach_report || "").trim());
  const hasLore = (r) => Boolean((r.lore_report || "").trim());
  const hasAny = (r) => hasCoach(r) || hasLore(r);

  const raidsWithReports = store.raids.filter(hasAny);
  const coachCount = raidsWithReports.filter(hasCoach).length;
  const loreCount = raidsWithReports.filter(hasLore).length;
  const bothCount = raidsWithReports.filter((r) => hasCoach(r) && hasLore(r)).length;

  const isMaintainer = store.isMaintainer();
  const baseRaids =
    isMaintainer && state.reportsShowPending
      ? store.raids.filter((r) => hasAny(r) || isRaidArchived(r))
      : raidsWithReports;

  const q = (state.reportsSearch || "").trim().toLowerCase();
  const filteredRaids = baseRaids
    .filter((raid) => {
      if (state.reportsFilter === "coach" && !hasCoach(raid)) return false;
      if (state.reportsFilter === "lore" && !hasLore(raid)) return false;
      if (state.reportsFilter === "both" && !(hasCoach(raid) && hasLore(raid))) return false;
      if (!q) return true;
      const tpl = INSTANCE_TEMPLATES[raid.instance_key] || {};
      const haystack = `${raid.title || ""} ${tpl.short || ""} ${tpl.label || ""} ${raid.instance_key || ""}`.toLowerCase();
      return haystack.includes(q);
    })
    .slice()
    .sort((a, b) => new Date(b.raid_date).getTime() - new Date(a.raid_date).getTime());

  const activeTz = getActiveLocalTimeZone();
  const statusLabels = {
    open: "Abierta",
    locked: "Cerrada / Lista",
    completed: "Completada",
    cancelled: "🚫 Raid-Off"
  };

  const loreChapterMap = getLoreChapterMap();
  const slotMeta = {
    coach: {
      title: "📋 Informe para Hermandad",
      desc: "Análisis colectivo, rendimiento, wipes y botín real por jefe.",
      openLabel: "📋 Ver Informe",
      btnClass: "btn-ice",
      cardClass: "is-coach"
    },
    lore: {
      title: "📖 Relato Novelado",
      desc: "Crónica literaria inmersiva de la incursión, anécdotas e ilustraciones.",
      openLabel: "📖 Leer Relato",
      btnClass: "btn-lore",
      cardClass: "is-lore"
    }
  };

  const cardsHtml = filteredRaids.length
    ? filteredRaids
        .map((raid) => {
          const tpl = INSTANCE_TEMPLATES[raid.instance_key] || {
            label: raid.instance_key.toUpperCase(),
            short: raid.instance_key.toUpperCase(),
            heroic: false
          };
          const tzAbbr = getShortTzAbbr(raid.raid_date, activeTz);
          const linkedLog = (store.raidLogs || []).find((l) => l.raid_id === raid.id);
          const coreCount = store.signups.filter(
            (s) => s.raid_id === raid.id && s.roster_bucket === "core" && s.status !== "absent"
          ).length;
          const commentsCount = (store.raidComments || []).filter((c) => c.raid_id === raid.id).length;

          const statsSummary = linkedLog
            ? `<span>💀 <strong>${(linkedLog.bosses || []).length}</strong> bosses</span>
               <span>🎁 <strong>${(linkedLog.loot_items || []).length}</strong> botín</span>`
            : `<span>👥 <strong>${coreCount}/${raid.size}</strong> participantes</span>`;

          const slotsHtml = ["lore", "coach"]
            .map((slotKey) => {
              const slot = RAID_REPORT_SLOTS[slotKey];
              const meta = slotMeta[slotKey];
              const rawVal = (raid[slot.field] || "").trim();
              const isAvailable = Boolean(rawVal);
              const fileRef = isAvailable ? parseCoachReportFileRef(rawVal) : null;
              const shareUrl = buildRaidReportShareUrl(raid.id, slotKey);
              const coverCfg = slotKey === "lore" && isAvailable ? parseLoreCoverConfig(rawVal) : null;
              const chapterNum = slotKey === "lore" && isAvailable ? loreChapterMap[raid.id] : null;
              const slotTitle =
                slotKey === "lore" && chapterNum
                  ? `📖 Capítulo ${chapterNum} · Relato Novelado`
                  : meta.title;
              const inlineCoverMeta =
                slotKey === "lore" && isAvailable && !fileRef
                  ? extractLoreCoverFromHtml(stripReportDirectives(rawVal), null)
                  : null;
              const cachedCoverMeta =
                slotKey === "lore" && isAvailable && fileRef
                  ? state.loreCoverCache[fileRef] || null
                  : inlineCoverMeta;

              if (!isAvailable) {
                return `
                  <div class="report-slot-card is-missing">
                    <div>
                      <div class="report-slot-top">
                        <span class="report-slot-name">${meta.title}</span>
                        <span class="coach-report-badge empty">Sin publicar</span>
                      </div>
                      <p class="report-slot-desc" style="margin-top:6px;">Todavía no hay publicación enlazada para esta banda.</p>
                    </div>
                    ${
                      isMaintainer
                        ? `<div class="report-slot-actions">
                             <button type="button" class="btn btn-gold btn-sm" data-report-edit-id="${escapeHtml(
                               raid.id
                             )}" data-report-edit-key="${slotKey}">${escapeHtml(slot.addLabel)}</button>
                           </div>`
                        : ""
                    }
                  </div>
                `;
              }

              const loreCoverHtml =
                slotKey === "lore"
                  ? (() => {
                      const imgSrc = cachedCoverMeta?.imgSrc || "";
                      const coverTitle = cachedCoverMeta?.coverTitle || "";
                      const imgAlt = cachedCoverMeta?.alt || `Portada de ${raid.title}`;
                      const styleVars = `--cover-zoom:${coverCfg.zoom}; --cover-x:${coverCfg.x}%; --cover-y:${coverCfg.y}%;`;
                      return `
                        <div
                          class="report-lore-cover-frame"
                          data-lore-cover-raid="${escapeHtml(raid.id)}"
                          ${fileRef ? `data-lore-cover-file="${escapeHtml(fileRef)}"` : ""}
                        >
                          <a
                            href="${escapeHtml(shareUrl)}"
                            data-report-open-id="${escapeHtml(raid.id)}"
                            data-report-open-key="lore"
                            style="display:block; width:100%; height:100%;"
                            title="Abrir relato novelado"
                          >
                            ${
                              imgSrc
                                ? `<img class="report-lore-cover-img" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(
                                    imgAlt
                                  )}" style="${styleVars}" loading="lazy" draggable="false" />`
                                : `<div class="report-lore-cover-placeholder">${
                                    fileRef ? "📖 Cargando portada..." : "📖 Relato disponible"
                                  }</div>`
                            }
                            <div class="report-lore-cover-overlay">
                              ${
                                coverTitle
                                  ? `<span class="report-lore-cover-title">${escapeHtml(coverTitle)}</span>`
                                  : ""
                              }
                            </div>
                          </a>
                          ${
                            chapterNum
                              ? `<span class="report-lore-chapter-pill">Capítulo ${chapterNum}</span>`
                              : ""
                          }
                          ${
                            isMaintainer
                              ? `<button
                                   type="button"
                                   class="report-lore-cover-edit-fab"
                                   data-lore-crop-raid="${escapeHtml(raid.id)}"
                                   title="Hacer zoom y encuadrar esta portada"
                                 >🎯 Encuadrar</button>`
                              : ""
                          }
                        </div>
                      `;
                    })()
                  : "";

              return `
                <div class="report-slot-card ${meta.cardClass}">
                  ${loreCoverHtml}
                  <div>
                    <div class="report-slot-top">
                      <span class="report-slot-name">${slotTitle}</span>
                      <span class="coach-report-badge ready">Disponible</span>
                    </div>
                    <p class="report-slot-desc" style="margin-top:6px;">${meta.desc}</p>
                    ${
                      isMaintainer
                        ? `<span class="report-slot-source">${fileRef ? "📄 Archivo HTML estático" : "📝 Texto integrado"}</span>`
                        : ""
                    }
                  </div>
                  <div class="report-slot-actions">
                    <a
                      href="${escapeHtml(shareUrl)}"
                      class="btn ${meta.btnClass} btn-sm"
                      data-report-open-id="${escapeHtml(raid.id)}"
                      data-report-open-key="${slotKey}"
                    >${meta.openLabel}</a>
                    ${
                      isMaintainer && fileRef
                        ? `<a
                             href="${escapeHtml(fileRef)}"
                             target="_blank"
                             rel="noopener noreferrer"
                             class="btn btn-sm"
                             title="Abrir el archivo HTML original en una pestaña nueva"
                           >↗️ Archivo</a>`
                        : ""
                    }
                    <button
                      type="button"
                      class="btn btn-sm"
                      data-report-copy-url="${escapeHtml(shareUrl)}"
                      title="Copiar enlace directo para Discord"
                    >🔗</button>
                    ${
                      isMaintainer && slotKey === "lore"
                        ? `<button
                             type="button"
                             class="btn btn-sm"
                             data-lore-crop-raid="${escapeHtml(raid.id)}"
                             title="Zoom y encuadre de portada"
                           >🎯</button>`
                        : ""
                    }
                    ${
                      isMaintainer
                        ? `<button
                             type="button"
                             class="btn btn-sm"
                             data-report-edit-id="${escapeHtml(raid.id)}"
                             data-report-edit-key="${slotKey}"
                             title="Editar enlace o contenido"
                           >✏️</button>`
                        : ""
                    }
                  </div>
                </div>
              `;
            })
            .join("");

          const bothReady = hasCoach(raid) && hasLore(raid);

          return `
            <article class="report-archive-card ${bothReady ? "is-complete" : ""}">
              <div class="report-archive-head">
                <div class="report-archive-badges">
                  <span class="raid-instance-badge ${tpl.heroic ? "heroic" : ""}">${escapeHtml(tpl.short)} · ${raid.size}J</span>
                  <span class="raid-status-pill ${escapeHtml(raid.status)}">${statusLabels[raid.status] || raid.status}</span>
                </div>
                <h3 class="report-archive-title">${escapeHtml(raid.title)}</h3>
                <div class="report-archive-meta">
                  <span>🕒 <strong>${escapeHtml(formatRaidServerDate(raid.raid_date))}</strong> UTC (${escapeHtml(
            formatRaidDate(raid.raid_date)
          )} ${escapeHtml(tzAbbr)})</span>
                  ${statsSummary}
                </div>
              </div>

              <div class="report-slots-grid">
                ${slotsHtml}
              </div>

              <div class="report-archive-footer">
                <span>${
                  commentsCount > 0
                    ? `💬 ${commentsCount} comentario${commentsCount === 1 ? "" : "s"} en la sala`
                    : "Haz clic en el informe o relato para abrirlo directamente"
                }</span>
                <button type="button" class="btn btn-sm" data-report-open-room="${escapeHtml(raid.id)}">
                  ⚔️ Ver Sala de Raid
                </button>
              </div>
            </article>
          `;
        })
        .join("")
    : `<div class="empty-state" style="grid-column: 1 / -1;">
         <h3>📜 ${raidsWithReports.length === 0 ? "Aún no hay informes ni relatos publicados" : "Sin resultados para este filtro"}</h3>
         <p style="margin-top:6px;">
           ${
             raidsWithReports.length === 0
               ? "En cuanto se enlace el Informe de Hermandad o el Relato Novelado de una raid, aparecerán aquí organizados por fecha."
               : "Prueba con otra búsqueda o cambia el filtro superior."
           }
         </p>
       </div>`;

  const filterBtn = (key, label) =>
    `<button type="button" class="filter-pill ${state.reportsFilter === key ? "active" : ""}" data-reports-filter="${key}">${label}</button>`;

  container.innerHTML = `
    <div class="section-toolbar">
      <div class="toolbar-left">
        <h2 class="section-title">📜 Informes de Hermandad &amp; Relatos</h2>
        <div class="filter-pills" id="reports-filters">
          ${filterBtn("all", "Todos")}
          ${filterBtn("coach", "📋 Con Informe")}
          ${filterBtn("lore", "📖 Con Relato")}
          ${filterBtn("both", "✨ Completos")}
        </div>
      </div>
      <div class="toolbar-right" style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
        <input
          class="input"
          type="text"
          id="reports-search-input"
          placeholder="Buscar raid o instancia..."
          value="${escapeHtml(state.reportsSearch)}"
          style="width:210px;"
        />
        ${
          isMaintainer
            ? `<label class="reports-maintainer-toggle" title="Incluir raids finalizadas que aún no tienen informe o relato">
                 <input type="checkbox" id="reports-show-pending" ${state.reportsShowPending ? "checked" : ""} />
                 Sin publicar
               </label>`
            : ""
        }
        <button type="button" class="btn btn-sm" id="btn-copy-reports-tab-url" title="Copiar enlace directo a esta pestaña">🔗 Copiar enlace</button>
      </div>
    </div>

    <div class="kpi-strip">
      <div class="kpi-card">
        <span class="kpi-label">Raids Documentadas</span>
        <span class="kpi-value">${raidsWithReports.length}</span>
        <span class="kpi-sub">Con informe o relato</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">📋 Informes Hermandad</span>
        <span class="kpi-value">${coachCount}</span>
        <span class="kpi-sub">Análisis y botín</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">📖 Relatos Novelados</span>
        <span class="kpi-value">${loreCount}</span>
        <span class="kpi-sub">Crónicas literarias</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">✨ Ediciones Completas</span>
        <span class="kpi-value">${bothCount}</span>
        <span class="kpi-sub">Informe + Relato</span>
      </div>
    </div>

    <div class="reports-archive-grid">
      ${cardsHtml}
    </div>
  `;

  container.querySelectorAll("[data-reports-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playClickSound();
      state.reportsFilter = btn.dataset.reportsFilter || "all";
      renderReportsView();
    });
  });

  const searchEl = document.getElementById("reports-search-input");
  searchEl?.addEventListener("input", (e) => {
    const pos = e.target.selectionStart;
    state.reportsSearch = e.target.value;
    renderReportsView();
    const nextEl = document.getElementById("reports-search-input");
    if (nextEl) {
      nextEl.focus();
      if (typeof pos === "number") nextEl.setSelectionRange(pos, pos);
    }
  });

  document.getElementById("reports-show-pending")?.addEventListener("change", (e) => {
    state.reportsShowPending = e.target.checked;
    renderReportsView();
  });

  document.getElementById("btn-copy-reports-tab-url")?.addEventListener("click", async () => {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("tab", "reports");
    const tabUrl = url.toString();
    try {
      await navigator.clipboard.writeText(tabUrl);
      showToast("🔗 Enlace de Informes & Relatos copiado.");
    } catch {
      showToast(tabUrl);
    }
  });

  container.querySelectorAll("[data-report-open-id]").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      playClickSound();
      openRaidReportInRoom(link.dataset.reportOpenId, link.dataset.reportOpenKey || "coach");
    });
  });

  container.querySelectorAll("[data-report-copy-url]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const shareUrl = btn.dataset.reportCopyUrl;
      if (!shareUrl) return;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("🔗 Enlace directo copiado para Discord.");
      } catch {
        showToast(shareUrl);
      }
    });
  });

  container.querySelectorAll("[data-report-edit-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const raid = store.raids.find((r) => r.id === btn.dataset.reportEditId);
      if (raid) openRaidReportModal(raid, btn.dataset.reportEditKey || "coach");
    });
  });

  container.querySelectorAll("[data-report-open-room]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playClickSound();
      state.selectedRaidId = btn.dataset.reportOpenRoom;
      switchTab("raid-room");
    });
  });

  container.querySelectorAll("[data-lore-crop-raid]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const raid = store.raids.find((r) => r.id === btn.dataset.loreCropRaid);
      if (raid) openLoreCoverCropModal(raid);
    });
  });

  hydrateLoreCoverFrames(container);
}

function applyCoverFrameVars(imgEl, cfg) {
  if (!imgEl) return;
  imgEl.style.setProperty("--cover-zoom", String(clampCoverNumber(cfg.zoom, 1, 3, 1)));
  imgEl.style.setProperty("--cover-x", `${clampCoverNumber(cfg.x, 0, 100, 50)}%`);
  imgEl.style.setProperty("--cover-y", `${clampCoverNumber(cfg.y, 0, 100, 35)}%`);
}

function hydrateLoreCoverFrames(containerEl) {
  if (!containerEl) return;
  containerEl.querySelectorAll("[data-lore-cover-file]").forEach((frameEl) => {
    const fileRef = frameEl.dataset.loreCoverFile;
    const raidId = frameEl.dataset.loreCoverRaid;
    if (!fileRef) return;
    if (state.loreCoverCache[fileRef] && frameEl.querySelector("img.report-lore-cover-img")) return;

    loadLoreCoverMetadata(fileRef).then((meta) => {
      if (!frameEl.isConnected) return;
      const raid = store.raids.find((r) => r.id === raidId);
      const cfg = parseLoreCoverConfig(raid?.lore_report || "");
      const linkEl = frameEl.querySelector("[data-report-open-id]");
      if (!linkEl) return;
      if (meta.imgSrc) {
        const placeholder = linkEl.querySelector(".report-lore-cover-placeholder");
        if (placeholder) {
          const img = document.createElement("img");
          img.className = "report-lore-cover-img";
          img.src = meta.imgSrc;
          img.alt = meta.alt || `Portada de ${raid?.title || "relato"}`;
          img.loading = "lazy";
          applyCoverFrameVars(img, cfg);
          placeholder.replaceWith(img);
        }
      } else {
        const placeholder = linkEl.querySelector(".report-lore-cover-placeholder");
        if (placeholder) placeholder.textContent = "📖 Relato disponible";
      }
      const overlayEl = linkEl.querySelector(".report-lore-cover-overlay");
      if (overlayEl && meta.coverTitle && !overlayEl.querySelector(".report-lore-cover-title")) {
        const titleSpan = document.createElement("span");
        titleSpan.className = "report-lore-cover-title";
        titleSpan.textContent = meta.coverTitle;
        overlayEl.appendChild(titleSpan);
      }
    });
  });
}

async function openLoreCoverCropModal(raid) {
  if (!store.isMaintainer()) {
    return showToast("Solo el mantenedor puede encuadrar portadas.", true);
  }
  const rawLore = (raid?.lore_report || "").trim();
  if (!rawLore) return;

  const fileRef = parseCoachReportFileRef(rawLore);
  const meta = fileRef
    ? await loadLoreCoverMetadata(fileRef)
    : extractLoreCoverFromHtml(stripReportDirectives(rawLore), null);

  if (!meta.imgSrc) {
    return showToast("Este relato no tiene imagen de portada detectable.", true);
  }

  const initialCfg = parseLoreCoverConfig(rawLore);
  const draft = { ...initialCfg };

  openModal({
    title: `🎯 Encuadrar Portada — ${raid.title}`,
    bodyHtml: `
      <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:10px;">
        Arrastra sobre la imagen para mover el encuadre y usa la rueda del ratón o los controles para ajustar el zoom. Se guardará para toda la hermandad.
      </p>
      <div class="cover-crop-stage" id="crop-stage">
        <img
          id="crop-preview-img"
          class="report-lore-cover-img"
          src="${escapeHtml(meta.imgSrc)}"
          alt="${escapeHtml(meta.alt || raid.title)}"
        />
        <div class="cover-crop-guide"></div>
      </div>
      <div class="cover-crop-controls">
        <div class="cover-crop-slider-row">
          <label for="crop-zoom-range">🔍 Zoom</label>
          <input type="range" id="crop-zoom-range" min="1" max="3" step="0.02" value="${draft.zoom}" />
          <span class="cover-crop-val" id="crop-zoom-val">${draft.zoom.toFixed(2)}×</span>
        </div>
        <div class="cover-crop-slider-row">
          <label for="crop-x-range">↔️ Horizontal</label>
          <input type="range" id="crop-x-range" min="0" max="100" step="1" value="${draft.x}" />
          <span class="cover-crop-val" id="crop-x-val">${Math.round(draft.x)}%</span>
        </div>
        <div class="cover-crop-slider-row">
          <label for="crop-y-range">↕️ Vertical</label>
          <input type="range" id="crop-y-range" min="0" max="100" step="1" value="${draft.y}" />
          <span class="cover-crop-val" id="crop-y-val">${Math.round(draft.y)}%</span>
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-sm" id="crop-reset-btn">↺ Restablecer</button>
      <button type="button" class="btn btn-sm" id="crop-cancel-btn">Cancelar</button>
      <button type="button" class="btn btn-gold btn-sm" id="crop-save-btn">💾 Guardar encuadre</button>
    `
  });

  const stageEl = document.getElementById("crop-stage");
  const imgEl = document.getElementById("crop-preview-img");
  const zoomRange = document.getElementById("crop-zoom-range");
  const xRange = document.getElementById("crop-x-range");
  const yRange = document.getElementById("crop-y-range");
  const zoomValEl = document.getElementById("crop-zoom-val");
  const xValEl = document.getElementById("crop-x-val");
  const yValEl = document.getElementById("crop-y-val");

  const syncCropUi = () => {
    draft.zoom = clampCoverNumber(draft.zoom, 1, 3, 1);
    draft.x = clampCoverNumber(draft.x, 0, 100, 50);
    draft.y = clampCoverNumber(draft.y, 0, 100, 35);
    applyCoverFrameVars(imgEl, draft);
    if (zoomRange) zoomRange.value = String(draft.zoom);
    if (xRange) xRange.value = String(Math.round(draft.x));
    if (yRange) yRange.value = String(Math.round(draft.y));
    if (zoomValEl) zoomValEl.textContent = `${draft.zoom.toFixed(2)}×`;
    if (xValEl) xValEl.textContent = `${Math.round(draft.x)}%`;
    if (yValEl) yValEl.textContent = `${Math.round(draft.y)}%`;
  };

  syncCropUi();

  zoomRange?.addEventListener("input", () => {
    draft.zoom = Number(zoomRange.value);
    syncCropUi();
  });
  xRange?.addEventListener("input", () => {
    draft.x = Number(xRange.value);
    syncCropUi();
  });
  yRange?.addEventListener("input", () => {
    draft.y = Number(yRange.value);
    syncCropUi();
  });

  let dragState = null;
  stageEl?.addEventListener("pointerdown", (e) => {
    stageEl.setPointerCapture(e.pointerId);
    stageEl.classList.add("is-dragging");
    dragState = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: draft.x,
      originY: draft.y
    };
  });

  stageEl?.addEventListener("pointermove", (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const rect = stageEl.getBoundingClientRect();
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    const sensitivity = 100 / Math.max(120, Math.min(rect.width, rect.height) * 0.75 * draft.zoom);
    draft.x = clampCoverNumber(dragState.originX - dx * sensitivity, 0, 100, 50);
    draft.y = clampCoverNumber(dragState.originY - dy * sensitivity, 0, 100, 35);
    syncCropUi();
  });

  const endDrag = (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    dragState = null;
    stageEl?.classList.remove("is-dragging");
  };
  stageEl?.addEventListener("pointerup", endDrag);
  stageEl?.addEventListener("pointercancel", endDrag);

  stageEl?.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      draft.zoom = clampCoverNumber(draft.zoom + delta, 1, 3, 1);
      syncCropUi();
    },
    { passive: false }
  );

  document.getElementById("crop-reset-btn")?.addEventListener("click", () => {
    draft.zoom = 1;
    draft.x = 50;
    draft.y = 35;
    syncCropUi();
  });

  document.getElementById("crop-cancel-btn")?.addEventListener("click", closeModal);

  document.getElementById("crop-save-btn")?.addEventListener("click", async () => {
    const nextLore = buildLoreReportWithCoverConfig(rawLore, draft);
    try {
      await store.saveRaidReport(raid.id, nextLore, "lore_report");
      closeModal();
      showToast("🎯 Encuadre de portada guardado.");
    } catch (err) {
      showToast(`Error guardando encuadre: ${err.message}`, true);
    }
  });
}

// ============================================================================
// VISTA MANTENEDOR: ANUNCIOS LISTOS PARA DISCORD Y WHATSAPP (SIN SUPABASE)
// ============================================================================
const GUILD_ANNOUNCEMENT_TEMPLATES = [
  {
    key: "discord",
    icon: "💬",
    badge: "Discord",
    title: "Versión Discord (Markdown + sub-listas)",
    hint: "Usa **negritas** y sub-listas `-` / `  -` para mantener la sangría limpia en Discord.",
    text: [
      "⚔️ **WEB DE RAIDEOS — WORLD OF WANOS** ❄️",
      "",
      "Compañeros, ya tenemos operativa la web de la hermandad para apuntarse a las raids y tener al día el censo de PJs (de cara también a la ICC25H Farm del 10 de enero a las 00:00 SV):",
      "",
      "👉 https://tinyurl.com/wanosraids",
      "",
      "**Novedades añadidas a la web:**",
      "",
      "📜 **Nueva pestaña «Informes & Relatos»**",
      "- Acceso directo en un solo clic a cada **Relato Novelado** (numerados por capítulos, igual que en el pódcast) y a su **Informe para Hermandad** (análisis colectivo, rendimiento, wipes y botín real por jefe).",
      "- También podréis saltar directo a la **Sala de Raid**, donde ya están abiertos los comentarios incluso mientras la incursión sigue activa.",
      "",
      "🧩 **Nueva pestaña «Addons» (`WaniLite v1.3.0` — WotLK 3.3.5a)**",
      "- Descarga directa e instrucciones rápidas de **WaniLite**, el addon oficial de la hermandad (`171 KB`, actualización con un clic y avisos automáticos in-game cuando haya versión nueva).",
      "- **¿Qué hace?**",
      "  - 📣 **Reclutamiento LFM** rápido por plantillas de banda y cola de susurros (`/wl reclutar`).",
      "  - 🛡️ **Inspector de Banda:** grupos por rol, GS, gemas, encantamientos, piezas PvP, DBM y sinergias (`/wl raid`).",
      "  - ✅ **Ready Check Extendido:** quién falta por bufos, frasco, comida, piedra de alma o zona (`/wl ready`).",
      "  - ⏱️ **Monitor de CDs y Battle Res en vivo:** ventana flotante redimensionable para controlar *Renacer*, himnos, *Sacrificio divino*, *Heroísmo/Ansia* y más (`/wl cds`).",
      "",
      "**Pasos al entrar por primera vez:**",
      "1️⃣ Inicia sesión con tu cuenta de **Discord**.",
      "2️⃣ Entra en **Mis PJs y Censo** para reclamar tus PJs si ya salen en la lista, o añadir tu Main y Alters (clase, spec y GS).",
      "3️⃣ Pásate por el **Calendario** para apuntarte a las raids de esta semana y revisar las normas.",
      "",
      "La web trae un tutorial rápido nada más entrar y convierte sola la hora server (`00:00 SV`) a tu hora local. ¡Id dando de alta vuestros PJs cuanto antes! 💪"
    ].join("\n")
  },
  {
    key: "whatsapp",
    icon: "📱",
    badge: "WhatsApp",
    title: "Versión WhatsApp (formato móvil/PC)",
    hint: "Usa *negritas*, _cursivas_ y sangría conservada (⠀) para que no se desalinee en el grupo.",
    text: [
      "⚔️ *WEB DE RAIDEOS — WORLD OF WANOS* ❄️",
      "",
      "Compañeros, ya tenemos operativa la web de la hermandad para apuntarse a las raids y tener al día el censo de PJs (de cara también a la ICC25H Farm del 10 de enero a las 00:00 SV):",
      "",
      "👉 https://tinyurl.com/wanosraids",
      "",
      "*Novedades añadidas a la web:*",
      "",
      "📜 *Nueva pestaña «Informes & Relatos»*",
      "• Acceso directo en un solo clic a cada *Relato Novelado* (numerados por capítulos, igual que en el pódcast) y a su *Informe para Hermandad* (análisis colectivo, rendimiento, wipes y botín real por jefe).",
      "• También podréis saltar directo a la *Sala de Raid*, donde ya están abiertos los comentarios incluso mientras la incursión sigue activa.",
      "",
      "🧩 *Nueva pestaña «Addons» (`WaniLite v1.3.0` — WotLK 3.3.5a)*",
      "• Descarga directa e instrucciones rápidas de *WaniLite*, el addon oficial de la hermandad (`171 KB`, actualización con un clic y avisos automáticos in-game cuando haya versión nueva).",
      "• *¿Qué hace?*",
      "⠀ 📣 *Reclutamiento LFM* rápido por plantillas de banda y cola de susurros (`/wl reclutar`).",
      "⠀ 🛡️ *Inspector de Banda:* grupos por rol, GS, gemas, encantamientos, piezas PvP, DBM y sinergias (`/wl raid`).",
      "⠀ ✅ *Ready Check Extendido:* quién falta por bufos, frasco, comida, piedra de alma o zona (`/wl ready`).",
      "⠀ ⏱️ *Monitor de CDs y Battle Res en vivo:* ventana flotante redimensionable para controlar _Renacer_, himnos, _Sacrificio divino_, _Heroísmo/Ansia_ y más (`/wl cds`).",
      "",
      "*Pasos al entrar por primera vez:*",
      "1️⃣ Inicia sesión con tu cuenta de *Discord*.",
      "2️⃣ Entra en *Mis PJs y Censo* para reclamar tus PJs si ya salen en la lista, o añadir tu Main y Alters (clase, spec y GS).",
      "3️⃣ Pásate por el *Calendario* para apuntarte a las raids de esta semana y revisar las normas.",
      "",
      "La web trae un tutorial rápido nada más entrar y convierte sola la hora server (`00:00 SV`) a tu hora local. ¡Id dando de alta vuestros PJs cuanto antes! 💪"
    ].join("\n")
  }
];

function renderAnnouncementsView() {
  const container = document.getElementById("announcements-container");
  if (!container) return;
  if (!store.isMaintainer()) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = `
    <div class="section-header" style="margin-bottom:14px;">
      <div>
        <h2 class="section-title">📢 Anuncios para Discord &amp; WhatsApp</h2>
        <p class="section-subtitle">Solo visible para ti. Plantillas fijas en el código (sin usar Supabase) listas para copiar con un clic.</p>
      </div>
    </div>
    <div class="announcements-grid">
      ${GUILD_ANNOUNCEMENT_TEMPLATES.map(
        (tpl) => `
        <article class="panel-card announcement-card">
          <div class="announcement-card-head">
            <div>
              <div class="announcement-card-title">${tpl.icon} ${escapeHtml(tpl.title)}</div>
              <div class="announcement-card-hint">${escapeHtml(tpl.hint)}</div>
            </div>
            <span class="report-status-badge">${escapeHtml(tpl.badge)}</span>
          </div>
          <textarea
            class="announcement-textarea"
            id="announcement-txt-${tpl.key}"
            spellcheck="false"
            aria-label="${escapeHtml(tpl.title)}"
          >${escapeHtml(tpl.text)}</textarea>
          <div class="announcement-card-actions">
            <button type="button" class="btn btn-gold btn-sm" data-copy-announcement="${tpl.key}">
              📋 Copiar para ${escapeHtml(tpl.badge)}
            </button>
            <button type="button" class="btn btn-sm" data-reset-announcement="${tpl.key}">
              ↺ Restaurar original
            </button>
          </div>
        </article>
      `
      ).join("")}
    </div>
  `;

  container.querySelectorAll("[data-copy-announcement]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const key = btn.dataset.copyAnnouncement;
      const ta = document.getElementById(`announcement-txt-${key}`);
      const text = ta ? ta.value : "";
      try {
        await navigator.clipboard.writeText(text);
        showToast(`📋 Mensaje de ${key === "discord" ? "Discord" : "WhatsApp"} copiado al portapapeles.`);
      } catch {
        if (ta) {
          ta.select();
          document.execCommand("copy");
          showToast(`📋 Mensaje de ${key === "discord" ? "Discord" : "WhatsApp"} copiado.`);
        }
      }
    });
  });

  container.querySelectorAll("[data-reset-announcement]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.resetAnnouncement;
      const tpl = GUILD_ANNOUNCEMENT_TEMPLATES.find((item) => item.key === key);
      const ta = document.getElementById(`announcement-txt-${key}`);
      if (tpl && ta) {
        ta.value = tpl.text;
        showToast("↺ Texto original restaurado.");
      }
    });
  });
}
