"use strict";

const DEFAULT_NUDGES = [
  "Have you cleaned the kitchen?",
  "Did you do the laundry?",
  "Have you put the clothes in the cabinets?",
  "Is the dishwasher empty?",
  "When did you last take out the trash?",
  "Have you been outside today?",
  "Who could you call right now?",
  "Have you vacuumed this week?",
  "What is for dinner? Go and start on it.",
  "Is the bed made?",
  "Drink a glass of water and stretch your back.",
  "Is there an instrument in the house? Go and play it.",
  "Which friend have you not seen in a while? Ring their doorbell.",
  "What have you been putting off? Do five minutes of it.",
  "Go for a walk. Ten minutes is enough.",
  "Do ten push-ups. Or one.",
  "Is there a book you never finished? Read ten pages.",
  "Clear one table. Just one.",
  "Do the plants need water?",
  "Make tomorrow's lunch.",
  "Cook something you have never made before.",
  "What could you fix at home today?",
  "Learn one song, one recipe or one card trick.",
  "Write down three things you want to do this week.",
  "Is it late? Go to bed.",
  "Read a paper book. The kind with pages.",
  "Write a letter by hand and post it.",
  "Draw whatever is on the table.",
  "Solve a crossword. In pen, if you dare.",
  "Bake bread. The smell alone is worth it.",
  "Sharpen the kitchen knives.",
  "Find a stick and whittle it into something.",
  "Repair something you were going to throw away.",
  "Oil the bike chain.",
  "Wash the car by hand.",
  "Sort one drawer.",
  "Put printed photos in an album.",
  "Go for a run. Slow counts.",
  "Go swimming.",
  "Take a long bath.",
  "Look out of the window. Which birds can you see?",
  "Walk down a street you have never walked.",
  "Borrow a book from the library.",
  "Ring a friend's doorbell. No warning.",
  "Challenge someone to arm wrestling.",
  "Throw a frisbee with someone.",
  "Ask a friend out for a walk and a talk.",
  "Cook dinner with someone.",
  "Dance in the living room. Bring someone.",
  "Take someone for a drive with no destination.",
  "Lift weights with a friend. Spot each other.",
  "Visit your grandparents, or an elderly neighbour.",
  "Ask an older relative what they did when they were young.",
  "Climb a tree. You still can.",
  "Ask someone out on a date.",
  "Gather some people and play charades.",
  "Grill sausages in the woods with friends.",
  "Get some people together and play volleyball.",
  "Is there snow? Start a snowball fight.",
  "Play hide and seek. You are not too old.",
  "Hold a pub quiz at home.",
  "Take some friends to a flea market.",
  "Throw a party. You don't need a reason.",
  "Find a quiz night. Go every week. Talk to everyone.",
  "Look people in the eyes. It feels like staring. It isn't.",
  "Be a regular somewhere."
].join("\n");
const DEFAULT_ADULT_NUDGES = [
  "You are using this as a replacement for the real thing.",
  "Porn makes you docile.",
  "What are you feeling right now? Bored, lonely, tired?",
  "Close the tab and take a shower.",
  "Will you be glad you did this in ten minutes?",
  "Put the screen away and go to bed.",
  "Who would you like to meet? Send a message to someone real."
].join("\n");
// mode: off | limit | block. A site only works after the user has approved access to it.
// mode: off | limit (a break every few minutes) | video (a break after each video) | block.
// minutes: this site's own time between breaks, instead of pauseMinutes.
const DEFAULT_SITES = [
  { host: "tiktok.com", mode: "limit", adult: false },
  { host: "instagram.com", mode: "limit", adult: false },
  { host: "facebook.com", mode: "off", adult: false },
  { host: "x.com", mode: "off", adult: false },
  { host: "reddit.com", mode: "off", adult: false },
  { host: "netflix.com", mode: "off", kind: "video", adult: false },
  { host: "pornhub.com", mode: "limit", adult: true },
  { host: "xvideos.com", mode: "limit", adult: true },
  { host: "xnxx.com", mode: "limit", adult: true },
  { host: "xhamster.com", mode: "limit", adult: true },
  { host: "redtube.com", mode: "limit", adult: true },
  { host: "youporn.com", mode: "limit", adult: true }
];
const DEFAULT_BLOCK_LINES = [
  "It's your life. Make it worth living.",
  "You are what you eat. You become what you watch.",
  "Aim for action.",
  "Don't compare yourself to others. Compare yourself to yesterday.",
  "Do something today that you will remember.",
  "They are living their life. You are watching it.",
  "Will you remember this tomorrow?",
  "Spend the time on something of your own.",
  "Be a Mercedes in a world of Leafs.",
  "Nobody ever wrote a power ballad about a recommended video.",
  "You were born to headline. This is not even the support act.",
  "Your hair is too good for this.",
  "In 1987, the feed was a friend ringing your doorbell.",
  "You are in your prime right now. Act like it.",
  "Grow your hair, not your watch history.",
  "Go out. Come home with someone's lipstick on your cheek.",
  "These are the good old days. Give yourself something to remember.",
  "Start a band. Be terrible. Love it.",
  "The algorithm is on the prowl. You look delicious.",
  "You came for a snack. You are the meal.",
  "Your mama warned you about videos like this.",
  "Rock all night. Scroll never.",
  "Death to autoplay. Long live the guitar solo.",
  "Your attention is not community property.",
  "Silicon Valley gets paid for your time. You don't.",
  "Every minute here pays someone else's rent.",
  "Hell is an endless feed.",
  "Turn out the lights. This show is over.",
  "The tour bus is leaving. Be on it.",
  "Tokyo is out there. This is only a video.",
  "You don't get this time back.",
  "You reap what you sow. What did you sow today?",
  "Good things take time. Give them yours.",
  "January is easy. Show up in March.",
  "You won't see it in the mirror next week. Keep going anyway.",
  "You can't outrun what you eat. Or what you watch.",
  "Slow progress is still progress. This is not progress.",
  "Missed a day? Start again today."
].join("\n");
// Between the videos in the feed, like the warnings on a pack of cigarettes.
const DEFAULT_FEED_LINES = [
  "This is called doomscrolling.",
  "Is this the life you want?",
  "How about a how-to video?",
  "Scrolling seriously harms your evening.",
  "You came here for something. What was it?",
  "The feed has no end. Your day does.",
  "Quitting now greatly reduces regret.",
  "Which of the last ten do you remember?",
  "Scrolling is highly addictive. Don't start.",
  "Someone is paid to keep you here. You are not."
].join("\n");
const DEFAULTS = {
  model: "qwen3.5:4b", budgetMinutes: 20, allowChannels: "", blockChannels: "", nudges: DEFAULT_NUDGES,
  trustedChannels: "",
  sorting: {}, // the kinds of videos the user has moved, such as { gaming: "MIDDLE" }
  blockTitle: "This is filler.", blockLines: DEFAULT_BLOCK_LINES,
  sites: DEFAULT_SITES, pauseMinutes: 5, showTime: "on", adultNudges: DEFAULT_ADULT_NUDGES,
  feedLines: DEFAULT_FEED_LINES,
  showStill: "off", // a frame from the video next to each title in YouTube's lists
  showChannel: "off", // the channel under each title in YouTube's lists
  showTags: "on", // sorting, subject and tags in YouTube's lists and in the side panel
  statsMonths: 3, // how long statistics are kept: 3 | 12 | 0 (never deleted)
  saveTags: "off", // time per channel and tag in the statistics
  theme: "office", // office | flat | asphalt
  icon: "look", // look (blue in Office, yellow in the others) | yellow | blue
  mode: "ask" // ask: the user sorts | auto: the AI, unless it is slow | model: always the AI
};
const SLOW_SECONDS = 5;
async function getSettings() {
  return { ...DEFAULTS, ...(await browser.storage.local.get(Object.keys(DEFAULTS))) };
}

