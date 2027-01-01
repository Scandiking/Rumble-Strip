"use strict";

const byId = (id) => document.getElementById(id);

// Only Office moves, and not if the computer is set to less movement.
const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const MOVE = { duration: 150, easing: "ease-out" };
const moves = () => root.dataset.dtTheme === "office" && !still.matches;

// Tabs. Each has its own address, such as options.html#look, so links and the Back button work.
// An address can also be something inside a tab, such as #privacy.
const tabs = [...document.querySelectorAll('[role="tab"]')];
function showTab() {
  const name = location.hash.slice(1);
  const target = name ? byId(name) : null;
  const panel = byId(`panel-${name}`) || target?.closest('[role="tabpanel"]') || byId("panel-videos");
  const before = tabs.find((tab) => tab.getAttribute("aria-selected") === "true");
  const from = before?.getBoundingClientRect();
  for (const tab of tabs) {
    const chosen = tab.getAttribute("aria-controls") === panel.id;
    tab.setAttribute("aria-selected", String(chosen));
    tab.tabIndex = chosen ? 0 : -1;
    byId(tab.getAttribute("aria-controls")).hidden = !chosen;
  }
  const after = tabs.find((tab) => tab.getAttribute("aria-selected") === "true");
  if (before && after !== before && moves()) {
    // The line under the name slides over from the last one
    const to = after.getBoundingClientRect();
    after.animate([{ translate: `${from.left - to.left}px ${from.bottom - to.bottom}px`, width: `${from.width}px` }, { translate: "0 0", width: `${to.width}px` }],
      { duration: 250, easing: "cubic-bezier(.3, 0, .1, 1)", pseudoElement: "::after" });
  }
  if (!target) return;
  if (target.matches("details")) target.open = true;
  target.scrollIntoView();
}
addEventListener("hashchange", showTab);
document.querySelector('[role="tablist"]').addEventListener("keydown", (event) => {
  const now = tabs.indexOf(event.target);
  const next = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: tabs.length - 1, " ": now }[event.key];
  if (now < 0 || next === undefined || event.ctrlKey || event.altKey || event.metaKey) return;
  event.preventDefault();
  const tab = tabs[(next + tabs.length) % tabs.length];
  history.replaceState(null, "", tab.hash); // moving along the row does not fill up the Back button
  showTab();
  tab.focus();
});
showTab();

const send = (type) => browser.runtime.sendMessage({ type });

const TEXTS = ["allowChannels", "trustedChannels", "blockChannels", "blockTitle", "blockLines", "feedLines", "nudges", "adultNudges"];
const NUMBERS = ["budgetMinutes", "pauseMinutes"];
const SWITCHES = ["showTime", "showTags", "showChannel", "showStill", "saveTags"];

// The message in the corner. In Office it flies in, a ring shows how long it stays, and it waits
// while the pointer is on it.
const MESSAGE_TIME = 4000;
let hideSaved = 0;
let ring = null;
let fading = null;

function say(text) {
  const box = byId("saved");
  const isNew = box.hidden || fading;
  clearTimeout(hideSaved);
  ring?.cancel();
  fading?.cancel();
  ring = fading = null;
  byId("savedText").textContent = text;
  box.hidden = false;
  if (!moves()) {
    hideSaved = setTimeout(closeMessage, MESSAGE_TIME);
    return;
  }
  if (isNew) box.animate([{ translate: "calc(100% + 24px) 0" }, { translate: "0 0" }], { duration: 300, easing: "cubic-bezier(.1, .9, .2, 1)" });
  ring = byId("ring").animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 100 }], { duration: MESSAGE_TIME, fill: "forwards" });
  ring.onfinish = closeMessage;
  if (box.matches(":hover")) ring.pause();
}

function closeMessage() {
  const box = byId("saved");
  const done = () => {
    fading = null;
    box.hidden = true;
    byId("savedText").textContent = "";
  };
  ring?.pause();
  if (!moves()) return done();
  fading ??= box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" });
  fading.onfinish = () => {
    const last = fading;
    done();
    last.cancel();
  };
}

