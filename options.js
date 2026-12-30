"use strict";

const fields = ["model", "budgetMinutes", "allowChannels", "blockChannels", "nudges"];
const byId = (id) => document.getElementById(id);

browser.runtime.sendMessage({ type: "settings" }).then((settings) => {
  for (const field of fields) byId(field).value = settings[field];
});

byId("save").addEventListener("click", async () => {
  const values = Object.fromEntries(fields.map((field) => [field, byId(field).value]));
  values.budgetMinutes = Number(values.budgetMinutes);
  await browser.storage.local.set(values);
  byId("status").textContent = "Saved.";
});

byId("clear").addEventListener("click", async () => {
  const all = await browser.storage.local.get(null);
  await browser.storage.local.remove(Object.keys(all).filter((key) => key.startsWith("v:")));
  byId("status").textContent = "Cache cleared.";
});

async function getReasons() {
  return (await browser.storage.local.get("reasons")).reasons || [];
}

async function showReasons() {
  const items = (await getReasons()).reverse().map((entry) => {
    const item = document.createElement("li");
    const outcome = entry.outcome === "watched" ? "Watched" : "Went home";
    item.textContent = `${new Date(entry.time).toLocaleString()} | ${outcome} | ` +
      `${entry.title || entry.id} (${entry.channel || "unknown channel"}): ${entry.reason}`;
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
