"use strict";

// Runs on the other sites the user has turned on. The whole site is gated, not each video:
// slide to get in, and again every few minutes. background.js keeps the time, so it is
// shared between tabs and page loads.

// Instagram: only the endless feeds. Messages, profiles and settings stay open.
const FEEDS = { "instagram.com": /^\/($|reels?(\/|$)|explore(\/|$))/ };

let shown = null; // null | "wait" | "enter" | "pause" | "block" | "broken"

const overlayUp = () => shown !== null;
const mediaPlaying = () => [...document.querySelectorAll("video, audio")].some((media) => !media.paused);

// The longest video on the page, for sites with a break after each video. Trailers and
// advertisements are shorter than five minutes, and live streams have no end.
const LONG = 5 * 60;
function longVideo() {
  const longest = [...document.querySelectorAll("video")].filter(({ duration }) => duration >= LONG && duration < Infinity)
    .sort((a, b) => b.duration - a.duration)[0];
  return { page: location.pathname, duration: longest?.duration || 0, position: longest?.currentTime || 0, ended: !!longest?.ended };
}

function isFeed(host) {
  const rule = Object.entries(FEEDS).find(([site]) => host === site || host.endsWith("." + site));
  return !rule || rule[1].test(location.pathname);
}

function stopMedia() {
  for (const media of document.querySelectorAll("video, audio")) media.pause();
}

function hide() {
  shown = null;
  fadeOverlay();
}

// Time spent today, never time left: this must not feel like a countdown.
// Whole minutes only, and nothing during the first one.
function drawTime(site) {
  const minutes = site?.showTime ? Math.floor(site.today / 60) : 0;
  let label = document.getElementById("dt-time");
  if (!minutes) {
    label?.remove();
    return;
  }
  if (!label) {
    label = element("div");
    label.id = "dt-time";
    document.documentElement.append(label);
  }
  const text = `${duration(minutes * 60)} today`;
  if (label.textContent !== text) label.textContent = text;
}

function duration(seconds) {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return "less than a minute";
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

function show(kind, site = {}) {
  shown = kind;
  stopMedia();
  if (kind === "wait") return drawOverlay("One moment...", "", []);

  const leave = element("button", "Leave");
  leave.addEventListener("click", () => browser.runtime.sendMessage({ type: "siteLeave" }));
  const hint = site.nudges[Math.floor(Math.random() * site.nudges.length)] || "";
  const today = element("p", `${site.adult ? "On sites like this" : "Here"} today: ${duration(site.today)}.`);
  if (kind === "block") return drawOverlay("Closed.", hint, [leave]);

  const more = kind === "pause";
  const amount = site.mode === "video" ? `Slide for one ${more ? "more " : ""}video`
    : `Slide for ${site.minutes} ${more ? "more " : ""}minute${site.minutes === 1 ? "" : "s"}`;
  const slide = slider(amount, async () => {
    try {
      await browser.runtime.sendMessage({ type: "siteOpen", host: location.hostname });
      hide();
    } catch {
      showBroken();
    }
  });
  slide.enable(true);
  drawOverlay(kind === "pause" ? "Time for a break." : "Do you want to be here?", hint, [today, slide.track, leave]);
  // Only the break fades in. On the way in, a fade would show the feed first.
  if (kind === "pause") document.getElementById("dt-overlay").classList.add("dt-fade-in");
}

// Without background.js there is no time to go by. Say so, and leave a way in.
function showBroken() {
  shown = "broken";
  stopMedia();
  const reload = element("button", "Reload the page");
  reload.addEventListener("click", () => location.reload());
  const slide = slider("Slide to go in without breaks", () => {
    letIn = true;
    hide();
  });
  slide.enable(true);
  drawOverlay("Rumble Strip is not working here.", "",
    [element("p", "It cannot keep track of the time right now. Reloading the page may help."), slide.track, reload]);
}

let failures = 0; // in a row
let letIn = false; // the user went in although the breaks do not work

async function tryCheck() {
  try {
    await check();
    failures = 0;
    letIn = false;
  } catch (error) {
    // One failure can be a slow start. Five seconds of them is a problem.
    if (++failures === 5) console.warn("Rumble Strip: no contact with the timer", error);
    if (failures >= 5 && !letIn && shown !== "broken") showBroken();
  }
}

async function check() {
  if (!isFeed(location.hostname)) {
    drawTime(null);
    if (overlayUp()) hide();
    return;
  }
  const active = !overlayUp() && (document.visibilityState === "visible" || mediaPlaying());
  const site = await browser.runtime.sendMessage({ type: "siteTick", host: location.hostname, active, video: longVideo() });
  const wanted = site.mode === "off" ? null : site.mode === "block" ? "block"
    : site.open ? null : site.paused ? "pause" : "enter";
  drawTime(wanted === null ? site : null);
  if (wanted === null) {
    if (overlayUp()) hide();
  } else if (wanted !== shown || !document.getElementById("dt-overlay")) {
    show(wanted, site);
  } else {
    stopMedia();
  }
}

document.addEventListener("play", (event) => { if (overlayUp()) event.target.pause?.(); }, true);

// Keys such as arrow down must not scroll the feed behind the overlay.
window.addEventListener("keydown", (event) => {
  if (!overlayUp() || event.ctrlKey || event.altKey || event.metaKey || event.key === "Tab") return;
  if (event.target.closest?.("#dt-overlay")) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
for (const type of ["wheel", "touchmove"]) {
  window.addEventListener(type, (event) => { if (overlayUp()) event.preventDefault(); }, { capture: true, passive: false });
}

if (isFeed(location.hostname)) show("wait");
tryCheck();
setInterval(tryCheck, 1000);
