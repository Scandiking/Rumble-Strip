"use strict";

// The introduction, shown once after installing. It can be opened again from the settings.

const byId = (id) => document.getElementById(id);
const steps = [...document.querySelectorAll("section")];
let current = 0;

function show(index, focus = true) {
  current = index;
  steps.forEach((step, number) => { step.hidden = number !== index; });
  const last = index === steps.length - 1;
  byId("step").textContent = `${index + 1} of ${steps.length}`;
  byId("back").hidden = index === 0;
  byId("skip").hidden = last;
  byId("next").textContent = last ? "Open YouTube" : "Next";
  // Screen readers then read the new heading.
  if (focus) steps[index].querySelector("h1").focus();
  scrollTo(0, 0);
}

byId("back").addEventListener("click", () => show(current - 1));
byId("next").addEventListener("click", () => {
  if (current < steps.length - 1) show(current + 1);
  else if (byId("budgetMinutes").reportValidity()) location.assign("https://www.youtube.com/");
});

// The real stop screen, with the real slider
byId("try").addEventListener("click", () => {
  const close = (text) => {
    fadeOverlay();
    byId("tried").textContent = text;
    byId("try").focus();
  };
  const slide = slider("Slide to watch", () => close("That is all there is to it."));
  slide.enable(true);
  const home = element("button", "Go home");
  home.className = "dt-home";
  home.addEventListener("click", () => close("Good choice. That always works too."));
  drawOverlay("In between.", "Is there something you would rather do?", [element("p", "Drag the slider all the way, or go home. A quick click does nothing, so you cannot do it by accident."), slide.track, home]);
  slide.track.querySelector(".dt-thumb").focus();
});

browser.runtime.sendMessage({ type: "settings" }).then(({ budgetMinutes, theme, allowChannels }) => {
  const channels = byId("allowChannels");
  channels.value = allowChannels;
  channels.addEventListener("input", () => browser.storage.local.set({ allowChannels: channels.value }));
  const limit = byId("budgetMinutes");
  limit.value = budgetMinutes;
  limit.addEventListener("change", () => {
    if (limit.checkValidity()) browser.storage.local.set({ budgetMinutes: Number(limit.value) });
  });
  for (const radio of document.querySelectorAll('[name="theme"]')) {
    radio.checked = radio.value === theme;
    // ui.js changes the look when the setting changes.
    radio.addEventListener("change", () => browser.storage.local.set({ theme: radio.value }));
  }
});

show(0, false);
