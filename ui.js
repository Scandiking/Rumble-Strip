"use strict";

// Overlay and slider, shared by content.js (YouTube) and sites.js (other sites).

// The look is chosen in the settings: flat, asphalt (asphalt.css) or office (office.css).
const setTheme = (theme) => { document.documentElement.dataset.dtTheme = ["asphalt", "office"].includes(theme) ? theme : "flat"; };
browser.storage.local.get("theme").then(({ theme }) => setTheme(theme)).catch(() => {});
browser.storage.onChanged.addListener(({ theme }) => { if (theme) setTheme(theme.newValue); });

function removeOverlay() {
  document.getElementById("dt-overlay")?.remove();
}

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

// A short message when something went wrong. It goes away by itself.
function showNotice(text) {
  document.getElementById("dt-notice")?.remove();
  const notice = element("div", text);
  notice.id = "dt-notice";
  notice.setAttribute("role", "alert");
  document.documentElement.append(notice);
  setTimeout(() => notice.remove(), 12000);
}

function fadeOverlay() {
  const overlay = document.getElementById("dt-overlay");
  if (!overlay) return;
  overlay.removeAttribute("id"); // a new overlay may open while this one fades
  overlay.className = "dt-overlay-out";
  setTimeout(() => overlay.remove(), 250);
}

function drawOverlay(heading, nudge, children) {
  removeOverlay();
  // A fullscreen video would cover the overlay.
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const overlay = element("div");
  overlay.id = "dt-overlay";
  const hint = element("p", nudge);
  hint.className = "dt-nudge";
  // Text to the left, everything you can click or fill in to the right.
  const text = element("div");
  text.className = "dt-text";
  const controls = element("div");
  controls.className = "dt-controls";
  const isText = (child) => child.matches("p, h2");
  text.append(element("h1", heading), hint, ...children.filter(isText));
  controls.append(...children.filter((child) => !isText(child)));
  const box = element("div");
  box.className = "dt-box";
  box.append(text, controls);
  overlay.append(box);
  for (const type of ["keydown", "keyup", "keypress"]) {
    overlay.addEventListener(type, (event) => event.stopPropagation());
  }
  document.documentElement.append(overlay);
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
