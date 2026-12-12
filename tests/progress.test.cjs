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
