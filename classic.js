"use strict";

// Puts the description, tags, and the channel if the user wants it, under each title in YouTube's
// lists. The lists do not contain the description, so it is fetched, but only for videos near
// the screen. The request is sent without cookies, so it is not tied to the user's account.

const LIST_ITEMS = "yt-lockup-view-model, ytd-video-renderer, ytd-playlist-video-renderer";
const details = new Map(); // video ID -> promise

// The channel is always filled in, and classic.css hides it unless the setting is on.
const setChannels = (value) => { document.documentElement.dataset.dtChannels = value === "on" ? "on" : "off"; };
browser.storage.local.get("showChannel").then(({ showChannel }) => setChannels(showChannel)).catch(() => {});
browser.storage.onChanged.addListener(({ showChannel }) => { if (showChannel) setChannels(showChannel.newValue); });

// The same for the tags, which are shown unless the user turns them off.
const setTags = (value) => { document.documentElement.dataset.dtTags = value === "off" ? "off" : "on"; };
browser.storage.local.get("showTags").then(({ showTags }) => setTags(showTags)).catch(() => {});
browser.storage.onChanged.addListener((changes) => {
  if (changes.showTags) setTags(changes.showTags.newValue);
  // A video or channel was sorted, so what the lists say may be out of date. describe() fills them in again.
  if (["labels", "mode", "model", "allowChannels", "trustedChannels", "blockChannels", "sorting"].some((key) => changes[key]) ||
    Object.keys(changes).some((key) => key.startsWith("v:"))) {
    document.querySelectorAll(".dt-about").forEach((about) => { delete about.dataset.id; });
  }
});

// A frame from the middle of the video, picked by YouTube and not by the channel. Off unless
// the user wants it, and then nothing is fetched.
let stills = false;
const setStills = (value) => {
  stills = value === "on";
  if (!stills) document.querySelectorAll(".dt-still").forEach((still) => still.remove());
};
browser.storage.local.get("showStill").then(({ showStill }) => setStills(showStill)).catch(() => {});
browser.storage.onChanged.addListener(({ showStill }) => { if (showStill) setStills(showStill.newValue); });

const OWN_LINK = 'a[href^="/watch"]:not(.dt-still)';

function showStillFor(item, id) {
  let still = item.querySelector(":scope > .dt-still");
  if (still?.dataset.id === id) return;
  still?.remove();
  still = document.createElement("a");
  still.className = "dt-still";
  still.dataset.id = id;
  still.href = `/watch?v=${id}`;
  // The title is the same link, so the keyboard and screen readers can skip this one.
  still.tabIndex = -1;
  still.setAttribute("aria-hidden", "true");
  still.addEventListener("click", (event) => {
    if (event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    const link = item.querySelector(`h3 ${OWN_LINK}, ${OWN_LINK}#video-title`);
    if (!link) return;
    event.preventDefault();
    link.click(); // YouTube then opens it without loading the whole page
  });
  const image = document.createElement("img");
  image.alt = "";
  image.referrerPolicy = "no-referrer";
  // Without a still, YouTube sends a small grey picture instead.
  image.addEventListener("load", () => { if (image.naturalWidth <= 120) still.replaceChildren(); });
  image.addEventListener("error", () => still.replaceChildren());
  image.src = `https://i.ytimg.com/vi/${id}/mq2.jpg`;
  still.append(image);
  item.append(still);
}

async function fetchDetails(id) {
  try {
    const clientVersion = window.wrappedJSObject?.ytcfg?.get("INNERTUBE_CLIENT_VERSION") || "2.20261201.00.00";
    const response = await fetch(`${location.origin}/youtubei/v1/player?prettyPrint=false`, {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId: id, context: { client: { clientName: "WEB", clientVersion } } })
    });
    const { videoDetails, microformat } = await response.json();
    return {
      title: videoDetails?.title || "",
      tags: videoDetails?.keywords || [],
      category: microformat?.playerMicroformatRenderer?.category || "",
      channel: videoDetails?.author || "",
      text: (videoDetails?.shortDescription || "").replace(/\s+/g, " ").trim().slice(0, 400)
    };
  } catch (error) {
    console.warn("Rumble Strip: no description", error);
    return { title: "", tags: [], category: "", channel: "", text: "" };
  }
}

