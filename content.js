"use strict";

let currentId = null;
let currentVideo = null; // title and channel for the reason log
let currentCategory = "other";
let unsavedSeconds = 0; // watched, but not yet added to the statistics
let state = "idle"; // idle | checking | blocked | gate | allowed | budgeted
let budgetSeconds = 20 * 60;

const today = () => new Date().toLocaleDateString("sv-SE");
const player = () => document.querySelector("#movie_player video");

async function usedSeconds() {
  const { usage } = await browser.storage.local.get("usage");
  return usage && usage.date === today() ? usage.seconds : 0;
}

function removeOverlay() {
  document.getElementById("dt-overlay")?.remove();
}

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

// Shown instead of the usual hint when the video is a talk about a real subject.
const LISTEN_HINTS = [
  "Could you listen to this on a walk instead?",
  "Could you listen to this at the gym instead?"
];

let nudge = ""; // offline hint, the same on every screen for one video

async function pickNudge() {
  try {
    const { nudges } = await browser.runtime.sendMessage({ type: "settings" });
    const all = nudges.split("\n").map((line) => line.trim()).filter(Boolean);
    const fresh = all.filter((line) => line !== nudge);
    const pool = fresh.length ? fresh : all;
    nudge = pool[Math.floor(Math.random() * pool.length)] || "";
  } catch {
    return; // a missing hint must never get in the way of the gate
  }
  const shown = document.querySelector("#dt-overlay .dt-nudge");
  if (shown) shown.textContent = nudge;
}

let beforeHome = null; // set by the gate, so "Go home" can save the reason first

function showOverlay(heading, ...children) {
  beforeHome = null;
  removeOverlay();
  const overlay = element("div");
  overlay.id = "dt-overlay";
  const box = element("div");
  const home = element("button", "Go home");
  home.className = "dt-home";
  home.addEventListener("click", async () => {
    await saveSkipped();
    await beforeHome?.();
    location.assign("/");
  });
  const hint = element("p", nudge);
  hint.className = "dt-nudge";
  // Text to the left, everything you can click or fill in to the right.
  const text = element("div");
  text.className = "dt-text";
  const controls = element("div");
  controls.className = "dt-controls";
  const isText = (child) => child.matches("p, h2");
  text.append(element("h1", heading), hint, ...children.filter(isText));
  controls.append(...children.filter((child) => !isText(child)), home);
  box.className = "dt-box";
  box.append(text, controls);
  overlay.append(box);
  for (const type of ["keydown", "keyup", "keypress"]) {
    overlay.addEventListener(type, (event) => event.stopPropagation());
  }
  document.documentElement.append(overlay);
}

function sendStats(kind, seconds) {
  return browser.runtime.sendMessage({ type: "stats", kind, category: currentCategory, seconds }).catch(() => {});
}

function saveWatched() {
  if (unsavedSeconds) sendStats("watched", unsavedSeconds);
  unsavedSeconds = 0;
}

async function saveSkipped() {
  if (!["blocked", "gate"].includes(state) || currentVideo?.id !== currentId) return;
  await sendStats("skipped", Math.max(0, currentVideo.seconds - (player()?.currentTime || 0)));
}

function block(id) {
  state = "blocked";
  const appeal = element("button", "Wrong verdict");
  appeal.addEventListener("click", () => gate(id));
  showOverlay("Lol fuck you", appeal);
}

async function save(id, outcome, reason) {
  const { title = "", channel = "" } = currentVideo?.id === id ? currentVideo : {};
  try {
    await browser.runtime.sendMessage({ type: "reason", entry: { id, title, channel, reason, outcome } });
  } catch (error) {
    console.warn("Defang Tube: could not save the reason", error);
  }
}

