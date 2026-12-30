"use strict";

const byId = (id) => document.getElementById(id);
const send = (type) => browser.runtime.sendMessage({ type });

const TEXTS = ["allowChannels", "trustedChannels", "blockChannels", "blockTitle", "blockLines", "nudges", "adultNudges"];
const NUMBERS = ["budgetMinutes", "pauseMinutes"];

let hideSaved = 0;

function say(text) {
  byId("saved").textContent = text;
  clearTimeout(hideSaved);
  hideSaved = setTimeout(() => { byId("saved").textContent = ""; }, 4000);
}

async function save(values) {
  await browser.storage.local.set(values);
  say("Saved");
}

// Everything saves itself. Text is saved shortly after the last key press, and when leaving the field.
function autosave(field, read) {
  let timer = 0;
  let last = field.value;
  const store = () => {
    clearTimeout(timer);
    if (field.value === last || !field.checkValidity()) return;
    last = field.value;
    save({ [field.id]: read(field.value) });
  };
  field.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(store, 600);
  });
  field.addEventListener("change", () => {
    if (!field.checkValidity()) {
      field.value = last;
      say(`Not saved. Write a whole number from ${field.min} to ${field.max}.`);
    }
    store();
  });
}

send("settings").then((settings) => {
  for (const id of [...TEXTS, ...NUMBERS]) {
    byId(id).value = settings[id];
    autosave(byId(id), NUMBERS.includes(id) ? Number : String);
  }
  byId("showTime").checked = settings.showTime === "on";
  byId("force").checked = settings.mode === "model";
  document.querySelector(`[name="who"][value="${settings.mode === "ask" ? "me" : "computer"}"]`).checked = true;
  setTheme(settings.theme === "asphalt" ? "asphalt" : "flat");
  settings.sites.forEach(addSiteRow);
  showSetup();
  setInterval(showSetup, 2000);
});

byId("showTime").addEventListener("change", () => save({ showTime: byId("showTime").checked ? "on" : "off" }));

function setTheme(theme) {
  document.documentElement.dataset.dtTheme = theme;
  document.querySelector(`[name="theme"][value="${theme}"]`).checked = true;
}
document.querySelectorAll('[name="theme"]').forEach((radio) => radio.addEventListener("change", () => {
  setTheme(radio.value);
  save({ theme: radio.value });
}));

// Who sorts. Stored as mode: ask (me) | auto (the AI, unless it is slow) | model (always the AI).
async function saveMode() {
  const computer = document.querySelector('[name="who"]:checked').value === "computer";
  await save({ mode: !computer ? "ask" : byId("force").checked ? "model" : "auto" });
  showSetup();
}
document.querySelectorAll('[name="who"]').forEach((radio) => radio.addEventListener("change", saveMode));
byId("force").addEventListener("change", saveMode);

function make(tag, text, props = {}) {
  return Object.assign(document.createElement(tag), { textContent: text }, props);
}

const gigabytes = (bytes) => (bytes / 1e9).toFixed(1);
const UNTIL_THEN = "Until then, you are asked about each video.";

