let studyGroups = {};
const byQuestion = new Map();
const byTopic = new Map();
const savedIds = new Set(JSON.parse(localStorage.getItem('ju_saved') || '[]'));
let recentIds = JSON.parse(localStorage.getItem('ju_recent') || '[]');
const studyPages = ['topics','analytics'];
const topicPartBySubject = new Map();
const topicScrollBySubject = new Map();

function restoreTopicIndexScroll(subjectId) {
  const y = topicScrollBySubject.get(subjectId);
  if (y == null) return false;
  window.scrollTo(0, y);
  requestAnimationFrame(() => window.scrollTo(0, y));
  return true;
}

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

function renderTopicQuestionList(host, title, items, papers, ctx = null) {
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
  let navHtml = `<div class="topic-nav-bar">
    <a class="pill-btn shrink-0" href="${studyUrl('topics')}">← All topics</a>`;
  if (ctx) {
    const { subjectThemes, topics, topicMap, themeItemsFor } = ctx;
    let optHtml = '';
    if (subjectThemes.length) {
      optHtml = [1, 2].flatMap(pNum =>
        subjectThemes.filter(th => th.part === pNum).map(th => {
          const modTopics = th.topics.map(k => topicMap.get(k)).filter(Boolean);
          if (!modTopics.length) return '';
          const modCount = themeItemsFor(th).length;
          return `<optgroup label="Part ${pNum === 1 ? 'I' : 'II'} · ${escapeHtml(th.name)}">
            ${modTopics.length > 1 ? `<option value="theme-${escapeHtml(th.key)}" ${state.option === 'theme-' + th.key ? 'selected' : ''}>All ${escapeHtml(th.short || th.name)} (${modCount})</option>` : ''}
            ${modTopics.map(t => `<option value="${escapeHtml(t.key)}" ${state.option === t.key ? 'selected' : ''}>${escapeHtml(t.name)} (${t.items.length})</option>`).join('')}
          </optgroup>`;
        })
      ).join('');
    } else if (topics && topics.length) {
      optHtml = topics.map(t => `<option value="${escapeHtml(t.key)}" ${state.option === t.key ? 'selected' : ''}>${escapeHtml(t.name)} (${t.items.length})</option>`).join('');
    }
    if (optHtml) {
      navHtml += `<label class="flex items-center gap-2 min-w-0 ml-auto">
        <span class="text-xs font-medium text-slate-500 shrink-0">Jump to</span>
        <select id="topic-jump" aria-label="Jump to module or topic" class="study-select min-w-0">${optHtml}</select>
      </label>`;
    }
  }
  navHtml += `</div>`;
  host.innerHTML = `${navHtml}
    <h2>${escapeHtml(title)}</h2>
    <p>${items.length} questions across ${paperCount} papers${masteredCount ? ` · ${masteredCount} mastered` : ''}</p>
    <div class="study-box">${items.map(q => {
      const st = getConf(q.paperId)[q.questionId] || 'unsolved';
      const nq = normQMap.get(q.questionId);
      const hasNorm = Boolean(nq);
      const marksText = nq?.marks || '';
      const href = hasNorm ? studyUrl('topics', state.option, state.examFilter, q.questionId) : questionUrl(q);
      return `<div class="q-list-row">
        ${statusToggleBtnHtml(q.paperId, q.questionId, st, q.qNum)}
        <a id="topic-q-${escapeHtml(q.questionId)}" ${hasNorm ? `data-topic-qid="${escapeHtml(q.questionId)}"` : ''} class="flex-1 min-w-0 block" href="${href}">
          <span class="flex items-center justify-between gap-2 flex-wrap accent">
            <span class="flex items-center gap-1.5 flex-wrap">${questionLabel(q)} <span data-status-badge>${statusBadgeHtml(st)}</span></span>
            <span class="shrink-0">${marksText ? `${escapeHtml(marksText)} ` : ''}↗</span>
          </span>
          <section class="q-rich-body paper-font text-base mt-1">${renderRichContent(q.textLatex)}</section>
          ${renderMediaHtml(q)}
        </a>
      </div>`;
    }).join('')}</div>`;
  host.querySelectorAll('[data-topic-qid]').forEach(link => link.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openListDrawer(studyFlatQuestions, link.dataset.topicQid, true);
  });
  const jumpSel = host.querySelector('#topic-jump');
  if (jumpSel) jumpSel.onchange = () => {
    location.hash = studyUrl('topics', jumpSel.value);
  };
  bindStatusToggles(host);
  runKatex(host);
}

