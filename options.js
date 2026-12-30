"use strict";

const fields = ["model", "budgetMinutes", "allowChannels", "blockChannels", "nudges", "mode", "trustedChannels"];
const byId = (id) => document.getElementById(id);

browser.runtime.sendMessage({ type: "settings" }).then((settings) => {
  for (const field of fields) byId(field).value = settings[field];
});

byId("save").addEventListener("click", async () => {
  const values = Object.fromEntries(fields.map((field) => [field, byId(field).value]));
  values.budgetMinutes = Number(values.budgetMinutes);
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