const OLLAMA = "http://127.0.0.1:11434";

// Ollama refuses requests from browser extensions unless the user sets a variable in a
// terminal. Requests without an Origin header are let through, so drop it from our own.
browser.webRequest.onBeforeSendHeaders.addListener(
  ({ originUrl, requestHeaders }) => originUrl?.startsWith(browser.runtime.getURL(""))
    ? { requestHeaders: requestHeaders.filter(({ name }) => name.toLowerCase() !== "origin") }
    : {},
  { urls: ["http://127.0.0.1/*"] },
  ["blocking", "requestHeaders"]
);

const VERDICT_TIMEOUT = 60000;
// A cold load can take over a minute, and Ollama aborts it if we disconnect.
const LOAD_TIMEOUT = 300000;

// Ollama can also pass requests on to models in the cloud. What you watch must stay on this computer.
const isCloud = (model) => /[:-]cloud$/.test(model);

async function chat(model, video, timeout) {
  if (isCloud(model)) throw new Error("this model runs in the cloud, not on this computer");
  const response = await fetch(OLLAMA + "/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(timeout),
    body: JSON.stringify(buildRequest(model, video))
  });
  if (!response.ok) {
    throw new Error(`Ollama HTTP ${response.status} ${(await response.text()).slice(0, 200)}`);
  }
  return (await response.json()).message.content;
}

