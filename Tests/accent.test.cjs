const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync, readdirSync} = require("node:fs");
const {join} = require("node:path");
const {course} = require("../Resources/Web/course.js");
const {accentMatch, clipName} = require("../Resources/Web/practice.js");

test("CommonAccent output order, US ranking and close alternatives", () => {
  const scores = Array(16).fill(0);
  scores[4] = 0.60;
  scores[1] = 0.39;
  scores[2] = 0.56;
  assert.deepEqual(accentMatch(scores), {
    closest: "Indian English", next:"Canadian English", usRank:3, close:true
  });
  scores[1] = 0.75;
  assert.deepEqual(accentMatch(scores), {
    closest:"US English", next:"Indian English", usRank:1, close:false
  });
});

test("A failed, weak or malformed prediction yields no match", () => {
  for (const scores of [undefined, [], Array(15).fill(0.7), Array(16).fill(0.24),
    Array(16).fill(NaN), Array(16).fill(1.5)]) assert.equal(accentMatch(scores),null);
});

test("Both passage readings and all eight clips in each lesson ship with phonetic sources", () => {
  const folder = join(__dirname, "../Resources/Web/Clips");
  const source = readFileSync(join(__dirname, "../Scripts/pronunciations.txt"),"utf8");
  const blocks = Object.fromEntries(source.split(/^\[([a-z]+)\]$/m).slice(1)
    .reduce((groups, line, i) => {
      if (i%2 === 0) groups.push([line]);
      else groups.at(-1).push(line.trim().split("\n"));
      return groups;
    },[]));
  const ids = [...course.map(l=>l.id), "passage"];
  assert.deepEqual(Object.keys(blocks), ids);
  const expected = [];
  for (const id of ids) {
    const parts = id==="passage" ? ["model","plain"] :
      ["model","plain","frame","prompt","sample","answer0","answer1","answer2"];
    assert.equal(blocks[id].length,parts.length);
    assert.notEqual(blocks[id][0],blocks[id][1]);
    for (const part of parts) {
      const name = clipName(id,part);
      expected.push(name);
      const bytes = readFileSync(join(folder,name));
      assert.ok(bytes.length>2000, name);
      if (name.endsWith(".wav")) {
        assert.equal(bytes.toString("ascii",0,4),"RIFF");
        assert.equal(bytes.readUInt16LE(22),1);
        assert.equal(bytes.readUInt32LE(24),16000);
      } else assert.equal(bytes.toString("ascii",0,3),"ID3");
    }
    assert.ok(!readFileSync(join(folder,clipName(id))).equals(readFileSync(join(folder,clipName(id,"plain")))));
  }
  assert.deepEqual(readdirSync(folder).filter(n=>!n.startsWith(".")).sort(), expected.sort());
});
