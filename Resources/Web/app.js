"use strict";
const main = document.querySelector("main");
const aside = document.querySelector("aside");
const nav = {
  today:["sun","Today"], course:["book","Course"], review:["review","Review"],
  phrases:["save","Phrasebook"], progress:["graph","Progress"], accent:["wave","Accent check"], settings:["settings","Settings"]
};
const skills = ["Pronunciation", "Sentence builder", "Read the room", "Free response"];
const pad = n => String(n).padStart(2, "0");
const byID = id => course.find(l => l.id === id);
const count = n => n === 1 ? "1 day" : n + " days";
const dayNumber = () => Math.floor(Date.parse(day()) / 86400000);
const todayPhrase = () => course[(dayNumber() + 7) % course.length];
const activity = () => state.days[day()] || 0;
const due = () => course.filter(l => state.reviews[l.id]?.due <= day())
  .sort((a,b) => state.reviews[a.id].due.localeCompare(state.reviews[b.id].due));
const completed = () => course.filter(l => state.reviews[l.id]).length;
const square = (symbol, label, action, extra="") => `<button class="square ${extra}" title="${label}" aria-label="${label}" data-do="${action}">${icon(symbol)}</button>`;
let state = loadState();
let page = "today", session = null, search = "", favorites = false, resetAsked = false;
let toastTimer, lastDay = day();

function loadState() {
  try {
    const data = studio
      ? new TextDecoder().decode(Uint8Array.from(atob(window.sayloopState || ""), c => c.charCodeAt(0)))
      : localStorage.getItem("sayloop");
    return {...fresh(), ...JSON.parse(data || "{}")};
  } catch { return fresh(); }
}

function save() {
  const value = JSON.stringify(state);
  if (studio) post({action:"save",value});
  else {
    try { localStorage.setItem("sayloop",value); }
    catch { toast("This browser can’t save progress. Try the Mac app."); }
  }
}

function toast(message) {
  clearTimeout(toastTimer);
  const el = document.querySelector("#toast");
  el.textContent = message;
  el.classList.add("visible");
  toastTimer = setTimeout(() => el.classList.remove("visible"), 3300);
}

function navigate(target) {
  silence(true);
  page = target;
  session = null;
  resetAsked = false;
  search = "";
  favorites = false;
  render(true);
}

function setSidebar(hidden) {
  document.body.classList.toggle("collapsed", hidden);
  document.body.classList.toggle("native", !!window.nativeSidebar);
  aside.hidden = hidden || !!window.nativeSidebar;
}

function sidebar() {
  const n = activity(), goal = state.goal, done = n >= goal;
  if (window.nativeSidebar) {
    post({action:"sidebar",selection:session ? "" : page,reviews:due().length,completed:n,goal});
    return;
  }
  const tab = key => `<button data-do="nav:${key}" class="tab ${page === key && !session ? "active" : ""}"
    ${page === key && !session ? 'aria-current="page"' : ""}>${icon(nav[key][0],18)}${nav[key][1]}
    ${key === "review" && due().length ? `<small>${due().length}</small>` : ""}
    ${key === "settings" ? "<kbd>⌘,</kbd>" : ""}</button>`;
  aside.innerHTML = `<div class="brand"><button data-do="nav:today"><img src="../AppIcon.svg" alt="">Sayloop</button>
      ${square("sidebar","Hide sidebar","toggle")}</div>
    <nav><h3>Practice</h3>${["today","course","review","accent"].map(tab).join("")}
      <h3>Library</h3>${["phrases","progress"].map(tab).join("")}</nav>
    <div class="lower"><button class="goal" data-do="nav:progress">
      <svg width="36" height="36" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="19" fill="none" stroke="currentColor" opacity=".15" stroke-width="4.2"/>
        <circle cx="22" cy="22" r="19" transform="rotate(-90 22 22)" pathLength="100" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-dasharray="${Math.min(100,100*n/goal)} 100"/>
        <path d="M16 30V14q6-3 12 0v9q-6-3-12 0" stroke="currentColor" stroke-width="1.8" fill="currentColor" stroke-linejoin="round" stroke-linecap="round"/>
      </svg><span><b>${done ? "Goal met" : "Daily goal"}</b><small>${n} of ${goal} exercises</small></span>${icon("next",13)}</button>
      ${tab("settings")}</div>`;
}

function bookmark(l) {
  const on = state.saved.includes(l.id);
  return `<button data-do="save:${l.id}" aria-label="${on ? "Unsave" : "Save"} phrase" aria-pressed="${on}" title="${on ? "Unsave" : "Save"} phrase" class="square save ${on ? "on" : ""}">${icon("save",20,on)}</button>`;
}

