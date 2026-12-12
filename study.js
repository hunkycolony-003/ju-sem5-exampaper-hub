let studyGroups = {};
const byQuestion = new Map();
const byTopic = new Map();
const savedIds = new Set(JSON.parse(localStorage.getItem('ju_saved') || '[]'));
let recentIds = JSON.parse(localStorage.getItem('ju_recent') || '[]');
const studyPages = ['topics','analytics','mock','revision'];

function setupStudy(groups) {
  studyGroups = groups;
  for (const q of questionIndex) byQuestion.set(q.questionId, q);
  for (const subject of Object.values(groups)) {
    for (const ids of Object.values(subject)) {
      for (const id of ids) byTopic.set(id, ids);
    }
  }
  // The annotated paper isn't part of the search index.
  const solved = getSubject('plm')?.papers.find(r => r.examType === 'Annotated');
  if (solved) {
    fetchAndNormalizePaper(getSubject('plm'), solved).then(p => {
      for (const part of p.parts) for (const q of part.questions) {
        byQuestion.set(q.id, {questionId:q.id, paperId:p.id, subjectId:p.subjectId,
          yearLabel:p.yearLabel, part:part.title, qNum:q.q_num, topic:q.module,
          textLatex:q.text, _cleanText:formatSearchSnippet(q.text)});
      }
      if (state.view === 'subject' && state.study === 'revision') renderSubjectView();
    }).catch(() => {});
  }
}

function confidenceFor(id) {
  return JSON.parse(localStorage.getItem(getStorageKey(id)) || '{}');
}
function questionUrl(q) {
  return '#/' + [q.subjectId,q.paperId,q.questionId].map(encodeURIComponent).join('/');
}
function questionLabel(q) {
  return escapeHtml([q.yearLabel,q.part.split(':')[0],q.qNum.replace(/^Q?/i,'Q')].join(' · '));
}
function studyLink(q, status = '') {
  return `<a class="study-link" href="${questionUrl(q)}"><span>${questionLabel(q)} ${status} ↗</span>
    <div>${escapeHtml(q._cleanText.slice(0,165))}${q._cleanText.length > 165 ? '…' : ''}</div></a>`;
}

function drawerStudy(q) {
  recentIds = [q.id,...recentIds.filter(id => id !== q.id)].slice(0,30);
  localStorage.setItem('ju_recent', JSON.stringify(recentIds));
  const bookmark = document.getElementById('save-question');
  const update = () => {
    bookmark.textContent = savedIds.has(q.id) ? '★ Saved' : '☆ Save';
    bookmark.setAttribute('aria-pressed',savedIds.has(q.id));
  };
  bookmark.onclick = () => {
    if (savedIds.has(q.id)) savedIds.delete(q.id);
    else savedIds.add(q.id);
    localStorage.setItem('ju_saved',JSON.stringify([...savedIds]));
    update();
  };
  update();
  const activePid = q.paperId || paperData?.id;
  const similar = (byTopic.get(q.id) || []).map(id => byQuestion.get(id))
    .filter(item => item && item.paperId !== activePid).reverse();
  document.getElementById('related').innerHTML = similar.length ?
    `<details><summary>Similar questions (${similar.length})</summary>${similar.map(item => studyLink(item)).join('')}</details>` : '';
}

function studyUrl(page, option = '', filter = state.examFilter) {
  if (page === 'revision' && option.endsWith('.all')) return '#/revision/' + encodeURIComponent(option.split('.')[0]);
  return '#/' + [currentSubject.id,page,option || '-',filter].map(encodeURIComponent).join('/');
}

