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

let studyFlatQuestions = [];

function studyUrl(page, option = '', filter = state.examFilter, qId = '') {
  if (page === 'revision' && option.endsWith('.all')) return '#/revision/' + encodeURIComponent(option.split('.')[0]);
  const base = '#/' + [currentSubject.id,page,option || '-',filter].map(encodeURIComponent).join('/');
  return qId ? base + '/' + encodeURIComponent(qId) : base;
}

function renderTopicQuestionList(host, title, items, papers) {
  const normQMap = new Map();
  for (const p of papers) for (const part of p.parts) for (const nq of part.questions) normQMap.set(nq.id, nq);
  const confCache = new Map();
  const getConf = pid => {
    if (!confCache.has(pid)) confCache.set(pid, confidenceFor(pid));
    return confCache.get(pid);
  };
  studyFlatQuestions = items.map(q => normQMap.get(q.questionId)).filter(Boolean);
  const paperCount = new Set(items.map(q => q.paperId)).size;
  let masteredCount = 0;
  for (const q of items) {
    if (getConf(q.paperId)[q.questionId] === 'mastered') masteredCount++;
  }
  host.innerHTML = `<a class="accent" href="${studyUrl('topics')}">← All topics</a>
    <h2>${escapeHtml(title)}</h2>
    <p>${items.length} questions across ${paperCount} papers${masteredCount ? ` · ${masteredCount} mastered` : ''}</p>
    <div class="study-box">${items.map(q => {
      const st = getConf(q.paperId)[q.questionId] || 'unsolved';
      const stBadge = st === 'mastered'
        ? '<span class="cmp-role-badge bg-emerald-100 text-emerald-800 border border-emerald-200">Mastered</span>'
        : st === 'review'
          ? '<span class="cmp-role-badge bg-amber-100 text-amber-800 border border-amber-200">Review</span>'
          : '';
      const hasNorm = normQMap.has(q.questionId);
      const href = hasNorm ? studyUrl('topics', state.option, state.examFilter, q.questionId) : questionUrl(q);
      return `<a id="topic-q-${escapeHtml(q.questionId)}" ${hasNorm ? `data-topic-qid="${escapeHtml(q.questionId)}"` : ''} class="study-link" href="${href}">
        <span class="flex items-center justify-between gap-2 flex-wrap">
          <span class="flex items-center gap-1.5 flex-wrap">${questionLabel(q)} ${stBadge}</span>
          <span>↗</span>
        </span>
        <section class="q-rich-body paper-font text-base">${renderRichContent(q.textLatex)}</section>
        ${renderMediaHtml(q)}</a>`;
    }).join('')}</div>`;
  host.querySelectorAll('[data-topic-qid]').forEach(link => link.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openListDrawer(studyFlatQuestions, link.dataset.topicQid, true);
  });
  runKatex(host);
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
  const subjectThemes = (typeof topicThemes !== 'undefined' && topicThemes[subject.id]) || [];
  if (state.option.startsWith('theme-')) {
    const th = subjectThemes.find(t => 'theme-' + t.key === state.option);
    if (th) {
      const seen = new Set();
      const items = topics
        .filter(t => th.topics.includes(t.key))
        .flatMap(t => t.items)
        .filter(q => {
          if (seen.has(q.questionId)) return false;
          if (!th.ignorePart) {
            const pNum = /part\s*-?\s*II\b/i.test(q.part || '') ? 2 : 1;
            if (pNum !== th.part) return false;
          }
          seen.add(q.questionId);
          return true;
        })
        .sort((a,b) => b.year - a.year || String(a.qNum).localeCompare(String(b.qNum)));
      renderTopicQuestionList(host, `Part ${th.part === 1 ? 'I' : 'II'} · ${th.name}`, items, papers);
      return;
    }
  }
  const topic = topics.find(t => t.key === state.option);
  if (topic) {
    renderTopicQuestionList(host, topic.name, topic.items, papers);
    return;
  }
  const confCache = new Map();
  const getConf = pid => {
    if (!confCache.has(pid)) confCache.set(pid, confidenceFor(pid));
    return confCache.get(pid);
  };
  const progPillHtml = items => {
    let mastered = 0, review = 0;
    for (const q of items) {
      const st = getConf(q.paperId)[q.questionId];
      if (st === 'mastered') mastered++;
      else if (st === 'review') review++;
    }
    const done = mastered + review;
    const cls = review > 0 ? 'is-review' : mastered > 0 ? 'is-mastered' : '';
    const text = done ? `${done}/${items.length} done${mastered === items.length ? ' ✓' : ''}` : `0/${items.length}`;
    return `<span class="topic-prog ${cls}" title="${mastered} mastered, ${review} review of ${items.length} questions">${text}</span>`;
  };
  const topicRowHtml = t => `<a href="${studyUrl('topics', t.key)}">${escapeHtml(t.name)}<span class="topic-meta">${progPillHtml(t.items)}<span class="topic-yrs">${t.count}/${papers.length} papers</span> ↗</span></a>`;
  const topicMap = new Map(topics.map(t => [t.key, t]));
  const hasThemes = subjectThemes.length > 0;
  let partFilter = 'all';
  host.innerHTML = `<div class="study-actions" style="margin-top:0;margin-bottom:10px">
      <input id="find-topic" class="study-input" type="search" placeholder="Find a topic…" aria-label="Find a topic">
      ${hasThemes ? `<div class="flex gap-1.5" role="group" aria-label="Filter by part">
        <button type="button" data-topic-part="all" aria-pressed="true">All</button>
        <button type="button" data-topic-part="1" aria-pressed="false">Part I</button>
        <button type="button" data-topic-part="2" aria-pressed="false">Part II</button>
      </div>` : ''}
    </div>
    <p>Grouped by syllabus module per part · Shows marked questions and papers appeared</p>
    <div id="topic-modules"></div>`;
  const input = host.querySelector('#find-topic');
  const out = host.querySelector('#topic-modules');
  const renderList = () => {
    const query = input.value.trim().toLowerCase();
    if (!hasThemes) {
      const matched = topics.filter(t => t.name.toLowerCase().includes(query) || t.items.some(q => q._topicLow.includes(query)));
      out.innerHTML = `<div class="topic-list study-box">${matched.map(topicRowHtml).join('') || '<p style="padding:14px 16px">No matching topics</p>'}</div>`;
      return;
    }
    const parts = [1, 2].filter(p => partFilter === 'all' || Number(partFilter) === p);
    const html = parts.map(pNum => {
      const mods = subjectThemes.filter(th => th.part === pNum).map(th => {
        const modTopics = th.topics.map(k => topicMap.get(k)).filter(Boolean);
        const modNameMatch = !query || th.name.toLowerCase().includes(query);
        const visibleTopics = modNameMatch
          ? modTopics
          : modTopics.filter(t => t.name.toLowerCase().includes(query) || t.items.some(q => q._topicLow.includes(query)));
        if (!visibleTopics.length) return '';
        const modItems = themeItemsFor(th);
        const modPaperCount = new Set(modItems.map(q => q.paperId)).size;
        return `<div class="study-box">
          <div class="topic-module-head">
            <strong>${escapeHtml(th.name)}</strong>
            <span class="topic-meta">${progPillHtml(modItems)}<span class="topic-yrs">${modPaperCount}/${papers.length} papers</span><a href="${studyUrl('topics', 'theme-' + th.key)}">All ↗</a></span>
          </div>
          <div class="topic-list">${visibleTopics.map(topicRowHtml).join('')}</div>
        </div>`;
      }).filter(Boolean).join('');
      return mods ? `<div class="topic-part-head">Part ${pNum === 1 ? 'I' : 'II'}</div>${mods}` : '';
    }).filter(Boolean).join('');
    out.innerHTML = html || '<p>No matching topics</p>';
  };
  host.querySelectorAll('[data-topic-part]').forEach(btn => btn.onclick = () => {
    partFilter = btn.dataset.topicPart;
    host.querySelectorAll('[data-topic-part]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    renderList();
  });
  input.oninput = renderList;
  renderList();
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
    queue.querySelector('.study-box').insertAdjacentHTML('beforeend', matches.slice(start,start+30).map(q => {
      const st = marks.get(q.paperId)[q.questionId] || 'unsolved';
      return `<div class="q-list-row">
        ${statusToggleBtnHtml(q.paperId, q.questionId, st, q.qNum)}
        <a class="flex-1 min-w-0 block" href="${questionUrl(q)}">
          <span class="accent">${questionLabel(q)}${all ? ' · ' + q.subjectId.toUpperCase() : ''} · <span data-rev-status>${st}</span> ↗</span>
          <div class="mt-1">${escapeHtml(q._cleanText.slice(0,165))}${q._cleanText.length > 165 ? '…' : ''}</div>
        </a>
      </div>`;
    }).join(''));
    start += 30;
    more.hidden = start >= matches.length;
    bindStatusToggles(queue);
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
  const confCache = new Map();
  const getConf = pid => {
    if (!confCache.has(pid)) confCache.set(pid, confidenceFor(pid));
    return confCache.get(pid);
  };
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
        const conf = getConf(paper.id);
        return heading + slot.branches.map(branch => branch.map(q => {
          const st = conf[q.id] || 'unsolved';
          return `<div class="q-list-row">
            ${statusToggleBtnHtml(paper.id, q.id, st, q.q_num)}
            <a class="flex-1 min-w-0 block" href="#/${subject.id}/${paper.id}/${encodeURIComponent(q.id)}">
              <span class="accent flex items-center gap-1.5 flex-wrap">${escapeHtml(q.q_num)} · ${q.marks} · ${paper.yearLabel} <span data-status-badge>${statusBadgeHtml(st)}</span> ↗</span>
              <section class="q-rich-body paper-font text-base mt-1">${renderRichContent(q.text)}</section>${renderMediaHtml(q)}
            </a>
          </div>`;
        }).join('')).join('<h3>OR</h3>');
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