// What the panel under "My computer" shows for each state from background.js.
const SETUP = {
  noOllama: () => [
    make("p", `Not ready yet. ${UNTIL_THEN}`),
    make("p", "The helper runs in a free program called Ollama. No account needed."),
    steps(["Get Ollama from its website and install it.", "Start Ollama, if it does not start by itself.", "Come back here. This page notices it by itself."]),
    make("button", "Open ollama.com", { className: "main", onclick: () => browser.tabs.create({ url: "https://ollama.com/download" }) })
  ],
  noModel: ({ model, isDefault }) => [
    make("p", `Ollama is running. One step left: download the helper itself. It is free. ${UNTIL_THEN}`),
    make("button", `Download the helper${isDefault ? " (3.3 GB)" : ` (${model})`}`, { className: "main", onclick: () => send("pullModel").then(showSetup) })
  ],
  pulling: ({ pull }) => [
    make("p", "Downloading the helper. You can close this page, but keep the browser open."),
    make("progress", "", pull.total ? { max: pull.total, value: pull.done } : {}),
    make("p", pull.total ? `${gigabytes(pull.done)} of ${gigabytes(pull.total)} GB` : "Starting...")
  ],
  pullFailed: ({ pull }) => [
    make("p", `The download stopped: ${pull.error}`),
    make("button", "Try again", { className: "main", onclick: () => send("pullModel").then(showSetup) })
  ],
  testing: () => [make("p", "Testing how fast the helper is on this computer. The first time can take a few minutes.")],
  failed: () => [
    make("p", "Ollama is running, but the helper did not answer. You are asked about each video instead."),
    make("button", "Try again", { className: "main", onclick: startTest })
  ],
  slow: ({ seconds, mode }) => [
    make("p", `The helper works, but needs ${seconds.toFixed(0)} seconds per video on this computer. ` +
      (mode === "ask" ? "That is a long wait, so you are asked about each video instead." : "You have chosen to use it anyway."))
  ],
  ready: ({ seconds }) => [
    make("p", `✓ Ready. The helper needs ${seconds < 1 ? "less than a second" : `about ${Math.round(seconds)} s`} per video.`)
  ]
};

function steps(texts) {
  const list = document.createElement("ol");
  list.append(...texts.map((text) => make("li", text)));
  return list;
}

function startTest() {
  send("speedTest").then(showSetup);
  showSetup();
}
byId("speedTest").addEventListener("click", startTest);

let drawn = "";

async function showSetup() {
  const computer = document.querySelector('[name="who"]:checked').value === "computer";
  byId("setup").hidden = !computer;
  byId("aiDetails").hidden = !computer;
  if (!computer) return; // leave Ollama alone until the user has chosen the helper
  if (!drawn) byId("setup").textContent = "Checking whether the helper is ready...";
  const setup = await send("setup");
  byId("speedTest").disabled = setup.state === "testing" || setup.installed === null;
  byId("speed").textContent = setup.error ? `Last answer from Ollama: ${setup.error}` : "";
  // Only redraw when something changed, or keyboard focus and screen readers are disturbed.
  const now = JSON.stringify(setup);
  if (now === drawn) return;
  drawn = now;
  byId("setup").setAttribute("aria-live", setup.state === "pulling" ? "off" : "polite");
  byId("setup").replaceChildren(...SETUP[setup.state](setup));

  // Only models that exist can be chosen, so a name cannot be mistyped.
  const names = [...new Set([setup.model, ...(setup.installed || [])])];
  byId("model").replaceChildren(...names.map((name) =>
    new Option(setup.installed?.includes(name) === false ? `${name} (not on this computer)` : name, name, false, name === setup.model)));
  byId("model").disabled = !setup.installed;
}

byId("model").addEventListener("change", async () => {
  await save({ model: byId("model").value });
  showSetup();
});

// Deleting takes two clicks, since it cannot be undone.
function confirmed(id, action) {
  const button = byId(id);
  const text = button.textContent;
  let timer = 0;
  const reset = () => {
    clearTimeout(timer);
    timer = 0;
    button.textContent = text;
  };
  button.addEventListener("click", async () => {
    if (!timer) {
      button.textContent = "Click again to confirm";
      timer = setTimeout(reset, 5000);
      return;
    }
    reset();
    say(await action());
  });
}

byId("clear").addEventListener("click", async () => {
  const all = await browser.storage.local.get(null);
  await browser.storage.local.remove(Object.keys(all).filter((key) => key.startsWith("v:")));
  say("Done. Videos are sorted again when you open them.");
});

confirmed("clearLabels", async () => {
  await browser.storage.local.remove("labels");
  return "Your choices are forgotten.";
});