function soundButton(key, action, label="Listen", style="listen", symbol="volume") {
  return `<button class="${style}" data-sound="${key}" data-symbol="${symbol}" data-do="${action}" aria-label="${label || "Play example"}" title="${label || "Play example"}">${icon(playing === key ? "stop" : symbol,18)}${label}</button>`;
}

function header(name, detail="", right="") {
  return `<header><div class="heading"><h1>${name}</h1>${detail ? `<p>${detail}</p>` : ""}</div>
    <div class="actions">${right}<button class="find" data-do="find" aria-label="Search lessons and phrases" title="Search lessons and phrases (⌘K)">${icon("search",17)}<kbd>⌘K</kbd></button></div></header>`;
}

function skillIcon(i) {
  return `<span class="skill-icon skill-${i}">${icon(["wave","type","chat","mic"][i],24)}</span>`;
}

function today() {
  const saved = byID(state.resume?.id);
  const next = course.find(l => !state.reviews[l.id]);
  const l = saved || next || due()[0] || course[dayNumber() % course.length];
  const label = saved ? "Resume lesson" : next ? "Start lesson" : "Practice again";
  const phrase = todayPhrase(), run = streak(state.days);
  const date = new Date().toLocaleDateString("en-US",{weekday:"long", month:"long", day:"numeric"});
  const streakLabel = run === 1 ? "1 day" : run + " days";
  const right = `<button class="streak" data-do="nav:progress" title="View your streak">${icon("flame",18)}${streakLabel}</button>`;
  return `${header("Today",date,right)}
  <section class="hero">
    <div class="hero-copy">
      <div class="eyebrow">Unit ${pad(l.unit+1)} <i></i> Lesson ${pad(l.index+1)}</div>
      <h2>${l.title}</h2><p>${l.intro}</p>
      <div class="row"><button class="primary" data-do="start:${l.id}">${icon("play",15)} ${label}</button>
      <span class="duration">${icon("clock",15)} ${saved ? (4-state.resume.step)+" left" : "5 min"}</span></div>
    </div>
  </section>
  <div class="section-head"><h2>Quick practice</h2></div>
  <div class="quick-grid">${skills.slice(0,3).map((name,i) => `<button data-do="drill:${i}" class="quick panel">
    ${skillIcon(i)}<span class="chevron">${icon("next",16)}</span>
    <strong>${name}</strong><span>${["Listen and repeat","Put the words in order","Choose the right tone"][i]}</span>
  </button>`).join("")}</div>
  <div class="section-head"><h2>Phrase of the day</h2><button class="text" data-do="nav:phrases">Phrasebook ${icon("next",13)}</button></div>
  ${phraseRow(phrase, true)}`;
}

function phraseRow(l, featured=false) {
  return `<div class="phrase panel${featured?" featured":""}">
    ${soundButton(l.id,"line:"+l.id,"","round","play")}
    <button class="phrase-line" data-do="practice:${l.id}" title="Practice this phrase">
      <strong>“${l.line}”</strong><span>${l.title} <i></i> Listen for “${l.focus}”</span>
    </button>${featured ? `<button class="practice-link" data-do="practice:${l.id}">Practice ${icon("next",12)}</button>` : ""}${bookmark(l)}</div>`;
}

function lessonRow(l, reviewing = false) {
  const review = state.reviews[l.id], active = state.resume?.id === l.id;
  return `<button class="lesson-row" data-do="${reviewing ? "review" : "start"}:${l.id}">
    <span class="number ${review ? "done" : ""}">${review ? icon("check") : pad(l.index+1)}</span>
    <span><strong>${l.title}</strong><small>${l.intro}</small></span>
    <span class="row-label">${reviewing ? (review.due <= day() ? "Due today" : review.due) : active ? "Resume" : review ? "Practice again" : "5 min"}</span>${icon("next",17)}</button>`;
}

function library() {
  return header("Course", "Six units of everyday American English.",`<span class="badge">${completed()} / ${course.length} lessons</span>`) +
    units.map(([name,goal], i) => `<section class="unit"><div class="eyebrow">Unit ${pad(i+1)}</div>
      <h2>${name}</h2><p>${goal}</p><div class="panel">${course.filter(l => l.unit === i).map(l => lessonRow(l)).join("")}</div></section>`).join("");
}

