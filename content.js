"use strict";

let currentId = null;
let sorting = false; // the question about how the video is sorted is open
let currentVideo = null; // title and channel for the reason log
let currentCategory = "other";
let currentVerdict = null; // null when nobody has sorted the video yet
let unsavedSeconds = 0; // watched, but not yet added to the statistics
let openedAs = "MIDDLE"; // for the statistics: ALLOW | MIDDLE | BLOCK | MUSIC
let countedId = null; // a video counts once, also when it is stopped and opened again
let state = "idle"; // idle | checking | blocked | gate | allowed | budgeted | anyway
const isPlaying = () => ["allowed", "budgeted", "anyway"].includes(state);
const usesLimit = () => ["budgeted", "anyway"].includes(state);
let budgetSeconds = 20 * 60;

// The later ones are in case YouTube renames its parts.
const player = () => document.querySelector("#movie_player video")
  ?? document.querySelector("ytd-watch-flexy video") ?? document.querySelector("video");

const usedSeconds = () => browser.runtime.sendMessage({ type: "used" });

// Shown instead of the usual hint when the video is a talk about a real subject.
const LISTEN_HINTS = [
  "Could you listen to this on a walk instead?",
  "Could you listen to this at the gym instead?"
];

let nudge = ""; // offline hint, the same on every screen for one video
let blockTitle = "This is filler.";
let blockLine = "";

// A random line from a setting with one per line, not the same as last time.
function pickLine(text, last) {
  const all = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const fresh = all.filter((line) => line !== last);
  const pool = fresh.length ? fresh : all;
  return pool[Math.floor(Math.random() * pool.length)] || "";
}

async function pickNudge() {
  try {
    const settings = await browser.runtime.sendMessage({ type: "settings" });
    nudge = pickLine(settings.nudges, nudge);
    blockLine = pickLine(settings.blockLines, blockLine);
    blockTitle = settings.blockTitle.trim() || "This is filler.";
  } catch {
    return; // a missing hint must never get in the way of the gate
  }
  const shown = document.querySelector("#dt-overlay .dt-nudge");
  if (shown) shown.textContent = nudge;
}

let beforeHome = null; // set by the gate, so "Go home" can save the reason first

function showOverlay(heading, ...children) {
  beforeHome = null;
  const home = element("button", "Go home");
  home.className = "dt-home";
  home.addEventListener("click", async () => {
    home.disabled = true;
    const save = beforeHome;
    beforeHome = null; // a second click leaves without trying again
    if (await save?.() === false) {
      showNotice("Your answer could not be saved. Click again to leave anyway.");
      home.disabled = false;
      return;
    }
    await saveSkipped();
    location.assign("/");
  });
  drawOverlay(heading, nudge, [...children, home]);
}

function sendStats(kind, more = {}) {
  const video = currentVideo?.id === currentId ? currentVideo : {};
  const event = { kind, subject: subjectKey(currentCategory, video.category), sorting: openedAs, channel: video.channel, tags: video.tags, ...more };
  return browser.runtime.sendMessage({ type: "stats", event }).catch(() => {});
}

function saveWatched() {
  if (unsavedSeconds) sendStats("watched", { seconds: unsavedSeconds, anyway: state === "anyway" });
  unsavedSeconds = 0;
}

// The one way from a screen to the video.
function play(newState, sorting) {
  state = newState;
  if (countedId !== currentId) {
    countedId = currentId;
    openedAs = sorting;
    sendStats("opened");
  }
  removeOverlay();
  player()?.play();
}

async function saveSkipped() {
  if (!["blocked", "gate"].includes(state) || currentVideo?.id !== currentId) return;
  await sendStats("skipped", { seconds: Math.max(0, currentVideo.seconds - (player()?.currentTime || 0)) });
}

function block(id) {
  state = "blocked";
  sendStats("stopped");
  const appeal = element("button", "This is not filler");
  appeal.addEventListener("click", () => gate(id));
  showOverlay(blockTitle, appeal);
  addWatchAnyway(id, "filler");
  if (!blockLine) return;
  const line = element("p", blockLine);
  line.className = "dt-line";
  document.querySelector("#dt-overlay h1").after(line);
}

