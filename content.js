"use strict";

let currentId = null;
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

function showOverlay(heading, ...children) {
  removeOverlay();
  const overlay = element("div");
  overlay.id = "dt-overlay";
  const box = element("div");
  const home = element("button", "Go home");
  home.addEventListener("click", () => location.assign("/"));
  box.append(element("h1", heading), ...children, home);
  overlay.append(box);
  for (const type of ["keydown", "keyup", "keypress"]) {
    overlay.addEventListener(type, (event) => event.stopPropagation());
  }
  document.documentElement.append(overlay);
}

function block(id) {
  state = "blocked";
  const appeal = element("button", "Wrong verdict");
  appeal.addEventListener("click", () => gate(id));
  showOverlay("Lol fuck you", appeal);
}

async function gate(id, note) {
  const left = budgetSeconds - (await usedSeconds());
  if (id !== currentId) return;
  state = "gate";
  if (left <= 0) {
    showOverlay("Budget spent. Go do something else.");
    return;
  }
  const input = element("input");
  input.placeholder = "Why are you watching this?";
  const go = element("button", `Watch (${Math.ceil(left / 60)} min left today)`);
  go.disabled = true;
  input.addEventListener("input", () => { go.disabled = input.value.trim().length < 15; });
  go.addEventListener("click", () => {
    state = "budgeted";
    removeOverlay();
    player()?.play();
  });
  showOverlay("Middle stuff", element("p", note || "Commentary or unsure."), input, go);
}

async function videoInfo(id) {
  const info = { id, title: "", channel: "", description: "", category: "", tags: [] };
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

async function check(id) {
  state = "checking";
  showOverlay("Checking...");
  let result;
  try {
    const video = await videoInfo(id);
    result = await browser.runtime.sendMessage({ type: "classify", video });
    budgetSeconds = (await browser.runtime.sendMessage({ type: "settings" })).budgetMinutes * 60;
  } catch (error) {
    result = { verdict: "MIDDLE", error: String(error.message || error) };
  }
  if (id !== currentId) return; // user navigated away while we waited

  if (result.verdict === "ALLOW") {
    state = "allowed";
    removeOverlay();
    player()?.play();
  } else if (result.verdict === "BLOCK") {
    block(id);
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
  currentId = id;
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

let ticking = false;
setInterval(async () => {
  route();
  if (mustPause()) player()?.pause();
  document.querySelector('.ytp-autonav-toggle-button[aria-checked="true"]')?.click();

  const video = player();
  if (state !== "budgeted" || !video || video.paused || ticking) return;
  ticking = true;
  const seconds = (await usedSeconds()) + 1;
  await browser.storage.local.set({ usage: { date: today(), seconds } });
  ticking = false;
  if (seconds >= budgetSeconds && state === "budgeted") gate(currentId);
}, 1000);

window.addEventListener("yt-navigate-start", () => setTimeout(route, 0));
window.addEventListener("yt-navigate-finish", route);
route();