async function isLoaded(model) {
  const response = await fetch(OLLAMA + "/api/ps", { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error("Ollama HTTP " + response.status);
  return ((await response.json()).models || []).some((entry) => entry.name === model);
}

let loading = null; // shared by all tabs, so the model is loaded once

function ensureLoaded(model) {
  loading ??= (async () => {
    // The first prompt after a load is slow too, so send a real one.
    if (!(await isLoaded(model))) await chat(model, {}, LOAD_TIMEOUT);
  })().finally(() => { loading = null; });
  return loading;
}

let testing = null;

function runSpeedTest() {
  testing ??= (async () => {
    const { model } = await getSettings();
    const result = { model, time: new Date().toISOString() };
    try {
      await ensureLoaded(model);
      // The time stamp comes first, so Ollama cannot reuse an earlier run from its prompt cache.
      const sample = {
        title: `${result.time} How to fix a running toilet`,
        channel: "Speed test",
        category: "Howto & Style",
        tags: ["repair", "plumbing", "toilet", "home", "how to"],
        description: "Step by step: close the valve, empty the tank, check the flapper and the float. ".repeat(10).slice(0, 800)
      };
      const started = performance.now();
      await chat(model, sample, VERDICT_TIMEOUT);
      result.seconds = (performance.now() - started) / 1000;
    } catch (error) {
      result.error = String(error.message || error);
    }
    await browser.storage.local.set({ speedTest: result });
    return result;
  })().finally(() => { testing = null; });
  return testing;
}

// Ollama is outside the browser, so the user must let Firefox share the videos with it. Without
// that, or if it is taken back in about:addons, the user sorts. Same list as in options.js.
const HELPER_DATA = { data_collection: ["websiteContent", "browsingActivity"] };
const mayUseHelper = () => browser.permissions.contains(HELPER_DATA).catch(() => false);

async function getStatus() {
  const { mode } = await getSettings();
  const { speedTest } = await browser.storage.local.get("speedTest");
  const slow = !!speedTest && (!!speedTest.error || speedTest.seconds > SLOW_SECONDS);
  return { speedTest, testing: !!testing, mode: !await mayUseHelper() ? "ask" : mode === "auto" ? (slow ? "ask" : "model") : mode };
}

let pull = null; // download in progress: { done, total } or { error }

async function pullModel() {
  if (pull && !pull.error) return;
  pull = { done: 0, total: 0 };
  try {
    const { model } = await getSettings();
    const response = await fetch(OLLAMA + "/api/pull", { method: "POST", body: JSON.stringify({ model }) });
    if (!response.ok) throw new Error("Ollama HTTP " + response.status);
    const parts = new Map(); // a model is several files
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let rest = "";
    let success = false;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = (rest + value).split("\n");
      rest = lines.pop();
      for (const line of lines.filter(Boolean)) {
        const { error, status, digest, total, completed = 0 } = JSON.parse(line);
        if (error) throw new Error(error);
        if (status === "success") success = true;
        if (total) parts.set(digest, { total, completed });
      }
      const sum = (key) => [...parts.values()].reduce((all, part) => all + part[key], 0);
      pull = { done: sum("completed"), total: sum("total") };
    }
    if (!success) throw new Error("the connection was lost");
    pull = null;
    runSpeedTest();
  } catch (error) {
    pull = { error: String(error.message || error) };
  }
}

let wasUsable = false;

// Everything the settings page needs to tell the user what to do next.
async function getSetup() {
  if (!await mayUseHelper()) return { state: "notAllowed", model: (await getSettings()).model, installed: null };
  const { model } = await getSettings();
  let installed = null; // null: Ollama does not answer
  try {
    const response = await fetch(OLLAMA + "/api/tags", { signal: AbortSignal.timeout(3000) });
    if (response.ok) {
      installed = ((await response.json()).models || [])
        .filter((entry) => !entry.remote_host && !isCloud(entry.name)).map((entry) => entry.name);
    }
  } catch { /* not installed, or not started */ }
  const usable = !!installed && (installed.includes(model) || installed.includes(model + ":latest"));
  const { speedTest: before } = await browser.storage.local.get("speedTest");
  // Ollama was just started or the model just arrived: an old error no longer counts.
  if (usable && !wasUsable && !pull && (!before || before.error || before.model !== model)) runSpeedTest();
  wasUsable = usable;
  if (usable && pull?.error) pull = null;

  const { speedTest, testing: busy, mode } = await getStatus();
  const state = !installed ? "noOllama"
    : pull ? (pull.error ? "pullFailed" : "pulling")
    : !usable ? "noModel"
    : busy ? "testing"
    : !speedTest || speedTest.error ? "failed"
    : speedTest.seconds > SLOW_SECONDS ? "slow" : "ready";
  return {
    state, model, mode, installed, pull, isDefault: model === DEFAULTS.model,
    seconds: speedTest?.seconds, error: state === "failed" ? speedTest?.error : undefined
  };
}

async function firstRunCheck() {
  const { speedTest, welcomed, mode: chosen, helperAsked } = await browser.storage.local.get(["speedTest", "welcomed", "mode", "helperAsked"]);
  // The AI used to be on by default. Whoever had it working then keeps it.
  if (!chosen && speedTest && !speedTest.error) await browser.storage.local.set({ mode: "auto" });
  if (!speedTest && !welcomed) {
    await browser.storage.local.set({ welcomed: true });
    browser.tabs.create({ url: browser.runtime.getURL("welcome.html") });
  }
  const { model, mode } = await getSettings();
  if (mode === "ask") return; // the AI is only touched after the user has chosen it
  if (!await mayUseHelper()) {
    // The helper was turned on before Firefox had to be asked. Show where to do it, once.
    if (!helperAsked) {
      await browser.storage.local.set({ helperAsked: true });
      browser.tabs.create({ url: browser.runtime.getURL("options.html#whoTitle") });
    }
    return;
  }
  // Try again after a failure: Ollama may just not have been running.
  if (speedTest && !speedTest.error && speedTest.model === model) return;
  runSpeedTest();
}

browser.storage.onChanged.addListener((changes) => {
  if (changes.model && changes.model.oldValue !== changes.model.newValue) runSpeedTest();
});
firstRunCheck();

// What is known about a video without asking the helper, or null. Needs the ID and the channel.
async function known(video) {
  const settings = await getSettings();
  if (listed(settings.blockChannels, video.channel)) return { verdict: "BLOCK" };
  if (listed(settings.allowChannels, video.channel)) return { verdict: "ALLOW" };

  const { labels = [] } = await browser.storage.local.get("labels");
  const own = labels.find((label) => label.id === video.id);
  if (own) return { verdict: own.verdict, category: own.category };
  if ((await getStatus()).mode === "ask") return null;

  const key = "v:" + video.id;
  const cached = (await browser.storage.local.get(key))[key];
  if (cached?.version !== classifierVersion(settings.model)) return null;
  return adjust({ verdict: cached.verdict, category: cached.category }, video, settings, labels);
}

// The cache holds the model's own verdict, so changes to the kinds and the trusted list apply at once.
const adjust = (answer, video, settings, labels) =>
  applyLabels(applyTrust(applySorting(answer, settings.sorting), settings.trustedChannels, video.channel), labels, video);

async function classify(video, isPrivate) {
  const answer = await known(video);
  if (answer) return answer;
  if ((await getStatus()).mode === "ask") return { verdict: "ASK" };

  const settings = await getSettings();
  try {
    await ensureLoaded(settings.model);
    const answer = parseAnswer(await chat(settings.model, video, VERDICT_TIMEOUT));
    const version = classifierVersion(settings.model);
    if (!isPrivate) await browser.storage.local.set({ ["v:" + video.id]: { ...answer, version } });
    const { labels = [] } = await browser.storage.local.get("labels");
    return adjust(answer, video, settings, labels);
  } catch (error) {
    // Fail to the gate, not open and not blocked. Not cached.
    return { verdict: "MIDDLE", error: String(error.message || error) };
  }
}

const MAX_REASONS = 1000;
let lastWrite = Promise.resolve(); // one write at a time, so tabs do not overwrite each other

function change(key, initial, update) {
  const write = lastWrite.then(async () => {
    const value = (await browser.storage.local.get(key))[key] ?? initial;
    await browser.storage.local.set({ [key]: update(value) });
  });
  lastWrite = write.catch(() => {});
  return write;
}

function saveReason(entry) {
  return change("reasons", [], (reasons) =>
    [...reasons, { time: new Date().toISOString(), ...entry }].slice(-MAX_REASONS));
}

const MAX_LABELS = 500;
const STATS_DAYS = 7; // in the panel next to the video
const MAX_STATS_TAGS = 10; // per video
const dateKey = (daysAgo = 0) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toLocaleDateString("sv-SE");
};

