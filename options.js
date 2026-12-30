"use strict";

const fields = ["model", "budgetMinutes", "allowChannels", "blockChannels"];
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
