"use strict";

// Puts the description under each title in YouTube's lists. The lists do not contain it,
// so it is fetched, but only for videos near the screen. The request is sent without
// cookies, so it is not tied to the user's account.

const LIST_ITEMS = "yt-lockup-view-model, ytd-video-renderer, ytd-playlist-video-renderer";
const descriptions = new Map(); // video ID -> promise

async function fetchDescription(id) {
  try {
    const clientVersion = window.wrappedJSObject?.ytcfg?.get("INNERTUBE_CLIENT_VERSION") || "2.20261201.00.00";
    const response = await fetch(`${location.origin}/youtubei/v1/player?prettyPrint=false`, {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId: id, context: { client: { clientName: "WEB", clientVersion } } })
    });
    const { videoDetails } = await response.json();
    return (videoDetails?.shortDescription || "").replace(/\s+/g, " ").trim().slice(0, 400);
  } catch (error) {
    console.warn("Rumble Strip: no description", error);
    return "";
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
    about = document.createElement("p");
    about.className = "dt-about";
    item.append(about);
  }
  about.dataset.id = id;
  about.textContent = "";
  if (!descriptions.has(id)) descriptions.set(id, fetchDescription(id));
  descriptions.get(id).then((text) => { if (about.dataset.id === id) about.textContent = text; });
}

setInterval(() => {
  if (document.visibilityState === "visible") document.querySelectorAll(LIST_ITEMS).forEach(describe);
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