byId("saved").addEventListener("pointerenter", () => { if (!fading) ring?.pause(); });
byId("saved").addEventListener("pointerleave", () => { if (!fading && ring?.playState === "paused") ring.play(); });
byId("closeSaved").addEventListener("click", closeMessage);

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
  for (const id of SWITCHES) byId(id).checked = settings[id] === "on";
  byId("statsMonths").value = settings.statsMonths;
  byId("force").checked = settings.mode === "model";
  document.querySelector(`[name="who"][value="${settings.mode === "ask" ? "me" : "computer"}"]`).checked = true;
  setTheme(["flat", "asphalt"].includes(settings.theme) ? settings.theme : "office");
  setIcon(["yellow", "blue"].includes(settings.icon) ? settings.icon : "look");
  showKinds(settings.sorting);
  settings.sites.forEach(addSiteRow);
  showSetup();
  setInterval(showSetup, 2000);
});

// Sites without their own number show this one.
byId("pauseMinutes").addEventListener("change", () => {
  document.querySelectorAll(".site input[type=number]").forEach((field) => { field.placeholder = byId("pauseMinutes").value; });
});

// A shorter time deletes days, so it is only saved after a yes. Leaving the page is a no.
byId("statsMonths").addEventListener("change", async () => {
  const months = Number(byId("statsMonths").value);
  const { stats = {}, personal = {} } = await browser.storage.local.get(["stats", "personal"]);
  const oldest = oldestDay(new Date().toLocaleDateString("sv-SE"), months);
  const old = new Set([...Object.keys(stats), ...Object.keys(personal)].filter((day) => day < oldest));
  const box = byId("olderDays");
  box.hidden = !old.size;
  if (!old.size) return save({ statsMonths: months });
  const since = new Date(`${oldest}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  box.replaceChildren(
    make("p", `This deletes the statistics for ${old.size} day${old.size === 1 ? "" : "s"} before ${since}. It cannot be undone.`),
    make("button", "Delete them", { onclick: async () => {
      box.hidden = true;
      await save({ statsMonths: months });
      byId("statsMonths").focus();
    } }), " ",
    make("button", "Keep them", { onclick: async () => {
      box.hidden = true;
      byId("statsMonths").value = (await send("settings")).statsMonths;
      byId("statsMonths").focus();
    } })
  );
});

for (const id of SWITCHES) {
  byId(id).addEventListener("change", () => save({ [id]: byId(id).checked ? "on" : "off" }));
}

function setTheme(theme) {
  document.documentElement.dataset.dtTheme = theme;
  document.querySelector(`[name="theme"][value="${theme}"]`).checked = true;
}
document.querySelectorAll('[name="theme"]').forEach((radio) => radio.addEventListener("change", () => {
  setTheme(radio.value);
  save({ theme: radio.value });
}));

// The logo on this page shows the choice. background.js changes the one in the toolbar.
function setIcon(icon) {
  root.dataset.dtIcon = icon;
  byId("icon").value = icon;
}
byId("icon").addEventListener("change", () => {
  setIcon(byId("icon").value);
  save({ icon: byId("icon").value });
});

// Who sorts. Stored as mode: ask (me) | auto (the AI, unless it is slow) | model (always the AI).
// The helper runs outside the browser, so Firefox asks first. Same list as in background.js.
const HELPER_DATA = { data_collection: ["websiteContent", "browsingActivity"] };

async function saveMode() {
  const computer = document.querySelector('[name="who"]:checked').value === "computer";
  // Firefox only asks right after a click, so nothing can be awaited before this.
  if (computer && !await browser.permissions.request(HELPER_DATA).catch(() => false)) {
    document.querySelector('[name="who"][value="me"]').checked = true;
    await save({ mode: "ask" });
    showSetup();
    say("The helper is off, since it may not see the videos.");
    return;
  }
  await save({ mode: !computer ? "ask" : byId("force").checked ? "model" : "auto", ...(computer ? { helperAsked: true } : {}) });
  showSetup();
}
document.querySelectorAll('[name="who"]').forEach((radio) => radio.addEventListener("change", saveMode));
byId("force").addEventListener("change", saveMode);

// The kinds the helper knows, in the order they are shown. What they count as from the start is in classifier.js.
const KINDS = {
  howto: "How-to: repair, cooking, cleaning, programming", course: "Lectures and lessons", documentary: "Documentaries",
  popular_science: "Popular science", news: "News", serious_talk: "Podcasts and talks about a real subject",
  productivity: "Planning and productivity", self_help: "Self-help and dating advice", style: "Clothes and style",
  music: "Music", entertainment: "Comedy, films and vlogs", sport: "Sport", gaming: "Gaming",
  talk_show: "Talk shows and celebrity interviews", gossip: "Celebrity gossip and YouTuber drama", feud: "Feuds and shouting matches",
  conspiracy: "Conspiracy theories and UFOs", challenge: "Challenges and stunts", reaction: "Reaction videos", brainrot: "Memes, pranks and fails"
};
const SORTINGS = { ALLOW: "Useful", MIDDLE: "In between", BLOCK: "Filler" };

function showKinds(sorting) {
  byId("kindList").replaceChildren(...Object.entries(KINDS).map(([kind, text]) => {
    const row = make("label", "", { className: "kind" });
    const select = document.createElement("select");
    select.dataset.kind = kind;
    for (const [verdict, name] of Object.entries(SORTINGS)) {
      // Music in between only asks for a slide, and does not use the limit.
      select.append(new Option(kind === "music" && verdict === "MIDDLE" ? "Just a slide" : name, verdict));
    }
    select.value = applySorting({ category: kind, verdict: CATEGORIES[kind] }, sorting).verdict;
    select.addEventListener("change", saveKinds);
    row.append(make("span", text), select);
    return row;
  }));
}

// Only what differs is saved, so the rest follows along if the standard changes.
const saveKinds = () => save({ sorting: Object.fromEntries([...document.querySelectorAll("#kindList select")]
  .filter((select) => select.value !== CATEGORIES[select.dataset.kind]).map((select) => [select.dataset.kind, select.value])) });

confirmed("resetKinds", "Undo all your changes here?", async () => {
  showKinds({});
  await saveKinds();
}, "Every kind goes back to how it was from the start.");

function make(tag, text, props = {}) {
  return Object.assign(document.createElement(tag), { textContent: text }, props);
}

const gigabytes = (bytes) => (bytes / 1e9).toFixed(1);
const UNTIL_THEN = "Until then, you are asked about each video.";

// Ollama's own links to its latest installer. Linux only has a command, so it gets the website.
const INSTALLERS = {
  win: {
    url: "https://ollama.com/download/OllamaSetup.exe", size: "about 2.1 GB",
    open: "Open OllamaSetup.exe from your downloads and click Install."
  },
  mac: {
    url: "https://ollama.com/download/Ollama.dmg", size: "about 250 MB",
    open: "Open Ollama.dmg from your downloads, drag Ollama to Applications and start it."
  }
};

// What the panel under "A helper on my computer" shows for each state from background.js.
const SETUP = {
  notAllowed: () => [
    make("p", "The helper needs your permission. It reads the title, channel, category, tags and the start of the description of videos you open. It runs on this computer, but outside the browser, so your browser asks you first. It says “collect”, but nothing is sent to us or anyone else."),
    make("p", UNTIL_THEN),
    make("button", "Give permission", { className: "main", onclick: saveMode })
  ],
  noOllama: ({ os }) => {
    const installer = INSTALLERS[os];
    return [
      make("p", `Not ready yet. ${UNTIL_THEN}`),
      make("p", "The helper runs in a free program called Ollama. You install it like any other program:"),
      steps([
        installer ? `Click the button below. The file is ${installer.size}.` : "Get Ollama from its website and install it.",
        installer ? installer.open : "Start Ollama, if it does not start by itself.",
        "Come back here. This page notices it by itself."
      ]),
      installer
        ? make("a", "Download the Ollama installer", { className: "button main", href: installer.url })
        : make("a", "Open ollama.com", { className: "button main", href: "https://ollama.com/download", target: "_blank" }),
      make("p", (os === "win" ? "Ollama's website may tell you to paste a command into PowerShell. You can skip that: this is their ordinary installer. " : "") +
        "You do not need an Ollama account. If it asks you to sign in, just close that window.", { className: "quiet" })
    ];
  },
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
  byId("kinds").hidden = !computer;
  if (!computer) return; // leave Ollama alone until the user has chosen the helper
  if (!drawn) byId("setup").textContent = "Checking whether the helper is ready...";
  const setup = { ...await send("setup"), os: (await browser.runtime.getPlatformInfo()).os };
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

// Deleting takes two clicks, since it cannot be undone. The first one changes the button into a
// question. A double-click or a key held down is not an answer: there must be a pause first.
const ANSWER_PAUSE = 500;
function confirmed(id, question, action, warning = "This cannot be undone.") {
  const button = byId(id);
  const text = button.textContent;
  let timer = 0;
  let lastClick = 0;
  const reset = () => {
    clearTimeout(timer);
    timer = 0;
    button.textContent = text;
  };
  button.addEventListener("click", async () => {
    const quick = performance.now() - lastClick < ANSWER_PAUSE;
    lastClick = performance.now();
    if (timer && quick) return;
    if (!timer) {
      button.textContent = `${question} Click again`;
      say(warning);
      timer = setTimeout(reset, 5000);
      return;
    }
    reset();
    const done = await action();
    if (done) say(done);
  });
}

byId("clear").addEventListener("click", async () => {
  const all = await browser.storage.local.get(null);
  await browser.storage.local.remove(Object.keys(all).filter((key) => key.startsWith("v:")));
  say("Done. Videos are sorted again when you open them.");
});

confirmed("clearLabels", "Forget all your choices?", async () => {
  await browser.storage.local.remove("labels");
  return "Your choices are forgotten.";
});

confirmed("clearStats", "Delete all statistics?", async () => {
  await send("clearStats");
  return "Statistics deleted.";
});

confirmed("clearTags", "Delete all channels and tags?", async () => {
  await send("clearTags");
  return "Channels and tags deleted.";
});

confirmed("clearReasons", "Delete all reasons?", async () => {
  await browser.storage.local.remove("reasons");
  await showReasons();
  return "Reasons deleted.";
});

const originOf = (host) => `*://*.${host}/*`;

// The site list saves itself, row by row. The switch is on when the site has a mode and the
// browser has given access. kind remembers the choice in the list while the site is off.
function addSiteRow({ host = "", mode = "limit", kind = mode === "off" ? "limit" : mode, minutes, adult = false } = {}) {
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
  for (const [value, text] of [["limit", "Breaks"], ...(adult ? [] : [["video", "After each video"]]), ["block", "Closed"]]) select.append(new Option(text, value, false, value === kind));
  select.setAttribute("aria-label", `What to do on ${host || "this site"}`);
  // Adult sites share one timer, so only the others can have their own minutes.
  const every = make("input", "", { type: "number", min: 1, max: 1440, value: minutes || "", placeholder: byId("pauseMinutes").value });
  every.title = "Minutes between breaks. Empty: the same as the other sites.";
  every.setAttribute("aria-label", `Minutes between breaks on ${host || "this site"}. Empty: the same as the other sites.`);
  const showMinutes = () => { every.style.visibility = !adult && select.value === "limit" ? "" : "hidden"; };
  showMinutes();
  const toggle = make("button", "", { className: "switch" });
  toggle.setAttribute("role", "switch");
  const add = make("button", "Add");
  const status = make("span", "");
  status.setAttribute("role", "status");
  const remove = make("button", "Remove");
  row.append(handle, name, select, every, host ? toggle : add, remove, status);
  byId(adult ? "adultSites" : "sites").append(row);

  let on = false;
  const refresh = async () => {
    on = !!host && mode !== "off" && await browser.permissions.contains({ origins: [originOf(host)] });
    toggle.setAttribute("aria-checked", String(on));
    toggle.setAttribute("aria-label", `Rumble Strip on ${host}`);
  };
  const store = () => saveSite({ host, mode, kind: select.value, adult, ...(minutes ? { minutes } : {}) });
  // Nothing may be awaited before the request, or the browser refuses to ask.
  const turnOn = async () => {
    const asked = browser.permissions.request({ origins: [originOf(host)] });
    mode = select.value;
    await store();
    const allowed = await asked.catch(() => false);
    status.textContent = allowed ? "" : "Still off: the browser did not get a yes. Try again to be asked once more.";
    await refresh();
  };
  toggle.addEventListener("click", async () => {
    if (!on) return turnOn();
    mode = "off";
    await store();
    refresh();
  });
  add.addEventListener("click", async () => {
    host = cleanHost(name.value.trim());
    if (!host) {
      status.textContent = "Write an address, such as example.com. YouTube is already covered.";
      return;
    }
    name.value = host;
    name.readOnly = true;
    handle.setAttribute("aria-label", `Move ${host}. Use the up and down arrow keys.`);
    select.setAttribute("aria-label", `What to do on ${host}`);
    every.setAttribute("aria-label", `Minutes between breaks on ${host}. Empty: the same as the other sites.`);
    add.replaceWith(toggle);
    await turnOn();
    await saveOrder();
    toggle.focus();
  });
  every.addEventListener("change", () => {
    if (!every.checkValidity()) {
      every.value = minutes || "";
      say("Not saved. Write a whole number from 1 to 1440, or leave it empty.");
      return;
    }
    minutes = Number(every.value) || undefined;
    if (host) store().then(() => say("Saved"));
  });
  select.addEventListener("change", () => {
    showMinutes();
    if (mode !== "off") mode = select.value;
    if (host) store();
  });
  remove.addEventListener("click", async () => {
    row.remove();
    if (host) await saveSite({ host, removed: true });
  });
  refresh();
}

// offsetTop is where a row belongs, also while it is on its way there.
function glide(row, change) {
  const before = row.offsetTop;
  change();
  if (moves() && row.offsetTop !== before) row.animate([{ translate: `0 ${before - row.offsetTop}px` }, { translate: "0 0" }], MOVE);
}

// Moves the neighbours past the dragged row, never the row itself: moving it would end the drag.
function makeMovable(row, handle) {
  let dragging = false;
  let moved = false;
  let grip = 0; // how far down on the row the pointer holds it
  const topOf = (other) => other.parentElement.getBoundingClientRect().top + other.offsetTop - other.parentElement.offsetTop;
  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    dragging = true;
    moved = false;
    grip = event.clientY - topOf(row);
    handle.setPointerCapture(event.pointerId);
    row.classList.add("dragging");
  });
  handle.addEventListener("pointermove", ({ clientY }) => {
    if (!dragging) return;
    const middle = (other) => topOf(other) + other.offsetHeight / 2;
    while (row.previousElementSibling && clientY < middle(row.previousElementSibling)) {
      const other = row.previousElementSibling;
      glide(other, () => row.after(other));
      moved = true;
    }
    while (row.nextElementSibling && clientY > middle(row.nextElementSibling)) {
      const other = row.nextElementSibling;
      glide(other, () => row.before(other));
      moved = true;
    }
    if (!moves()) return;
    // It stays inside the list
    const list = row.parentElement;
    const lowest = topOf(list.lastElementChild) + list.lastElementChild.offsetHeight - row.offsetHeight;
    row.style.translate = `0 ${Math.min(lowest, Math.max(topOf(list.firstElementChild), clientY - grip)) - topOf(row)}px`;
  });
  handle.addEventListener("lostpointercapture", () => {
    dragging = false;
    row.classList.remove("dragging");
    if (row.style.translate) row.animate([{ translate: row.style.translate }, { translate: "0 0" }], MOVE);
    row.style.translate = "";
    if (moved) saveOrder();
  });
  handle.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const up = event.key === "ArrowUp";
    const other = up ? row.previousElementSibling : row.nextElementSibling;
    if (!other) return;
    glide(row, () => glide(other, () => { if (up) row.after(other); else row.before(other); }));
    saveOrder();
  });
}

