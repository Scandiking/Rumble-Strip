// Scores the classifier against labelled videos. Needs Ollama running.
// Usage: node test/run.mjs [test|tuning] [model]
import { readFileSync } from "node:fs";
import classifier from "../classifier.js";

// The labels were written with these as trusted channels. New users start with none.
const TRUSTED = ["Wolfgang Wee Uncut", "Wolfgang Wee Uncut Extra", "Andrew Huberman", "Lex Fridman"].join("\n");

const [set = "test", model = "qwen3.5:4b"] = process.argv.slice(2);
const all = JSON.parse(readFileSync(new URL(`${set}.json`, import.meta.url), "utf8"));
const videos = all.filter((video) => video.label);
if (videos.length < all.length) console.log(`${all.length - videos.length} videos have no label yet and are skipped.`);
if (!videos.length) process.exit(1);

let correct = 0;
let blockCorrect = 0;
let wronglyBlocked = 0;
const times = [];
for (const video of videos) {
  const started = performance.now();
  let answer;
  try {
    const response = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      body: JSON.stringify(classifier.buildRequest(model, video)),
      signal: AbortSignal.timeout(300000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status} ${await response.text()}`);
    answer = classifier.applyTrust(
      classifier.parseAnswer((await response.json()).message.content), TRUSTED, video.channel);
  } catch (error) {
    answer = { verdict: "ERROR", category: error.message };
  }
  times.push(performance.now() - started);
  const blocked = answer.verdict === "BLOCK";
  if (answer.verdict !== "ERROR" && blocked === (video.label === "BLOCK")) blockCorrect++;
  if (blocked && video.label !== "BLOCK") wronglyBlocked++;
  if (answer.verdict === video.label) correct++;
  else console.log(`Wanted ${video.label}, got ${answer.verdict} (${answer.category}): ${video.title} | ${video.channel}`);
}
times.sort((a, b) => a - b);
console.log(`\n${set}: block or not ${blockCorrect}/${videos.length} right, ${wronglyBlocked} wrongly blocked`);
console.log(`Exact verdict: ${correct}/${videos.length} (${classifier.classifierVersion(model)})`);
console.log(`Time per video: median ${(times[times.length >> 1] / 1000).toFixed(1)} s, slowest ${(times.at(-1) / 1000).toFixed(1)} s`);
