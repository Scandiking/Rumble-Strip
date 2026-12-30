"use strict";

const fields = ["model", "budgetMinutes", "allowChannels", "blockChannels", "nudges", "mode", "trustedChannels", "pauseMinutes", "adultNudges"];
const byId = (id) => document.getElementById(id);

browser.runtime.sendMessage({ type: "settings" }).then((settings) => {
  for (const field of fields) byId(field).value = settings[field];
  settings.sites.forEach(addSiteRow);
});

function addSiteRow({ host = "", mode = "limit", adult = false } = {}) {
  const row = document.createElement("div");
  row.className = "site";
  const name = document.createElement("input");
  name.value = host;
  name.placeholder = "example.com";
  const select = document.createElement("select");
  for (const [value, text] of [["off", "Off"], ["limit", "Limit"], ["block", "Block"]]) {
    select.append(new Option(text, value, false, value === mode));
  }
  const label = document.createElement("label");
  const check = document.createElement("input");
  check.type = "checkbox";
  check.checked = adult;
  label.append(check, " Adult");
  row.append(name, select, label);
  byId("sites").append(row);
}

// Accepts "example.com" and full addresses. YouTube has its own rules.
function cleanHost(text) {
  try {
    const host = new URL(text.includes("://") ? text : `https://${text}`).hostname.replace(/^www\./, "");
    return host.includes(".") && !/(^|\.)youtube\.com$/.test(host) ? host : "";
  } catch {
    return "";
  }
}

function readSites() {
  const sites = [];
  const wrong = [];
  for (const row of document.querySelectorAll(".site")) {
    const [name, check] = row.querySelectorAll("input");
    const text = name.value.trim();
    if (!text) continue;
    const host = cleanHost(text);
    if (!host) wrong.push(text);
    else if (!sites.some((site) => site.host === host)) {
      sites.push({ host, mode: row.querySelector("select").value, adult: check.checked });
    }
  }
  return { sites, wrong };
}

byId("addSite").addEventListener("click", () => addSiteRow());

browser.extension.isAllowedIncognitoAccess().then((allowed) => {
  byId("private").textContent = allowed ? "" :
    "Not active in private windows. Turn on “Run in Private Windows” for Defang Tube in about:addons.";
});

byId("save").addEventListener("click", async () => {
  // Must be the first thing that happens, or the browser refuses to ask.
  const { sites, wrong } = readSites();
  const origins = sites.filter((site) => site.mode !== "off").map((site) => `*://*.${site.host}/*`);
  const granted = origins.length ? await browser.permissions.request({ origins }).catch(() => false) : true;
  const values = Object.fromEntries(fields.map((field) => [field, byId(field).value]));
  values.budgetMinutes = Number(values.budgetMinutes);
  values.pauseMinutes = Number(values.pauseMinutes) || 5;
  values.sites = sites;
  await browser.storage.local.set(values);
  byId("status").textContent = "Saved." +
    (granted ? "" : " Access was not approved, so new sites are not active.") +
    (wrong.length ? ` Not a valid site: ${wrong.join(", ")}.` : "");
  showSpeed();
});

byId("clear").addEventListener("click", async () => {
  const all = await browser.storage.local.get(null);
  await browser.storage.local.remove(Object.keys(all).filter((key) => key.startsWith("v:")));
  byId("status").textContent = "Cache cleared.";
});

byId("clearLabels").addEventListener("click", async () => {
  const { labels = [] } = await browser.storage.local.get("labels");
  await browser.storage.local.remove("labels");
  byId("status").textContent = `Labels forgotten: ${labels.length}.`;
});

async function showSpeed() {
  const { speedTest, testing, mode } = await browser.runtime.sendMessage({ type: "status" });
  let text = "Not tested yet.";
  if (testing) text = "Testing the model. Loading it can take a few minutes...";
  else if (speedTest?.error) text = `The model did not answer (${speedTest.error}).`;
  else if (speedTest) text = `The model needs ${speedTest.seconds.toFixed(1)} s per video.`;
  if (!testing) text += mode === "ask" ? " You are asked about each video." : " The model judges each video.";
  byId("speed").textContent = text;
  byId("speedTest").disabled = testing;
}

byId("speedTest").addEventListener("click", () => {
  browser.runtime.sendMessage({ type: "speedTest" }).then(showSpeed);
  showSpeed();
});

setInterval(showSpeed, 2000);
showSpeed();

async function getReasons() {
  return (await browser.storage.local.get("reasons")).reasons || [];
}

async function showReasons() {
  const items = (await getReasons()).reverse().map((entry) => {
    const item = document.createElement("li");
    const outcome = { watched: "Watched", home: "Went home", no: "Not useful" }[entry.outcome];
    item.textContent = `${new Date(entry.time).toLocaleString()} | ${outcome} | ` +
      `${entry.title || entry.id} (${entry.channel || "unknown channel"})` +
      (entry.reason ? `: ${entry.reason}` : "");
    return item;
  });
  byId("reasons").replaceChildren(...items);
}

byId("exportReasons").addEventListener("click", async () => {
  const blob = new Blob([JSON.stringify(await getReasons(), null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "defang-tube-reasons.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
});

byId("clearReasons").addEventListener("click", async () => {
  await browser.storage.local.remove("reasons");
  await showReasons();
  byId("status").textContent = "Reasons deleted.";
});

showReasons();
