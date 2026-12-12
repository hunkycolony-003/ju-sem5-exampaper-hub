// An exam slot is a whole numbered answer. Within a slot, take the best
// complete alternative. Across slots, apply each section's quota separately.
function questionNumber(label) {
  return Number(String(label).match(/\d+/)?.[0]);
}

function anyCount(label) {
  const word = String(label).toLowerCase().match(/\bany\s+(one|two|three|four|five|six|[1-6])\b/)?.[1];
  return {one:1, two:2, three:3, four:4, five:5, six:6}[word] || Number(word) || null;
}

function numberedQuestions(rows) {
  const byNumber = new Map();
  let or = false;
  for (const row of rows) {
    if (row.kind === 'or') or = true;
    if (row.kind !== 'question') continue;
    const n = questionNumber(row.q_num);
    if (!byNumber.has(n)) byNumber.set(n, {n, label: row.groupLabel || '', branches: [[]]});
    const slot = byNumber.get(n);
    if (or && slot.branches[0].length) slot.branches.push([]);
    slot.branches.at(-1).push(row);
    or = false;
  }
  return [...byNumber.values()].sort((a,b) => a.n - b.n);
}

function examSections(part) {
  const slots = numberedQuestions(part.rows);
  const section = (items, count = items.length, label = '') => ({items, count, label});
  const text = part.instructions;
  const groups = [...new Set(slots.map(s => s.label))];
  if (groups.every(g => /^(group\b|answer any)/i.test(g) && anyCount(g))) {
    return groups.map(g => section(slots.filter(s => s.label === g), anyCount(g), g.match(/^group[- ]\w/i)?.[0]));
  }
  const compulsory = text.match(/answer question no\.\s*(\d+)/i);
  if (compulsory) {
    const n = Number(compulsory[1]);
    return [section(slots.filter(s => s.n === n), 1, 'Q' + n),
            section(slots.filter(s => s.n !== n), anyCount(text), 'Others')];
  }
  // LCS lists one or more independent pairs in addition to compulsory slots.
  const pairs = [...text.matchAll(/any one question from question nos\.\s*(\d+) and (\d+)/gi)];
  if (pairs.length) {
    const choices = pairs.map(([,a,b]) => section(slots.filter(s => s.n === +a || s.n === +b), 1, 'Q' + a + '/' + b));
    const fixed = slots.filter(s => !choices.some(c => c.items.includes(s)));
    return [section(fixed, fixed.length, 'Required'), ...choices];
  }
  return [section(slots, anyCount(text) || slots.length)];
}

function slotScore(slot, confidence) {
  // 0 incomplete, 1 complete with review, 2 fully mastered
  const score = q => confidence[q.id] === 'mastered' ? 2 : confidence[q.id] === 'review' ? 1 : 0;
  const all = rows => Math.min(...rows.map(score));
  const [left, right] = slot.branches;
  if (right) {
    // In "a, b OR b", a is shared. In "a,b OR a,b" the whole branch changes.
    const key = q => q.q_num.replace(/\s*\(OR\)$/i, '').trim();
    if (right.length === 1 && key(left.at(-1)) === key(right[0])) {
      return Math.min(all(left.slice(0,-1)), Math.max(score(left.at(-1)), score(right[0])));
    }
    // ISPM also has "a OR a, b".
    if (left.length === 1 && key(left[0]) === key(right[0])) {
      return Math.min(Math.max(score(left[0]), score(right[0])), all(right.slice(1)));
    }
    return Math.max(...slot.branches.map(all));
  }
  const need = questionNumber(slot.label) === slot.n && anyCount(slot.label);
  if (!need) return all(left);
  // Nested choices such as (a)(i) and (a)(ii) form a single option.
  const options = new Map();
  for (const q of left) {
    const key = q.q_num.match(/\(([a-z]+)\)/i)?.[1] || q.id;
    if (!options.has(key)) options.set(key, []);
    options.get(key).push(q);
  }
  return [...options.values()].map(all).sort((a,b) => b-a)[need-1] || 0;
}

function examProgress(part, confidence) {
  const sections = examSections(part).map(({items, count, label}) => {
    const scores = items.map(s => slotScore(s, confidence)).sort((a,b) => b-a).slice(0,count);
    const mastered = scores.filter(x => x === 2).length;
    const review = scores.filter(x => x === 1).length;
    return {label, count, mastered, review, done: mastered + review};
  });
  const sum = key => sections.reduce((total,s) => total + s[key], 0);
  return {sections, count: sum('count'), done: sum('done'), mastered: sum('mastered'), review: sum('review')};
}

// Topic membership is curated by stable question ID. Count papers, even if
// several subparts on the same paper cover the same topic.
function topicTags(groups, questions) {
  const labels = new Map(questions.map(q => [q.questionId, q.yearLabel]));
  const result = new Map();
  for (const subject of Object.values(groups)) {
    for (const ids of Object.values(subject)) {
      const years = [...new Set(ids.map(id => labels.get(id)).filter(Boolean))].sort();
      if (!years.length) continue;
      const tag = years.length + '× on this topic · ' + years.join(', ');
      for (const id of ids) result.set(id, tag);
    }
  }
  return result;
}