function renderStudy(subject, refs) {
  const host = document.getElementById('study');
  if (state.study === 'revision') return revisionView(host,subject);
  const papers = refs.filter(p => p.examType !== 'Annotated')
    .map(p => normPaperCache.get(subject.id + ':' + p.id)).filter(Boolean);
  if (state.loadingPapers && papers.length < refs.filter(p => p.examType !== 'Annotated').length) {
    host.textContent = 'Loading papers…';
    return;
  }
  if (!papers.length) {
    host.textContent = 'No papers available. Try another filter or reload.';
    return;
  }
  if (state.study === 'mock') return mockView(host,subject,papers);
  const allowed = new Set(papers.map(p => p.id));
  const topics = Object.entries(studyGroups[subject.id] || {}).map(([key,ids]) => {
    const items = ids.map(id => byQuestion.get(id)).filter(q => q && allowed.has(q.paperId))
      .sort((a,b) => b.year - a.year);
    return {key,items,name:topicNames[subject.id]?.[key] || key, count:new Set(items.map(q => q.paperId)).size};
  }).filter(t => t.count).sort((a,b) => b.count-a.count || a.name.localeCompare(b.name));
  if (state.study === 'analytics') return analyticsView(host,topics,papers);
  const topic = topics.find(t => t.key === state.option);
  if (topic) {
    host.innerHTML = `<a class="accent" href="${studyUrl('topics')}">← All topics</a>
      <h2>${topic.name}</h2><p>${topic.items.length} questions across ${topic.count} papers</p>
      <div class="study-box">${topic.items.map(q => `<a class="study-link" href="${questionUrl(q)}">
        <span>${questionLabel(q)} ↗</span><section class="q-rich-body paper-font text-base">${renderRichContent(q.textLatex)}</section>
        ${renderMediaHtml(q)}</a>`).join('')}</div>`;
    runKatex(host);
    return;
  }
  host.innerHTML = `<input id="find-topic" class="study-input" type="search" placeholder="Find a topic…" aria-label="Find a topic">
    <p>Most frequent first · Counted once per paper</p><div class="topic-list study-box"></div>`;
  const input = host.querySelector('input');
  input.oninput = () => {
    const query = input.value.trim().toLowerCase();
    host.querySelector('.topic-list').innerHTML = topics.filter(t => t.name.toLowerCase().includes(query) ||
      t.items.some(q => q._topicLow.includes(query))).map(t => `
      <a href="${studyUrl('topics',t.key)}">${t.name}<span>${t.count}/${papers.length} ↗</span></a>`).join('') || '<p>No matching topics</p>';
  };
  input.oninput();
}

function readinessList(papers) {
  return `<div class="study-box readiness">${papers.map(p => {
    const {earned,available} = readiness(p,confidenceFor(p.id));
    return `<a href="#/${p.subjectId}/${p.id}"><b>${escapeHtml(p.yearLabel)}${p.parts.length < 2 || p.parts.some(part => part.partial) ? ' *' : ''}</b>
      <progress value="${earned}" max="${available}" aria-label="${p.yearLabel} mastered marks"></progress>
      <span>${earned} / ${available}</span></a>`;
  }).join('')}</div><p>Estimated marks from mastered subparts, respecting exam choices. Excludes presentation marks. * Partial paper.</p>`;
}

function analyticsView(host,topics,papers) {
  host.innerHTML = `<h2>Exam readiness</h2>${readinessList(papers)}
    <h2>Topic frequency</h2><p>Pick a year cell to open a question. Darker cells indicate more subparts. Select a topic to see them all.</p>
    <div class="study-box heat"><table><thead><tr><th>Topic</th>${papers.map(p => `<th>${p.yearLabel.replace(' (S)','S')}</th>`).join('')}<th>Rate</th></tr></thead>
    <tbody>${topics.map(t => `<tr><th><a href="${studyUrl('topics',t.key)}">${t.name}</a></th>
      ${papers.map(p => {
        const matches = t.items.filter(q => q.paperId === p.id);
        return matches.length ? `<td><a aria-label="${t.name}, ${p.yearLabel}" class="level-${Math.min(3,matches.length)}" href="${questionUrl(matches[0])}">${matches.length}</a></td>` : '<td>–</td>';
      }).join('')}<td>${Math.round(100*t.count/papers.length)}%</td></tr>`).join('')}</tbody></table></div>`;
}

