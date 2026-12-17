const test = require("node:test");
const assert = require("node:assert/strict");
const {course,units} = require("../Resources/Web/course.js");
const {day, shift, fresh, streak, schedule, shuffle, timing} = require("../Resources/Web/practice.js");

test("All lessons have a full set of activities", () => {
  assert.equal(course.length,24);
  assert.equal(new Set(course.map(l=>l.id)).size,course.length);
  units.forEach((_,i) => assert.equal(course.filter(l => l.unit===i).length,4));
  for (const l of course) {
    assert.match(l.id,/^[a-z]+$/);
    for (const key of ["title","intro","line","focus","tip","task","frame","scene","prompt","sample","goal"])
      assert.ok(l[key]?.length, l.id + " is missing " + key);
    assert.ok(l.line.includes(l.focus),l.id);
    for (const word of Object.keys(l.hints)) assert.ok(l.line.toLowerCase().includes(word),l.id);
    assert.equal(l.chunks.length,4);
    assert.equal(new Set(l.chunks).size,4);
    assert.equal(l.answers.length,3);
    assert.equal(l.answers.filter(a=>a.best).length,1);
    l.answers.forEach(a=>assert.ok(a.why && a.text));
  }
});

test("Shuffled puzzles have all four unique pieces and never start solved", () => {
  const original = [0,1,2,3];
  for (const n of [0,0.25,0.75,0.999]) {
    const order = shuffle(original,()=>n);
    assert.notDeepEqual(order,original);
    assert.deepEqual(order.slice().sort(),original);
  }
  assert.deepEqual(original,[0,1,2,3]);
});

test("Review spacing expands after success and resets after difficulty", () => {
  const now = new Date(2026,11,31,23,58);
  let r = schedule(null,"good",now);
  assert.deepEqual(r,{step:0,due:"2027-01-01",visits:1});
  r = schedule(r,"easy",now);
  assert.equal(r.due,"2027-01-07");
  for(let i=0;i<10;i++) r=schedule(r,"good",now);
  assert.equal(r.step,5);
  assert.equal(schedule(r,"again",now).due,"2027-01-01");
});

test("Streaks use local days and allow completing today later", () => {
  const date = new Date(2024,2,1,0,1);
  const days = {"2024-02-28":2,"2024-02-29":1};
  assert.equal(shift(date,-1),"2024-02-29");
  assert.equal(streak(days,date),2);
  days[day(date)] = 1;
  assert.equal(streak(days,date),3);
  assert.equal(streak(days,new Date(2024,2,3)),0);
  assert.equal(streak(fresh().days),0);
});

test("Timing trims quiet edges and counts internal gaps", () => {
  const samples = [-90,-18,-20,-17,-76,-82,-80,-74,-75,-76,-79,-80,-22,-17,-19,-85]
    .map((db,i)=>({db,seconds:0.08*(i+1)}));
  const result=timing(samples);
  assert.equal(result.pauses,1);
  assert.ok(Math.abs(result.duration - 1.12)<1e-6);
  assert.match(timing([]).message,/Very little/);
  assert.match(timing(samples.map(s=>({...s,db:-65}))).message,/Very little/);
});

test("Word feedback handles contractions, gaps, repeats and extra words", () => {
  const {missedWords}=require("../Resources/Web/practice.js");
  assert.deepEqual(missedWords("I’m all set, thanks!", "Well I'm all set thanks."),[]);
  assert.deepEqual(missedWords("Can I get a coffee?", "can I get coffee"),["a"]);
  assert.deepEqual(missedWords("The door is open, but the door sticks.", "The door is open but sticks"),["the","door"]);
  assert.deepEqual(missedWords("No way!", ""),["no","way"]);
});