function describe(item) {
  const box = item.getBoundingClientRect();
  if (!box.width || box.bottom < -500 || box.top > innerHeight + 500) return;
  const url = item.querySelector(OWN_LINK)?.href;
  const id = url && new URL(url).searchParams.get("v");
  let about = item.querySelector(":scope > .dt-about");
  if (id && stills) showStillFor(item, id);
  // YouTube reuses these elements for other videos.
  if (!id || about?.dataset.id === id) return;
  if (!about) {
    const channel = document.createElement("p");
    channel.className = "dt-channel";
    about = document.createElement("p");
    about.className = "dt-about";
    const tags = document.createElement("ul");
    tags.className = "dt-tags";
    item.append(channel, about, tags);
  }
  const channel = about.previousElementSibling;
  const oldTags = about.nextElementSibling;
  about.dataset.id = id;
  about.textContent = channel.textContent = "";
  oldTags.replaceChildren();
  if (!details.has(id)) details.set(id, fetchDetails(id));
  details.get(id).then((video) => {
    if (about.dataset.id !== id) return;
    channel.textContent = video.channel;
    about.textContent = video.text;
    // Only what is already known. The lists never start the helper.
    return browser.runtime.sendMessage({ type: "known", video: { id, channel: video.channel } }).catch(() => null).then((answer) => {
      if (about.dataset.id === id) about.nextElementSibling.replaceWith(tagList(answer?.verdict, answer?.category, video));
    });
  });
}

// No endless feed: 50 videos at a time. The rest is hidden, and so is the element that makes
// YouTube load more when it comes into view.
const PAGE_SIZE = 50;
const limits = new Map(); // address -> how many videos the user has asked for

// A warning after every tenth video in the feed, in random order.
const WARN_EVERY = 10;
let warnings = [];
const setWarnings = (text) => {
  warnings = text.split("\n").map((line) => line.trim()).filter(Boolean)
    .map((line) => [Math.random(), line]).sort(([a], [b]) => a - b).map(([, line]) => line);
};
browser.runtime.sendMessage({ type: "settings" }).then(({ feedLines }) => setWarnings(feedLines)).catch(() => {});
browser.storage.onChanged.addListener(({ feedLines }) => { if (feedLines) setWarnings(feedLines.newValue || ""); });

// It lies inside the row, since YouTube keeps track of the rows themselves.
function warn(row, text) {
  let warning = row.querySelector(":scope > .dt-warning");
  if (!text) {
    warning?.remove();
    return;
  }
  if (!warning) {
    warning = document.createElement("p");
    warning.className = "dt-warning";
    row.append(warning);
  }
  if (warning.textContent !== text) warning.textContent = text;
}

function limitList(list, rows, feed = false) {
  const limit = limits.get(location.href) || PAGE_SIZE;
  let count = 0;
  for (const row of rows) {
    const full = count >= limit;
    row.toggleAttribute("data-dt-over", full);
    const counts = !full && row.checkVisibility() && (row.matches(LIST_ITEMS) || row.querySelector(LIST_ITEMS));
    if (counts) count++;
    // Not after the last one, where the button is
    const due = feed && warnings.length && counts && count % WARN_EVERY === 0 && count < limit;
    if (feed) warn(row, due ? warnings[(count / WARN_EVERY - 1) % warnings.length] : "");
  }
  const loader = list.querySelector(":scope > #contents > ytd-continuation-item-renderer");
  const full = count >= limit;
  loader?.toggleAttribute("data-dt-over", full);
  let more = list.querySelector(":scope > .dt-more");
  if (!full || !(loader || rows.some((row) => row.hasAttribute("data-dt-over")))) {
    more?.remove();
    return;
  }
  if (!more) {
    more = document.createElement("div");
    more.className = "dt-more";
    const button = document.createElement("button");
    button.textContent = `Show ${PAGE_SIZE} more`;
    button.addEventListener("click", () => {
      limits.set(location.href, (limits.get(location.href) || PAGE_SIZE) + PAGE_SIZE);
      limitLists();
    });
    more.append(document.createElement("p"), button);
    list.append(more);
  }
  const text = `That was ${limit} videos. You clicked none. Time for reflection?`;
  if (more.firstChild.textContent !== text) more.firstChild.textContent = text;
}