async function saveOrder() {
  const { sites } = await browser.runtime.sendMessage({ type: "settings" });
  const order = [...document.querySelectorAll(".site input:not([type])")].map((input) => input.value);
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
  const origins = [...document.querySelectorAll(".site input:not([type]):read-only")].map((input) => originOf(input.value));
  if (!origins.length || !await browser.permissions.request({ origins }).catch(() => false)) return;
  const { sites } = await send("settings");
  await browser.storage.local.set({ sites: sites.map((site) =>
    site.mode === "off" ? { ...site, mode: site.kind || "limit" } : site) });
  location.reload();
});

byId("addSite").addEventListener("click", () => addSiteRow());
byId("addAdultSite").addEventListener("click", () => addSiteRow({ adult: true }));

browser.extension.isAllowedIncognitoAccess().then((allowed) => {
  byId("privateOn").hidden = !allowed;
  byId("privateOff").hidden = allowed;
  byId("privateHint").hidden = allowed;
});
browser.runtime.getPlatformInfo().then(({ os }) => { if (os === "mac") byId("addonsKeys").textContent = "Cmd + Shift + A"; });

async function getReasons() {
  return (await browser.storage.local.get("reasons")).reasons || [];
}

async function showReasons() {
  const items = (await getReasons()).reverse().map((entry) => {
    const outcome = { watched: "Watched", home: "Went home", no: "Not useful", anyway: "Watched anyway" }[entry.outcome];
    const about = `${new Date(entry.time).toLocaleString()} | ${outcome} | ` +
      `${entry.title || entry.id} (${entry.channel || "unknown channel"})`;
    const item = document.createElement("li");
    item.append(make("div", about, { className: "about", title: about })); // cut off if it is too long for one line
    if (entry.reason) item.append(make("div", entry.reason, { className: "reason" }));
    return item;
  });
  byId("reasons").replaceChildren(...(items.length ? items : [make("li", "Nothing yet.")]));
}
showReasons();