// Newest first, so the latest label wins.
function saveLabel(entry) {
  return change("labels", [], (labels) =>
    [entry, ...labels.filter((label) => label.id !== entry.id)].slice(0, MAX_LABELS));
}

// Sums per day, see record() in history.js. Old days are removed at the same time.
async function addStats(event) {
  const { statsMonths, saveTags, budgetMinutes } = await getSettings();
  const oldest = oldestDay(dateKey(), statsMonths);
  if (event.kind === "anyway" || (event.kind === "watched" && event.anyway)) {
    const { usage } = await browser.storage.local.get("usage");
    const over = (usage?.date === dateKey() ? usage.seconds : 0) - budgetMinutes * 60;
    event.usedUp = over >= 0;
    event.past = Math.min(event.seconds || 0, Math.max(0, over));
  }
  const write = change("stats", {}, (stats) => {
    const kept = keepFrom(stats, oldest);
    record(kept[dateKey()] ??= newDay(), event, new Date().getHours());
    return kept;
  });
  if (event.kind !== "watched" || saveTags !== "on") return write;
  await write;
  return change("personal", {}, (personal) => {
    const kept = keepFrom(personal, oldest);
    const day = kept[dateKey()] ??= { tags: {}, channels: {} };
    if (event.channel) addTo(day.channels, event.channel, event.seconds);
    const tags = new Set((event.tags || []).slice(0, MAX_STATS_TAGS).map((tag) => tag.trim().toLowerCase()).filter(Boolean));
    for (const tag of tags) addTo(day.tags, tag, event.seconds);
    return kept;
  });
}