function reviewPage() {
  const later = course.filter(l => state.reviews[l.id]?.due > day()).sort((a,b) => state.reviews[a.id].due.localeCompare(state.reviews[b.id].due));
  return header("Review","Revisit lessons at longer intervals as they get easier.") +
    (due().length ? `<h2>Ready today</h2><div class="panel">${due().map(l => lessonRow(l,true)).join("")}</div>` :
    `<div class="panel empty"><div class="empty-icon">${icon("review",34)}</div><h2>${later.length ? "You’re caught up" : "Build your review list"}</h2>
      <p>${later.length ? "Come back on "+ state.reviews[later[0].id].due+" or get a little extra practice below." :
      "Finish a lesson and rate how it felt. Sayloop will bring it back for another round."}</p>
      <button class="primary" data-do="nav:course">Browse course ${icon("arrow",18)}</button></div>`) +
    (later.length ? `<div class="section-head"><h2>Coming up</h2></div><div class="panel">${later.map(l => lessonRow(l,true)).join("")}</div>` : "");
}

function filtered() {
  const list = course.filter(l => (!favorites || state.saved.includes(l.id)) &&
    [l.line,l.title,l.tip].join(" ").toLowerCase().includes(search.toLowerCase().trim()));
  return list.length ? list.map(l => phraseRow(l)).join("") :
    `<div class="panel empty"><h2>${search ? "No matching phrases" : "Save a phrase for later"}</h2><p>${search ? "Try a shorter search." : "Use the bookmark beside any phrase to find it here."}</p></div>`;
}

function phrasebook() {
  return header("Phrasebook","Listen to a phrase or click the sentence to practice it.") +
    `<div class="tools"><label>${icon("search",18)}<input type="search" id="search" placeholder="Search phrases" aria-label="Search phrases"></label>
      <div class="options"><button class="${!favorites ? "selected" : ""}" data-do="all">All</button><button class="${favorites ? "selected" : ""}" data-do="saved">Saved · ${state.saved.length}</button></div>
    </div><section id="results">${filtered()}</section>`;
}

function progress() {
  const total = Object.values(state.days).reduce((a,b)=>a+b,0);
  const week = Array.from({length:7},(_,i) => shift(new Date(),i-6));
  const max = Math.max(state.goal,...week.map(d=>state.days[d]||0));
  return header("Progress","Your practice history and daily goal.") +
    `<div class="stats">${[[count(streak(state.days)),"Current streak"],[completed()+" / "+course.length,"Lessons completed"],[total,"Exercises finished"]].map(([n,t])=>
      `<div class="panel"><strong>${n}</strong><p>${t}</p></div>`).join("")}</div>
    <div class="section-head"><h2>Last seven days</h2><button class="text" data-do="nav:settings">Daily goal · ${state.goal} ${icon("next",15)}</button></div>
    <div class="panel graph">${week.map(d => `<div><b>${state.days[d]||0}</b><i class="${state.days[d]?"":"quiet"}" style="height:${Math.max(4,90*(state.days[d]||0)/max)}px"></i>
      ${d === day() ? "Today" : new Date(d+"T12:00:00").toLocaleDateString("en-US",{weekday:"short"})}</div>`).join("")}</div>
    <div class="section-head"><h2>Exercises by skill</h2></div><div class="panel">${skills.map((s,i)=>`<button class="lesson-row" data-do="drill:${i}">${skillIcon(i)}${s}<b class="row-label">${state.counts[i]}</b>${icon("next",17)}</button>`).join("")}</div>`;
}

function options(key, values) {
  return `<div class="options">${values.map(v=>`<button class="${state[key]===v?"selected":""}" aria-pressed="${state[key]===v}" data-do="${key}:${v}">${v}${key==="rate"?"×":""}</button>`).join("")}</div>`;
}

const appearances = {
  system:["System","Follow your Mac’s appearance."],
  light:["Light","Use a light background."],
  dark:["Dark","Use a charcoal background."],
  oled:["OLED","Use true black with subtle borders."]
};
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

function refreshTheme() {
  const mode = state.appearance;
  document.documentElement.dataset.theme = mode==="system" ? (systemDark.matches?"dark":"light") : mode;
}
function changeAppearance(mode) {
  if (!Object.hasOwn(appearances,mode)) return;
  state.appearance = mode;
  refreshTheme();
  post({action:"appearance",mode});
  save();
  if (page==="settings" && !session) render();
}

function appearancePicker() {
  return `<div class="setting appearance">
    <div><strong>Appearance</strong><p>${appearances[state.appearance][1]}</p></div>
    <div class="swatches" role="group" aria-label="Appearance">
      ${Object.entries(appearances).map(([mode,[name]])=>`
        <button aria-pressed="${mode===state.appearance}" data-do="appearance:${mode}">
          <span class="preview ${mode}" aria-hidden="true"><i></i></span>${name}
        </button>`).join("")}
    </div>
  </div>`;
}
systemDark.addEventListener("change",refreshTheme);
refreshTheme();

