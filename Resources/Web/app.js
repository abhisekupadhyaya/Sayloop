"use strict";
const main = document.querySelector("main");
const aside = document.querySelector("aside");
const nav = {
  today:["sun","Today"], course:["book","Course"], review:["review","Review"],
  phrases:["save","Phrasebook"], progress:["graph","Progress"], settings:["settings","Settings"]
};
const skills = ["Pronunciation", "Sentence builder", "Read the room", "Free response"];
const art = ["sound", "blocks", "chat"];
const colors = ["peach","mint","pink","lilac"];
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

function sidebar() {
  const n = activity(), goal = state.goal, done = n >= goal;
  const tab = key => `<button data-do="nav:${key}" class="tab ${page === key && !session ? "active" : ""}"
    ${page === key && !session ? 'aria-current="page"' : ""}>${icon(nav[key][0],21)}${nav[key][1]}
    ${key === "review" && due().length ? `<small>${due().length}</small>` : ""}</button>`;
  aside.innerHTML = `<button class="brand" data-do="nav:today"><svg viewBox="0 0 36 36" width="35" height="35" fill="none" aria-hidden="true">
    <rect x="1" y="1" width="34" height="34" rx="11" fill="#7051e5"/>
    <path d="M8 16v4m5-8v12m5-16v20m5-15v10m5-7v4" stroke="white" stroke-linecap="round" stroke-width="2.8"/></svg>Sayloop</button>
    <nav>${Object.keys(nav).slice(0,-1).map(tab).join("")}</nav>
    <div class="lower"><button class="goal" data-do="nav:progress">
      <svg width="43" height="43" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="18" fill="none" stroke="#e7e2f7" stroke-width="4.2"/>
        <circle cx="22" cy="22" r="18" transform="rotate(-90 22 22)" pathLength="100" fill="none" stroke="#7354de" stroke-width="4.2" stroke-linecap="round" stroke-dasharray="${Math.min(100,100*n/goal)} 100"/>
        <path d="M17 30V14q5-4 11 0v9q-5-3-11 0" stroke="#7252de" stroke-width="1.8" fill="#dad0ff" stroke-linejoin="round" stroke-linecap="round"/>
      </svg><span><b>${done ? "Goal met!" : "Daily goal"}</b><small>${n} / ${goal} exercises</small></span></button>
      ${tab("settings")}</div>`;
}

function bookmark(l) {
  const on = state.saved.includes(l.id);
  return `<button data-do="save:${l.id}" aria-label="${on ? "Unsave" : "Save"} phrase" aria-pressed="${on}" title="${on ? "Unsave" : "Save"} phrase" class="square save ${on ? "on" : ""}">${icon("save",21,on)}</button>`;
}

function soundButton(key, action, label="Listen", style="listen", symbol="volume") {
  return `<button class="${style}" data-sound="${key}" data-symbol="${symbol}" data-do="${action}" aria-label="${label || "Play example"}" title="${label || "Play example"}">${icon(playing === key ? "stop" : symbol,20)}${label}</button>`;
}

function header(name, detail="", right="") {
  return `<header><div><h1>${name}</h1>${detail ? `<p>${detail}</p>` : ""}</div>${right}</header>`;
}

function today() {
  const saved = byID(state.resume?.id);
  const next = course.find(l => !state.reviews[l.id]);
  const l = saved || next || due()[0] || course[dayNumber() % course.length];
  const label = saved ? "Resume lesson" : next ? "Start lesson" : "Practice again";
  const phrase = todayPhrase(), run = streak(state.days);
  const date = new Date().toLocaleDateString("en-US",{weekday:"long", month:"long", day:"numeric"});
  return `${header("Today", "", `<div class="day-info"><span>${date}</span><button class="streak" data-do="nav:progress" title="View your streak">${icon("flame",19)}${run} day${run === 1 ? "" : "s"}</button></div>`)}
  <section class="hero">
    <img src="art/groove.svg" alt="">
    <div class="hero-copy">
      <div class="eyebrow"><span>Unit ${pad(l.unit+1)}</span><i></i>Lesson ${pad(l.index+1)}</div>
      <h2>${l.title}</h2><p>${l.intro}</p>
      <div class="row"><button class="primary" data-do="start:${l.id}">${label} ${icon("arrow",18)}</button>
      <span class="duration">${icon("clock",16)} ${saved ? (4-state.resume.step)+" left" : "5 min"}</span></div>
    </div>
  </section>
  <div class="section-head"><h2>Quick practice</h2></div>
  <div class="quick-grid">${art.map((name,i) => `<button data-do="drill:${i}" class="quick ${colors[i]}">
    <img src="art/${name}.svg" alt=""><span class="circle">${icon("arrow",17)}</span>
    <strong>${skills[i]}</strong><span>${["Listen and repeat","Put the words in order","Choose the right tone"][i]}</span>
  </button>`).join("")}</div>
  <div class="section-head"><h2>Phrase of the day</h2><button class="text" data-do="nav:phrases">Phrasebook ${icon("next",15)}</button></div>
  ${phraseRow(phrase, true)}`;
}

