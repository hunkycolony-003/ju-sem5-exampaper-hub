const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('PE solution figures identify note sources and ship with offline papers', () => {
  const offline = new Set(require('../offline-files.json'));
  const drawings = new Set(Array.from(
    fs.readFileSync('figures/pe/solutions.tex', 'utf8').matchAll(/^% (p[12]_\w+)$/gm),
    m => m[1] + '.png'
  ));
  const used = new Set();
  const pe = require('../data/index.json').subjects.find(s => s.id === 'pe');
  for (const ref of pe.papers) {
    const paper = require('../' + ref.path);
    for (const row of paper.parts.flatMap(part => part.rows)) {
      if (!row.solution) continue;
      for (const match of row.solution.matchAll(/!\[[^\n]*?\]\((data\/assets\/pe\/solutions\/([^)]*))\)\n([^\n]*)/g)) {
        const [, path, file, caption] = match;
        assert.ok(offline.has(path) && fs.existsSync(path), row.questionId + ' ' + path);
        if (file.startsWith('p1_class_')) {
          assert.match(caption, /Class board · .*Lecture [IV]+, \d+:\d\d\]\(https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}&t=\d+s\)/, row.questionId);
          continue;
        }
        assert.ok(caption.includes(drawings.has(file) ? 'Redrawn using notes ·' : 'From notes ·'), row.questionId);
        assert.match(caption, /pp?\. \d+/, row.questionId);
        used.add(file);
      }
    }
  }
  for (const file of drawings) assert.ok(used.has(file), file);
});

test('Push-pull answers keep both blanking intervals and the class waveforms', () => {
  const ids = require('../data/topic-groups.json').pe['push-pull'];
  for (const id of ids) {
    const paper = require('../data/papers/pe/' + id.split('-')[1] + '.json');
    const row = paper.parts.flatMap(p => p.rows).find(q => q.questionId === id);
    const {solution} = row;
    for (const term of ['p1_class_push_wave.png', 'p1_class_push_states.png',
      'V_d-L\\frac{di_o}{dt}=0', 'V_d+L\\frac{di_o}{dt}=0', 'L_{\\mathrm{eff}}']) {
      assert.ok(solution.includes(term), id + ' missing ' + term);
    }
    if (/average/i.test(row.textLatex)) assert.ok(solution.includes('\\overline{|v_o|}'), id);
  }
});
