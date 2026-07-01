import { icon } from "./icons.js";
import {
  getUser,
  setUser,
  clearUser,
  getEntries,
  addEntry,
  updateEntry,
  deleteEntry,
  getEntry,
  seedDemoData,
} from "./store.js";

const app = document.getElementById("app");

/* ---------- App state ---------- */
const state = {
  view: "home",
  cal: (() => {
    const n = new Date();
    return { year: n.getFullYear(), month: n.getMonth() };
  })(),
  menuOpen: false,
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* ---------- Helpers ---------- */
const initials = (name = "") =>
  name.trim().split(/\s+/).slice(0, 2).map((s) => s[0] || "").join("").toUpperCase() || "U";

const todayISO = () => new Date().toISOString().slice(0, 10);

function prettyDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1].slice(0, 3)} ${d}, ${y}`;
}

function escapeHtml(str = "") {
  return str.replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

/* Group entries by employee email. */
function groupByEmployee(entries) {
  const map = new Map();
  for (const e of entries) {
    if (!map.has(e.owner)) {
      map.set(e.owner, { name: e.name, email: e.owner, entries: [], total: 0 });
    }
    const g = map.get(e.owner);
    g.entries.push(e);
    g.total += Number(e.hours) || 0;
  }
  for (const g of map.values()) {
    g.entries.sort((a, b) => (a.date < b.date ? 1 : -1));
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/* ---------- Toast ---------- */
function toast(message) {
  let wrap = document.querySelector(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    document.body.appendChild(wrap);
  }
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `${icon("check")}<span>${escapeHtml(message)}</span>`;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity .3s ease, transform .3s ease";
    el.style.opacity = "0";
    el.style.transform = "translateY(10px)";
    setTimeout(() => el.remove(), 320);
  }, 2400);
}

/* ================= LOGIN ================= */
function renderLogin() {
  document.body.classList.remove("app-body");
  app.innerHTML = `
    <div class="login-wrap">
      <div class="login-card glass">
        <div class="brand-badge">${icon("clock")}</div>
        <h1>Welcome to TimeTrack</h1>
        <p>Log your daily tasks, hours, and notes — all in one clean dashboard.</p>
        <button class="google-btn" id="googleBtn">
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" />
          <span id="googleLabel">Sign in with Google</span>
        </button>
        <p class="login-hint">Simulated Google sign-in — your data is saved locally in this browser.</p>
      </div>
    </div>`;

  document.getElementById("googleBtn").addEventListener("click", simulateGoogleLogin);
}

function simulateGoogleLogin() {
  const btn = document.getElementById("googleBtn");
  const label = document.getElementById("googleLabel");
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner" style="border-color:rgba(0,0,0,.25);border-top-color:#1f2937"></span><span>Signing in…</span>`;

  setTimeout(() => {
    const demoAccounts = [
      { name: "Alex Rivera", email: "alex.rivera@company.com" },
      { name: "Jordan Blake", email: "jordan.blake@company.com" },
    ];
    const acc = demoAccounts[Math.floor(Math.random() * demoAccounts.length)];
    const user = { ...acc, role: "admin", loggedInAt: Date.now() };
    setUser(user);
    seedDemoData(user);
    render();
    toast(`Signed in as ${user.name}`);
  }, 900);
}

/* ================= SHELL ================= */
function navItem(view, name, iconName) {
  return `<button class="nav-btn ${state.view === view ? "active" : ""}" data-nav="${view}">
    ${icon(iconName)}<span>${name}</span>
  </button>`;
}

function renderShell(user) {
  document.body.classList.add("app-body");
  app.innerHTML = `
    <div class="app-shell">
      <header class="topbar glass">
        <div class="brand">
          <span class="mini-badge">${icon("clock")}</span>
          <span>TimeTrack</span>
        </div>
        <nav class="nav ${state.menuOpen ? "open" : ""}" id="nav">
          ${navItem("home", "Home", "home")}
          ${navItem("timesheet", "Timesheet", "calendar")}
          ${navItem("admin", "Admin", "shield")}
          ${navItem("settings", "Settings", "settings")}
        </nav>
        <div class="user-chip">
          <button class="menu-toggle" id="menuToggle" aria-label="Toggle menu">${icon("menu")}</button>
          <div class="avatar">${initials(user.name)}</div>
          <div>
            <div class="name">${escapeHtml(user.name)}</div>
            <div class="email">${escapeHtml(user.email)}</div>
          </div>
          <button class="logout-btn" id="logoutBtn" aria-label="Sign out">${icon("logout")}</button>
        </div>
      </header>
      <main id="viewRoot"></main>
    </div>`;

  app.querySelectorAll("[data-nav]").forEach((b) =>
    b.addEventListener("click", () => {
      state.view = b.dataset.nav;
      state.menuOpen = false;
      render();
    })
  );
  document.getElementById("menuToggle").addEventListener("click", () => {
    state.menuOpen = !state.menuOpen;
    document.getElementById("nav").classList.toggle("open", state.menuOpen);
  });
  document.getElementById("logoutBtn").addEventListener("click", () => {
    clearUser();
    state.view = "home";
    render();
    toast("Signed out");
  });

  renderView(user);
}

