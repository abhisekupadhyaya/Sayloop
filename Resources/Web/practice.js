const day = (date = new Date()) => [
  date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")
].join("-");

function shift(date, amount) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + amount);
  return day(copy);
}

function fresh() {
  return {appearance: "system", goal: 4, rate: 1, days: {}, saved: [], reviews: {}, resume: null, counts: [0,0,0,0], drills: [0,0,0,0]};
}

function streak(days, today = new Date()) {
  let n = 0;
  const start = days[day(today)] ? 0 : 1;
  while (days[shift(today, -n - start)]) n++;
  return n;
}

function schedule(previous, rating, today = new Date()) {
  const intervals = [1, 3, 7, 14, 30, 60];
  const step = rating === "again" ? 0 : Math.min(intervals.length - 1,
    (previous?.step ?? -1) + (rating === "easy" ? 2 : 1));
  return {step, due: shift(today, intervals[step]), visits: (previous?.visits || 0) + 1};
}

function shuffle(items, random = Math.random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  if (result.every((v, i) => v === items[i])) result.push(result.shift());
  return result;
}

// Trim leading and trailing quiet. This measures loudness, never pronunciation.
function timing(samples) {
  const peak = Math.max(-160, ...samples.map(s => s.db));
  const gate = Math.max(-52, peak - 24);
  const active = samples.filter(s => s.db >= gate);
  if (active.length < 3) return {message: "Very little sound came through. Check the input and try again."};
  const duration = active.at(-1).seconds - active[0].seconds + 0.08;
  let pauses = 0;
  for (let i = 1; i < active.length; i++) {
    if (active[i].seconds - active[i - 1].seconds >= 0.65) pauses++;
  }
  const message = peak > -1 ? "Try moving back from the mic." :
    peak < -37 ? "Try moving closer to the mic." :
    pauses ? "Listen back. Do the pauses fall between thoughts?" : "Listen back for the words you stressed.";
  return {duration, pauses, message};
}


// Match words in sequence so a single skipped word doesn't shift the entire line.
function missedWords(line, transcript) {
  const words = s => s.toLowerCase().replace(/[’']/g,"").match(/[a-z0-9]+/g) || [];
  const target = words(line);
  const heard = words(transcript).slice(0,200);
  const grid = Array.from({length:target.length+1},()=>Array(heard.length+1).fill(0));
  for (let i=1; i<=target.length; i++) {
    for (let j=1; j<=heard.length; j++) {
      grid[i][j] = target[i-1]===heard[j-1] ? 1+grid[i-1][j-1] : Math.max(grid[i-1][j],grid[i][j-1]);
    }
  }
  const missed = [];
  let i=target.length, j=heard.length;
  while (i) {
    if (j && target[i-1]===heard[j-1]) { i--; j--; }
    else if (j && grid[i][j-1]>grid[i-1][j]) j--;
    else missed.unshift(target[--i]);
  }
  return missed;
}

// Output order follows accent_encoder.txt from the pinned CommonAccent checkpoint.
// These are coarse dataset labels. Cosine similarities are not probabilities.
const accents = [
  "English (England)", "US English", "Canadian English", "Australian English",
  "Indian English", "Scottish English", "Irish English", "African English",
  "Malaysian English", "New Zealand English", "South Atlantic English", "Bermudian English",
  "Philippine English", "Hong Kong English", "Welsh English", "Singapore English"
];

function accentMatch(scores) {
  if (!Array.isArray(scores) || scores.length !== accents.length ||
      !scores.every(x => Number.isFinite(x) && Math.abs(x) <= 1.01)) return null;
  const order = scores.map((_, i) => i).sort((a,b) => scores[b] - scores[a]);
  const [first, second] = order;
  if (scores[first] < 0.32) return null;
  return {
    closest: accents[first], next: accents[second],
    close: scores[first] - scores[second] < 0.08, usRank: order.indexOf(1) + 1
  };
}

function clipName(id, part="model") {
  return id + "-" + part + (id==="passage" && part==="model" ? ".wav" : ".mp3");
}

if (typeof module !== "undefined") module.exports = {
  day, shift, fresh, streak, schedule, shuffle, timing, missedWords, accentMatch, clipName
};