confirmed("clearReasons", async () => {
  await browser.storage.local.remove("reasons");
  await showReasons();
  return "Reasons deleted.";
});

const originOf = (host) => `*://*.${host}/*`;

// The site list saves itself, row by row. The button is needed because the browser
// only lets us ask for access right after a click.
function addSiteRow({ host = "", mode = "limit", adult = false } = {}) {
  const row = document.createElement("div");
  row.className = "site";
  const handle = document.createElement("button");
  handle.className = "handle";
  handle.textContent = "⠿";
  handle.title = "Drag to move";
  handle.setAttribute("aria-label", `Move ${host || "new site"}. Use the up and down arrow keys.`);
  makeMovable(row, handle);
  const name = document.createElement("input");
  name.value = host;
  name.placeholder = "example.com";
  name.setAttribute("aria-label", "Site address");
  name.readOnly = !!host;
  const select = document.createElement("select");
  for (const [value, text] of [["off", "Off"], ["limit", "Breaks"], ["block", "Closed"]]) {
    select.append(new Option(text, value, false, value === mode));
  }
  select.setAttribute("aria-label", "What to do on this site");
  const button = document.createElement("button");
  const status = document.createElement("span");
  const remove = document.createElement("button");
  remove.textContent = "Remove";
  row.append(handle, name, select, status, button, remove);
  byId(adult ? "adultSites" : "sites").append(row);

  const refresh = async () => {
    const off = select.value === "off";
    const allowed = !!host && await browser.permissions.contains({ origins: [originOf(host)] });
    button.textContent = host ? "Allow" : "Add";
    button.hidden = !!host && (off || allowed);
    status.textContent = host && !off && allowed ? "Active" : "";
  };
  const store = () => saveSite({ host, mode: select.value, adult });
  button.addEventListener("click", async () => {
    const wanted = host || cleanHost(name.value.trim());
    if (!wanted) {
      status.textContent = "Write an address, such as example.com. YouTube is already covered.";
      return;
    }
    // Nothing may be awaited before this, or the browser refuses to ask.
    const asked = select.value === "off" ? null : browser.permissions.request({ origins: [originOf(wanted)] });
    host = wanted;
    name.value = host;
    name.readOnly = true;
    handle.setAttribute("aria-label", `Move ${host}. Use the up and down arrow keys.`);
    await store();
    await saveOrder();
    await asked?.catch(() => {});
    refresh();
  });
  select.addEventListener("change", async () => {
    if (!host) return;
    await store();
    refresh();
  });
  remove.addEventListener("click", async () => {
    row.remove();
    if (host) await saveSite({ host, removed: true });
  });
  refresh();
}

// Moves the neighbours past the dragged row, never the row itself: moving it would end the drag.
function makeMovable(row, handle) {
  let dragging = false;
  let moved = false;
  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    dragging = true;
    moved = false;
    handle.setPointerCapture(event.pointerId);
    row.classList.add("dragging");
  });
  handle.addEventListener("pointermove", ({ clientY }) => {
    if (!dragging) return;
    const middle = (other) => other.getBoundingClientRect().top + other.offsetHeight / 2;
    while (row.previousElementSibling && clientY < middle(row.previousElementSibling)) {
      row.after(row.previousElementSibling);
      moved = true;
    }
    while (row.nextElementSibling && clientY > middle(row.nextElementSibling)) {
      row.before(row.nextElementSibling);
      moved = true;
    }
  });
  handle.addEventListener("lostpointercapture", () => {
    dragging = false;
    row.classList.remove("dragging");
    if (moved) saveOrder();
  });
  handle.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const up = event.key === "ArrowUp";
    const other = up ? row.previousElementSibling : row.nextElementSibling;
    if (!other) return;
    if (up) row.after(other);
    else row.before(other);
    saveOrder();
  });
}

async function saveOrder() {
  const { sites } = await browser.runtime.sendMessage({ type: "settings" });
  const order = [...document.querySelectorAll(".site input")].map((input) => input.value);
  sites.sort((a, b) => order.indexOf(a.host) - order.indexOf(b.host));
  await save({ sites });
}

