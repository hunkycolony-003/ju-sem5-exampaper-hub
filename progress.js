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
  // LCS lists one or more "any N from Question nos. ..." groups alongside any compulsory slots.
  const groupsFromList = [...text.matchAll(/any\s+(one|two|three|four|five|six|[1-6])\s+questions?\s+from\s+question\s+nos\.\s*([\d,\s]+and\s+\d+)/gi)];
  if (groupsFromList.length) {
    const choices = groupsFromList.map(([full, , list]) => {
      const nums = list.match(/\d+/g).map(Number);
      return section(slots.filter(s => nums.includes(s.n)), anyCount(full) || 1, 'Q' + nums.join('/'));
    });
    const fixed = slots.filter(s => !choices.some(c => c.items.includes(s)));
    return [...(fixed.length ? [section(fixed, fixed.length, 'Required')] : []), ...choices];
  }
  return [section(slots, anyCount(text) || slots.length)];
}

// Each route contains groups of inseparable subparts and a quota.
function answerRoutes(slot) {
  const whole = rows => ({options: [rows], need: 1});
  const [left, right] = slot.branches;
  if (right) {
    const key = q => q.q_num.replace(/\s*\(OR\)$/i, '').trim();
    // a, b OR b shares a. In a OR a, b the final b is shared.
    if (right.length === 1 && key(left.at(-1)) === key(right[0])) {
      return [whole(left), whole([...left.slice(0,-1), ...right])];
    }
    if (left.length === 1 && key(left[0]) === key(right[0])) {
      return [whole([...left, ...right.slice(1)]), whole(right)];
    }
    return slot.branches.map(whole);
  }
  const need = questionNumber(slot.label) === slot.n && anyCount(slot.label);
  if (!need) return [whole(left)];
  const options = new Map();
  for (const q of left) {
    const key = q.q_num.match(/\(([a-z]+)\)/i)?.[1] || q.id;
    if (!options.has(key)) options.set(key, []);
    options.get(key).push(q);
  }
  return [{options: [...options.values()], need}];
}

function slotScore(slot, confidence) {
  const score = q => confidence[q.id] === 'mastered' ? 2 : confidence[q.id] === 'review' ? 1 : 0;
  return Math.max(...answerRoutes(slot).map(({options,need}) =>
    options.map(rows => Math.min(...rows.map(score))).sort((a,b) => b-a)[need-1] || 0));
}

function markValue(q) {
  const raw = String(q.rawMarks).split(/marks/i)[0].split('=').at(-1).replace(/[() ]/g,'');
  return raw.split('+').reduce((sum,v) => sum + v.split(/[×x]/).reduce((n,x) => n * Number(x),1),0);
}

function slotMarks(slot, confidence) {
  return Math.max(...answerRoutes(slot).map(({options,need}) => {
    const values = options.map(rows => rows.reduce((sum,q) =>
      sum + (!confidence || confidence[q.id] === 'mastered' ? markValue(q) : 0), 0));
    return values.sort((a,b) => b-a).slice(0,need).reduce((a,b) => a+b,0);
  }));
}

function readiness(paper, confidence) {
  const total = marks => paper.parts.reduce((sum,part) => sum + Math.min(50,
    examSections(part).reduce((subtotal,{items,count}) => subtotal +
      items.map(s => slotMarks(s,marks)).sort((a,b) => b-a).slice(0,count).reduce((a,b) => a+b,0),0)),0);
  return {earned:total(confidence), available:total(null)};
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

// Match the same part and number as the comparison view. A paper gets one
// vote per topic at that position, even when both OR branches mention it.
function examPatterns(papers, topics, confidenceByPaper) {
  const positions = new Map();
  const topicById = new Map();
  for (const topic of topics) {
    for (const q of topic.items) topicById.set(q.questionId, topic);
  }
  const gains = new Map();
  for (const paper of papers) {
    const baseline = confidenceByPaper.get(paper.id);
    const earned = readiness(paper, baseline).earned;
    const remaining = new Map();
    for (const part of paper.parts) {
      for (const q of part.questions) {
        const n = questionNumber(q.q_num);
        const key = part.number + '-' + n;
        if (!positions.has(key)) positions.set(key, {
          key, part:part.number, n, papers:new Set(), matches:new Map()
        });
        const pos = positions.get(key);
        pos.papers.add(paper.id);
        const topic = topicById.get(q.id);
        if (!topic) continue;
        if (!pos.matches.has(topic)) pos.matches.set(topic, new Map());
        pos.matches.get(topic).set(paper.id, paper.yearLabel);
        if (baseline[q.id] === 'mastered') continue;
        if (!remaining.has(topic)) remaining.set(topic, {});
        remaining.get(topic)[q.id] = 'mastered';
      }
    }
    // Each topic is a separate what-if against the same saved progress.
    for (const [topic, extra] of remaining) {
      const delta = readiness(paper, {...baseline, ...extra}).earned - earned;
      if (delta <= 0) continue;
      if (!gains.has(topic)) gains.set(topic, {topic, marks:0, count:0});
      const gain = gains.get(topic);
      gain.marks += delta;
      gain.count++;
    }
  }
  const repeats = [];
  for (const pos of positions.values()) {
    for (const [topic, hits] of pos.matches) {
      if (hits.size < 2) continue;
      repeats.push({key:pos.key, part:pos.part, n:pos.n, topic,
        years:[...hits.values()], total:pos.papers.size});
    }
  }
  repeats.sort((a,b) => b.years.length-a.years.length || a.total-b.total ||
    a.part-b.part || a.n-b.n || a.topic.name.localeCompare(b.topic.name));
  const opportunities = [...gains.values()].sort((a,b) =>
    b.marks-a.marks || b.count-a.count || a.topic.name.localeCompare(b.topic.name));
  return {repeats, opportunities};
}