function renderStudy(subject, refs) {
  const host = document.getElementById('study');
  const navRight = document.getElementById('subject-nav-right');
  if (navRight) navRight.innerHTML = '';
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
  const allowed = new Set(papers.map(p => p.id));
  const topics = Object.entries(studyGroups[subject.id] || {}).map(([key,ids]) => {
    const items = ids.map(id => byQuestion.get(id)).filter(q => q && allowed.has(q.paperId))
      .sort((a,b) => b.year - a.year);
    return {key,items,name:topicNames[subject.id]?.[key] || key, count:new Set(items.map(q => q.paperId)).size};
  }).filter(t => t.count).sort((a,b) => b.count-a.count || a.name.localeCompare(b.name));
  if (state.study === 'analytics') return analyticsView(host,topics,papers);
  const subjectThemes = (typeof topicThemes !== 'undefined' && topicThemes[subject.id]) || [];
  const topicMap = new Map(topics.map(t => [t.key, t]));
  const themeItemsFor = th => {
    const seen = new Set();
    return topics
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
  };
  if (state.option.startsWith('theme-')) {
    const th = subjectThemes.find(t => 'theme-' + t.key === state.option);
    if (th) {
      renderTopicQuestionList(host, `Part ${th.part === 1 ? 'I' : 'II'} · ${th.name}`, themeItemsFor(th), papers, { subjectThemes, topics, topicMap, themeItemsFor });
      return;
    }
  }
  const topic = topics.find(t => t.key === state.option);
  if (topic) {
    renderTopicQuestionList(host, topic.name, topic.items, papers, { subjectThemes, topics, topicMap, themeItemsFor });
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
  const hasThemes = subjectThemes.length > 0;
  let partFilter = topicPartBySubject.get(subject.id) || 'all';
  if (navRight) {
    navRight.innerHTML = `<div class="search-box">
      <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7"></circle>
        <line x1="20" y1="20" x2="16.2" y2="16.2"></line>
      </svg>
      <input id="find-topic" class="search-input" type="search" placeholder="Find a topic…" aria-label="Find a topic">
    </div>`;
  }
  host.innerHTML = `<section class="sheet sheet--syllabus" aria-label="Syllabus modules by part">
    <div class="syllabus-header">
      <div>
        <h2 class="section-title">Grouped by syllabus module per part</h2>
        <p style="margin:3px 0 0;font-size:12.5px;color:var(--ink-muted)">Shows marked questions and papers appeared</p>
      </div>
      ${hasThemes ? `<div class="part-segments" role="group" aria-label="Filter by part">
        ${[['all', 'All'], ['1', 'Part I'], ['2', 'Part II']].map(([val, label]) =>
          `<button type="button" class="part-seg-btn${partFilter === val ? ' is-active' : ''}" data-topic-part="${val}" aria-pressed="${partFilter === val}">${label}</button>`
        ).join('')}
      </div>` : ''}
    </div>
    <div id="topic-modules"></div>
  </section>`;
  const input = (navRight && navRight.querySelector('#find-topic')) || host.querySelector('#find-topic');
  const out = host.querySelector('#topic-modules');
  const renderList = () => {
    const query = (input ? input.value : '').trim().toLowerCase();
    if (!hasThemes) {
      const matched = topics.filter(t => t.name.toLowerCase().includes(query) || t.items.some(q => q._topicLow.includes(query)));
      out.innerHTML = `<div class="topic-list study-box">${matched.map(topicRowHtml).join('') || '<p style="padding:14px 16px">No matching topics</p>'}</div>`;
      return;
    }
    const parts = [1, 2].filter(p => partFilter === 'all' || Number(partFilter) === p);
    const html = parts.map(pNum => {
      let partItemTotal = 0;
      const mods = subjectThemes.filter(th => th.part === pNum).map(th => {
        const modTopics = th.topics.map(k => topicMap.get(k)).filter(Boolean);
        const modNameMatch = !query || th.name.toLowerCase().includes(query);
        const visibleTopics = modNameMatch
          ? modTopics
          : modTopics.filter(t => t.name.toLowerCase().includes(query) || t.items.some(q => q._topicLow.includes(query)));
        if (!visibleTopics.length) return '';
        const modItems = themeItemsFor(th);
        partItemTotal += modItems.length;
        const modPaperCount = new Set(modItems.map(q => q.paperId)).size;
        return `<div class="study-box">
          <div class="topic-module-head">
            <span class="flex items-center gap-2 min-w-0"><span class="part-tag">Part ${pNum === 1 ? 'I' : 'II'}</span><strong>${escapeHtml(th.name)}</strong></span>
            <span class="topic-meta">${progPillHtml(modItems)}<span class="topic-yrs">${modPaperCount}/${papers.length} papers</span><a href="${studyUrl('topics', 'theme-' + th.key)}">All ↗</a></span>
          </div>
          <div class="topic-list">${visibleTopics.map(topicRowHtml).join('')}</div>
        </div>`;
      }).filter(Boolean).join('');
      return mods ? `<div class="part-group">
        <div class="part-group-head">
          <span class="part-group-label">Part ${pNum === 1 ? 'I' : 'II'}</span>
          <span class="part-group-counter">${partItemTotal} questions</span>
        </div>
        ${mods}
      </div>` : '';
    }).filter(Boolean).join('');
    out.innerHTML = html || '<p style="padding:20px 0;text-align:center;color:var(--ink-muted)">No matching topics</p>';
  };
  out.onclick = e => {
    const a = e.target.closest('a[href]');
    if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      topicScrollBySubject.set(subject.id, window.scrollY);
    }
  };
  host.querySelectorAll('[data-topic-part]').forEach(btn => btn.onclick = () => {
    partFilter = btn.dataset.topicPart;
    topicPartBySubject.set(subject.id, partFilter);
    topicScrollBySubject.delete(subject.id);
    host.querySelectorAll('[data-topic-part]').forEach(b => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    renderList();
  });
  if (input) input.oninput = renderList;
  renderList();
}

function readinessList(papers, confidence) {
  return `<div class="study-box readiness">${papers.map(p => {
    const {earned,available} = readiness(p,confidence.get(p.id));
    return `<a href="#/${p.subjectId}/${p.id}"><b>${escapeHtml(p.yearLabel)}${p.parts.length < 2 || p.parts.some(part => part.partial) ? ' *' : ''}</b>
      <progress value="${earned}" max="${available}" aria-label="${p.yearLabel} mastered marks"></progress>
      <span>${earned} / ${available}</span></a>`;
  }).join('')}</div><p>Estimated marks from mastered subparts, respecting exam choices. Excludes presentation marks. * Partial paper.</p>`;
}

function analyticsView(host, topics, papers) {
  const confidence = new Map(papers.map(p => [p.id, confidenceFor(p.id)]));
  const {repeats, opportunities} = examPatterns(papers, topics, confidence);
  const paperCount = n => n === 1 ? '1 paper' : n + ' papers';
  const repeatRow = r => `<a class="pattern-row" href="${studyUrl('compare',r.key)}">
    <span class="pattern-slot">Part ${r.part === 1 ? 'I' : 'II'} · Q${r.n}</span>
    <span><strong>${escapeHtml(r.topic.name)}</strong>
      <small>${r.years.map(y => escapeHtml(y.replace(' (S)','S'))).join(' · ')}</small></span>
    <b aria-label="${r.years.length} of ${r.total} papers">${r.years.length}/${r.total}</b>
  </a>`;
  const gainRow = g => {
    const average = Number((g.marks / papers.length).toFixed(1));
    return `<a class="gain-row" href="${studyUrl('topics',g.topic.key)}">
      <span><strong>${escapeHtml(g.topic.name)}</strong><small>Helps in ${paperCount(g.count)}</small></span>
      <b>+${average} ${average === 1 ? 'mark' : 'marks'}</b>
      <span class="gain-track" aria-hidden="true"><span style="width:${100*g.marks/opportunities[0].marks}%"></span></span>
    </a>`;
  };
  const ranked = (rows, render, empty) => {
    if (!rows.length) return `<p class="analysis-empty">${empty}</p>`;
    return rows.slice(0,5).map(render).join('') + (rows.length > 5 ?
      `<details><summary><span>Show ${rows.length-5} more</span><span>Show less</span></summary>${rows.slice(5).map(render).join('')}</details>` : '');
  };
  host.innerHTML = `<div class="analysis-grid">
    <section class="study-box">
      <h2>Repeats by question number</h2>
      <p>How often a topic appeared in papers with that part and number. Select a row to compare.</p>
      ${ranked(repeats, repeatRow, papers.length === 1 ?
        'Only one paper matches this filter. Choose All Papers to compare.' :
        'No topic appeared twice at the same question number in these papers.')}
    </section>
    <section class="study-box">
      <h2>Average gain per paper</h2>
      <p>Extra marks if you master a topic, averaged over ${paperCount(papers.length)} including zero gains. Gains can overlap.</p>
      ${ranked(opportunities, gainRow, 'No single topic adds more marks under the current exam choices.')}
    </section>
  </div>
  <h2>Exam readiness</h2>${readinessList(papers, confidence)}`;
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
