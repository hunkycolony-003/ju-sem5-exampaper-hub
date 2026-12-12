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
        assert.ok(caption.includes(drawings.has(file) ? 'Redrawn using notes ·' : 'From notes ·'), row.questionId);
        assert.match(caption, /pp?\. \d+/, row.questionId);
        used.add(file);
      }
    }
  }
  for (const file of drawings) assert.ok(used.has(file), file);
});
