"use strict";

// Names and sums for the statistics. Used by background.js, which saves them, by content.js
// for the panel next to the video, by statistics.js for the page, and by test/history.mjs.

const CATEGORY_NAMES = {
  howto: "how-to", course: "lectures", documentary: "documentaries", popular_science: "popular science",
  news: "news", productivity: "productivity", style: "style", self_help: "self-help",
  serious_talk: "talks", music: "music", entertainment: "entertainment", unsure: "unsorted",
  feud: "feuds", conspiracy: "conspiracies", gossip: "gossip", gaming: "gaming", sport: "sport", talk_show: "celebrity shows",
  challenge: "challenges", reaction: "reactions", brainrot: "brainrot", other: "unsorted"
};

const LABELS = { ALLOW: "Useful", MIDDLE: "In between", BLOCK: "Filler" };

// When the user sorts, there is no category from the helper. Then YouTube's own is used, with
// our name where the two mean the same.
const YOUTUBE_SUBJECTS = {
  "Howto & Style": "howto", "News & Politics": "news", Music: "music", Entertainment: "entertainment", Gaming: "gaming", Sports: "sport"
};
const subjectKey = (category, youtube) =>
  category && category !== "other" ? category : YOUTUBE_SUBJECTS[youtube] || (youtube ? `yt:${youtube}` : "other");
const subjectName = (key) => key.startsWith("yt:") ? key.slice(3).toLowerCase() : CATEGORY_NAMES[key] || CATEGORY_NAMES.other;

function duration(seconds) {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return "under a minute";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

// Days are written as 2027-01-31. Counted in UTC, so summer time cannot skip or repeat one.
function shiftDay(day, days) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
const weekday = (day) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday is 0
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

// The first day to keep. 0 months means that nothing is deleted.
function oldestDay(today, months) {
  if (!months) return "";
  const [year, month, day] = today.split("-").map(Number);
  const last = new Date(Date.UTC(year, month - months, 0)).getUTCDate(); // 31 May minus 3 months is 28 February
  return new Date(Date.UTC(year, month - 1 - months, Math.min(day, last))).toISOString().slice(0, 10);
}
const keepFrom = (days, oldest) => Object.fromEntries(Object.entries(days).filter(([day]) => day >= oldest));

// Tags and channels can have any name, also "constructor".
function addTo(sums, key, amount) {
  sums[key] = (Object.hasOwn(sums, key) ? sums[key] : 0) + amount;
}

const partOfDay = (hour) => hour < 6 ? "night" : hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";

const newDay = () => ({ watched: {}, skipped: {}, skippedCount: 0 });

// Adds one event to a day. Sums only, never a list of videos.
// sorting is how the video was opened: ALLOW, MIDDLE, BLOCK or MUSIC.
function record(day, { kind, subject = "other", sorting, seconds = 0, past = 0, why, usedUp, site }, hour) {
  if (kind === "site") {
    addTo(day.sites ??= {}, site, seconds);
  } else if (kind === "watched") {
    addTo(day.watched, subject, seconds);
    addTo(day.sorted ??= {}, sorting, seconds);
    addTo(day.parts ??= {}, partOfDay(hour), seconds);
    if (past > 0) day.past = (day.past || 0) + past;
  } else if (kind === "opened") {
    addTo(day.opened ??= {}, sorting, 1);
  } else if (kind === "stopped") {
    day.stopped = (day.stopped || 0) + 1;
  } else if (kind === "anyway") {
    // Filler opened after the limit was used up is both.
    day.anyway ??= {};
    if (why === "filler") addTo(day.anyway, "filler", 1);
    if (why === "limit" || usedUp) addTo(day.anyway, "limit", 1);
  } else if (kind === "skipped") {
    addTo(day.skipped, subject, seconds);
    day.skippedCount++;
  }
}

const sum = (values) => Object.values(values || {}).reduce((all, value) => all + value, 0);

// Adds up one part of several days, largest first.
function totals(days, part, name = (key) => key) {
  const sums = {};
  for (const day of days) {
    for (const [key, amount] of Object.entries(day[part] || {})) addTo(sums, name(key), amount);
  }
  return Object.entries(sums).sort((a, b) => b[1] - a[1]);
}

const WEEKS = 12;
const PATTERN_DAYS = 21; // less than three weeks says nothing about weekdays

// Everything the page shows. length is the number of days, or 0 for all that is saved.
function summarise({ stats = {}, personal = {}, today, length }) {
  const keys = Object.keys(stats).sort();
  const first = keys[0] || today;
  const start = length ? shiftDay(today, 1 - length) : first;
  const pick = (all, from, to) => Object.keys(all).filter((day) => day >= from && day <= to).map((day) => all[day]);
  const days = pick(stats, start, today);
  const watchedOn = (day) => sum(stats[day]?.watched);
  const count = (key) => days.reduce((all, day) => all + (day[key] || 0), 0);
  const watched = days.reduce((all, day) => all + sum(day.watched), 0);

  // Only compared when the whole earlier period is saved.
  const before = length && first <= shiftDay(start, -length)
    ? pick(stats, shiftDay(start, -length), shiftDay(start, -1)).reduce((all, day) => all + sum(day.watched), 0) : null;

  // Weekdays use everything that is saved, except today, which is not over yet.
  const full = daysBetween(first, today);
  let weekdays = null;
  if (full >= PATTERN_DAYS) {
    const seconds = Array(7).fill(0);
    const number = Array(7).fill(0);
    for (let day = first; day < today; day = shiftDay(day, 1)) {
      seconds[weekday(day)] += watchedOn(day);
      number[weekday(day)]++;
    }
    weekdays = seconds.map((all, index) => all / number[index]);
  }

  const weeks = [];
  for (let week = WEEKS - 1; week >= 0; week--) {
    const monday = shiftDay(today, -weekday(today) - week * 7);
    const sunday = shiftDay(monday, 6);
    if (sunday < first) continue;
    weeks.push({ monday, seconds: pick(stats, monday, sunday).reduce((all, day) => all + sum(day.watched), 0) });
  }

  const personalDays = pick(personal, start, today);
  const [stopped, anyway, sites] = [count("stopped"), Object.fromEntries(totals(days, "anyway")), totals(days, "sites")];
  const active = days.filter((day) => sum(day.watched) > 0);
  return {
    first, start, watched, before, weekdays, weeks, stopped, anyway,
    subjects: totals(days, "watched", subjectName),
    sorted: Object.fromEntries(totals(days, "sorted")), opened: Object.fromEntries(totals(days, "opened")),
    parts: Object.fromEntries(totals(days, "parts")),
    skippedCount: count("skippedCount"), skipped: days.reduce((all, day) => all + sum(day.skipped), 0),
    past: count("past"), daysPast: active.filter((day) => day.past > 0).length, daysWithin: active.filter((day) => !day.past).length,
    sites: sites.filter(([site]) => site !== "adult"), adult: sites.find(([site]) => site === "adult")?.[1] || 0,
    tags: totals(personalDays, "tags").slice(0, 10), channels: totals(personalDays, "channels").slice(0, 10),
    // Older versions saved less. The page says from when the rest is counted.
    detailsFrom: keys.find((day) => stats[day].sorted) || null
  };
}

if (typeof module !== "undefined") module.exports = { subjectKey, subjectName, duration, shiftDay, weekday, oldestDay, keepFrom, newDay, record, summarise };
