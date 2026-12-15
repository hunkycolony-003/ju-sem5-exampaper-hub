// Run from the repository root with node --test
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const app = vm.createContext({});
const html = fs.readFileSync('index.html', 'utf8');
vm.runInContext(fs.readFileSync('progress.js', 'utf8'), app);
app.repeatTags = app.topicTags(require('../data/topic-groups.json'), require('../data/questions.json').questions);
vm.runInContext(html.slice(html.indexOf('function normalizePaper'), html.indexOf('async function fetchAndNormalizePaper')), app);
const papers = {};
for (const s of require('../data/index.json').subjects) {
  for (const ref of s.papers) papers[ref.id] = app.normalizePaper(require('../' + ref.path), s, ref);
}

function progress(id, part, mastered, review = []) {
  const p = papers[id].parts[part - 1];
  const marks = {};
  for (const i of mastered) marks[p.questions[i].id] = 'mastered';
  for (const i of review) marks[p.questions[i].id] = 'review';
  return app.examProgress(p, marks);
}

test('all indexed questions have a tag and all available quotas are achievable', () => {
  for (const paper of Object.values(papers)) {
    for (const part of paper.parts) {
      const marks = {};
      for (const q of part.questions) {
        assert.ok(q.repeat_tag, q.id);
        marks[q.id] = 'mastered';
      }
      const p = app.examProgress(part, marks);
      assert.ok(p.count > 0);
      assert.equal(p.mastered, p.count, paper.id);
      assert.equal(app.examProgress(part, {}).done, 0);
    }
  }
  assert.match(papers['em3-2027'].parts[0].questions[0].repeat_tag, /^6×.*2024 \(S\).*2027/);
  assert.match(papers['plm-2027'].parts[0].questions[4].repeat_tag, /^4×/);
});

test('one credit per OR, best complete choice wins', () => {
  const p = progress('em3-2027', 1, [0,2], [1,4]);
  assert.equal(p.count, 5);
  assert.equal(p.mastered, 2);
  assert.equal(p.review, 1);
  assert.equal(progress('em3-2027', 2, [0,1,2]).done, 0);
  assert.equal(progress('em3-2027', 2, [0,1,2,3,4,5]).done, 1);
});

test('multi-row alternatives cannot be combined and shared subparts are required', () => {
  assert.equal(progress('ispm-2026', 1, [2,5]).done, 0);
  assert.equal(progress('ispm-2026', 1, [2],[3]).review, 1);
  assert.equal(progress('ispm-2027', 1, [1,2]).done, 0);
  assert.equal(progress('ispm-2027', 1, [0,2]).done, 1);
  assert.equal(progress('ispm-2027', 1, [12,13]).done, 0);
  assert.equal(progress('ispm-2027', 1, [13,14]).done, 1);
  assert.equal(progress('ispm-2027', 1, [3,4,5,7]).done, 0);
  assert.equal(progress('ispm-2027', 1, [3,4,5,6]).done, 1);
  assert.equal(progress('plm-2026', 1, [6]).done, 0);
  assert.equal(progress('plm-2026', 1, [6,7]).done, 1);
});

test('compulsory slots, separate quotas and independent pairs', () => {
  assert.equal(progress('pe-2026', 1, [0,1,2,3,4,5,6,11,12,13,14]).done, 2);
  assert.equal(progress('pspd-2026', 1, Array.from({length:12},(_,i)=>i)).done, 4);
  assert.equal(progress('lcs-2025', 1, [6,7]).done, 1);
  assert.equal(progress('lcs-2025', 1, [6,7,8,9]).done, 2);
  assert.equal(progress('plm-2023-solved', 2, [0,1,2,3,4]).done, 3);
});