byId("exportReasons").addEventListener("click", async () => {
  download("rumble-strip-reasons.json", await getReasons());
});

// Backup. Remembered answers and the speed test belong to this computer and are left out.
const BACKUP_KEYS = [...TEXTS, ...NUMBERS, "sorting", "model", "mode", "theme", "icon", ...SWITCHES, "statsMonths", "sites", "labels", "reasons", "stats", "personal", "siteStats", "usage"];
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

// Asked before the file is chosen, since the browser only opens the file window right after a click.
confirmed("import", "Replace what you have now?", () => byId("importFile").click(), "The copy replaces your settings, reasons, sorting and statistics.");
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
    if ("sorting" in values && (typeof values.sorting !== "object" || !values.sorting)) throw new Error('"sorting" is damaged');
    if (values.sites?.some((site) => cleanHost(String(site.host)) !== site.host)) throw new Error("the site list is damaged");
    await browser.storage.local.set(values);
    location.reload();
  } catch (error) {
    say(`Could not load the copy: ${error.message}.`);
  }
});

// Asphalt: the road runs along both sides of the page, and a knob on the right side works as
// the scrollbar. It rattles over the grooves, and the whole page does while you drag it.
const road = byId("road");
const knob = byId("knob");
const GROOVE = 36; // pixels from one groove to the next, as in asphalt.css
let groove = 0;
let shake = 1.5;
let settle = 0;

