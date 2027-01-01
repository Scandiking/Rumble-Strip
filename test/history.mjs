// Checks the sums behind the statistics page. Usage: node --test test/history.mjs
import test from "node:test";
import assert from "node:assert/strict";
import history from "../history.js";

const { subjectKey, subjectName, shiftDay, weekday, oldestDay, keepFrom, newDay, record, summarise } = history;
const day = (seconds, more = {}) => ({ ...newDay(), watched: { gaming: seconds }, ...more });

test("dates", () => {
  assert.equal(shiftDay("2027-03-01", -1), "2027-02-28");
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
  assert.equal(weekday("2027-01-01"), 4); // a Friday
  assert.equal(oldestDay("2027-05-31", 3), "2027-02-28");
  assert.equal(oldestDay("2027-01-15", 3), "2026-10-15");
  assert.equal(oldestDay("2027-01-15", 12), "2026-01-15");
  assert.deepEqual(Object.keys(keepFrom({ "2026-10-14": 1, "2026-10-15": 1 }, oldestDay("2027-01-15", 3))), ["2026-10-15"]);
  assert.equal(Object.keys(keepFrom({ "1999-01-01": 1 }, oldestDay("2027-01-15", 0))).length, 1);
});

test("subjects come from the helper first, then from YouTube", () => {
  assert.equal(subjectKey("gossip", "Music"), "gossip");
  assert.equal(subjectKey("other", "Gaming"), "gaming");
  assert.equal(subjectName(subjectKey("other", "Science & Technology")), "science & technology");
  assert.equal(subjectName(subjectKey("other", "")), "unsorted");
});

test("events are added to the day", () => {
  const one = newDay();
  record(one, { kind: "stopped" }, 20);
  record(one, { kind: "anyway", why: "filler" }, 20);
  record(one, { kind: "anyway", why: "filler", usedUp: true }, 20);
  record(one, { kind: "anyway", why: "limit" }, 20);
  record(one, { kind: "opened", sorting: "BLOCK" }, 20);
  record(one, { kind: "watched", subject: "constructor", sorting: "BLOCK", seconds: 10, past: 4 }, 20);
  record(one, { kind: "watched", subject: "constructor", sorting: "BLOCK", seconds: 5 }, 2);
  record(one, { kind: "skipped", subject: "news", seconds: 300 }, 20);
  record(one, { kind: "site", site: "tiktok.com", seconds: 30 }, 20);
  assert.deepEqual(one, {
    watched: { constructor: 15 }, skipped: { news: 300 }, skippedCount: 1, stopped: 1, anyway: { filler: 2, limit: 2 },
    opened: { BLOCK: 1 }, sorted: { BLOCK: 15 }, parts: { evening: 10, night: 5 }, past: 4, sites: { "tiktok.com": 30 }
  });
});

test("a period is compared only with a full one before it", () => {
  const stats = {};
  for (let back = 0; back < 14; back++) stats[shiftDay("2027-01-14", -back)] = day(back < 7 ? 60 : 120);
  const week = summarise({ stats, today: "2027-01-14", length: 7 });
  assert.equal(week.watched, 420);
  assert.equal(week.before, 840);
  assert.equal(summarise({ stats, today: "2027-01-14", length: 30 }).before, null);
  delete stats["2027-01-01"];
  assert.equal(summarise({ stats, today: "2027-01-14", length: 7 }).before, null);
});

test("weekdays need three weeks, and count days without videos", () => {
  const stats = { "2027-01-03": day(600), "2027-01-10": day(600), "2027-01-17": day(0) };
  assert.equal(summarise({ stats, today: "2027-01-23", length: 7 }).weekdays, null);
  const { weekdays } = summarise({ stats, today: "2027-01-24", length: 7 });
  assert.equal(weekdays[6], 400);
  assert.equal(weekdays[0], 0);
});

test("limit, sites and days from older versions", () => {
  const stats = {
    "2027-01-01": day(60), // from before the details were saved
    "2027-01-02": day(60, { sorted: { MIDDLE: 60 }, past: 30, sites: { adult: 50, "x.com": 20 } }),
    "2027-01-03": { ...newDay(), sites: { "x.com": 5 } }
  };
  const all = summarise({ stats, today: "2027-01-03", length: 0 });
  assert.deepEqual([all.daysWithin, all.daysPast, all.past], [1, 1, 30]);
  assert.deepEqual([all.sites, all.adult], [[["x.com", 25]], 50]);
  assert.equal(all.detailsFrom, "2027-01-02");
  assert.equal(summarise({ today: "2027-01-03", length: 30 }).watched, 0);
});
