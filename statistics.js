"use strict";

// The statistics page. The sums come from history.js; this file only writes them out.

const byId = (id) => document.getElementById(id);
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const PARTS = { morning: "Morning, 6 to 12", afternoon: "Afternoon, 12 to 18", evening: "Evening, 18 to 24", night: "Night, 0 to 6" };
const SORTINGS = { ...LABELS, MUSIC: "Music" };

const today = () => new Date().toLocaleDateString("sv-SE");
const dateText = (day) => new Date(`${day}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
const plural = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;
const time = (seconds) => seconds > 0 ? duration(seconds) : "0 min";

// rows: [name, seconds, more cells...]. The bars are measured against the longest one.
function table(heads, rows) {
  const node = element("table");
  const head = element("tr");
  heads.forEach((text, index) => {
    const cell = element("th", text);
    cell.scope = "col";
    if (index) cell.style.textAlign = "right";
    if (index === 1) cell.colSpan = 2;
    head.append(cell);
  });
  const body = element("tbody");
  const longest = Math.max(...rows.map(([, seconds]) => seconds), 1);
  for (const [name, seconds, ...more] of rows) {
    const row = element("tr");
    const title = element("th", name);
    title.scope = "row";
    const space = element("td");
    space.setAttribute("aria-hidden", "true");
    if (seconds > 0) {
      const bar = element("div");
      bar.className = "bar";
      bar.style.width = `${seconds / longest * 100}%`;
      space.append(bar);
    }
    row.append(title, space, ...[time(seconds), ...more].map((text) => {
      const cell = element("td", String(text));
      cell.className = "number";
      return cell;
    }));
    body.append(row);
  }
  const top = element("thead");
  top.append(head);
  node.append(top, body);
  return node;
}

function section(title, ...children) {
  const node = element("section");
  node.append(element("h2", title), ...children);
  return node;
}

const quiet = (text) => Object.assign(element("p", text), { className: "quiet" });

function sentences(data, length) {
  const lines = [];
  const period = length ? `in the last ${length} days` : `since ${dateText(data.first)}`;
  if (!data.watched) return [element("p", `Nothing watched ${period}.`)];
  const [name, seconds] = data.subjects.find(([subject]) => subject !== CATEGORY_NAMES.other) || [];
  if (seconds >= 600) {
    lines.push(Object.assign(element("p", `You spent ${Math.round(seconds / 60)} minutes on ${name} ${period}. Did it better your life?`), { className: "big" }));
  }
  let all = `You watched ${time(data.watched)} on YouTube ${period}`;
  const change = data.before === null ? 0 : data.watched - data.before;
  if (data.before !== null) {
    all += Math.abs(change) < 300 ? `, about the same as the ${length} days before`
      : `, ${time(Math.abs(change))} ${change > 0 ? "more" : "less"} than the ${length} days before`;
  }
  lines.push(element("p", `${all}.`));
  if (data.weekdays) {
    const most = Math.max(...data.weekdays);
    const average = data.weekdays.reduce((sum, value) => sum + value, 0) / 7;
    // Only when one day clearly stands out
    if (most >= average * 1.25 && most >= 600) lines.push(element("p", `${WEEKDAYS[data.weekdays.indexOf(most)]}s are your longest days.`));
  }
  return lines;
}

function parts(data, settings) {
  const list = [];
  if (data.watched) {
    const filler = [`Filler: stopped ${plural(data.stopped, "time")}, opened anyway ${plural(data.anyway.filler || 0, "time")}.`];
    if (data.detailsFrom && data.detailsFrom > data.start) filler.push(`This and the time of day are counted from ${dateText(data.detailsFrom)}.`);
    const rows = Object.entries(SORTINGS).filter(([key]) => key !== "MUSIC" || data.sorted.MUSIC)
      .map(([key, name]) => [name, data.sorted[key] || 0, data.opened[key] || 0]);
    list.push(section("Useful, in between or filler", table(["Sorted as", "Time", "Videos"], rows), quiet(filler.join(" "))));
    list.push(section("Subjects", table(["Subject", "Time"], data.subjects.map(([name, seconds]) => [name[0].toUpperCase() + name.slice(1), seconds]))));
    list.push(section("Time of day", table(["When", "Time"], Object.entries(PARTS).map(([key, name]) => [name, data.parts[key] || 0]))));
  }
  list.push(section("Weekdays", data.weekdays
    ? table(["Day", "Average"], data.weekdays.map((seconds, index) => [WEEKDAYS[index], seconds]))
    : element("p", "This needs three weeks of numbers. Before that, one odd Sunday looks like a habit."),
  ...(data.weekdays ? [quiet("From everything that is saved, not only the days chosen at the top.")] : [])));
  list.push(section("Week by week", table(["Week from", "Time"], data.weeks.map(({ monday, seconds }) => [dateText(monday), seconds])),
    quiet("Up to the last 12 weeks. The last one is not over yet.")));
  list.push(section("Walked away", element("p", data.skippedCount
    ? `You went home from ${plural(data.skippedCount, "video")}. That saved you up to ${time(data.skipped)}.`
    : "No videos left at the stop screen in these days.")));
  const extra = data.anyway.limit || 0;
  list.push(section("The daily limit", element("p",
    `${plural(data.daysWithin, "day")} within the limit, ${plural(data.daysPast, "day")} past it. ` +
    `${plural(extra, "extra video")} opened after it was used up, and ${time(data.past)} past the limit in all.`),
  quiet("Only days when you watched something on YouTube are counted.")));

  // Always there, so that it does not tell anyone whether there is something in it.
  const adult = element("details");
  adult.append(element("summary", "Adult sites"), element("p", data.adult ? `${time(data.adult)} in all. Which ones is not saved.` : "No time counted."));
  list.push(section("Other sites",
    data.sites.length ? table(["Site", "Time"], data.sites) : element("p", "No time counted. Only sites you have turned on in the settings are."), adult));

  if (settings.saveTags === "on" || data.channels.length || data.tags.length) {
    const some = (head, rows) => rows.length ? table([head, "Time"], rows) : element("p", "Nothing yet.");
    list.push(section("Channels", some("The ten with the most time", data.channels)));
    list.push(section("Tags", some("The ten with the most time", data.tags), quiet("A video has several tags, so these add up to more than you watched.")));
  } else {
    list.push(section("Channels and tags", element("p", "Not saved, since they can say a lot about you. You can turn them on in the settings, under Statistics.")));
  }
  return list;
}

async function draw() {
  const length = Number(document.querySelector('[name="period"]:checked').value);
  const [settings, { stats, personal }] = await Promise.all([
    browser.runtime.sendMessage({ type: "settings" }), browser.storage.local.get(["stats", "personal"])
  ]);
  if (!Object.keys(stats || {}).length) {
    byId("sentences").replaceChildren(element("p", "Nothing is saved yet. Watch as you usually do, and come back in a week."));
    byId("parts").replaceChildren();
    return;
  }
  const data = summarise({ stats, personal, today: today(), length });
  byId("sentences").replaceChildren(...sentences(data, length));
  byId("parts").replaceChildren(...parts(data, settings));
}

for (const radio of document.querySelectorAll('[name="period"]')) radio.addEventListener("change", draw);
draw().catch((error) => {
  console.warn("Rumble Strip: could not read the statistics", error);
  byId("sentences").replaceChildren(element("p", "The statistics could not be read. Reload the page to try again."));
});