function settings() {
  return header("Settings") + `<div class="panel">${appearancePicker()}
    <div class="setting"><div><strong>Daily goal</strong><p>Exercises per day. One lesson has four.</p></div>${options("goal",[2,4,8,12])}</div>
    <div class="setting"><div><strong>Speaking speed</strong><p>Playback speed for the model voice.</p></div>${options("rate",[0.75,0.9,1,1.1])}</div>
    <div class="setting"><div><strong>Model voice</strong><p>Built-in synthetic voices. Compare the coached reading with a general US reading in any pronunciation exercise.</p></div>${soundButton("preview","preview","Test voice")}</div>
    </div>
    <div class="section-head"><h2>Privacy & data</h2></div>
    <div class="panel"><div class="setting"><div><strong>On this device</strong><p>Progress and bookmarks stay here. Recording is optional. Your Mac can also check words on demand if it supports offline recognition. Accent checks run locally. Sayloop clears your take, results and transcript when you replace the recording or leave.</p></div></div>
    <div class="setting"><div><strong>${resetAsked ? "Delete all practice data?" : "Start over"}</strong><p>This clears progress, bookmarks and settings.</p></div>
    <div class="row">${resetAsked ? '<button class="text" data-do="cancel">Cancel</button>' : ""}<button class="danger" data-do="${resetAsked?"confirm":"reset"}">${resetAsked?"Delete all":"Reset data"}</button></div></div></div>
    <p class="version">Sayloop 1.2 · MIT License</p>`;
}

function start(l, kind="start", step=0) {
  if (kind==="start" && state.resume?.id===l.id) step=state.resume.step;
  session = {l, kind, step};
  prepare();
}

function prepare() {
  silence(true);
  const s = session;
  Object.assign(s, {choice:-1, picked:[], order:shuffle([0,1,2,3].slice(0,s.l.chunks.length)), checked:false, reveal:false});
  if (s.kind === "start") {
    state.resume = {id:s.l.id, step:s.step};
    save();
  }
  render(true);
}

function finishExercise(rating) {
  const {l,kind,step} = session;
  state.days[day()] = activity() + 1;
  state.counts[step]++;
  if (kind==="drill" || kind==="practice") {
    if (kind==="drill") state.drills[step]++;
    session.finished = true;
  } else if (step === 3) {
    state.reviews[l.id] = schedule(state.reviews[l.id],rating);
    if (state.resume?.id === l.id) state.resume = null;
    session.finished = true;
  } else {
    session.step++;
    return prepare();
  }
  silence(true);
  save();
  render(true);
}

function finished() {
  const {l, kind} = session;
  const single = ["drill","practice"].includes(kind);
  const next = kind === "review" ? due()[0] : course.find(entry => !state.reviews[entry.id]);
  const label = single ? "Exercise complete" : kind==="review" ? "Review complete" : "Lesson complete";
  const date = single ? "" : new Date(state.reviews[l.id].due+"T12:00:00").toLocaleDateString("en-US",{month:"long",day:"numeric"});
  return `<div class="finish panel"><div class="finish-art"><span>${icon("check",36)}</span></div>
    <div class="eyebrow">${label}</div><h1>${l.title}</h1><p>${single?"Try the phrase once more without looking at it.":"Your next review is on "+date+"."}</p>
    <div class="badge">${icon("check",16)} ${activity()} / ${state.goal} exercises today</div>
    <div class="row"><button class="secondary" data-do="exit">Done</button>
      ${single ? '<button class="primary" data-do="another">Another phrase '+icon("arrow",18)+'</button>' :
      next ? `<button class="primary" data-do="${kind==="review"?"review":"start"}:${next.id}">Next ${kind==="review"?"review":"lesson"} ${icon("arrow",18)}</button>` : ""}</div></div>`;
}

const passage = {
  id:"passage",
  line:"I thought the shop was a little farther down the street. The door is open, so let’s go in, grab a coffee, and walk back before it gets dark."
};

function accent() {
  const detail = studio ? "Read the whole passage at your usual pace. Stop recording to see your result." :
    "Preview the readings here. Install the Mac app to analyze your accent offline.";
  const text = passage.line.replace(/thought|shop|farther|door is|coffee|dark/g, word=>`<mark>${word}</mark>`);
  return header("Accent check",detail) + `<div class="panel practice passage">
    <div class="practice-label">${skillIcon(0)} Reading passage <span>About 10 seconds</span></div>
    <div class="quote"><h3>${text}</h3></div>
    <div class="row sounds">${soundButton("model","model","Coached")}
      ${soundButton("slow","slow","Slow · 0.7×")}${soundButton("plain","plain","General US")}</div>
    <div id="recorder">${recorder()}</div>
    </div>
    <div class="accent-tips">
      <button class="panel" data-do="practice:near"><strong>Link the R ${icon("next",13)}</strong>
        <span>Connect “door‿is.” Let the vowel carry “dark” into the K.</span></button>
      <button class="panel" data-do="practice:shop"><strong>Round the vowel ${icon("next",13)}</strong>
        <span>Try the same relaxed, rounded sound in “thought” and “shop.”</span></button>
    </div>
    <small class="note">On-device analysis · 16 broad English accent patterns · Regional differences can be missed.</small>`;
}

