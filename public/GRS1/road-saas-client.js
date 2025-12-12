// road-saas-client.js
// Μικρός client για το backend του Road SaaS

(function () {
  const API_BASE = "";

  let token = null;

  function loadTokenFromStorage() {
    try {
      const stored = localStorage.getItem("roads_saas_token");
      if (stored) token = stored;
    } catch (e) {
      console.warn("Cannot access localStorage:", e);
    }
  }

  function saveTokenToStorage(t) {
    try {
      localStorage.setItem("roads_saas_token", t);
    } catch (e) {
      console.warn("Cannot save token:", e);
    }
  }

  function getToken() {
    return token;
  }

  function setToken(t) {
    token = t;
    if (t) saveTokenToStorage(t);
  }

  function requireToken() {
    if (!token) throw new Error("No token. Login first.");
  }

  // ------------------- AUTH -------------------

  async function login(email, password) {
    const resp = await fetch(API_BASE + "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || "Login failed");
    }

    if (data.token) setToken(data.token);
    return data;
  }

  // ------------------- PROJECTS -------------------

  async function fetchProjects() {
    requireToken();

    const resp = await fetch(API_BASE + "/api/projects", {
      headers: { Authorization: "Bearer " + token },
    });

    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || "Failed to fetch projects");
    }
    return data;
  }

  // ------------------- USAGE -------------------

  // Στέλνει usage στο backend (POST /api/usage)
  // Μεταφράζει kilometers -> distanceKm ώστε να ταιριάζει με το API
  async function logUsage({ projectId, date, kilometers, durationMin, notes }) {
    requireToken();

    const payload = {
      projectId,
      date: date || new Date().toISOString(),
      distanceKm: Number(kilometers ?? 0),
      durationMin: Number(durationMin ?? 0),
      notes: notes || null,
    };

    const resp = await fetch(API_BASE + "/api/usage", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(payload),
    });

    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || "Usage logging failed");
    }
    return data;
  }

  // Παίρνει usage logs (GET /api/usage)
  async function getUsage({ projectId, from, to } = {}) {
    requireToken();

    const qs = new URLSearchParams();
    if (projectId != null) qs.set("projectId", String(projectId));
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);

    const url = API_BASE + "/api/usage" + (qs.toString() ? "?" + qs.toString() : "");

    const resp = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: "Bearer " + token,
      },
    });

    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || "Failed to fetch usage");
    }
    return data;
  }

  // Φόρτωσε token αν υπάρχει
  loadTokenFromStorage();

  // Global αντικείμενο
  window.RoadSaaS = {
    login,
    fetchProjects,
    logUsage,
    getUsage,
    getToken,
    setToken,
  };
})();