const roomToScroll = () => root.scrollHeight - innerHeight;
const roomForKnob = () => road.clientHeight - knob.offsetHeight;

function placeKnob() {
  const share = roomToScroll() > 0 ? scrollY / roomToScroll() : 0;
  const top = share * roomForKnob();
  knob.hidden = roomToScroll() <= 0;
  knob.style.top = `${top}px`;
  const now = Math.floor((scrollY + top) / GROOVE);
  if (now === groove) return;
  groove = now;
  if (still.matches) return;
  shake = -shake;
  root.style.setProperty("--shake", `${shake}px`);
  clearTimeout(settle);
  settle = setTimeout(() => root.style.setProperty("--shake", "0px"), 70);
}
addEventListener("scroll", placeKnob, { passive: true });
addEventListener("resize", placeKnob);
new ResizeObserver(placeKnob).observe(document.body);

let grip = null; // where on the knob the pointer holds it
const drive = ({ clientY }) => scrollTo({ top: (clientY - grip) / roomForKnob() * roomToScroll(), behavior: "instant" });
road.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  event.preventDefault();
  grip = event.target === knob ? event.clientY - knob.getBoundingClientRect().top : knob.offsetHeight / 2;
  road.setPointerCapture(event.pointerId);
  root.classList.add("driving");
  drive(event);
});
road.addEventListener("pointermove", (event) => { if (grip !== null) drive(event); });
road.addEventListener("lostpointercapture", () => {
  grip = null;
  root.classList.remove("driving");
});