const isLoader = (row) => row.matches("ytd-continuation-item-renderer");

function limitLists() {
  // Home, subscriptions and the videos of a channel
  for (const list of document.querySelectorAll("ytd-rich-grid-renderer")) {
    if (list.checkVisibility()) limitList(list, [...list.querySelectorAll(":scope > #contents > *")].filter((row) => !isLoader(row)), !list.closest('[page-subtype="channels"]'));
  }
  // Search: the results come in several sections
  const search = document.querySelector("ytd-search ytd-section-list-renderer");
  if (search?.checkVisibility()) limitList(search, [...search.querySelectorAll(":scope > #contents > ytd-item-section-renderer > #contents > *")].filter((row) => !isLoader(row)));
}

// The search box gets the same left edge and width as the list below it (see classic.css).
function alignSearch() {
  const list = [...document.querySelectorAll('ytd-browse[page-subtype="home"] ytd-rich-grid-renderer > #contents, ytd-search ytd-section-list-renderer > #contents')]
    .find((node) => node.checkVisibility() && node.offsetWidth);
  if (!list) return;
  const style = getComputedStyle(list);
  const left = list.getBoundingClientRect().left + parseFloat(style.paddingLeft);
  const width = list.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  // The box stops before the first button to the right, if the list is wider than that.
  const buttons = [...document.querySelectorAll("ytd-masthead #end #buttons > *")].map((button) => button.getBoundingClientRect()).filter((box) => box.width);
  const end = buttons.length ? Math.min(...buttons.map((box) => box.left)) : document.documentElement.clientWidth - 80;
  const root = document.documentElement;
  root.style.setProperty("--dt-list-left", `${left}px`);
  root.style.setProperty("--dt-list-width", `${Math.max(200, Math.min(width, end - 16 - left))}px`);
  root.toggleAttribute("data-dt-aligned", true);
}

setInterval(() => {
  if (document.visibilityState !== "visible") return;
  limitLists();
  alignSearch();
  document.querySelectorAll(LIST_ITEMS).forEach(describe);
}, 500);

