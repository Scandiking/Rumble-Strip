"use strict";

// Puts the description, and the channel if the user wants it, under each title in YouTube's
// lists. The lists do not contain the description, so it is fetched, but only for videos near
// the screen. The request is sent without cookies, so it is not tied to the user's account.

const LIST_ITEMS = "yt-lockup-view-model, ytd-video-renderer, ytd-playlist-video-renderer";
const details = new Map(); // video ID -> promise

// The channel is always filled in, and classic.css hides it unless the setting is on.
const setChannels = (value) => { document.documentElement.dataset.dtChannels = value === "on" ? "on" : "off"; };
browser.storage.local.get("showChannel").then(({ showChannel }) => setChannels(showChannel)).catch(() => {});
browser.storage.onChanged.addListener(({ showChannel }) => { if (showChannel) setChannels(showChannel.newValue); });

async function fetchDetails(id) {
  try {
    const clientVersion = window.wrappedJSObject?.ytcfg?.get("INNERTUBE_CLIENT_VERSION") || "2.20261201.00.00";
    const response = await fetch(`${location.origin}/youtubei/v1/player?prettyPrint=false`, {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId: id, context: { client: { clientName: "WEB", clientVersion } } })
    });
    const { videoDetails } = await response.json();
    return {
      channel: videoDetails?.author || "",
      text: (videoDetails?.shortDescription || "").replace(/\s+/g, " ").trim().slice(0, 400)
    };
  } catch (error) {
    console.warn("Rumble Strip: no description", error);
    return { channel: "", text: "" };
  }
}

function describe(item) {
  const box = item.getBoundingClientRect();
  if (!box.width || box.bottom < -500 || box.top > innerHeight + 500) return;
  const url = item.querySelector('a[href^="/watch"]')?.href;
  const id = url && new URL(url).searchParams.get("v");
  let about = item.querySelector(":scope > .dt-about");
  // YouTube reuses these elements for other videos.
  if (!id || about?.dataset.id === id) return;
  if (!about) {
    const channel = document.createElement("p");
    channel.className = "dt-channel";
    about = document.createElement("p");
    about.className = "dt-about";
    item.append(channel, about);
  }
  const channel = about.previousElementSibling;
  about.dataset.id = id;
  about.textContent = channel.textContent = "";
  if (!details.has(id)) details.set(id, fetchDetails(id));
  details.get(id).then((video) => {
    if (about.dataset.id !== id) return;
    channel.textContent = video.channel;
    about.textContent = video.text;
  });
}

// No endless feed: 50 videos at a time. The rest is hidden, and so is the element that makes
// YouTube load more when it comes into view.
const PAGE_SIZE = 50;
const limits = new Map(); // address -> how many videos the user has asked for

function limitList(list, rows) {
  const limit = limits.get(location.href) || PAGE_SIZE;
  let count = 0;
  for (const row of rows) {
    const full = count >= limit;
    row.toggleAttribute("data-dt-over", full);
    if (!full && row.checkVisibility() && (row.matches(LIST_ITEMS) || row.querySelector(LIST_ITEMS))) count++;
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
    if (list.checkVisibility()) limitList(list, [...list.querySelectorAll(":scope > #contents > *")].filter((row) => !isLoader(row)));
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
  const root = document.documentElement;
  root.style.setProperty("--dt-list-left", `${left}px`);
  root.style.setProperty("--dt-list-width", `${width}px`);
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
