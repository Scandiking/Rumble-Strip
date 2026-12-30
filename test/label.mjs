// Label the test videos by hand. Usage: node test/label.mjs
// Your answers are saved after every video, so you can stop and continue later.
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const file = new URL("test.json", import.meta.url);
const videos = JSON.parse(readFileSync(file, "utf8"));
const LABELS = { a: "ALLOW", m: "MIDDLE", b: "BLOCK" };
const todo = videos.filter((video) => !video.label);
const lines = createInterface({ input: process.stdin });

let index = 0;
function show() {
  const video = todo[index];
  console.log(`\n--- ${videos.length - todo.length + index + 1} of ${videos.length} ---`);
  console.log(`${video.title}\n${video.channel}\n\n${video.description.slice(0, 300)}\n`);
  console.log("What do you want to happen? a = allow, m = middle, b = block, u = undo last, q = quit");
}

if (!todo.length) {
  console.log("All videos are labelled. Now run: node test/run.mjs");
  process.exit();
}
show();
for await (const line of lines) {
  const key = line.trim().toLowerCase();
  if (key === "q") break;
  if (key === "u" && index > 0) todo[--index].label = "";
  else if (LABELS[key]) todo[index++].label = LABELS[key];
  writeFileSync(file, JSON.stringify(videos, null, 2) + "\n");
  if (index === todo.length) {
    console.log("\nDone. Now run: node test/run.mjs");
    break;
  }
  show();
}
lines.close();