async function saveSite(site) {
  const { sites } = await browser.runtime.sendMessage({ type: "settings" });
  const at = sites.findIndex((entry) => entry.host === site.host);
  if (site.removed) sites.splice(at, at < 0 ? 0 : 1);
  else if (at < 0) sites.push(site);
  else sites[at] = site;
  await browser.storage.local.set({ sites });
}

// Accepts "example.com" and full addresses. YouTube has its own rules.
function cleanHost(text) {
  try {
    const host = new URL(text.includes("://") ? text : `https://${text}`).hostname.replace(/^www\./, "");
    return host.includes(".") && !/(^|\.)youtube\.com$/.test(host) ? host : "";
  } catch {
    return "";
  }
}

byId("approveAll").addEventListener("click", async () => {
  // Read from the page: nothing may be awaited before the request.
  const origins = [...document.querySelectorAll(".site")]
    .filter((row) => row.querySelector("input").readOnly && row.querySelector("select").value !== "off")
    .map((row) => originOf(row.querySelector("input").value));
  if (origins.length && await browser.permissions.request({ origins }).catch(() => false)) location.reload();
});

byId("addSite").addEventListener("click", () => addSiteRow());
byId("addAdultSite").addEventListener("click", () => addSiteRow({ adult: true }));

browser.extension.isAllowedIncognitoAccess().then((allowed) => { byId("private").hidden = allowed; });

async function getReasons() {
  return (await browser.storage.local.get("reasons")).reasons || [];
}

async function showReasons() {
  const items = (await getReasons()).reverse().map((entry) => {
    const outcome = { watched: "Watched", home: "Went home", no: "Not useful" }[entry.outcome];
    return make("li", `${new Date(entry.time).toLocaleString()} | ${outcome} | ` +
      `${entry.title || entry.id} (${entry.channel || "unknown channel"})` +
      (entry.reason ? `: ${entry.reason}` : ""));
  });
  byId("reasons").replaceChildren(...(items.length ? items : [make("li", "Nothing yet.")]));
}
showReasons();

byId("exportReasons").addEventListener("click", async () => {
  download("rumble-strip-reasons.json", await getReasons());
});

// Backup. Remembered answers and the speed test belong to this computer and are left out.
const BACKUP_KEYS = [...TEXTS, ...NUMBERS, "model", "mode", "theme", "showTime", "sites", "labels", "reasons", "stats", "siteStats", "usage"];
const LIST_KEYS = ["sites", "labels", "reasons"];
// Copies saved before the rename from Defang Tube still load.
const BACKUP_APPS = ["rumble-strip", "defang-tube"];

function download(name, data) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

byId("export").addEventListener("click", async () => {
  download("rumble-strip-backup.json", { app: "rumble-strip", data: await browser.storage.local.get(BACKUP_KEYS) });
});

byId("import").addEventListener("click", () => byId("importFile").click());
byId("importFile").addEventListener("change", async () => {
  const [file] = byId("importFile").files;
  byId("importFile").value = "";
  if (!file) return;
  try {
    const { app, data } = JSON.parse(await file.text());
    if (!BACKUP_APPS.includes(app) || typeof data !== "object" || !data) throw new Error("not a Rumble Strip backup");
    const values = Object.fromEntries(BACKUP_KEYS.filter((key) => key in data).map((key) => [key, data[key]]));
    for (const key of LIST_KEYS) {
      if (key in values && !Array.isArray(values[key])) throw new Error(`"${key}" is damaged`);
    }
    if (values.sites?.some((site) => cleanHost(String(site.host)) !== site.host)) throw new Error("the site list is damaged");
    await browser.storage.local.set(values);
    location.reload();
  } catch (error) {
    say(`Could not load the copy: ${error.message}.`);
  }
});