function renderView(user) {
  const root = document.getElementById("viewRoot");
  if (state.view === "home") root.innerHTML = viewHome(user);
  else if (state.view === "timesheet") root.innerHTML = viewTimesheet(user);
  else if (state.view === "admin") root.innerHTML = viewAdmin();
  else if (state.view === "settings") root.innerHTML = viewSettings(user);
  wireView(user);
}

/* ================= HOME ================= */
function viewHome(user) {
  const entries = getEntries();
  const mine = entries.filter((e) => e.owner === user.email);
  const totalHours = entries.reduce((s, e) => s + (Number(e.hours) || 0), 0);
  const myHours = mine.reduce((s, e) => s + (Number(e.hours) || 0), 0);
  const employees = new Set(entries.map((e) => e.owner)).size;

  return `
    <section class="view">
      <div class="page-head">
        <h2>Welcome back, ${escapeHtml(user.name.split(" ")[0])}</h2>
        <p>Here's an overview of the team's logged work.</p>
      </div>
      <div class="stats">
        ${statCard("clock", "My Hours", myHours + "h", `${mine.length} entries`)}
        ${statCard("sum", "Team Hours", totalHours + "h", "logged total")}
        ${statCard("users", "Employees", employees, "with entries")}
        ${statCard("calendar", "Total Entries", entries.length, "across the team")}
      </div>

      <div class="cal-toolbar">
        <h3 class="section-title" style="margin:0">${icon("briefcase")} Team Reports</h3>
        <button class="btn btn-primary" data-open-entry>${icon("plus")} Add Entry</button>
      </div>
      ${employeeBoxes(entries)}
    </section>`;
}

function statCard(iconName, label, value, sub) {
  return `<div class="stat glass">
    <div class="label">${icon(iconName)} ${label}</div>
    <div class="value">${value}</div>
    <div class="sub">${sub}</div>
  </div>`;
}

/* ================= TIMESHEET (calendar + boxes) ================= */
function viewTimesheet(user) {
  return `
    <section class="view">
      <div class="page-head">
        <h2>Timesheet</h2>
        <p>Click any day to log a task, hours worked, and comments.</p>
      </div>

      <div class="cal-toolbar">
        <div class="cal-nav">
          <button class="round-btn" data-cal="prev" aria-label="Previous month">${icon("chevronLeft")}</button>
          <h3>${MONTHS[state.cal.month]} ${state.cal.year}</h3>
          <button class="round-btn" data-cal="next" aria-label="Next month">${icon("chevronRight")}</button>
        </div>
        <button class="btn btn-primary" data-open-entry>${icon("plus")} Add Entry</button>
      </div>

      <div class="calendar glass">
        <div class="weekdays">${WEEKDAYS.map((d) => `<span>${d}</span>`).join("")}</div>
        <div class="grid">${calendarCells(user)}</div>
      </div>

      <h3 class="section-title">${icon("users")} Employee Reports</h3>
      ${employeeBoxes(getEntries())}
    </section>`;
}

function calendarCells(user) {
  const { year, month } = state.cal;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const entries = getEntries();
  const today = todayISO();

  let cells = "";
  for (let i = 0; i < firstDay; i++) cells += `<div class="day empty"></div>`;

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const dayEntries = entries.filter((e) => e.date === iso);
    const count = dayEntries.length;
    const hours = dayEntries.reduce((s, e) => s + (Number(e.hours) || 0), 0);
    const pills = count
      ? `<div class="pills">
          <span class="pill">${count} task${count > 1 ? "s" : ""}</span>
          <span class="pill hours">${hours}h</span>
        </div>`
      : "";
    cells += `<button class="day ${iso === today ? "today" : ""}" data-day="${iso}">
      <span class="num">${d}</span>${pills}
    </button>`;
  }
  return cells;
}