// Also when nothing is watched, and when the user chooses a shorter time.
async function removeOldStats() {
  const oldest = oldestDay(dateKey(), (await getSettings()).statsMonths);
  for (const key of ["stats", "personal"]) {
    if ((await browser.storage.local.get(key))[key]) await change(key, {}, (days) => keepFrom(days, oldest));
  }
}
browser.storage.onChanged.addListener((changes) => { if (changes.statsMonths) removeOldStats(); });
removeOldStats();

// In the same queue as the writing, so a deleted day is not written back.
function clearStats(keys) {
  const removal = lastWrite.then(() => browser.storage.local.remove(keys));
  lastWrite = removal.catch(() => {});
  return removal;
}

// Nothing from private windows is written to disk. Time spent there is only kept in
// memory, so the daily limit and the breaks still work until the browser closes.
let privateTime = { date: "", budget: 0, sites: {} };

function privateToday() {
  if (privateTime.date !== dateKey()) privateTime = { date: dateKey(), budget: 0, sites: {} };
  return privateTime;
}

async function usedSeconds() {
  const { usage } = await browser.storage.local.get("usage");
  return (usage?.date === dateKey() ? usage.seconds : 0) + privateToday().budget;
}

// One more second of the daily limit. Returns the total.
async function useSecond(isPrivate) {
  if (isPrivate) privateToday().budget++;
  else {
    await change("usage", {}, (usage) =>
      ({ date: dateKey(), seconds: (usage.date === dateKey() ? usage.seconds : 0) + 1 }));
  }
  return usedSeconds();
}

