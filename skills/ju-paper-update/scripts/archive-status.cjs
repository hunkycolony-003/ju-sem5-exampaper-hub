// Run in the archive checkout. No dependencies beyond Node.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const mode = process.argv[2];
assert([undefined, '--check', '--write'].includes(mode), 'Use --check, --write or no argument');

const {subjects} = read('data/index.json');
const {questions} = read('data/questions.json');
const groups = read('data/topic-groups.json');
const indexed = new Map(questions.map(q => [q.questionId, q]));
assert.equal(indexed.size, questions.length, 'Duplicate search IDs');
const seen = new Set();
const paths = new Set();
let entries = 0, annotated = 0, solved = 0, topics = 0, images = 0;
const table = [];

for (const {id, name, papers} of subjects) {
  const ids = [];
  const labels = [];
  const subjectPaths = new Set();
  const folder = 'data/papers/' + id + '/';
  const listed = new Set(papers.map(ref => ref.path));
  for (const file of fs.readdirSync(folder)) {
    if (file.endsWith('.json') && !listed.has(folder + file) && read(folder + file).year >= 2022) {
      throw Error('Unindexed paper ' + folder + file + '. Run python3 data/rebuild_db.py');
    }
  }
  for (const ref of papers) {
    entries++;
    const paper = read(ref.path);
    labels.push(ref.yearLabel.replace(' (S)', 'S'));
    if (ref.examType === 'Annotated') {
      annotated++;
      continue;
    }
    const rows = paper.parts.flatMap(p => p.rows.filter(q => q.kind === 'question'));
    assert.equal(rows.length, ref.questionCount, 'Rebuild index for ' + ref.id);
    for (const row of rows) {
      const key = row.questionId;
      const q = indexed.get(key);
      assert(key && !seen.has(key) && q?.paperId === ref.id && q.subjectId === id,
        'Missing, misplaced or duplicate ID ' + key);
      seen.add(key);
      ids.push(key);
      const hasSolution = Boolean(row.solution || row.solutionLatex);
      assert.equal(q.hasSolution, hasSolution, 'Rebuild solution flag for ' + key);
      if (hasSolution) solved++;
      for (const image of row.images || []) {
        images++;
        const path = typeof image === 'string' ? image : image.src;
        assert(path && fs.existsSync(path), 'Missing figure for ' + key);
        paths.add(path);
        subjectPaths.add(path);
      }
    }
  }
  const members = Object.values(groups[id] || {});
  topics += members.length;
  assert.deepEqual(members.flat().sort(), ids.sort(), 'Check topic membership for ' + id);
  table.push('| ' + [id, name, labels.sort().join(', '), ids.length, subjectPaths.size].join(' | ') + ' |');
}
assert.equal(seen.size, indexed.size, 'Orphaned search IDs');
const summary = [
  '**' + entries + ' paper entries** (' + (entries - annotated) + ' exams, ' + annotated + ' annotated).',
  '**' + solved + '/' + seen.size + ' indexed rows** have solution content. Each belongs to one of **' + topics + ' topic groups**.',
  'Question images have **' + images + ' references across ' + paths.size + ' paths**.',
  '',
  '| ID | Subject | Papers (S = supplementary) | Indexed rows | Figure paths |',
  '|---|---|---|---:|---:|',
  ...table,
].join('\n');

if (!mode) {
  console.log(summary);
} else {
  const file = 'AGENTS.md';
  const doc = fs.readFileSync(file, 'utf8');
  const start = '<!-- archive:start -->';
  const end = '<!-- archive:end -->';
  assert(doc.split(start).length === 2 && doc.split(end).length === 2 &&
    doc.indexOf(start) < doc.indexOf(end), 'Expected one archive marker pair');
  const next = doc.slice(0, doc.indexOf(start) + start.length) + '\n' + summary +
    '\n' + doc.slice(doc.indexOf(end));
  if (doc !== next) {
    if (mode === '--check') throw Error('Refresh AGENTS.md with node skills/ju-paper-update/scripts/archive-status.cjs --write');
    fs.writeFileSync(file, next);
    console.log('Updated archive snapshot in AGENTS.md');
  }
}