// A stop screen is a hurdle, not a wall: a small link, one task, and then the slider.
// It opens this one video, also past the daily limit. The time still counts.
function addWatchAnyway(id, why) {
  const link = element("button", "Watch anyway");
  link.className = "dt-link";
  link.addEventListener("click", () => {
    state = "gate";
    showOverlay("One small task first.", element("p", "Then you can watch this one video."), smallTask(() => {
      const slide = slider("Slide to watch this video", () => {
        save(id, "anyway", "");
        sendStats("anyway", { why });
        play("anyway", why === "filler" ? "BLOCK" : "MIDDLE");
      });
      slide.enable(true);
      showOverlay("Still want to watch it?", slide.track);
    }));
  });
  document.querySelector("#dt-overlay .dt-controls").append(link);
}

// Returns false if it could not be saved.
async function save(id, outcome, reason) {
  const { title = "", channel = "" } = currentVideo?.id === id ? currentVideo : {};
  try {
    await browser.runtime.sendMessage({ type: "reason", entry: { id, title, channel, reason, outcome } });
    return true;
  } catch (error) {
    console.warn("Rumble Strip: could not save the reason", error);
    return false;
  }
}

async function gate(id, note, question = "Why are you watching this?") {
  // If the time cannot be read, the question still comes, just without the limit.
  const left = await usedSeconds().then((used) => budgetSeconds - used).catch(() => null);
  if (id !== currentId) return;
  state = "gate";
  if (left !== null && left <= 0) {
    showOverlay("That was today's limit. Go do something else.");
    addWatchAnyway(id, "limit");
    return;
  }
  const input = element("input");
  input.placeholder = question;
  const reason = () => input.value.trim();
  const slide = slider(left === null ? "Slide to watch" : `Slide to watch (${Math.ceil(left / 60)} min left today)`, () => {
    save(id, "watched", reason()).then((saved) => { if (!saved) showNotice("Your reason could not be saved."); });
    play("budgeted", "MIDDLE");
  });
  slide.enable(false);
  input.addEventListener("input", () => slide.enable(reason().length >= 15));
  showOverlay("In between.", element("p", note || "Not filler, but not clearly useful either."), input, slide.track);
  beforeHome = () => reason() && save(id, "home", reason());
}