async function getDashboard(id) {
  const { stats = {}, labels = [] } = await browser.storage.local.get(["stats", "labels"]);
  return {
    today: stats[dateKey()] || newDay(),
    week: Object.entries(stats).filter(([day]) => day >= dateKey(STATS_DAYS - 1)).map(([, day]) => day),
    label: labels.find((label) => label.id === id)?.verdict,
    used: await usedSeconds()
  };
}

// Other sites. A pass lasts some minutes of use, or until a video is over, and is shared by all tabs on the site.
const MAX_TICK = 5; // seconds; a longer gap means nobody was there
const PASS_IDLE = 10 * 60 * 1000; // coming back after this counts as a new visit
const passes = new Map();
const unsavedSiteSeconds = {};

const originOf = (host) => `*://*.${host}/*`;

async function findSite(host) {
  const settings = await getSettings();
  const site = settings.sites.find((entry) => host === entry.host || host.endsWith("." + entry.host));
  return { settings, site };
}

// Adult sites share one timer and one counter: moving to another one is no fresh start,
// and their addresses are never written down.
const siteKey = (site) => site.adult ? "adult" : site.host;

function saveSiteSeconds(key) {
  const seconds = unsavedSiteSeconds[key];
  unsavedSiteSeconds[key] = 0;
  addStats({ kind: "site", site: key, seconds }).catch(() => {});
  return change("siteStats", {}, (stats) => {
    const today = stats.date === dateKey() ? stats : { date: dateKey(), seconds: {} };
    today.seconds[key] = (today.seconds[key] || 0) + seconds;
    return today;
  });
}

// Adult sites share one timer, so they cannot have their own number of minutes.
const minutesFor = (site, settings) => (!site.adult && site.minutes) || settings.pauseMinutes;

// Break after each video: an episode can be any length, so the time does not matter. It counts as
// watched after 80 %, since many sites jump to the next one during the credits. Going back to
// choose another one before that is not a break.
const SEEN = 0.8;
function videoOver(pass, tabId, now) {
  const before = pass.video;
  if (before && before.tabId !== tabId) {
    if (!now?.duration) return false; // another tab, without a video of its own
    pass.video = null;
    return before.seen;
  }
  const other = before && now && (now.page !== before.page || (now.duration && Math.abs(now.duration - before.duration) > 2));
  if (before?.seen && (other || now?.ended)) return true;
  if (now?.duration) {
    const late = now.position >= now.duration * SEEN;
    // Near the end the first time it is seen: this one has had its break, or the page has a new
    // address but not the new video yet. Wait for the next.
    const old = late && (before && !other ? before.old : true);
    const seen = !old && (late || (!other && !!before?.seen));
    pass.video = { ...now, tabId, old, seen };
    return seen && now.ended;
  }
  return false;
}

async function siteTick(host, active, isPrivate, video, tabId) {
  const { settings, site } = await findSite(host);
  if (!site || site.mode === "off") return { mode: "off" };
  const key = siteKey(site);
  let pass = passes.get(key);
  if (pass && (Date.now() - pass.seen > PASS_IDLE || (!site.adult && pass.mode !== site.mode))) {
    passes.delete(key);
    pass = null;
  }
  if (active && pass?.left > 0) {
    // Clock time, not number of ticks: a slow page ticks too rarely, two tabs too often.
    const gap = (Date.now() - pass.seen) / 1000;
    const seconds = gap > MAX_TICK ? 1 : Math.max(0, gap);
    pass.left -= seconds;
    if (site.mode === "video" && videoOver(pass, tabId, video)) pass.left = 0;
    pass.seen = Date.now();
    if (isPrivate) {
      const { sites } = privateToday();
      sites[key] = (sites[key] || 0) + seconds;
    } else {
      unsavedSiteSeconds[key] = (unsavedSiteSeconds[key] || 0) + seconds;
    }
    if (unsavedSiteSeconds[key] >= 10 || (unsavedSiteSeconds[key] && pass.left <= 0)) await saveSiteSeconds(key);
  }
  const { siteStats } = await browser.storage.local.get("siteStats");
  const saved = siteStats?.date === dateKey() ? siteStats.seconds[key] || 0 : 0;
  return {
    mode: site.mode,
    adult: site.adult,
    open: pass?.left > 0,
    paused: !!pass && pass.left <= 0,
    today: saved + (unsavedSiteSeconds[key] || 0) + (privateToday().sites[key] || 0),
    minutes: minutesFor(site, settings),
    showTime: settings.showTime === "on",
    nudges: (site.adult ? settings.adultNudges : settings.nudges).split("\n").map((line) => line.trim()).filter(Boolean)
  };
}