function phraseRow(l, featured=false) {
  return `<div class="phrase panel">
    ${soundButton(l.id,"line:"+l.id,"","round","play")}
    <button class="phrase-line" data-do="practice:${l.id}" title="Practice this phrase">
      <strong>“${l.line}”</strong><span>${featured ? l.title + " · " : ""}${l.tip.split(". ")[0].replace(/\.$/,"")}.</span>
    </button>${bookmark(l)}</div>`;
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
    `<div class="panel empty"><img src="art/chat.svg" alt=""><h2>${later.length ? "You’re caught up" : "Build your review list"}</h2>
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
  return header("Progress","A little practice out loud adds up.") +
    `<div class="stats">${[[count(streak(state.days)),"Current streak"],[completed()+" / "+course.length,"Lessons completed"],[total,"Exercises finished"]].map(([n,t])=>
      `<div class="panel"><strong>${n}</strong><p>${t}</p></div>`).join("")}</div>
    <div class="section-head"><h2>Last seven days</h2><button class="text" data-do="nav:settings">Daily goal · ${state.goal} ${icon("next",15)}</button></div>
    <div class="panel graph">${week.map(d => `<div><b>${state.days[d]||0}</b><i style="height:${Math.max(4,90*(state.days[d]||0)/max)}px"></i>
      ${d === day() ? "Today" : new Date(d+"T12:00:00").toLocaleDateString("en-US",{weekday:"short"})}</div>`).join("")}</div>
    <div class="section-head"><h2>Exercises by skill</h2></div><div class="panel">${skills.map((s,i)=>`<button class="lesson-row" data-do="drill:${i}">${s}<b class="row-label">${state.counts[i]}</b>${icon("next",17)}</button>`).join("")}</div>`;
}

function options(key, values) {
  return `<div class="options">${values.map(v=>`<button class="${state[key]===v?"selected":""}" aria-pressed="${state[key]===v}" data-do="${key}:${v}">${v}${key==="rate"?"×":""}</button>`).join("")}</div>`;
}

function settings() {
  return header("Settings") + `<div class="panel">
    <div class="setting"><div><strong>Daily goal</strong><p>Exercises per day. One lesson has four.</p></div>${options("goal",[2,4,8,12])}</div>
    <div class="setting"><div><strong>Speaking speed</strong><p>Playback speed for the model voice.</p></div>${options("rate",[0.75,0.9,1,1.1])}</div>
    <div class="setting"><div><strong>Model voice</strong><p>US English system voice. Selected words use pronunciation hints on Mac. Results vary by voice.</p></div>${soundButton("preview","preview","Test voice")}</div>
    </div>
    <div class="section-head"><h2>Privacy & data</h2></div>
    <div class="panel"><div class="setting"><div><strong>On this device</strong><p>Progress and bookmarks stay here. Recording is optional. Your Mac can also check words on demand if it supports offline recognition. Sayloop discards the take and transcript when you replace it or leave the exercise.</p></div></div>
    <div class="setting"><div><strong>${resetAsked ? "Delete all practice data?" : "Start over"}</strong><p>This clears progress, bookmarks and settings.</p></div>
    <div class="row">${resetAsked ? '<button class="text" data-do="cancel">Cancel</button>' : ""}<button class="danger" data-do="${resetAsked?"confirm":"reset"}">${resetAsked?"Delete all":"Reset data"}</button></div></div></div>
    <p class="version">Sayloop 1.0 · Open source under the MIT License</p>`;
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
  return `<div class="finish panel"><div class="finish-art"><img src="art/groove.svg" alt=""></div>
    <div class="eyebrow">${label}</div><h1>${l.title}</h1><p>${single?"Try the phrase once more without looking at it.":"Your next review is on "+date+"."}</p>
    <div class="badge">${icon("check",16)} ${activity()} / ${state.goal} exercises today</div>
    <div class="row"><button class="secondary" data-do="exit">Done</button>
      ${single ? '<button class="primary" data-do="another">Another phrase '+icon("arrow",18)+'</button>' :
      next ? `<button class="primary" data-do="${kind==="review"?"review":"start"}:${next.id}">Next ${kind==="review"?"review":"lesson"} ${icon("arrow",18)}</button>` : ""}</div></div>`;
}

function wordCheck() {
  if (!transcript) return "";
  const node = document.createElement("div");
  node.textContent = transcript.text || transcript.message || "No words detected.";
  if (!transcript.text) return `<p class="feedback">${node.innerHTML}</p>`;
  const gaps = missedWords(session.l.line,transcript.text);
  const next = session.step===3 ? "Play it back. Did you get your point across?" :
    gaps.length ? "Listen again for “"+gaps.slice(0,4).join("”, “")+"”." :
    "All the target words came through. Listen for the rhythm next.";
  return `<div class="hint">${icon("mic",18)}<div><strong>Your Mac heard</strong><p>“${node.innerHTML}”</p>
    <p>${next}</p><small>Automatic captions can miss words, especially contractions and numbers.</small></div></div>`;
}

function recorder() {
  const active = playing === "recording", pending = playing === "request";
  const feedback = gotTake ? timing(samples) : null;
  return `<div class="row audio-controls">
    <button class="record ${active?"live":""}" data-do="record">${icon(active||pending?"stop":"mic",18)}${active?"Stop recording":pending?"Cancel":gotTake?"Try again":"Record yourself"}</button>
    ${active ? '<span id="clock">0.0 / 30s</span>' : ""}
    ${gotTake ? soundButton("replay","replay","My take","listen","play") : ""}
    ${gotTake && session.step===0 ? soundButton("compare","compare","Model then me","listen","loop") : ""}
    ${gotTake && studio ? `<button class="listen" data-do="transcribe">${playing==="checking"?"Cancel word check":"Check words on Mac"}</button>` : ""}
    ${!gotTake && !active && !pending ? '<small>Optional · Up to 30 seconds</small>' : ""}
  </div>${active ? '<div id="meter"></div>' : ""}
  ${feedback ? `<div class="feedback">${feedback.duration ? `<strong>${feedback.duration.toFixed(1)}s · ${feedback.pauses} long pause${feedback.pauses===1?"":"s"}</strong> ` : ""}${feedback.message}</div>` : ""}
  ${wordCheck()}
  ${audioError ? `<p class="error" role="alert">${audioError}</p>` : ""}`;
}

function updateAudio() {
  document.querySelectorAll("[data-sound]").forEach(el=>{
    const active = playing===el.dataset.sound;
    el.querySelector("svg").outerHTML = icon(active?"stop":el.dataset.symbol,20);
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
  const special = Object.keys(l.hints).length;
  return `<h2>Listen, then say it aloud</h2>
    <div class="quote"><h3>${l.line.replace(l.focus,`<mark>${l.focus}</mark>`)}</h3>${bookmark(l)}</div>
    <div class="row sounds">${soundButton("model","model")}${soundButton("slow","slow","Slow · 0.7×")}
      ${special?soundButton("plain","plain","Compare standard"):""}</div>
    ${hint("Listen for “"+l.focus+"”", l.tip)}
    <div id="recorder">${recorder()}</div>${forward("I’ve practiced")}`;
}

function build(l) {
  const s = session;
  const correct = s.checked && s.picked.every((n,i)=>n===i);
  const tile = (index,picked) => `<button class="tile" data-do="${picked ? "remove" : "pick"}:${index}"
    ${correct ? "disabled" : ""}>${l.chunks[index]}${picked && !correct ? icon("x",14):""}</button>`;
  return `<h2>Build the sentence</h2><p>${l.task}</p>
    <div class="tray ${correct ? "right" : ""}">${s.picked.map(i=>tile(i,true)).join("")||"Choose the chunks in order"}</div>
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
    ${answer ? soundButton("answer","answer","Hear this reply") + hint(answer.best?"Good fit":"Try another reply",answer.why) : ""}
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
  return `<div class="exercise">
    <div class="session-top">${square("back","Leave exercise","exit")}<strong>${l.title}</strong>
      ${single ? '<span class="badge">Quick practice</span>' : `<div class="steps">${skills.map((_,i)=>`<i class="${i<=step?"lit":""}"></i>`).join("")}</div><b>${step+1} / 4</b>`}</div>
    <div class="panel practice"><div class="eyebrow">${skills[step]}</div>
      ${[shadow,build,tone,respond][step](l)}</div>
    ${step===0 ? '<small class="note">The model uses a US English system voice. Pronunciation hints vary by voice.</small>' : ""}
  </div>`;
}