function accentFeedback() {
  if (playing==="analyzing") return '<p class="feedback" role="status">Checking the recording on your Mac…</p>';
  if (!accentResult) return "";
  const match = accentMatch(accentResult.scores);
  if (!match) {
    return `<div class="hint accent-result" role="status">${icon("info",18)}<div><strong>No clear match</strong>
      <p>${accentResult.message || "Try a longer take in a quiet room. Some voices fall outside the patterns this model knows."}</p>
      ${session ? '<button class="text" data-do="nav:accent">Try the reading passage</button>' : ""}</div></div>`;
  }
  const title = match.close ? "Two close matches" : "Closest pattern";
  const result = match.close ? match.closest+" and "+match.next : match.closest;
  const rank = match.close && match.usRank <= 2 ? "US English · Close match" : "US English ranked "+match.usRank+" of 16";
  const seconds = accentResult.seconds;
  const pace = !session && Number.isFinite(seconds) ? (seconds > 9.5 ?
    "Your reading ran longer than the 7.9s example. Try joining “grab a” in one beat." : seconds < 6.5 ?
    "Your reading finished ahead of the 7.9s example. Give “farther” and “dark” a little space." :
    "Your timing is close to the 7.9s example. Play both takes and listen to the R in “door is.”") : "";
  return `<div class="accent-result finding" role="status">
    <div class="practice-label">${icon("wave",18)}${title}<span>${rank}</span></div>
    <h3>${result}</h3>
    <p>${match.close ? "The two are too close to separate. Try another take at a natural pace." :
      "Next closest · "+match.next}</p>
    ${pace ? `<p>${pace}</p>` : ""}
    <small>This estimate can change with the words or mic. It can’t identify your hometown or grade your pronunciation.</small>
  </div>`;
}

function wordCheck() {
  if (!transcript) return "";
  const node = document.createElement("div");
  node.textContent = transcript.text || transcript.message || "No words detected.";
  if (!transcript.text) return `<p class="feedback">${node.innerHTML}</p>`;
  const gaps = missedWords(session?.l.line || passage.line,transcript.text);
  const next = session?.step===3 ? "Play it back. Did you get your point across?" :
    gaps.length ? "Listen again for “"+gaps.slice(0,4).join("”, “")+"”." :
    "All the target words came through. Listen for the rhythm next.";
  return `<div class="hint">${icon("mic",18)}<div><strong>Your Mac heard</strong><p>“${node.innerHTML}”</p>
    <p>${next}</p><small>Automatic captions can miss words, especially contractions and numbers.</small></div></div>`;
}

function takeWave() {
  if (!gotTake || !samples.length) return "";
  const points = 120;
  const levels = Array.from({length:points},(_,i)=>{
    const start = Math.floor(i*samples.length/points);
    const end = Math.floor((i+1)*samples.length/points);
    if (samples.length < points) {
      const index = (samples.length-1)*i/(points-1);
      const a = samples[Math.floor(index)].db, b = samples[Math.ceil(index)].db;
      return {db:a+(b-a)*(index%1)};
    }
    const peak = Math.max(...samples.slice(start,end).map(s=>s.db));
    return {db:peak};
  });
  const bars = waveform(levels);
  return `<div id="take-wave" aria-hidden="true"><div>${bars}</div><div>${bars}</div></div>`;
}

