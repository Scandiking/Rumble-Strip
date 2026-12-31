"use strict";

// The small task behind "Watch anyway": turn a shape, or name a capital. It should take a
// moment of thought, but not be a game: no score and no streak. A wrong answer gives a new
// task, never a lockout. Everything is in this file, so nothing is fetched.

// The first spelling is the one shown. Accents, case and spaces do not matter.
const CAPITALS = {
  Argentina: ["Buenos Aires"], Australia: ["Canberra"], Austria: ["Vienna", "Wien"], Belgium: ["Brussels", "Brussel", "Bruxelles"],
  Brazil: ["Brasilia"], Canada: ["Ottawa"], Chile: ["Santiago", "Santiago de Chile"], China: ["Beijing", "Peking"],
  Colombia: ["Bogota"], Cuba: ["Havana", "Havanna", "La Habana"], Czechia: ["Prague", "Praha"], Denmark: ["Copenhagen", "København"],
  Egypt: ["Cairo", "Kairo"], Ethiopia: ["Addis Ababa", "Addis Abeba"], Finland: ["Helsinki", "Helsingfors"], France: ["Paris"],
  Germany: ["Berlin"], Ghana: ["Accra"], Greece: ["Athens", "Athen"], Hungary: ["Budapest"], Iceland: ["Reykjavik"],
  India: ["New Delhi", "Delhi"], Iran: ["Tehran", "Teheran"], Iraq: ["Baghdad", "Bagdad"], Ireland: ["Dublin"], Italy: ["Rome", "Roma"],
  Japan: ["Tokyo"], Kenya: ["Nairobi"], Morocco: ["Rabat"], Nepal: ["Kathmandu", "Katmandu"], "New Zealand": ["Wellington"],
  Nigeria: ["Abuja"], Norway: ["Oslo"], Peru: ["Lima"], Poland: ["Warsaw", "Warszawa"], Portugal: ["Lisbon", "Lisboa"],
  "South Korea": ["Seoul"], Spain: ["Madrid"], Sweden: ["Stockholm"], Thailand: ["Bangkok"], Turkey: ["Ankara"],
  "the United Kingdom": ["London"], Uruguay: ["Montevideo"], Vietnam: ["Hanoi"]
};

const plain = (text) => text.toLowerCase().replace(/ø/g, "o").normalize("NFD").replace(/[^a-z]/g, "");
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function quizTask(solved, wrong) {
  const country = pick(Object.keys(CAPITALS));
  const answers = CAPITALS[country];
  const task = element("div");
  const question = `What is the capital of ${country}?`;
  const input = element("input");
  input.setAttribute("aria-label", question);
  input.autocomplete = "off";
  const button = element("button", "Answer");
  task.append(element("p", question), input, button);
  const answer = () => {
    if (!input.value.trim()) return;
    if (answers.some((name) => plain(name) === plain(input.value))) solved();
    else wrong(`It is ${answers[0]}. Here is another one.`);
  };
  button.addEventListener("click", answer);
  input.addEventListener("keydown", (event) => { if (event.key === "Enter" && !event.repeat) answer(); });
  return task;
}

// None of them look the same after less than a full turn. They all point up from the start.
const SHAPES = [
  "50,8 78,45 60,45 60,90 40,90 40,45 22,45",
  "44,10 82,26 53,42 53,90 44,90",
  "35,10 75,10 75,28 52,28 52,45 68,45 68,60 52,60 52,90 35,90"
];
const STEPS = 12; // like the hours on a clock

function drawShape(points, name) {
  const make = (tag) => document.createElementNS("http://www.w3.org/2000/svg", tag);
  const svg = make("svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("role", "img");
  const shape = make("polygon");
  shape.setAttribute("points", points);
  svg.append(shape);
  return {
    svg,
    turnTo(step) {
      shape.setAttribute("transform", `rotate(${step * 360 / STEPS} 50 50)`);
      svg.setAttribute("aria-label", `${name} points to ${step || STEPS} o'clock`);
    }
  };
}

function turnTask(solved, wrong) {
  const task = element("div");
  const points = pick(SHAPES);
  const goal = Math.floor(Math.random() * STEPS);
  let step = (goal + 3 + Math.floor(Math.random() * 7)) % STEPS; // at least three turns away
  const left = drawShape(points, "The left shape");
  const right = drawShape(points, "The right shape");
  left.turnTo(goal);
  right.turnTo(step);
  const row = (...children) => {
    const node = element("div");
    node.className = "dt-row";
    node.append(...children);
    return node;
  };
  const button = (text, onClick) => {
    const node = element("button", text);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  };
  const turn = (by) => () => {
    step = (step + by + STEPS) % STEPS;
    right.turnTo(step);
  };
  task.append(
    element("p", "Turn the right shape until it matches the left one."),
    row(left.svg, right.svg),
    row(button("Turn left", turn(-1)), button("Turn right", turn(1))),
    button("They match", () => step === goal ? solved() : wrong("Not quite. Here is another one."))
  );
  return task;
}

function smallTask(onSolved) {
  const area = element("div");
  area.className = "dt-task";
  const message = element("p");
  message.setAttribute("role", "status");
  const next = () => {
    const task = pick([quizTask, turnTask])(onSolved, (text) => {
      message.textContent = text;
      next();
      area.querySelector("input, button").focus();
    });
    area.replaceChildren(message, task);
  };
  next();
  return area;
}