// Must be dragged all the way. A click does nothing and letting go early resets it.
function slider(label, onDone) {
  const track = element("div");
  track.className = "dt-slider";
  const thumb = element("div");
  thumb.className = "dt-thumb";
  thumb.tabIndex = 0;
  thumb.setAttribute("role", "slider");
  thumb.setAttribute("aria-label", label);
  track.append(element("span", label), thumb);

  let enabled = false;
  let done = false;
  let startX = null;
  let position = 0;
  const range = () => track.clientWidth - thumb.offsetWidth;
  const move = (value) => {
    position = Math.min(1, Math.max(0, value));
    thumb.style.transform = `translateX(${position * range()}px)`;
    thumb.setAttribute("aria-valuenow", Math.round(position * 100));
  };
  const finish = () => {
    if (done) return;
    done = true;
    onDone();
  };
  move(0);

  thumb.addEventListener("pointerdown", (event) => {
    if (!enabled) return;
    startX = event.clientX - position * range();
    thumb.setPointerCapture(event.pointerId);
  });
  thumb.addEventListener("pointermove", (event) => {
    if (startX !== null) move((event.clientX - startX) / range());
  });
  thumb.addEventListener("pointerup", () => {
    if (startX === null) return;
    startX = null;
    if (position >= 0.97) finish();
    else move(0);
  });
  thumb.addEventListener("pointercancel", () => { startX = null; move(0); });
  thumb.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 0.05, ArrowLeft: -0.05 }[event.key];
    if (!enabled || !step) return;
    event.preventDefault();
    move(position + step);
    if (position >= 0.97) finish();
  });
  return {
    track,
    enable(value) {
      enabled = value;
      track.classList.toggle("dt-enabled", value);
      thumb.setAttribute("aria-disabled", String(!value));
      if (!value) move(0);
    }
  };
}

async function gate(id, note, question = "Why are you watching this?") {
  const left = budgetSeconds - (await usedSeconds());
  if (id !== currentId) return;
  state = "gate";
  if (left <= 0) {
    showOverlay("Budget spent. Go do something else.");
    return;
  }
  const input = element("input");
  input.placeholder = question;
  const reason = () => input.value.trim();
  const slide = slider(`Slide to watch (${Math.ceil(left / 60)} min left today)`, () => {
    save(id, "watched", reason());
    state = "budgeted";
    removeOverlay();
    player()?.play();
  });
  slide.enable(false);
  input.addEventListener("input", () => slide.enable(reason().length >= 15));
  showOverlay("Middle stuff", element("p", note || "Commentary or unsure."), input, slide.track);
  beforeHome = () => reason() && save(id, "home", reason());
}

// Music gets a light gate: slide only. No reason, and no budget, since a mix can last an hour.
function musicGate(id) {
  state = "gate";
  const slide = slider("Slide to listen", () => {
    state = "allowed";
    removeOverlay();
    player()?.play();
  });
  slide.enable(true);
  showOverlay("Music", element("p", "Is it on Spotify? Play it there instead."), slide.track);
}

// Used when the model is too slow or missing: the user judges the video instead.
function ask(id) {
  state = "gate";
  const { title, channel, description } = currentVideo;
  const about = element("p", description.length > 400 ? description.slice(0, 400) + "\u2026" : description);
  about.className = "dt-description";
  const yes = element("button", "Yes");
  yes.addEventListener("click", () => {
    gate(id, title, "What will you use it for?");
  });
  showOverlay("Does this seem useful to you?", element("h2", title), element("p", channel), about, yes);
  document.querySelector("#dt-overlay .dt-home").textContent = "No, go home";
  beforeHome = () => save(id, "no", "");
}

async function videoInfo(id) {
  const info = { id, title: "", channel: "", description: "", category: "", tags: [], seconds: 0 };
  try {
    const html = await (await fetch(`${location.origin}/watch?v=${encodeURIComponent(id)}`)).text();
    const match = html.match(/ytInitialPlayerResponse\s*=\s*(\{.+?\})\s*;\s*(?:var\s|<\/script>)/s);
    const data = JSON.parse(match[1]);
    const details = data.videoDetails;
    Object.assign(info, {
      title: details.title,
      channel: details.author,
      description: details.shortDescription,
      tags: details.keywords || [],
      seconds: Number(details.lengthSeconds) || 0,
      category: data.microformat?.playerMicroformatRenderer?.category || ""
    });
  } catch {
    const url = `${location.origin}/oembed?format=json&url=` +
      encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
    const data = await (await fetch(url)).json();
    info.title = data.title;
    info.channel = data.author_name;
  }
  return info;
}

