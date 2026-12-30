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