/* ================= EMPLOYEE BOXES ================= */
function employeeBoxes(entries) {
  const groups = groupByEmployee(entries);
  if (!groups.length) {
    return `<div class="empty-state glass">
      ${icon("calendar")}
      <p>No entries yet. Click "Add Entry" to log your first task.</p>
    </div>`;
  }
  return `<div class="emp-grid">${groups.map(employeeBox).join("")}</div>`;
}

function employeeBox(g) {
  const entries = g.entries
    .map(
      (e) => `
    <div class="entry">
      <div class="entry-top">
        <span class="entry-date">${icon("calendar")} ${prettyDate(e.date)}</span>
        <span class="entry-hours">${e.hours}h</span>
      </div>
      <div class="entry-task">${escapeHtml(e.task)}</div>
      ${e.comment ? `<div class="entry-comment">${escapeHtml(e.comment)}</div>` : ""}
      <div class="entry-actions">
        <button data-edit="${e.id}">${icon("edit")} Edit</button>
        <button class="del" data-delete="${e.id}">${icon("trash")} Delete</button>
      </div>
    </div>`
    )
    .join("");

  return `<div class="emp-box glass">
    <div class="emp-head">
      <div class="avatar">${initials(g.name)}</div>
      <div class="meta">
        <div class="n">${escapeHtml(g.name)}</div>
        <div class="e">${escapeHtml(g.email)}</div>
      </div>
      <div class="total">
        <div class="h">${g.total}h</div>
        <div class="l">total</div>
      </div>
    </div>
    <div class="emp-entries">${entries}</div>
  </div>`;
}

/* ================= ADMIN ================= */
function viewAdmin() {
  const entries = getEntries().slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  const groups = groupByEmployee(entries);

  const rows = entries.length
    ? entries
        .map(
          (e) => `<tr>
            <td>${escapeHtml(e.name)}</td>
            <td>${prettyDate(e.date)}</td>
            <td>${escapeHtml(e.task)}</td>
            <td>${e.hours}h</td>
            <td>${escapeHtml(e.comment || "—")}</td>
          </tr>`
        )
        .join("")
    : `<tr><td colspan="5" style="text-align:center;color:var(--muted)">No entries logged.</td></tr>`;

  return `
    <section class="view">
      <div class="page-head">
        <h2>Admin</h2>
        <p>Full view of every logged entry across the team.</p>
      </div>
      <div class="stats">
        ${statCard("users", "Employees", groups.length, "active")}
        ${statCard("calendar", "Entries", entries.length, "logged")}
        ${statCard("sum", "Total Hours", entries.reduce((s, e) => s + (Number(e.hours) || 0), 0) + "h", "all time")}
        ${statCard("clock", "Avg / Entry", entries.length ? (entries.reduce((s, e) => s + (Number(e.hours) || 0), 0) / entries.length).toFixed(1) + "h" : "0h", "per task")}
      </div>
      <div class="glass table-wrap">
        <table>
          <thead>
            <tr><th>Employee</th><th>Date</th><th>Task</th><th>Hours</th><th>Comment</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>`;
}

/* ================= SETTINGS ================= */
function viewSettings(user) {
  return `
    <section class="view">
      <div class="page-head">
        <h2>Settings</h2>
        <p>Manage your account and application data.</p>
      </div>
      <div class="settings-grid">
        <div class="setting-row glass">
          <div>
            <div class="t">Signed in as</div>
            <div class="d">${escapeHtml(user.name)} · ${escapeHtml(user.email)}</div>
          </div>
          <div class="avatar">${initials(user.name)}</div>
        </div>
        <div class="setting-row glass">
          <div>
            <div class="t">Role</div>
            <div class="d">Your access level within TimeTrack.</div>
          </div>
          <span class="pill">${escapeHtml(user.role || "member")}</span>
        </div>
        <div class="setting-row glass">
          <div>
            <div class="t">Clear all timesheet data</div>
            <div class="d">Permanently removes every logged entry from this browser.</div>
          </div>
          <button class="btn btn-danger" id="clearData">${icon("trash")} Clear data</button>
        </div>
        <div class="setting-row glass">
          <div>
            <div class="t">Sign out</div>
            <div class="d">End your current session.</div>
          </div>
          <button class="btn btn-ghost" id="settingsLogout">${icon("logout")} Sign out</button>
        </div>
      </div>
    </section>`;
}