function recorder() {
  const active = playing === "recording", pending = playing === "request";
  const feedback = gotTake ? timing(samples) : null;
  return `<div class="row audio-controls">
    <button class="record ${active?"live":""}" data-do="record">${icon(active||pending?"stop":"mic",18)}${active?"Stop recording":pending?"Cancel":gotTake?"Try again":"Record yourself"}</button>
    ${active ? '<span id="clock">0.0 / 30s</span>' : ""}
    ${gotTake ? soundButton("replay","replay","My take","listen","play") : ""}
    ${gotTake && (!session || session.step===0) ? soundButton("compare","compare","Model then me","listen","loop") : ""}
    ${gotTake && studio && !accentResult ? `<button class="listen" data-do="analyze">${icon(playing==="analyzing"?"stop":"wave",18)}${playing==="analyzing"?"Cancel analysis":"Check accent"}</button>` : ""}
    ${gotTake && studio ? `<button class="listen" data-do="transcribe">${playing==="checking"?"Cancel word check":"Check words"}</button>` : ""}
    ${!gotTake && !active && !pending ? '<small>Optional · Up to 30 seconds</small>' : ""}
  </div>${active ? '<div id="meter"></div>' : takeWave()}
  ${feedback ? `<div class="feedback">${feedback.duration ? `<strong>${feedback.duration.toFixed(1)}s · ${feedback.pauses} long pause${feedback.pauses===1?"":"s"}</strong> ` : ""}${feedback.message}</div>` : ""}
  ${accentFeedback()}
  ${wordCheck()}
  ${audioError ? `<p class="error" role="alert">${audioError}</p>` : ""}`;
}

function updateAudio() {
  document.querySelectorAll("[data-sound]").forEach(el=>{
    const active = playing===el.dataset.sound;
    el.querySelector("svg").outerHTML = icon(active?"stop":el.dataset.symbol,18);
    el.classList.toggle("playing",active);
    el.setAttribute("aria-pressed",String(active));
    el.disabled = ["recording","request"].includes(playing);
  });
  const region = document.querySelector("#recorder");
  if (region) {
    const recording = ["recording","request"].includes(playing);
    const focus = region.contains(document.activeElement);
    region.innerHTML = recorder();
    if (focus) region.querySelector("button")?.focus({preventScroll:true});
    document.querySelectorAll("[data-finish]").forEach(button=>button.disabled=recording);
  }
}

function hint(title, text) {
  return `<div class="hint">${icon("spark",21)}<div><strong>${title}</strong><p>${text}</p></div></div>`;
}

function forward(label = "Continue") {
  const single = ["drill","practice"].includes(session.kind);
  return `<div class="end"><button class="primary" data-finish data-do="next">${single ? "Finish exercise" : label} ${icon("arrow",18)}</button></div>`;
}

function shadow(l) {
  return `<h2>Listen, then say it aloud</h2>
    <div class="quote"><h3>${l.line.replace(l.focus,`<mark>${l.focus}</mark>`)}</h3>${bookmark(l)}</div>
    <div class="row sounds">${soundButton("model","model","Coached")}${soundButton("slow","slow","Slow · 0.7×")}
      ${soundButton("plain","plain","General US")}</div>
    ${hint("Listen for “"+l.focus+"”", l.tip)}
    <div id="recorder">${recorder()}</div>${forward("I’ve practiced")}`;
}

function build(l) {
  const s = session;
  const correct = s.checked && s.picked.every((n,i)=>n===i);
  const tile = (index,picked) => `<button class="tile" data-do="${picked ? "remove" : "pick"}:${index}"
    ${correct ? "disabled" : ""}>${l.chunks[index]}${picked && !correct ? icon("x",14):""}</button>`;
  return `<h2>Build the sentence</h2><p>${l.task}</p>
    <div class="tray ${correct ? "right" : ""}">${s.picked.map(i=>tile(i,true)).join("")||"Select the words in order"}</div>
    <div class="tiles">${s.order.filter(i=>!s.picked.includes(i)).map(i=>tile(i,false)).join("")}</div>
    ${correct ? soundButton("frame","frame","Hear the sentence") + hint("Nicely put", l.frame) + forward() :
    `${s.checked ? hint("Try this order",l.chunks.join(" ")+" Tap a chunk to return it to the tray.") : ""}
    <div class="end"><button class="text" data-do="undo" ${s.picked.length?"":"disabled"}>Clear</button>
    <button class="primary" data-do="check" ${s.picked.length===l.chunks.length?"":"disabled"}>Check answer</button></div>`}`;
}

function tone(l) {
  const answer = l.answers[session.choice];
  return `<h2>What would you say?</h2><p>${l.scene}</p><div class="answers">${l.answers.map((a,i)=>
    `<button class="answer ${session.choice===i ? a.best?"right":"retry":""}" data-do="choose:${i}"><span>${String.fromCharCode(65+i)}</span>${a.text}</button>`).join("")}</div>
    ${answer ? `<div class="hint reply-hint">${icon(answer.best?"check":"info",18)}<div><strong>${answer.best?"Good fit":"Try another reply"}</strong><p>${answer.why}</p></div>
      ${soundButton("answer","answer","","round","volume")}</div>` : ""}
    ${answer?.best ? forward() : ""}`;
}