const STAGES = {
  reading: "Reading video info",
  loading: "Loading the model into memory. The first time can take a minute or two",
  classifying: "Model is judging the video"
};

function showProgress() {
  const started = Date.now();
  const line = element("p");
  let stage = "reading";
  const draw = () => {
    line.textContent = `${STAGES[stage]} (${Math.floor((Date.now() - started) / 1000)} s)`;
  };
  draw();
  showOverlay("Checking...", line);
  const timer = setInterval(async () => {
    draw();
    if (stage === "reading") return;
    try {
      stage = await browser.runtime.sendMessage({ type: "stage" });
    } catch {
      // Keep the last known stage; the counter still runs.
    }
  }, 500);
  return {
    classifying() { stage = "classifying"; },
    stop() { clearInterval(timer); }
  };
}

async function check(id) {
  state = "checking";
  const progress = showProgress();
  const picking = pickNudge();
  let result;
  try {
    const video = await videoInfo(id);
    if (id === currentId) currentVideo = video;
    progress.classifying();
    result = await browser.runtime.sendMessage({ type: "classify", video });
    budgetSeconds = (await browser.runtime.sendMessage({ type: "settings" })).budgetMinutes * 60;
  } catch (error) {
    result = { verdict: "MIDDLE", error: String(error.message || error) };
  } finally {
    progress.stop();
  }
  await picking;
  if (id !== currentId) return; // user navigated away while we waited
  currentCategory = result.category || "other";
  // No hint at all means the user has turned hints off.
  if (nudge && result.category === "serious_talk") {
    nudge = LISTEN_HINTS[Math.floor(Math.random() * LISTEN_HINTS.length)];
  }

  if (result.verdict === "ALLOW") {
    state = "allowed";
    removeOverlay();
    player()?.play();
  } else if (result.verdict === "BLOCK") {
    block(id);
  } else if (result.verdict === "ASK") {
    ask(id);
  } else if (result.category === "music") {
    musicGate(id);
  } else {
    gate(id, result.error && `Classifier failed: ${result.error}`);
  }
}

function route() {
  const path = location.pathname;
  if (path.startsWith("/shorts")) {
    location.replace("/");
    return;
  }
  const id = path === "/watch" ? new URLSearchParams(location.search).get("v")
    : path.startsWith("/live/") ? path.split("/")[2] : null;
  if (id === currentId) return;
  saveWatched();
  currentId = id;
  currentCategory = "other";
  document.getElementById("dt-dashboard")?.remove();
  if (id) {
    check(id);
  } else {
    state = "idle";
    removeOverlay();
    player()?.pause(); // no miniplayer loophole
  }
}

const mustPause = () => ["checking", "blocked", "gate"].includes(state);

document.addEventListener("play", (event) => {
  route();
  if (mustPause() && event.target.closest?.("#movie_player")) event.target.pause();
}, true);

// The Shorts filter chip has no link or label, and CSS cannot match text.
// YouTube reuses chip elements, so the mark must also come off again.
function markShortsChips() {
  for (const chip of document.querySelectorAll("yt-chip-cloud-chip-renderer")) {
    chip.toggleAttribute("dt-shorts", /^shorts/i.test(chip.textContent.trim()));
  }
}

const CATEGORY_NAMES = {
  howto: "how-to", course: "lectures", documentary: "documentaries", popular_science: "popular science",
  news: "news", productivity: "productivity", style: "style", self_help: "self-help",
  serious_talk: "talks", music: "music", entertainment: "entertainment", unsure: "unsorted",
  feud: "feuds", conspiracy: "conspiracies", gossip: "gossip", gaming: "gaming", sport: "sport", talk_show: "celebrity shows",
  challenge: "challenges", reaction: "reactions", brainrot: "brainrot", other: "unsorted"
};