async function siteOpen(host) {
  const { settings, site } = await findSite(host);
  if (!["limit", "video"].includes(site?.mode)) return;
  const left = site.mode === "video" ? Infinity : minutesFor(site, settings) * 60;
  passes.set(siteKey(site), { mode: site.mode, left, seen: Date.now() });
}

async function siteLeave(tab) {
  const tabs = await browser.tabs.query({ windowId: tab.windowId });
  if (tabs.length === 1) await browser.tabs.create({ windowId: tab.windowId }); // keep the window open
  await browser.tabs.remove(tab.id);
}

let registered = null;
let registering = Promise.resolve();

function registerSites() {
  registering = registering.then(async () => {
    const { sites } = await getSettings();
    const matches = [];
    for (const { host, mode } of sites) {
      if (mode !== "off" && await browser.permissions.contains({ origins: [originOf(host)] })) matches.push(originOf(host));
    }
    await registered?.unregister();
    registered = matches.length ? await browser.contentScripts.register({
      matches,
      js: [{ file: "ui.js" }, { file: "sites.js" }],
      css: [{ file: "ui.css" }, { file: "asphalt.css" }, { file: "office.css" }],
      runAt: "document_start"
    }) : null;
  }).catch((error) => console.warn("Rumble Strip: could not start on other sites", error));
  return registering;
}

browser.storage.onChanged.addListener((changes) => { if (changes.sites) registerSites(); });
browser.permissions.onAdded.addListener(registerSites);
browser.permissions.onRemoved.addListener(registerSites);
registerSites();

// The icon in the toolbar. The one in the browser's list of extensions cannot change.
async function showIcon() {
  const { icon, theme } = await getSettings();
  const blue = icon === "blue" || (icon !== "yellow" && !["flat", "asphalt"].includes(theme));
  await browser.browserAction.setIcon({ path: blue ? "icon-blue.svg" : "icon.svg" });
}
browser.storage.onChanged.addListener((changes) => { if (changes.icon || changes.theme) showIcon(); });
showIcon();

browser.browserAction.onClicked.addListener(() => browser.runtime.openOptionsPage());

browser.runtime.onMessage.addListener((message, sender) => {
  const isPrivate = !!sender.tab?.incognito;
  if (isPrivate && ["label", "stats", "reason"].includes(message.type)) return Promise.resolve();
  if (message.type === "siteTick") return siteTick(message.host, message.active, isPrivate, message.video, sender.tab?.id);
  if (message.type === "used") return usedSeconds();
  if (message.type === "useSecond") return useSecond(isPrivate);
  if (message.type === "siteOpen") return siteOpen(message.host);
  if (message.type === "siteLeave") return siteLeave(sender.tab);
  if (message.type === "label") return saveLabel(message.entry);
  if (message.type === "stats") return addStats(message.event);
  if (message.type === "clearStats") return clearStats(["stats", "personal"]);
  if (message.type === "clearTags") return clearStats(["personal"]);
  if (message.type === "openStats") return browser.tabs.create({ url: browser.runtime.getURL("statistics.html") }).then(() => {});
  if (message.type === "dashboard") return getDashboard(message.id);
  if (message.type === "reason") return saveReason(message.entry);
  if (message.type === "classify") return classify(message.video, isPrivate);
  if (message.type === "known") return known(message.video);
  if (message.type === "settings") return getSettings();
  if (message.type === "status") return getStatus();
  if (message.type === "speedTest") return runSpeedTest();
  if (message.type === "setup") return getSetup();
  if (message.type === "pullModel") pullModel();
  if (message.type === "stage") return Promise.resolve(loading ? "loading" : "classifying");
  if (message.type === "warm") {
    // Failures show up in classify(), where the user can see them.
    // "Ask me" mode never uses the model, so leave the memory alone.
    Promise.all([getSettings(), getStatus()])
      .then(([settings, status]) => status.mode === "model" && ensureLoaded(settings.model))
      .catch(() => {});
  }
});
