"use strict";

const fields = ["model", "budgetMinutes", "allowChannels", "blockChannels", "nudges", "blockTitle", "blockLines", "mode", "trustedChannels", "pauseMinutes", "adultNudges", "showTime"];
const byId = (id) => document.getElementById(id);

browser.runtime.sendMessage({ type: "settings" }).then((settings) => {
  for (const field of fields) byId(field).value = settings[field];
  settings.sites.forEach(addSiteRow);
});

const originOf = (host) => `*://*.${host}/*`;

// The site list saves itself, row by row. The button is needed because the browser
// only lets us ask for access right after a click.
function addSiteRow({ host = "", mode = "limit", adult = false } = {}) {
  const row = document.createElement("div");
  row.className = "site";
  const name = document.createElement("input");
  name.value = host;
  name.placeholder = "example.com";
  name.readOnly = !!host;
  const select = document.createElement("select");
  for (const [value, text] of [["off", "Off"], ["limit", "Limit"], ["block", "Block"]]) {
    select.append(new Option(text, value, false, value === mode));
  }
  const label = document.createElement("label");
  const check = document.createElement("input");
  check.type = "checkbox";
  check.checked = adult;
  label.append(check, " Adult");
  const button = document.createElement("button");
  const status = document.createElement("span");
  const remove = document.createElement("button");
  remove.textContent = "Remove";
  row.append(name, select, label, remove, button, status);
  byId("sites").append(row);

  const refresh = async () => {
    const off = select.value === "off";
    const allowed = !!host && await browser.permissions.contains({ origins: [originOf(host)] });
    button.textContent = host ? "Approve access" : "Add";
    button.hidden = !!host && (off || allowed);
    status.textContent = host && !off && allowed ? "Active" : "";
  };
  const store = () => saveSite({ host, mode: select.value, adult: check.checked });
  button.addEventListener("click", async () => {
    const wanted = host || cleanHost(name.value.trim());
    if (!wanted) {
      status.textContent = "Not a valid site";
      return;
    }
    // Nothing may be awaited before this, or the browser refuses to ask.
    const asked = select.value === "off" ? null : browser.permissions.request({ origins: [originOf(wanted)] });
    host = wanted;
    name.value = host;
    name.readOnly = true;
    await store();
    await asked?.catch(() => {});
    refresh();
  });
  for (const input of [select, check]) {
    input.addEventListener("change", async () => {
      if (!host) return;
      await store();
      refresh();
    });
  }
  remove.addEventListener("click", async () => {
    row.remove();
    if (host) await saveSite({ host, removed: true });
  });
  refresh();
}

async function saveSite(site) {
  const { sites } = await browser.runtime.sendMessage({ type: "settings" });
  const at = sites.findIndex((entry) => entry.host === site.host);
  if (site.removed) sites.splice(at, at < 0 ? 0 : 1);
  else if (at < 0) sites.push(site);
  else sites[at] = site;
  await browser.storage.local.set({ sites });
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

byId("approveAll").addEventListener("click", async () => {
  // Read from the page: nothing may be awaited before the request.
  const origins = [...document.querySelectorAll(".site")]
    .filter((row) => row.querySelector("input").readOnly && row.querySelector("select").value !== "off")
    .map((row) => originOf(row.querySelector("input").value));
  if (origins.length && await browser.permissions.request({ origins }).catch(() => false)) location.reload();
});

byId("addSite").addEventListener("click", () => addSiteRow());

browser.extension.isAllowedIncognitoAccess().then((allowed) => {
  byId("private").textContent = allowed ? "" :
    "Not active in private windows. Turn on “Run in Private Windows” for Defang Tube in about:addons.";
});

byId("save").addEventListener("click", async () => {
  const values = Object.fromEntries(fields.map((field) => [field, byId(field).value]));
  values.budgetMinutes = Number(values.budgetMinutes);
  values.pauseMinutes = Number(values.pauseMinutes) || 5;
  await browser.storage.local.set(values);
  byId("status").textContent = "Saved.";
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
  download("defang-tube-reasons.json", await getReasons());
});

byId("clearReasons").addEventListener("click", async () => {
  await browser.storage.local.remove("reasons");
  await showReasons();
  byId("status").textContent = "Reasons deleted.";
});

showReasons();

// Backup. Cached verdicts and the speed test belong to this PC and are left out.
const BACKUP_KEYS = [...fields, "sites", "labels", "reasons", "stats", "siteStats", "usage"];
const LIST_KEYS = ["sites", "labels", "reasons"];

function download(name, data) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

byId("export").addEventListener("click", async () => {
  download("defang-tube-backup.json", { app: "defang-tube", data: await browser.storage.local.get(BACKUP_KEYS) });
});

byId("import").addEventListener("click", () => byId("importFile").click());
byId("importFile").addEventListener("change", async () => {
  const [file] = byId("importFile").files;
  byId("importFile").value = "";
  if (!file) return;
  try {
    const { app, data } = JSON.parse(await file.text());
    if (app !== "defang-tube" || typeof data !== "object" || !data) throw new Error("not a Defang Tube backup");
    const values = Object.fromEntries(BACKUP_KEYS.filter((key) => key in data).map((key) => [key, data[key]]));
    for (const key of LIST_KEYS) {
      if (key in values && !Array.isArray(values[key])) throw new Error(`"${key}" is damaged`);
    }
    if (values.sites?.some((site) => cleanHost(String(site.host)) !== site.host)) throw new Error("the site list is damaged");
    await browser.storage.local.set(values);
    location.reload();
  } catch (error) {
    byId("status").textContent = `Could not import: ${error.message}.`;
  }
});