// The progress bar is stretched to both edges of the video (see classic.css). YouTube still
// works out clicks from the width it set itself, so the mouse position is translated for it.
// In a block, since all content scripts share their names.
{
  let player = null;

  const measure = () => {
    const bar = player.querySelector(".ytp-progress-bar");
    if (!bar?.offsetWidth) return;
    const outer = player.getBoundingClientRect();
    const inner = bar.getBoundingClientRect();
    const stretch = outer.width / inner.width;
    const wide = stretch > 1.0001;
    player.style.setProperty("--dt-stretch", wide ? stretch : 1);
    // The point that stays in place when both ends reach the edges
    player.style.setProperty("--dt-origin", wide ? `${(inner.left - outer.left) / (stretch - 1)}px` : "50%");
  };
  const resized = new ResizeObserver(measure);

  setInterval(() => {
    const found = document.getElementById("movie_player");
    const bar = found?.querySelector(".ytp-progress-bar");
    if (!bar || found === player) return;
    resized.disconnect();
    player = found;
    resized.observe(player);
    resized.observe(bar);
  }, 500);

  let dragging = false;

  function translateMouse(event) {
    if (!event.isTrusted || !player) return;
    const bar = player.querySelector(".ytp-progress-bar");
    const inside = !!bar?.contains(event.target);
    if (event.type === "mousedown") dragging = inside;
    const ours = inside || dragging;
    if (event.type === "mouseup") dragging = false;
    if (!ours) return;
    const outer = player.getBoundingClientRect();
    const inner = bar.getBoundingClientRect();
    const clientX = inner.left + (event.clientX - outer.left) / outer.width * inner.width;
    event.stopImmediatePropagation();
    const { bubbles, cancelable, composed, detail, clientY, screenY, button, buttons, relatedTarget, ctrlKey, shiftKey, altKey, metaKey } = event;
    const copy = new event.constructor(event.type, {
      bubbles, cancelable, composed, detail, clientX, clientY, screenX: event.screenX + clientX - event.clientX, screenY,
      button, buttons, relatedTarget, ctrlKey, shiftKey, altKey, metaKey,
      ...(event.pointerId === undefined ? {} : { pointerId: event.pointerId, pointerType: event.pointerType, isPrimary: event.isPrimary })
    });
    if (!event.target.dispatchEvent(copy)) event.preventDefault();
  }
  for (const type of ["mousedown", "mousemove", "mouseup", "pointerdown", "pointermove", "pointerup"]) {
    window.addEventListener(type, translateMouse, true);
  }
}

// The traffic lights in the Asphalt look (see asphalt.css): one on the play button, and a big one
// in the middle of the video. The big one flashes on play and pause, and stays while loading.
{
  const LOST_AFTER = 10000; // loading this long counts as a lost connection
  let waitingSince = 0;

  const lightFor = (player, video) => {
    const waiting = !video.paused && !video.ended && video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA;
    if (!waiting) waitingSince = 0;
    else waitingSince ||= Date.now();
    if (!navigator.onLine || video.error || player.querySelector(".ytp-error")?.checkVisibility()) return "red";
    if (waiting) return Date.now() - waitingSince > LOST_AFTER ? "red" : "wait";
    return video.paused || video.ended ? "yellow" : "green";
  };
  const update = () => {
    const player = document.getElementById("movie_player");
    const video = player?.querySelector("video");
    if (!video) return;
    const light = lightFor(player, video);
    if (player.dataset.dtLight !== light) player.dataset.dtLight = light;
    // Red covers the picture only when the video has stopped, and never YouTube's own error text.
    const stuck = waitingSince > 0 && !player.querySelector(".ytp-error")?.checkVisibility();
    const middle = player.querySelector(":scope > .dt-light");
    if (stuck && middle?.dataset.show !== "stay") showMiddle(player, "stay");
    else if (!stuck && middle?.dataset.show === "stay") middle.remove();
  };
  // A new element each time, so the animation starts over.
  function showMiddle(player, show) {
    player.querySelector(":scope > .dt-light")?.remove();
    const middle = document.createElement("div");
    middle.className = "dt-light";
    middle.dataset.show = show;
    middle.setAttribute("aria-hidden", "true");
    middle.append(...["red", "amber", "green"].map((colour) => {
      const lamp = document.createElement("span");
      lamp.className = `dt-lamp-${colour}`;
      return lamp;
    }));
    if (show === "flash") middle.addEventListener("animationend", () => middle.remove());
    player.append(middle);
  }
  function flash(event) {
    const player = document.getElementById("movie_player");
    if (!player?.contains(event.target) || event.target.seeking) return;
    update();
    if (player.querySelector(":scope > .dt-light")?.dataset.show !== "stay") showMiddle(player, "flash");
  }
  document.addEventListener("play", flash, true);
  document.addEventListener("pause", flash, true);
  for (const type of ["play", "playing", "pause", "waiting", "seeked", "ended", "error"]) document.addEventListener(type, update, true);
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  setInterval(update, 500);
}
