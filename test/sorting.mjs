// Checks how the user's own choices work on top of the model's answer. Usage: node --test test/sorting.mjs
import test from "node:test";
import assert from "node:assert/strict";
import classifier from "../classifier.js";

const { CATEGORIES, applySorting, applyTrust, applyLabels } = classifier;
const decide = (category, { sorting = {}, trusted = "", labels = [], video = { id: "new", channel: "Someone" } } = {}) =>
  applyLabels(applyTrust(applySorting({ category, verdict: CATEGORIES[category] }, sorting), trusted, video.channel), labels, video).verdict;

test("without choices, the standard counts", () => {
  for (const [category, verdict] of Object.entries(CATEGORIES)) assert.equal(decide(category), verdict);
});

test("a moved kind changes only that kind", () => {
  const sorting = { gaming: "ALLOW", news: "BLOCK" };
  assert.deepEqual(["gaming", "news", "sport"].map((kind) => decide(kind, { sorting })), ["ALLOW", "BLOCK", "BLOCK"]);
});

test("damaged values are ignored", () => {
  assert.equal(decide("gaming", { sorting: { gaming: "maybe" } }), "BLOCK");
  assert.equal(decide("gaming", { sorting: null }), "BLOCK");
});

test("trusted channels play, except what the user calls filler", () => {
  assert.equal(decide("news", { trusted: "someone" }), "ALLOW");
  assert.equal(decide("news", { trusted: "someone", sorting: { news: "BLOCK" } }), "BLOCK");
  assert.equal(decide("gaming", { trusted: "someone", sorting: { gaming: "MIDDLE" } }), "ALLOW");
});

test("a label covers similar videos, except in kinds that are filler", () => {
  const labels = [{ id: "old", channel: "Someone", category: "gaming", verdict: "ALLOW" }];
  assert.equal(decide("gaming", { labels }), "BLOCK");
  assert.equal(decide("gaming", { labels, sorting: { gaming: "MIDDLE" } }), "ALLOW");
  assert.equal(decide("gaming", { labels, video: { id: "old", channel: "Someone" } }), "ALLOW");
});