function revisionView(host,subject) {
  const [requested,scope] = state.option.split('.');
  const choices = {review:'Review',saved:'Saved',unsolved:'Unsolved',recent:'Recent',ready:'Readiness'};
  const mode = Object.hasOwn(choices,requested) ? requested : 'review';
  const all = scope === 'all';
  const marks = new Map();
  const items = mode === 'recent' ? recentIds.map(id => byQuestion.get(id)).filter(Boolean) : [...byQuestion.values()];
  const matches = items.filter(q => {
    if (!all && q.subjectId !== subject.id) return false;
    if (!marks.has(q.paperId)) marks.set(q.paperId,confidenceFor(q.paperId));
    const status = marks.get(q.paperId)[q.questionId] || 'unsolved';
    return mode === 'recent' || (mode === 'saved' ? savedIds.has(q.questionId) : status === mode);
  });
  host.innerHTML = `<div class="study-actions"><select class="study-input" id="scope" aria-label="Revision subject">
    <option value="all">All subjects</option>${dbIndex.subjects.map(s => `<option value="${s.id}" ${!all && s === subject ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</select></div>
    <div class="study-actions">${Object.entries(choices).map(([k,label]) => `<a aria-pressed="${k === mode}" href="${studyUrl('revision', k + (all ? '.all' : ''))}">${label}</a>`).join('')}</div>
    <div id="queue"></div>`;
  host.querySelector('select').onchange = e => {
    const id = e.target.value;
    location.hash = id === 'all' ? studyUrl('revision',mode+'.all') : '#/'+id+'/revision/'+mode+'/all';
  };
  const queue = host.querySelector('#queue');
  if (mode === 'ready') {
    queue.textContent = 'Loading readiness…';
    const subjects = all ? dbIndex.subjects : [subject];
    Promise.all(subjects.map(prefetchSubjectPapers)).then(() => {
      queue.innerHTML = subjects.map(s => `<h2>${escapeHtml(s.name)}</h2>${readinessList(s.papers.map(r => normPaperCache.get(s.id+':'+r.id)).filter(Boolean))}`).join('');
    });
    return;
  }
  if (!matches.length) {
    queue.innerHTML = `<p>${mode === 'saved' ? 'Choose ☆ Save in any question to keep it here.' : mode === 'review' ? 'Mark a question for Review to add it here.' : 'No questions here yet.'}</p>`;
    return;
  }
  queue.innerHTML = `<p>${matches.length} question${matches.length === 1 ? '' : 's'}</p><div class="study-box"></div><button class="study-btn">Show more</button>`;
  let start = 0;
  const more = queue.querySelector('button');
  more.onclick = () => {
    queue.querySelector('.study-box').insertAdjacentHTML('beforeend', matches.slice(start,start+30).map(q =>
      studyLink(q, (all ? ' · ' + q.subjectId.toUpperCase() : '') + ' · ' + (marks.get(q.paperId)[q.questionId] || 'unsolved'))).join(''));
    start += 30;
    more.hidden = start >= matches.length;
  };
  more.onclick();
}

// Use whole numbered questions so a diagram, its subparts and all OR
// alternatives stay together. A seed keeps the set stable after opening a solution.
function mockView(host,subject,papers) {
  const templates = papers.filter(p => p.parts.length === 2 && !p.parts.some(part => part.partial));
  if (!templates.length) {
    host.textContent = 'Choose All Papers to use a complete exam as a template.';
    return;
  }
  const [id,seed] = state.option.split('.');
  const base = templates.find(p => p.id === id) || templates[0];
  const version = Number.isSafeInteger(Number(seed)) && Number(seed) > 0 ? Number(seed) : 1;
  let random = version;
  let canShuffle = false;
  const pick = list => {
    if (list.length === 1) return list[0];
    // Rotate the first replaceable question to guarantee each shuffle changes the set.
    if (!canShuffle) {
      canShuffle = true;
      return list[version % list.length];
    }
    random = (Math.imul(random ^ (random >>> 16), 0x45d9f3b) + 1013904223) >>> 0;
    return list[Math.floor(random / 4294967296 * list.length)];
  };
  const shape = slot => JSON.stringify([slot.n, slotMarks(slot),slot.branches.length,
    answerRoutes(slot).map(r => [r.need,r.options.length])]);
  const candidates = papers.flatMap(p => p.parts.filter(part => !part.partial).flatMap(part =>
    numberedQuestions(part.rows).map(slot => ({paper:p,number:part.number,slot,shape:shape(slot)}))));
  host.innerHTML = `<div class="study-actions"><label>Pattern <select class="study-input" id="template">
    ${templates.map(p => `<option value="${p.id}" ${p === base ? 'selected' : ''}>${p.yearLabel}</option>`).join('')}</select></label>
    <button class="study-btn" id="shuffle">Shuffle questions</button></div>
    <p>Practice paper · Same marks and choices as ${base.yearLabel}. Original questions stay where no matching alternative exists. Open a question to check its solution.</p>
    ${base.parts.map(part => {
      let previous = '';
      return `<h2>${escapeHtml(part.title)}</h2><div>${renderRichContent(part.instructions)}</div>
      <div class="study-box">${numberedQuestions(part.rows).map(original => {
        const key = shape(original);
        const pool = candidates.filter(c => c.number === part.number && c.shape === key);
        const {paper,slot} = pick(pool);
        const label = questionNumber(original.label) === original.n ? slot.label : original.label;
        const heading = label && previous !== label ? `<h3>${renderRichContent(label)}</h3>` : '';
        previous = label;
        return heading + slot.branches.map(branch => branch.map(q => `
          <a class="study-link" href="#/${subject.id}/${paper.id}/${encodeURIComponent(q.id)}">
            <span>${escapeHtml(q.q_num)} · ${q.marks} · ${paper.yearLabel} ↗</span>
            <section class="q-rich-body paper-font text-base">${renderRichContent(q.text)}</section>${renderMediaHtml(q)}
          </a>`).join('')).join('<h3>OR</h3>');
      }).join('')}</div>`;
    }).join('')}`;
  const select = host.querySelector('#template');
  const shuffle = host.querySelector('#shuffle');
  if (!canShuffle) {
    shuffle.disabled = true;
    shuffle.textContent = 'No matching alternatives';
  }
  select.onchange = shuffle.onclick = () => {
    location.hash = studyUrl('mock',select.value+'.'+(version+1));
  };
  runKatex(host);
}

function openTools() {
  const dialog = document.getElementById('tools');
  dialog.querySelector('#night').checked = document.documentElement.classList.contains('night');
  dialog.querySelector('#backup-status').textContent = '';
  dialog.showModal();
  offlineStatus();
}

function exportStudy() {
  const progress = {};
  for (const s of dbIndex.subjects) for (const p of s.papers) progress[p.id] = confidenceFor(p.id);
  const data = {format:'ju-ee-1',progress,saved:[...savedIds],recent:recentIds};
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  a.download = 'JU-EE-'+new Date().toISOString().slice(0,10)+'.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),5000);
}

async function importStudy(input) {
  const file = input.files[0];
  if (!file) return;
  input.value = '';
  const msg = document.getElementById('backup-status');
  try {
    if (file.size > 1000000) throw Error();
    const data = JSON.parse(await file.text());
    if (data.format !== 'ju-ee-1' || !Array.isArray(data.saved) || !Array.isArray(data.recent)
      || !data.progress || typeof data.progress !== 'object' || Array.isArray(data.progress)) throw Error();
    const ids = [...data.saved,...data.recent];
    if (ids.some(id => !byQuestion.has(id))) throw Error();
    const updates = new Map();
    for (const [pid, values] of Object.entries(data.progress)) {
      if (!dbIndex.subjects.some(s => s.papers.some(p => p.id === pid)) ||
        !values || typeof values !== 'object' || Array.isArray(values)) throw Error();
      const merged = confidenceFor(pid);
      for (const [id,value] of Object.entries(values)) {
        if (byQuestion.get(id)?.paperId !== pid || !['mastered','review'].includes(value)) throw Error();
        merged[id] = value;
      }
      updates.set(getStorageKey(pid),JSON.stringify(merged));
    }
    updates.set('ju_saved',JSON.stringify([...new Set([...savedIds,...data.saved])]));
    updates.set('ju_recent',JSON.stringify([...new Set([...recentIds,...data.recent])].slice(0,30)));
    if (!confirm('Merge saved questions and progress? Imported statuses replace conflicting marks.')) return;
    const before = new Map([...updates.keys()].map(k => [k,localStorage.getItem(k)]));
    try {
      for (const [k,v] of updates) localStorage.setItem(k,v);
    } catch (err) {
      for (const [k,v] of before) v == null ? localStorage.removeItem(k) : localStorage.setItem(k,v);
      throw err;
    }
    location.reload();
  } catch {
    msg.textContent = 'Could not import. Use a valid JU EE backup and check available storage.';
  }
}