function respond(l) {
  const single = session.kind==="drill";
  return `<h2>Your turn</h2><p>Answer in your own words. Say it before you look at the example.</p>
    <div class="quote"><h3>“${l.prompt}”</h3>${soundButton("prompt","prompt","","round","play")}</div>
    <p class="aim">${l.goal}</p><div id="recorder">${recorder()}</div>
    ${!session.reveal ? `<div class="end"><button class="primary" data-do="reveal">Show an example ${icon("arrow",18)}</button></div>` :
    `<div class="example"><div><b>One possible reply</b><p>“${l.sample}”</p></div>${soundButton("sample","sample","","round","play")}</div>
    ${single ? forward() : `<strong>How did the lesson feel?</strong><div class="ratings">${["again","good","easy"].map((rating,i)=>{
      const next = schedule(state.reviews[l.id],rating);
      const days = Math.round((Date.parse(next.due)-Date.parse(day()))/86400000);
      return `<button data-do="rateLesson:${rating}" data-finish><strong>${["Needs work","Getting there","Comfortable"][i]}</strong><small>Review in ${count(days)}</small></button>`;
    }).join("")}</div>`}`}`;
}

function exercise() {
  if (session.finished) return finished();
  const {l,step,kind} = session;
  const single = ["practice","drill"].includes(kind);
  return `<div class="exercise step-${step}">
    <div class="session-top">${square("back","Leave exercise","exit")}<strong>${l.title}</strong>
      ${single ? '<span class="badge">Quick practice</span>' : `<div class="steps">${skills.map((_,i)=>`<i class="${i<=step?"lit":""}"></i>`).join("")}</div><b>${step+1} / 4</b>`}</div>
    <div class="panel practice"><div class="practice-label">${skillIcon(step)}${skills[step]}</div>
      ${[shadow,build,tone,respond][step](l)}</div>
    ${step===0 ? '<small class="note">Synthetic speech · Try the sound variations that fit your voice</small>' : ""}
  </div>`;
}

function render(top=false) {
  const focused = document.activeElement?.dataset.do;
  sidebar();
  main.innerHTML = '<div class="content">'+(session ? exercise() :
    ({today,course:library,review:reviewPage,phrases:phrasebook,progress,accent,settings})[page]())+'</div>';
  if (page==="phrases" && !session) document.querySelector("#search").value = search;
  if (top) main.scrollTop=0;
  updateAudio();
  if (top) {
    main.querySelector(".content").classList.add("enter");
  } else if (focused) {
    document.querySelector(`[data-do="${focused}"]`)?.focus({preventScroll:true});
  }
}

function drill(i) {
  start(course[(state.drills[i]+i*4) % course.length],"drill",i);
}

function act(command) {
  const [action,key] = command.split(":");
  const i = Number(key), s = session, l = s?.l || passage;
  switch (action) {
    case "nav": return navigate(key);
    case "toggle": return window.nativeSidebar ? post({action:"toggle"}) : setSidebar(!aside.hidden);
    case "find": return openPage("search");
    case "appearance": return changeAppearance(key);
    case "close": return finder.close();
    case "exit": return navigate(page);
    case "start": case "practice": case "review": return start(byID(key),action);
    case "drill": return drill(i);
    case "another": return s.kind==="practice" ? start(course[(l.index+1)%course.length],"practice") : drill(s.step);
    case "save": {
      const on = state.saved.includes(key);
      state.saved = on ? state.saved.filter(id=>id!==key) : [...state.saved,key];
      toast(on?"Removed from saved phrases":"Saved to your phrasebook");
      if (favorites && on) silence();
      save();
      break;
    }
    case "line": return play(key,clipName(key));
    case "model": case "compare": return play(action,clipName(l.id));
    case "answer": return play(action,clipName(l.id,"answer"+s.choice));
    case "slow": return play(action,clipName(l.id),0.7);
    case "plain": case "prompt": case "sample": case "frame": return play(action,clipName(l.id,action));
    case "preview": return play("preview",clipName(course[0].id));
    case "analyze": return analyze();
    case "record": return record();
    case "transcribe": return transcribe();
    case "replay": return replay();
    case "pick": s.picked.push(i); s.checked=false; break;
    case "remove": s.picked=s.picked.filter(n=>n!==i); s.checked=false; break;
    case "undo": s.picked=[]; s.checked=false; break;
    case "check": s.checked=true; break;
    case "choose": silence(); s.choice=i; break;
    case "reveal": s.reveal=true; break;
    case "next": return finishExercise();
    case "rateLesson": return finishExercise(key);
    case "all": case "saved": silence(); favorites=action==="saved"; break;
    case "rate": case "goal": silence(); state[action]=i; save(); break;
    case "reset": resetAsked=true; break;
    case "cancel": resetAsked=false; break;
    case "confirm":
      state = fresh();
      refreshTheme();
      post({action:"appearance",mode:state.appearance});
      if (studio) post({action:"clear"}); else localStorage.removeItem("sayloop");
      toast("Practice data cleared");
      return navigate("today");
    default: return;
  }
  render();
  if (["reveal","check","choose"].includes(action)) {
    main.querySelector(".practice")?.lastElementChild?.scrollIntoView({block:"nearest"});
  }
}