test('readiness respects marks, OR, nested quotas, required questions and missing pages', () => {
  for (const p of Object.values(papers)) {
    const all = Object.fromEntries(p.parts.flatMap(part => part.questions.map(q => [q.id,'mastered'])));
    const {earned,available} = app.readiness(p,all);
    assert.equal(earned,available,p.id);
    assert.ok(available > 0 && available <= 100,p.id);
    assert.equal(app.readiness(p,{}).earned,0);
  }
  const p = papers['em3-2027'];
  const both = Object.fromEntries(p.parts[0].questions.slice(0,2).map(q => [q.id,'mastered']));
  assert.equal(app.readiness(p,both).earned,10);
  assert.equal(app.readiness(papers['lcs-2025'],{}).available,100);
  const pe = papers['pe-2026'];
  const optional = Object.fromEntries(pe.parts[0].questions.filter(q => !q.q_num.startsWith('3')).map(q => [q.id,'mastered']));
  assert.equal(app.readiness(pe,optional).earned,32);
  const stats = papers['ispm-2027'];
  const nested = Object.fromEntries(stats.parts[0].questions.slice(3,9).map(q => [q.id,'mastered']));
  assert.equal(app.readiness(stats,nested).earned,16);
});

test('all topics have names, broad themes, and offline files exist', () => {
  const {topicNames: names, topicThemes: themes} = vm.runInContext(fs.readFileSync('topic-names.js','utf8')+';({topicNames,topicThemes})',app);
  for (const [s,topics] of Object.entries(require('../data/topic-groups.json'))) {
    const mapped = new Set();
    for (const th of themes[s]) {
      assert.ok(th.key && (th.part === 1 || th.part === 2) && th.name, s);
      for (const k of th.topics) {
        assert.ok(topics[k], `${s}/${k}`);
        mapped.add(k);
      }
    }
    for (const key of Object.keys(topics)) {
      assert.ok(names[s][key], key);
      assert.ok(mapped.has(key), `missing theme for ${s}/${key}`);
    }
  }
  for (const path of require('../offline-files.json')) assert.ok(fs.existsSync(path),path);
});

test('LCS 2025 Part II requires Q1a, either Q1b, both Q2 parts and one each of Q3 and Q4', () => {
  const paper = papers['lcs-2025'];
  const part = paper.parts[1];
  const marks = {};
  const master = (...keys) => {
    for (const key of keys) marks['lcs-2025-p2-' + key] = 'mastered';
  };
  master('q1b', 'q1b-2', 'q2a', 'q3', 'q3-2', 'q4', 'q4-transfer');
  assert.equal(app.examProgress(part, marks).done, 2);
  assert.equal(app.readiness(paper, marks).earned, 39);
  master('q1a', 'q2b');
  assert.equal(app.examProgress(part, marks).done, 4);
  assert.equal(app.readiness(paper, marks).earned, 50);
  delete marks['lcs-2025-p2-q4-transfer'];
  assert.equal(app.readiness(paper, marks).earned, 50);
});

test('patterns count a position once per sitting and ignore missing parts', () => {
  const exams = [papers['pe-2022'], papers['pe-2023'], papers['pe-2024'], papers['pe-2024s']];
  const confidence = new Map(exams.map(p => [p.id,{}]));
  const items = exams.flatMap(p => p.parts.filter(part => part.number === 1)
    .flatMap(part => part.questions.filter(q => app.questionNumber(q.q_num) === 1)
      .map(q => ({questionId:q.id}))));
  const {repeats} = app.examPatterns(exams,[{name:'Test',items}],confidence);
  assert.equal(repeats.length,1);
  assert.equal(repeats[0].key,'1-1');
  assert.equal(repeats[0].total,3);
  assert.deepEqual([...repeats[0].years],['2022','2024','2024 (S)']);
});

test('topic gains respect OR credit, preserve progress and disappear when covered', () => {
  const paper = papers['lcs-2025'];
  const saved = {'lcs-2025-p2-q1b':'review'};
  const topics = [{name:'Alternatives', items:['q1b','q1b-2'].map(key => ({questionId:'lcs-2025-p2-'+key}))}];
  const run = () => app.examPatterns([paper], topics, new Map([[paper.id,saved]]));
  assert.equal(run().repeats.length,0);
  assert.equal(run().opportunities[0].marks,7);
  assert.deepEqual(saved,{'lcs-2025-p2-q1b':'review'});
  saved['lcs-2025-p2-q1b']='mastered';
  assert.equal(run().opportunities.length,0);
});