function render(top=false) {
  sidebar();
  main.innerHTML = '<div class="content">'+(session ? exercise() :
    ({today,course:library,review:reviewPage,phrases:phrasebook,progress,settings})[page]())+'</div>';
  if (page==="phrases" && !session) document.querySelector("#search").value = search;
  if (top) main.scrollTop=0;
  updateAudio();
}

function drill(i) {
  start(course[(state.drills[i]+i*4) % course.length],"drill",i);
}

function act(command) {
  const [action,key] = command.split(":");
  const i = Number(key), s = session, l = s?.l;
  switch (action) {
    case "nav": return navigate(key);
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
    case "line": return play(key,byID(key).line,byID(key).hints);
    case "model": return play(action,l.line,l.hints);
    case "compare": return play(action,l.line,l.hints);
    case "answer": return play(action,l.answers[s.choice].text);
    case "slow": return play(action,l.line,l.hints,0.7);
    case "plain": return play(action,l.line);
    case "prompt": return play(action,l.prompt);
    case "sample": return play(action,l.sample);
    case "frame": return play(action,l.chunks.join(" "));
    case "preview": return play("preview",course[0].line);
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
      if (studio) post({action:"clear"}); else localStorage.removeItem("sayloop");
      toast("Practice data cleared");
      return navigate("today");
    default: return;
  }
  render();
}

document.addEventListener("click", event => {
  const button = event.target.closest("button[data-do]");
  if (button && !button.disabled) act(button.dataset.do);
});
document.addEventListener("keydown", e=>{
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
  if (lastDay!==day() && !session) { lastDay=day(); render(); }
},60000);

window.smokeTest = () => {
  if (!document.querySelector(".hero")) return false;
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