/* ================= VIEW WIRING ================= */
function wireView(user) {
  // Open entry modal (blank)
  app.querySelectorAll("[data-open-entry]").forEach((b) =>
    b.addEventListener("click", () => openEntryModal(user))
  );
  // Calendar day click
  app.querySelectorAll("[data-day]").forEach((b) =>
    b.addEventListener("click", () => openEntryModal(user, { date: b.dataset.day }))
  );
  // Calendar month nav
  app.querySelectorAll("[data-cal]").forEach((b) =>
    b.addEventListener("click", () => {
      const dir = b.dataset.cal === "next" ? 1 : -1;
      let m = state.cal.month + dir;
      let y = state.cal.year;
      if (m < 0) { m = 11; y--; }
      if (m > 11) { m = 0; y++; }
      state.cal = { year: y, month: m };
      renderView(user);
    })
  );
  // Edit / delete entries
  app.querySelectorAll("[data-edit]").forEach((b) =>
    b.addEventListener("click", () => {
      const entry = getEntry(b.dataset.edit);
      if (entry) openEntryModal(user, entry, true);
    })
  );
  app.querySelectorAll("[data-delete]").forEach((b) =>
    b.addEventListener("click", () => {
      deleteEntry(b.dataset.delete);
      renderView(user);
      toast("Entry deleted");
    })
  );
  // Settings actions
  const clearBtn = document.getElementById("clearData");
  if (clearBtn)
    clearBtn.addEventListener("click", () => {
      localStorage.removeItem("tt_entries");
      renderView(user);
      toast("All data cleared");
    });
  const sLogout = document.getElementById("settingsLogout");
  if (sLogout)
    sLogout.addEventListener("click", () => {
      clearUser();
      state.view = "home";
      render();
      toast("Signed out");
    });
}

/* ================= ENTRY MODAL ================= */
function openEntryModal(user, data = {}, isEdit = false) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal glass" role="dialog" aria-modal="true">
      <div class="modal-head">
        <div>
          <h3>${isEdit ? "Edit entry" : "Log your work"}</h3>
          <div class="sub">${isEdit ? "Update the details below." : "Fill in the details for the day."}</div>
        </div>
        <button class="round-btn" data-close aria-label="Close">${icon("x")}</button>
      </div>
      <form id="entryForm">
        <div class="row2">
          <div class="field">
            <label for="f-date">Date</label>
            <input type="date" id="f-date" value="${data.date || todayISO()}" required />
          </div>
          <div class="field">
            <label for="f-hours">Hours worked</label>
            <input type="number" id="f-hours" min="0" max="24" step="0.5" placeholder="8" value="${data.hours ?? ""}" required />
          </div>
        </div>
        <div class="field">
          <label for="f-task">Task</label>
          <input type="text" id="f-task" placeholder="e.g. Built the login flow" value="${data.task ? escapeHtml(data.task) : ""}" required />
        </div>
        <div class="field">
          <label for="f-comment">Comments</label>
          <textarea id="f-comment" placeholder="Optional notes about the work…">${data.comment ? escapeHtml(data.comment) : ""}</textarea>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${icon("check")} ${isEdit ? "Save changes" : "Save entry"}</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  overlay.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  document.addEventListener("keydown", function esc(e) {
    if (e.key === "Escape") { close(); document.removeEventListener("keydown", esc); }
  });

  overlay.querySelector("#entryForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const payload = {
      date: overlay.querySelector("#f-date").value,
      hours: parseFloat(overlay.querySelector("#f-hours").value) || 0,
      task: overlay.querySelector("#f-task").value.trim(),
      comment: overlay.querySelector("#f-comment").value.trim(),
    };
    if (!payload.task || !payload.date) return;

    if (isEdit) {
      updateEntry(data.id, payload);
      toast("Entry updated");
    } else {
      addEntry({ owner: user.email, name: user.name, ...payload });
      toast("Entry saved");
    }
    close();
    renderView(user);
  });

  setTimeout(() => overlay.querySelector("#f-task").focus(), 50);
}

/* ================= ROOT RENDER ================= */
function render() {
  const user = getUser();
  if (!user) renderLogin();
  else renderShell(user);
}

render();