// Music gets a light gate: slide only. No reason, and no budget, since a mix can last an hour.
function musicGate(id) {
  state = "gate";
  const slide = slider("Slide to listen", () => {
    play("allowed", "MUSIC");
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

const YOUTUBE_TIMEOUT = 10000;
const getFromYouTube = (url) => fetch(url, { signal: AbortSignal.timeout(YOUTUBE_TIMEOUT) });

async function videoInfo(id) {
  const info = { id, title: "", channel: "", description: "", category: "", tags: [], seconds: 0 };
  try {
    const html = await (await getFromYouTube(`${location.origin}/watch?v=${encodeURIComponent(id)}`)).text();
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
    const data = await (await getFromYouTube(url)).json();
    info.title = data.title;
    info.channel = data.author_name;
  }
  return info;
}

const STAGES = {
  reading: "Reading video info",
  loading: "Starting the helper on this computer. The first time can take a minute or two",
  classifying: "Finding out what kind of video this is"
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
  let result = { verdict: "MIDDLE" };
  let problem = "YouTube did not give any details about this video, so you decide.";
  try {
    const video = await videoInfo(id);
    if (id === currentId) currentVideo = video;
    problem = "Rumble Strip could not sort this video, so you decide.";
    progress.classifying();
    result = await browser.runtime.sendMessage({ type: "classify", video });
    problem = result.error && "The helper on this computer did not answer, so you decide.";
    budgetSeconds = (await browser.runtime.sendMessage({ type: "settings" })).budgetMinutes * 60;
  } catch (error) {
    console.warn("Rumble Strip:", problem, error);
  } finally {
    progress.stop();
  }
  await picking;
  if (id !== currentId) return; // user navigated away while we waited
  currentCategory = result.category || "other";
  currentVerdict = !problem && LABELS[result.verdict] ? result.verdict : null;
  // No hint at all means the user has turned hints off.
  if (nudge && result.category === "serious_talk") {
    nudge = LISTEN_HINTS[Math.floor(Math.random() * LISTEN_HINTS.length)];
  }

  if (result.verdict === "ALLOW") {
    play("allowed", "ALLOW");
  } else if (result.verdict === "BLOCK") {
    block(id);
  } else if (result.verdict === "ASK") {
    ask(id);
  } else if (result.category === "music") {
    musicGate(id);
  } else {
    gate(id, problem);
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
  countedId = null;
  currentCategory = "other";
  currentVerdict = null;
  sorting = false;
  document.querySelector(".dt-fold")?.setAttribute("aria-expanded", "false");
  document.querySelector(".dt-fold-text")?.remove();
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
  if (mustPause()) event.target.pause?.();
}, true);

function total(days, kind) {
  const sums = {};
  for (const day of days) {
    for (const [category, seconds] of Object.entries(day[kind])) {
      const name = subjectName(category);
      sums[name] = (sums[name] || 0) + seconds;
    }
  }
  const sorted = Object.entries(sums).sort((a, b) => b[1] - a[1]);
  return { seconds: sorted.reduce((sum, [, seconds]) => sum + seconds, 0), sorted };
}

// How the video is sorted, what kind it is, and a few of the tags the channel gave it.
// Tags that only repeat the title or the channel say nothing new.
const MAX_TAGS = 3;
function tagList(verdict, kind, { title = "", channel = "", category = "", tags = [] }) {
  const list = element("ul");
  list.className = "dt-tags";
  const add = (text, className = "") => {
    const item = element("li", text);
    item.className = className;
    list.append(item);
  };
  if (LABELS[verdict]) add(LABELS[verdict], "dt-sort");
  const name = CATEGORY_NAMES[kind];
  const subject = name && name !== CATEGORY_NAMES.other ? name : category;
  if (subject) add(subject);
  const seen = [title, channel, subject].map((text) => text.toLowerCase());
  let left = MAX_TAGS;
  for (const tag of tags.map((text) => text.trim())) {
    const small = tag.toLowerCase();
    if (!left || !small || tag.length > 30 || seen.some((text) => text.includes(small))) continue;
    seen.push(small);
    add(tag);
    left--;
  }
  return list;
}

function labelButtons(id, chosen) {
  const row = element("div");
  row.className = "dt-labels";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "What should this video be?");
  for (const [verdict, text] of Object.entries(LABELS)) {
    const button = element("button", text);
    button.setAttribute("aria-pressed", String(chosen === verdict));
    button.addEventListener("click", async () => {
      const { title = "", channel = "" } = currentVideo?.id === id ? currentVideo : {};
      const entry = { id, title, channel, category: currentCategory, verdict, time: new Date().toISOString() };
      try {
        await browser.runtime.sendMessage({ type: "label", entry });
        await drawDashboard();
      } catch (error) {
        console.warn("Rumble Strip: could not save the choice", error);
        showNotice("Your choice could not be saved. Try again.");
      }
    });
    row.append(button);
  }
  return row;
}

const panelPlace = () => document.querySelector("ytd-watch-flexy #secondary-inner")
  ?? document.querySelector("#secondary-inner, #secondary, #related");

// Sits where YouTube shows recommendations. Text only and no running seconds,
// so it does not pull attention away from the video.
async function drawDashboard() {
  const id = currentId;
  const place = panelPlace();
  if (!place || !isPlaying()) return;
  const { today: day, week, label, used } = await browser.runtime.sendMessage({ type: "dashboard", id });
  if (id !== currentId) return;

  const panel = element("aside");
  panel.id = "dt-dashboard";
  panel.setAttribute("aria-label", "Rumble Strip");
  const line = (text, className = "") => {
    const node = element(className === "dt-heading" ? "h2" : "p", text);
    node.className = className;
    panel.append(node);
  };
  line(`${Math.max(0, Math.ceil((budgetSeconds - used) / 60))} min left today`, "dt-big");
  line(usesLimit() ? "This video counts." : "This video does not count.");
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

  // Choices made in private windows are not saved, so do not offer any.
  if (!browser.extension.inIncognitoContext) {
    const more = element("button", "All statistics");
    more.className = "dt-link";
    more.addEventListener("click", () => browser.runtime.sendMessage({ type: "openStats" }).catch(() => {}));
    panel.append(more);
    const wrong = element("button", "Sorted wrong?");
    wrong.className = "dt-link";
    wrong.setAttribute("aria-expanded", String(sorting));
    wrong.addEventListener("click", () => {
      sorting = !sorting;
      drawDashboard().catch(() => {});
    });
    panel.append(wrong);
    if (sorting) {
      const now = LABELS[label || currentVerdict];
      line(`${now ? `This video is sorted as "${now}". ` : ""}What should it be?`);
      panel.append(labelButtons(id, label));
      line(label ? "Saved. Used from the next time you open it." : "Your answer also counts for similar videos from this channel.");
    }
  }

  // The panel is replaced while in use, so keyboard focus must move to the new button.
  const old = document.getElementById("dt-dashboard");
  const focused = old ? [...old.querySelectorAll("button")].indexOf(document.activeElement) : -1;
  old?.remove();
  place.prepend(panel);
  if (focused >= 0) panel.querySelectorAll("button")[focused].focus({ preventScroll: true });
}

// Under the video, only the title shows. The rest opens with a button.
function foldDetails() {
  const box = document.querySelector("ytd-watch-metadata #above-the-fold");
  const title = box?.querySelector(":scope > #title-row, :scope > #title");
  if (!title || box.querySelector(":scope > .dt-fold")) return;
  const button = element("button", "About this video");
  button.className = "dt-fold";
  button.setAttribute("aria-expanded", "false");
  button.addEventListener("click", () => {
    button.setAttribute("aria-expanded", String(button.getAttribute("aria-expanded") !== "true"));
    box.querySelector(":scope > .dt-fold-text")?.remove();
    const open = button.getAttribute("aria-expanded") === "true";
    if (!open || box.querySelector("#description")?.checkVisibility()) return;
    // In one of YouTube's layouts the description is not here.
    const text = currentVideo?.id === currentId && currentVideo.description;
    if (!text) return;
    const description = element("p", text);
    description.className = "dt-fold-text";
    box.append(description);
  });
  title.after(button);
}

let ticks = 0;
let missing = 0; // seconds without a place for the panel
function updateDashboard() {
  const panel = document.getElementById("dt-dashboard");
  const showing = isPlaying();
  if (!showing) panel?.remove();
  // While the page loads, the panel can end up in a placeholder that YouTube hides.
  else if (!panel || panel.parentElement !== panelPlace() || ++ticks % 30 === 0) drawDashboard().catch(() => {});
  if (!showing || panelPlace()) missing = 0;
  else if (++missing === 20) {
    showNotice("Rumble Strip found no room for its side panel. YouTube may have changed its page. Check for an update of Rumble Strip.");
  }
}

let ticking = false;
setInterval(async () => {
  route();
  if (mustPause()) document.querySelectorAll("video").forEach((video) => video.pause());
  document.querySelector('.ytp-autonav-toggle-button[aria-checked="true"]')?.click();

  const video = player();
  if (isPlaying() && video && !video.paused && ++unsavedSeconds >= 10) saveWatched();
  updateDashboard();
  foldDetails();
  if (!usesLimit() || !video || video.paused || ticking) return;
  ticking = true;
  let seconds = 0;
  try {
    seconds = await browser.runtime.sendMessage({ type: "useSecond" });
  } catch {
    // This second is not counted. The next one may be.
  } finally {
    ticking = false;
  }
  if (seconds >= budgetSeconds && state === "budgeted") {
    saveWatched();
    gate(currentId);
  }
}, 1000);

browser.runtime.sendMessage({ type: "warm" }).catch(() => {});
window.addEventListener("yt-navigate-start", () => setTimeout(route, 0));
window.addEventListener("yt-navigate-finish", route);
route();