function duration(seconds) {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return "under a minute";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

function total(days, kind) {
  const sums = {};
  for (const day of days) {
    for (const [category, seconds] of Object.entries(day[kind])) {
      const name = CATEGORY_NAMES[category] || CATEGORY_NAMES.other;
      sums[name] = (sums[name] || 0) + seconds;
    }
  }
  const sorted = Object.entries(sums).sort((a, b) => b[1] - a[1]);
  return { seconds: sorted.reduce((sum, [, seconds]) => sum + seconds, 0), sorted };
}

const LABELS = { ALLOW: "Allow", MIDDLE: "Middle", BLOCK: "Block" };

function labelButtons(id, chosen) {
  const row = element("div");
  row.className = "dt-labels";
  for (const [verdict, text] of Object.entries(LABELS)) {
    const button = element("button", text);
    button.setAttribute("aria-pressed", String(chosen === verdict));
    button.addEventListener("click", async () => {
      const { title = "", channel = "" } = currentVideo?.id === id ? currentVideo : {};
      const entry = { id, title, channel, category: currentCategory, verdict, time: new Date().toISOString() };
      await browser.runtime.sendMessage({ type: "label", entry });
      drawDashboard();
    });
    row.append(button);
  }
  return row;
}

// Sits where YouTube shows recommendations. Text only and no running seconds,
// so it does not pull attention away from the video.
async function drawDashboard() {
  const id = currentId;
  const place = document.querySelector("ytd-watch-flexy #secondary-inner");
  if (!place || !["allowed", "budgeted"].includes(state)) return;
  const { today: day, week, label, used } = await browser.runtime.sendMessage({ type: "dashboard", id });
  if (id !== currentId) return;

  const panel = element("aside");
  panel.id = "dt-dashboard";
  const line = (text, className = "") => {
    const node = element("p", text);
    node.className = className;
    panel.append(node);
  };
  line(`${Math.max(0, Math.ceil((budgetSeconds - used) / 60))} min left today`, "dt-big");
  line(state === "budgeted" ? "This video is using it." : "This video does not use it.");
  if (nudge) line(nudge, "dt-panel-nudge");

  const watched = total([day], "watched");
  line("Today", "dt-heading");
  line(`Watched ${duration(watched.seconds)}` + (watched.sorted[0] ? `, mostly ${watched.sorted[0][0]}` : ""));
  line(`Walked away from ${day.skippedCount} video${day.skippedCount === 1 ? "" : "s"}` +
    (day.skippedCount ? `, up to ${duration(total([day], "skipped").seconds)}` : ""));

  const skippedWeek = total(week, "skipped");
  line("Last 7 days", "dt-heading");
  line(`Watched ${duration(total(week, "watched").seconds)}`);
  line(`Saved up to ${duration(skippedWeek.seconds)}`);
  for (const [name, seconds] of skippedWeek.sorted.slice(0, 3)) line(`${name}: ${duration(seconds)}`, "dt-sub");

  line("What should this video be?", "dt-heading");
  panel.append(labelButtons(id, label));
  line(label ? "Saved. Used from the next time you open it." : "Your answer also counts for similar videos from this channel.");

  document.getElementById("dt-dashboard")?.remove();
  place.prepend(panel);
}

let ticks = 0;
function updateDashboard() {
  const panel = document.getElementById("dt-dashboard");
  const showing = ["allowed", "budgeted"].includes(state);
  if (!showing) panel?.remove();
  else if (!panel || ++ticks % 30 === 0) drawDashboard().catch(() => {});
}

let ticking = false;
setInterval(async () => {
  route();
  markShortsChips();
  if (mustPause()) player()?.pause();
  document.querySelector('.ytp-autonav-toggle-button[aria-checked="true"]')?.click();

  const video = player();
  if (["allowed", "budgeted"].includes(state) && video && !video.paused && ++unsavedSeconds >= 10) saveWatched();
  updateDashboard();
  if (state !== "budgeted" || !video || video.paused || ticking) return;
  ticking = true;
  const seconds = (await usedSeconds()) + 1;
  await browser.storage.local.set({ usage: { date: today(), seconds } });
  ticking = false;
  if (seconds >= budgetSeconds && state === "budgeted") gate(currentId);
}, 1000);

browser.runtime.sendMessage({ type: "warm" }).catch(() => {});
window.addEventListener("yt-navigate-start", () => setTimeout(route, 0));
window.addEventListener("yt-navigate-finish", route);
route();
