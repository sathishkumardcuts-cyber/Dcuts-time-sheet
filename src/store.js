// Local persistence layer for auth + timesheet entries.
const AUTH_KEY = "tt_user";
const ENTRIES_KEY = "tt_entries";

/* ---------- Auth ---------- */
export function getUser() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY)) || null;
  } catch {
    return null;
  }
}

export function setUser(user) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(user));
}

export function clearUser() {
  localStorage.removeItem(AUTH_KEY);
}

/* ---------- Entries ---------- */
export function getEntries() {
  try {
    return JSON.parse(localStorage.getItem(ENTRIES_KEY)) || [];
  } catch {
    return [];
  }
}

function saveEntries(entries) {
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
}

export function addEntry(entry) {
  const entries = getEntries();
  const record = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    ...entry,
  };
  entries.push(record);
  saveEntries(entries);
  return record;
}

export function updateEntry(id, patch) {
  const entries = getEntries();
  const idx = entries.findIndex((e) => e.id === id);
  if (idx !== -1) {
    entries[idx] = { ...entries[idx], ...patch };
    saveEntries(entries);
  }
  return entries[idx];
}

export function deleteEntry(id) {
  saveEntries(getEntries().filter((e) => e.id !== id));
}

export function getEntry(id) {
  return getEntries().find((e) => e.id === id) || null;
}

/* Seed a couple of demo teammates so the employee boxes are populated. */
export function seedDemoData(currentUser) {
  if (localStorage.getItem(ENTRIES_KEY)) return;
  const today = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  const day = (offset) => {
    const d = new Date(today);
    d.setDate(d.getDate() - offset);
    return iso(d);
  };
  const demo = [
    {
      name: "Maya Chen",
      email: "maya.chen@company.com",
      date: day(1),
      task: "Design review",
      hours: 6,
      comment: "Finalized dashboard mockups and shipped to dev.",
    },
    {
      name: "Maya Chen",
      email: "maya.chen@company.com",
      date: day(0),
      task: "Component library",
      hours: 4.5,
      comment: "Built reusable card + modal components.",
    },
    {
      name: "Liam Patel",
      email: "liam.patel@company.com",
      date: day(0),
      task: "API integration",
      hours: 7,
      comment: "Connected the reporting endpoints and added caching.",
    },
  ];
  const seeded = demo.map((e) => ({
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    owner: e.email,
    ...e,
  }));
  saveEntries(seeded);
}