const finder = document.querySelector("#finder");
const query = document.querySelector("#query");
const matches = document.querySelector("#matches");
let activeMatch = 0;

function showMatches() {
  const value = query.value.toLowerCase().trim();
  const list = course.filter(l=>[l.title,l.line,l.focus,units[l.unit][0]].join(" ").toLowerCase().includes(value));
  matches.innerHTML = list.length ? list.map((l,i)=>`<button class="result" data-do="start:${l.id}">
    <span class="number">${pad(l.index+1)}</span><span><b>${l.title}</b><small>${l.line}</small></span>
    ${icon("next",15)}</button>`).join("") : '<p>No matching lessons or phrases.</p>';
  activeMatch = 0;
  highlightMatch();
}

function highlightMatch() {
  const buttons = [...matches.querySelectorAll(".result")];
  buttons.forEach((b,i)=>b.classList.toggle("highlight",i===activeMatch));
  buttons[activeMatch]?.scrollIntoView({block:"nearest"});
}

function openPage(target) {
  if (target === "search") {
    if (finder.open) return query.focus();
    if (playing) { silence(); updateAudio(); }
    query.value = "";
    finder.showModal();
    showMatches();
    query.focus();
  } else if (nav[target]) {
    finder.close();
    navigate(target);
  }
}

query.addEventListener("input",showMatches);
query.addEventListener("keydown", e=>{
  const total = matches.children.length;
  if (e.key==="Enter") {
    e.preventDefault();
    matches.querySelector(".highlight")?.click();
  } else if (["ArrowUp","ArrowDown"].includes(e.key)) {
    e.preventDefault();
    activeMatch = (activeMatch+(e.key==="ArrowUp"?-1:1)+total)%total;
    highlightMatch();
  }
});
finder.addEventListener("click", e=>{
  if (e.target!==finder) return;
  const rect=finder.getBoundingClientRect();
  if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) finder.close();
});
document.querySelector("#lens").innerHTML=icon("search",21);
setSidebar(!!window.sidebarHidden);

document.body.insertAdjacentHTML("beforeend",square("sidebar","Show sidebar","toggle","restore"));
document.addEventListener("click", event => {
  const button = event.target.closest("button[data-do]");
  if (button && !button.disabled) {
    if (finder.open && button.closest("#matches")) finder.close();
    act(button.dataset.do);
  }
});
document.addEventListener("keydown", e=>{
  if (!window.nativeSidebar && (e.metaKey || e.ctrlKey)) {
    if (e.key.toLowerCase()==="k") { e.preventDefault(); return openPage("search"); }
    if (e.key===",") { e.preventDefault(); return openPage("settings"); }
    if (/^[1-6]$/.test(e.key)) { e.preventDefault(); return openPage(Object.keys(nav)[Number(e.key)-1]); }
  }
  if (finder.open) return;
  if (e.key==="Escape") {
    if (playing) { silence(); updateAudio(); }
    else if (session || page==="settings") navigate(session?page:"today");
  }
});
document.addEventListener("input", e=>{
  if (e.target.id==="search") {
    silence();
    search = e.target.value;
    document.querySelector("#results").innerHTML = filtered();
  }
});
setInterval(()=>{
  if (lastDay!==day() && !session && !playing) { lastDay=day(); render(); }
},60000);

window.smokeTest = () => {
  if (!document.querySelector(".hero")) return false;
  changeAppearance("oled");
  if (getComputedStyle(document.documentElement).backgroundColor!=="rgb(0, 0, 0)") return false;
  changeAppearance("system");
  if (window.nativeSidebar && !aside.hidden) return false;
  openPage("search");
  query.value = "iced coffee";
  showMatches();
  if (matches.querySelector(".highlight")?.dataset.do!=="start:coffee") return false;
  finder.close();
  openPage("accent");
  if (!document.querySelector(".passage") || !document.querySelector("#recorder")) return false;
  openPage("today");
  act("start:coffee");
  act("next");
  for (let i=0;i<4;i++) act("pick:"+i);
  act("check");
  if (!document.querySelector(".tray.right")) return false;
  act("next");
  act("choose:1");
  act("next");
  act("reveal");
  act("rateLesson:good");
  return !!document.querySelector(".finish") && activity()===4 && completed()===1;
};
render(true);
post({action:"ready"});
