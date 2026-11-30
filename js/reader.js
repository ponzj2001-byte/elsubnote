// 서브노트: 차례 · 읽는 방법 · 본문 · 위치 안내(원본 PDF 쪽) · 도식 그림 · 펜 주석 · 형광펜/밑줄/책갈피 · 쪽별 메모지 · 마지막 위치 저장
'use strict';
const NODES = {};       // id → {node, part}
const BLOCKS = {};      // block id → {b, node, sec, si}
SN.parts.forEach(p => p.nodes.forEach(n => {
  NODES[n.id] = { node: n, part: p };
  (n.pre || []).forEach(b => BLOCKS[b.id] = { b, node: n, sec: { num: '', title: '들어가며' }, si: -1 });
  n.secs.forEach((sec, si) => sec.blocks.forEach(b => BLOCKS[b.id] = { b, node: n, sec, si }));
}));
const nodeByTitle = t => Object.values(NODES).find(x => x.node.title === t);
// 사상가 카드 ↔ 서브노트 항목
const cardsOfNode = id => Object.entries(ST.cardNode).filter(([, ids]) => ids.includes(id)).map(([n]) => n);
const nodeOfCard = name => (ST.cardNode[name] || [])[0];
const CIRC = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';
const SUBM = 'ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙ';

function locText(node, part, page, sec) {
  return `(원본 PDF ${page}/${SN.total}쪽 · ${part.num} ${part.name} › ${node.title}${sec ? ' › ' + sec.num + ' ' + sec.title : ''})`;
}

// ---------- 글 조각 → HTML ----------
function runsHtml(runs) {
  return runs.map(x => {
    const t = esc(x.t);
    if (x.k === 'kw') return `<span class="kw">${t}</span>`;
    if (x.k === 'ar') return `<span class="ar">${t.trim()}</span>`;
    if (x.k === 'mu') return `<span class="mu">${t}</span>`;
    if (x.k === 'ex') return ` <span class="ex" data-tags="${esc((x.tags || []).join('|'))}">${esc(x.t.trim())}</span>`;
    return t;
  }).join('');
}
const plainRuns = runs => runs.map(x => x.t).join('');

function cellHtml(paras) {
  let n = 0;
  return paras.map(p => {
    const t = plainRuns(p);
    if (/^\s*·/.test(t)) {
      const r = p.map((x, i) => i === 0 ? Object.assign({}, x, { t: x.t.replace(/^\s*·\s*/, '') }) : x);
      return `<div class="it"><span class="mk">${SUBM[n++] || '•'}</span><span>${runsHtml(r)}</span></div>`;
    }
    return `<div>${runsHtml(p)}</div>`;
  }).join('');
}

function figHtml(b) {
  return (b.figs || []).map(f => `<figure class="fig" data-zoom="${esc(f.src)}">${asImg(f.src, '도식 · 원본 PDF ' + f.page + '쪽')}<figcaption>🖼 비교 도식 · 원본 PDF ${f.page}/${SN.total}쪽 <span>눌러서 크게 ⤢</span></figcaption></figure>`).join('');
}
function penHtml(b) {
  if (!b.pen) return '';
  return `<div class="pens">${b.pen.map(p => `<button class="pen ${p.c}" data-zoom="${esc(p.src)}" title="${esc(p.t)}">${asImg(p.src, '펜 주석: ' + p.t)}<span class="sr">${esc(p.t)}</span></button>`).join('')}<span class="penLab">✍ 펜 주석 <i class="r">●</i>핵심 개념 <i class="b">●</i>관련·비교</span></div>`;
}

function blockHtml(b) {
  const a = `class="blk %" data-id="${b.id}" data-page="${b.page}"`;
  let h = '';
  switch (b.type) {
    case 'li': h = `<div ${a.replace('%', 'li' + (b.lv === 2 ? ' lv2' : ''))}>${runsHtml(b.runs)}${penHtml(b)}</div>`; break;
    case 'label': h = `<div ${a.replace('%', 'lbl')}>${runsHtml(b.runs)}</div>`; break;
    case 'label2': h = `<div ${a.replace('%', 'lbl2')}>${runsHtml(b.runs)}</div>`; break;
    case 'p': h = `<div ${a.replace('%', '')}>${runsHtml(b.runs)}${penHtml(b)}</div>`; break;
    case 'quote': h = `<div ${a.replace('%', 'quote' + (b.pen ? ' hasPen' : ''))}><div class="qt">📜 ${esc(b.title)}<span class="qs">${esc(b.src)}</span></div><div class="qBody"><div class="qTxt">${b.paras.map(p => `<p>${runsHtml(p)}</p>`).join('')}</div>${penHtml(b)}</div></div>`; break;
    case 'answer': h = `<div ${a.replace('%', 'answer')}><div class="at">✎ ${esc(b.title)}</div>${b.paras.map(p => `<p>${runsHtml(p)}</p>`).join('')}</div>`; break;
    case 'box': h = `<div ${a.replace('%', 'card')}>${cellHtml(b.paras)}${penHtml(b)}</div>`; break;
    case 'table': {
      if (b.head) {
        const [hd, ...rows] = b.rows;
        h = `<div ${a.replace('%', 'grid3')}><table><tr>${hd.map(c => `<th>${esc(c.paras.map(plainRuns).join(' '))}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${cellHtml(c.paras)}</td>`).join('')}</tr>`).join('')}</table>${penHtml(b)}</div>${hd.length > 2 ? '<div class="scrollHint">표가 넓으면 옆으로 밀어 보세요 ⇆</div>' : ''}`;
      } else {
        const crit = b.rows.every(r => r[0].bg === 'FDF2F8');
        h = `<div ${a.replace('%', 'tbl' + (crit ? ' crit' : ''))}>${b.rows.map((r, i) => `<div class="tr"><div class="tlab">${crit ? '' : (CIRC[i] || '') + ' '}${esc(r[0].paras.map(plainRuns).join(' '))}</div><div class="tval">${cellHtml(r.slice(1).flatMap(c => c.paras))}</div></div>`).join('')}${penHtml(b)}</div>`;
      }
    }
  }
  return figHtml(b) + h;
}

// ---------- 형광펜·밑줄 ----------
const marksAll = () => store.get('marks', []);
const bmsAll = () => store.get('bms', []);
function textNodes(el) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.bmFlag,.pens') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const a = []; let n; while ((n = w.nextNode())) a.push(n); return a;
}
function wrapRange(el, s, e, cls) {
  let pos = 0;
  for (const tn of textNodes(el)) {
    const len = tn.nodeValue.length, a = Math.max(s, pos), b = Math.min(e, pos + len);
    if (a < b) {
      let mid = tn; if (a > pos) mid = tn.splitText(a - pos);
      if (b < pos + len) mid.splitText(b - a);
      const m = document.createElement('mark'); m.className = cls; mid.parentNode.insertBefore(m, mid); m.appendChild(mid);
    }
    pos += len;
  }
}
// 원본 PDF 형광펜(원전 박스): 칠해진 낱말을 차례대로 찾아 표시
function paintPdfHl(el, b) {
  if (!b.hl) return;
  const full = textNodes(el).map(t => t.nodeValue).join('');
  let from = 0;
  b.hl.forEach(h => {
    let i = full.indexOf(h.t, from); if (i < 0) i = full.indexOf(h.t);
    if (i >= 0) { wrapRange(el, i, i + h.t.length, 'pdf ' + h.c); from = i + h.t.length; }
  });
}
function paintBlock(el) {
  const id = el.dataset.id, d = BLOCKS[id]; if (!d) return;
  // 같은 상자를 그대로 두고 속만 바꾼다 (위치 안내·선택 도구가 들고 있는 상자가 끊기지 않게)
  const tmp = document.createElement('div'); tmp.innerHTML = blockHtml(d.b);
  const fresh = tmp.querySelector('.blk'); el.className = fresh.className; el.innerHTML = fresh.innerHTML;
  paintPdfHl(el, d.b);
  marksAll().filter(m => m.block === id).forEach(m => wrapRange(el, m.s, m.e, m.kind));
  if (bmsAll().some(x => x.block === id)) el.insertAdjacentHTML('beforeend', '<span class="bmFlag">🔖</span>');
  return el;
}
// 고른 범위 → 문단 글자 위치. 문단 전체를 고른 경우(경계가 글자가 아닌 상자에 걸린 경우)도 계산한다
function offsetsOf(el, range) {
  const at = (node, off) => {
    let pos = 0; const p = document.createRange(); p.setStart(node, off);
    for (const tn of textNodes(el)) {
      if (tn === node) return pos + off;
      if (p.comparePoint(tn, 0) >= 0) return pos;      // 이 글자 조각이 경계 뒤에서 시작
      pos += tn.nodeValue.length;
    }
    return pos;
  };
  try { const s = at(range.startContainer, range.startOffset), e = at(range.endContainer, range.endOffset); return e > s ? [s, e] : null; } catch (err) { return null; }
}

// 글을 고르면 나타나는 도구 막대
let selCtx = null;
function onSelection() {
  const sel = getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) { setTimeout(() => { if (getSelection().isCollapsed) hideSel(); }, 150); return; }
  const r = sel.getRangeAt(0);
  const el = (r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement).closest('.blk');
  if (!el || !$('#view').contains(el)) return hideSel();
  const off = offsetsOf(el, r); if (!off) return hideSel();
  selCtx = { el, s: off[0], e: off[1], text: sel.toString() };
  const bar = $('#selBar');
  bar.innerHTML = ['h1', 'h2', 'h3', 'h4'].map(k => `<button class="sw" data-k="${k}" style="background:var(--${k.replace('h', 'hl')})" aria-label="형광펜"></button>`).join('') +
    `<button data-k="ul">밑줄</button><button data-k="bm">🔖</button><button data-k="memo">✎메모</button><button data-k="clr">지우기</button>`;
  bar.hidden = false;
  const rc = r.getBoundingClientRect(), bw = bar.offsetWidth, bh = bar.offsetHeight, tabTop = $('#tabs').getBoundingClientRect().top;
  bar.style.left = Math.max(8, Math.min(innerWidth - bw - 8, rc.left + rc.width / 2 - bw / 2)) + 'px';
  // 폰의 복사·붙여넣기 메뉴는 고른 글 위쪽에 뜨므로, 도구 막대는 고른 글 아래(선택 손잡이 밑)에 둔다. 아래 자리가 없으면 위쪽 메뉴보다 더 위로
  let top = rc.bottom + 30;
  if (top + bh > tabTop - 6) top = rc.top - bh - 58;
  bar.style.top = Math.max(60, Math.min(top, tabTop - bh - 6)) + 'px';
}
function selAction(k) {
  if (!selCtx) return;
  const { el, s, e, text } = selCtx, id = el.dataset.id, d = BLOCKS[id];
  if (k === 'clr') {
    store.set('marks', marksAll().filter(m => !(m.block === id && m.s < e && m.e > s)));
    toast('표시를 지웠습니다.');
  } else if (k === 'bm') {
    const list = bmsAll();
    if (list.some(x => x.block === id && x.text === text)) toast('이미 책갈피에 있습니다.');
    else { list.unshift({ id: 'b' + Date.now(), block: id, node: d.node.id, page: d.b.page, text, at: Date.now() }); store.set('bms', list); snd('pop'); buzz(15); toast('🔖 책갈피에 담았습니다.'); }
  } else if (k === 'memo') {
    getSelection().removeAllRanges(); hideSel();
    const z = document.querySelector(`.memoZone[data-page="${d.b.page}"]`);
    if (z) { const m = addMemo(z, { quote: text, block: id }); m && m.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return;
  } else {
    const list = marksAll().filter(m => !(m.block === id && m.kind === k && m.s < e && m.e > s));
    list.push({ id: 'm' + Date.now(), block: id, node: d.node.id, page: d.b.page, s, e, kind: k, text, at: Date.now() });
    store.set('marks', list); snd('tap'); buzz(10);
  }
  getSelection().removeAllRanges(); hideSel(); paintBlock(el);
}

// ---------- 메모지 (쪽마다 여러 장, 장마다 다른 색) ----------
const memosAll = () => store.get('memos', []);
function memoColor(i) { return S.memoColors[i % S.memoColors.length]; }
function memoHtml(m) {
  return `<div class="memo${m.pin ? ' pin' : ''}" data-mid="${m.id}" style="--m:${m.color};--rot:${(m.id.charCodeAt(m.id.length - 1) % 5 - 2) * .35}deg">
    ${m.quote ? `<div class="mq">“${esc(m.quote)}”</div>` : ''}
    <input class="mti" placeholder="제목 (선택)" value="${esc(m.title || '')}">
    <textarea class="mtx" placeholder="필기·추가할 내용을 자유롭게 쓰세요. 쓰는 대로 자동 저장됩니다.">${esc(m.body || '')}</textarea>
    <div class="mt"><button data-a="li">• 목록</button><button data-a="ck">☐ 체크</button><button data-a="pin">${m.pin ? '📌 고정됨' : '📌'}</button>
      <span class="dots">${S.memoColors.slice(0, 6).map(c => `<i style="--d:${c}" data-c="${c}"></i>`).join('')}</span>
      <button data-a="card">🃏 카드로</button><button data-a="del">🗑</button><span class="saved">✓ 저장됨</span></div></div>`;
}
function memoZoneHtml(where, key, label) {
  const list = memosAll().filter(m => m.where === where && m.key === key).sort((a, b) => (b.pin - a.pin) || (a.at - b.at));
  return `<div class="memoZone" data-where="${where}" data-key="${esc(key)}" data-page="${esc(key.split('@')[1] || '')}">${list.map(memoHtml).join('')}
    <button class="addMemo">＋ ${esc(label)} 메모지 붙이기</button></div>`;
}
function addMemo(zone, extra = {}) {
  const where = zone.dataset.where, key = zone.dataset.key;
  const list = memosAll(), n = list.filter(m => m.where === where && m.key === key).length;
  const m = Object.assign({ id: 'n' + Date.now().toString(36), where, key, title: '', body: '', color: memoColor(n), pin: false, at: Date.now(), upd: Date.now() }, extra);
  list.push(m); store.set('memos', list);
  zone.querySelector('.addMemo').insertAdjacentHTML('beforebegin', memoHtml(m));
  const el = zone.querySelector(`[data-mid="${m.id}"]`); snd('pop'); buzz(12);
  el.querySelector('textarea').focus(); return el;
}
const memoTimers = {};       // 메모 id → 아직 저장하지 않은 입력 {t, el}
function memoSave(el, quiet) {
  const id = el.dataset.mid, list = memosAll(), m = list.find(x => x.id === id);
  if (memoTimers[id]) { clearTimeout(memoTimers[id].t); delete memoTimers[id]; }
  if (!m) return;
  m.title = el.querySelector('.mti').value; m.body = el.querySelector('.mtx').value; m.upd = Date.now();
  if (!store.set('memos', list) || quiet) return;
  const s = el.querySelector('.saved'); s.classList.add('on'); snd('save'); setTimeout(() => s.classList.remove('on'), 1200);
}
// 앱을 닫거나 다른 앱으로 넘어갈 때·다른 화면으로 옮길 때: 쓰던 글을 기다리지 않고 바로 저장
function memoFlush() { Object.values(memoTimers).forEach(x => memoSave(x.el, true)); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') memoFlush(); });
addEventListener('pagehide', memoFlush);
function autoSize(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 4) + 'px'; }
function bindMemos(root) {
  onLeave(memoFlush);
  root.addEventListener('input', e => {
    const el = e.target.closest('.memo'); if (!el) return;
    if (e.target.tagName === 'TEXTAREA') autoSize(e.target);
    const id = el.dataset.mid; clearTimeout(memoTimers[id]?.t); memoTimers[id] = { el, t: setTimeout(() => memoSave(el), 500) };
  });
  root.addEventListener('click', e => {
    const add = e.target.closest('.addMemo'); if (add) return addMemo(add.closest('.memoZone'));
    const el = e.target.closest('.memo'); if (!el) return;
    if (memoTimers[el.dataset.mid]) memoSave(el, true);       // 방금 쓴 글까지 저장한 뒤 처리
    const list = memosAll(), m = list.find(x => x.id === el.dataset.mid); if (!m) return;
    const t = el.querySelector('.mtx');
    const dot = e.target.closest('[data-c]');
    if (dot) { m.color = dot.dataset.c; el.style.setProperty('--m', m.color); store.set('memos', list); snd('tap'); return; }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'li' || a === 'ck') {
      const pre = a === 'li' ? '• ' : '☐ ', p = t.selectionStart, v = t.value, ls = v.lastIndexOf('\n', p - 1) + 1;
      t.value = v.slice(0, ls) + pre + v.slice(ls); t.focus(); t.selectionStart = t.selectionEnd = p + pre.length; autoSize(t); memoSave(el);
    } else if (a === 'pin') { m.pin = !m.pin; store.set('memos', list); el.classList.toggle('pin', m.pin); e.target.textContent = m.pin ? '📌 고정됨' : '📌'; snd('pop'); }
    else if (a === 'card') {
      memoSave(el); if (!t.value.trim()) return toast('메모 내용을 먼저 쓰세요. 쓴 내용이 카드의 답이 됩니다.');
      const [nid, pg] = m.key.split('@'), place = m.where === 'st' ? `통계 ${pg}쪽` : `${NODES[nid]?.node.title || ''} ${pg}쪽`;
      const cards = store.get('myCards', []); cards.push({ id: 'c' + Date.now(), q: m.title || (m.quote ? `“${m.quote}”에 대해 메모한 내용은?` : `${place}에 적은 메모 내용은?`), a: t.value, src: m.key, at: Date.now() });
      store.set('myCards', cards); snd('ok'); toast('🃏 내 인출 카드에 넣었습니다. (인출 › 내 카드)');
    } else if (a === 'del') {
      store.set('memos', list.filter(x => x.id !== m.id)); const tr = store.get('memoTrash', []); tr.unshift(Object.assign(m, { delAt: Date.now() })); store.set('memoTrash', tr.slice(0, 200));
      el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.9) rotate(-4deg)' }], 250).onfinish = () => el.remove();
      toast('휴지통으로 옮겼습니다. (내 공부 › 모아 보기에서 복구)');
    }
  });
  $$('.memo textarea', root).forEach(autoSize);
}

// 그림 크게 보기 (도식·펜 주석·통계 쪽)
function zoomSheet(path, cap) {
  sheet(`<div class="zoomBox">${asImg(path, cap || '')}</div><div class="small" style="text-align:center;margin-top:6px">${esc(cap || '')} · 두 손가락으로 확대할 수 있습니다</div>`);
}
document.addEventListener('click', e => {
  const z = e.target.closest('[data-zoom]'); if (!z || !$('#view').contains(z)) return;
  snd('tap'); zoomSheet(z.dataset.zoom, z.querySelector('img')?.alt);
});

// ---------- 서브노트 차례 ----------
route('sn', v => {
  setTitle('서브노트');
  const prog = store.get('read', {});
  const pos = store.get('pos');
  v.innerHTML = `${pos && NODES[pos.node] ? `<div class="card rise" style="border-left:6px solid var(--brand);cursor:pointer" id="cont"><span class="small">이어 읽기</span><b style="display:block">${esc(NODES[pos.node].node.title)} · 원본 ${pos.page}/${SN.total}쪽</b></div>` : ''}
  <button class="guideBtn" id="front" style="margin-top:4px"><span class="gi">📘</span><span><b>이 서브노트를 읽는 방법</b><small>부별 색 · 기입형 핵심어 · 기출 표기 · 항목의 틀 · 펜 주석 · 비교 도식</small></span><span class="ga">›</span></button>
  <div class="small" style="margin:10px 2px">부(部)마다 고유색 · 차례 색 = 본문 색 · 138개 항목 · 원본 PDF ${SN.total}쪽</div>
  ${SN_TOC.map((p, pi) => `<div class="part rise" style="--pc:#${p.color};animation-delay:${pi * 40}ms"><div class="ph"><span class="rn">${p.num}</span><span><b>${esc(p.name)}</b>${p.en ? `<small class="en">${esc(p.en)}</small>` : ''}</span><span class="small" style="color:#fff;margin-left:auto">${p.nodes.length}개</span></div>
    ${p.nodes.map(n => { const live = NODES[n.id]; const r = live ? Object.keys(prog[n.id] || {}).length / Math.max(1, live.node.secs.length) : 0;
      return `<div class="node" data-n="${n.id}"><span class="t">${esc(n.t)}</span><span class="prog"><i style="width:${Math.min(100, r * 100)}%"></i></span><span class="pg">${n.p}쪽</span></div>`; }).join('')}</div>`).join('')}`;
  v.onclick = e => {
    if (e.target.closest('#cont')) return go(`read/${pos.node}/b/${pos.block}`);
    if (e.target.closest('#front')) return go('snfront');
    const n = e.target.closest('.node'); if (n) { snd('tap'); go('read/' + n.dataset.n); }
  };
});
route('snfront', v => {
  setTitle('이 서브노트를 읽는 방법');
  v.innerHTML = `<div class="small">(원본 PDF 2/${SN.total}쪽)</div><div class="pageView" data-zoom="img/front/p002.webp">${asImg('img/front/p002.webp', '이 서브노트를 읽는 방법')}</div>
  <div class="card">${(SN.front || []).filter(f => !/편집용|목차 갱신/.test(plainRuns(f.runs))).map(f => `<div style="margin:4px 0">${f.style.startsWith('List') ? '• ' : ''}${runsHtml(f.runs)}</div>`).join('')}</div>
  <div class="card"><b>앱에서 보는 법</b><div class="small" style="line-height:1.8">· 굵은 색 글씨 = 기입형 핵심어 · 주황 꼬리표 = 기출 표기(누르면 통계로)<br>· 🖼 비교 도식 = 원본의 벤 다이어그램·비판도·흐름도 그림(눌러서 크게)<br>· ✍ 펜 주석 = 원본의 손글씨 주석(빨강 핵심 개념 · 파랑 관련·비교)<br>· 원전 박스의 노랑·분홍·초록 칠 = 원본 형광펜</div></div>`;
});

// ---------- 서브노트 본문 ----------
route('read', (v, id, mode, arg) => {
  const d = NODES[id]; if (!d) return go('sn');
  const { node, part } = d;
  setTitle(node.title);
  document.documentElement.style.setProperty('--pc', '#' + node.color);
  document.documentElement.style.setProperty('--pcBg', `color-mix(in srgb,#${node.color} 10%,var(--card))`);
  const cards = cardsOfNode(id).map(n => ST.cards[n]).filter(Boolean);
  const idx = Object.keys(NODES), k = idx.indexOf(id), prevN = idx[k - 1], nextN = idx[k + 1];
  let html = `<div id="locBar"><span class="path"></span><span class="pn"></span></div>
  <div class="reader2"><aside class="side">${node.secs.map((s, i) => `<a href="#" data-sec="${i}">${s.num} ${esc(s.title)}</a>`).join('')}</aside><div class="main">
  <div class="thHead"><span class="partChip">${part.num} ${esc(part.name)}</span><h1>${esc(node.title)}</h1><div class="meta">${esc(node.meta || '')}</div>
    <div class="loc">${locText(node, part, node.page)}</div>
    <div class="badges">${node.badge ? `<span class="badge">${esc(node.badge)}</span>` : ''}${cards.slice(0, 4).map(c => `<span class="badge stat" data-card="${esc(c.name)}">📊 ${esc(c.name)} 19년 ${c.rows.length}문항${c.types ? ' · ' + c.types.join(' · ') : ''}${c.years.length ? ' · 최근 ' + Math.max(...c.years) : ''}</span>`).join('')}</div></div>
  <div class="rdTools"><button class="btn ghost sm" id="tKw">🙈 핵심어 가리기</button><button class="btn ghost sm" id="tTts">🔊 읽어주기</button>
    <button class="btn ghost sm" id="tHub">🧭 허브</button><button class="btn ghost sm" id="tFs">가 글자 크기</button></div>`;
  if (node.core) html += `<div class="core"><div class="ct">핵심 압축</div>${node.core.paras.map(p => `<p>${runsHtml(p).replace(/ \/ /g, '<br>')}</p>`).join('')}<div class="chips">${node.core.chips.map(c => `<span>${esc(c)}</span>`).join('')}</div></div>`;
  let page = node.page;
  (node.pre || []).forEach(b => html += blockHtml(b));
  node.secs.forEach((sec, si) => {
    html += `<section class="sec" data-si="${si}"><div class="secH"><span class="num">${esc(sec.num)}</span><h2>${esc(sec.title)}</h2><span class="done">✓ 읽음</span></div>`;
    sec.blocks.forEach(b => {
      if (b.page > page) {
        for (let p = page; p < b.page; p++) html += memoZoneHtml('sn', `${node.id}@${p}`, `${p}쪽에`) + `<div class="pgBreak">원본 PDF <b>${p + 1}/${SN.total}</b>쪽</div>`;
        page = b.page;
      }
      html += blockHtml(b);
    });
    html += '</section>';
  });
  html += memoZoneHtml('sn', `${node.id}@${page}`, `${page}쪽에`);
  for (let p = page + 1; p <= node.pageEnd; p++) html += `<div class="pgBreak">원본 PDF <b>${p}/${SN.total}</b>쪽 · 책의 MEMO 쪽</div>` + memoZoneHtml('sn', `${node.id}@${p}`, `${p}쪽에`);
  html += `<div class="card" style="text-align:center"><div class="small">${esc(node.title)} 끝 · 원본 PDF ${node.page}~${node.pageEnd}쪽</div>
    <div class="row" style="justify-content:center;margin-top:8px;flex-wrap:wrap"><button class="btn sm" id="toQuiz">✦ ${esc(node.title)} 인출 퀴즈</button>${cards.length ? `<button class="btn ghost sm" data-card="${esc(cards[0].name)}">📊 기출 카드</button>` : ''}</div>
    <div class="row" style="justify-content:space-between;margin-top:10px">${prevN ? `<button class="btn ghost sm" data-n="${prevN}">‹ ${esc(NODES[prevN].node.title)}</button>` : '<span></span>'}${nextN ? `<button class="btn ghost sm" data-n="${nextN}">${esc(NODES[nextN].node.title)} ›</button>` : ''}</div></div></div></div>`;
  v.innerHTML = html;

  // 원본 형광펜 · 내 표시 칠하기
  Object.values(BLOCKS).filter(x => x.node.id === id && x.b.hl).forEach(x => { const el = v.querySelector(`.blk[data-id="${x.b.id}"]`); el && paintPdfHl(el, x.b); });
  const mk = marksAll().filter(m => m.node === id), bm = bmsAll().filter(m => m.node === id);
  [...new Set([...mk, ...bm].map(m => m.block))].forEach(b => { const el = v.querySelector(`.blk[data-id="${b}"]`); el && paintBlock(el); });
  bindMemos(v);

  // 위치 안내 · 읽음 · 마지막 위치
  const bar = $('#locBar'), read = store.get('read', {});
  (read[id] ? Object.keys(read[id]) : []).forEach(si => v.querySelector(`.sec[data-si="${si}"]`)?.classList.add('read'));
  let ticking = false, saveT, quiet = Date.now() + 1500;     // quiet: 앱이 스스로 옮기는 동안에는 ‘읽음’으로 치지 않는다
  const blks = $$('.blk', v);
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      if (!v.isConnected) return;                  // 이미 다른 화면
      const top = bar.getBoundingClientRect().bottom + 4;
      let lo = 0, hi = blks.length - 1;           // 화면 위쪽에 걸친 첫 문단(이분 탐색)
      while (lo < hi) { const mid = (lo + hi) >> 1; if (blks[mid].getBoundingClientRect().bottom > top) hi = mid; else lo = mid + 1; }
      const blk = blks[lo]; if (!blk) return;
      const bd = BLOCKS[blk.dataset.id];
      bar.querySelector('.path').textContent = `${part.num} ${part.name} › ${node.title}${bd.sec.num ? ' › ' + bd.sec.num + ' ' + bd.sec.title : ''}`;
      bar.querySelector('.pn').textContent = `${bd.b.page}/${SN.total}`;
      $$('.side a', v).forEach(a => a.classList.toggle('on', +a.dataset.sec === bd.si));
      if (Date.now() < quiet) quiet = Math.max(quiet, Date.now() + 300);     // 앱이 옮기는 스크롤이 끝날 때까지 기다린다
      else $$('.sec', v).forEach(sec => {
        if (sec.getBoundingClientRect().bottom < innerHeight * .6 && !sec.classList.contains('read')) {
          sec.classList.add('read'); const r = store.get('read', {}); (r[id] = r[id] || {})[sec.dataset.si] = 1; store.set('read', r);
        }
      });
      clearTimeout(saveT); saveT = setTimeout(() => store.set('pos', { node: id, block: blk.dataset.id, page: bd.b.page, at: Date.now() }), 600);
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onLeave(() => { removeEventListener('scroll', onScroll); clearTimeout(saveT); try { speechSynthesis.cancel(); } catch (e) { } });

  requestAnimationFrame(() => {
    if (!v.isConnected) return;
    let target = null;
    if (mode === 'b') target = v.querySelector(`.blk[data-id="${arg}"]`);
    else if (mode === 'm') target = v.querySelector(`.memo[data-mid="${arg}"]`);
    else if (mode === 'tag') target = $$('.ex', v).find(x => x.dataset.tags.split('|').some(t => tagKey(t) === arg))?.closest('.blk,.core');
    else { const p = store.get('pos'); if (p && p.node === id && p.block !== blks[0]?.dataset.id) target = v.querySelector(`.blk[data-id="${p.block}"]`); }
    if (target) { scrollToEl(target); if (mode) { target.classList.add('flash'); setTimeout(() => target.classList.remove('flash'), 2200); } }
    else if (mode === 'tag') toast('이 단원에는 그 기출 표기가 없습니다. 단원 처음부터 보여 드립니다.');
    onScroll();
  });

  v.addEventListener('click', e => {
    const ex = e.target.closest('.ex'); if (ex) return examSheet(node, ex.dataset.tags.split('|'));
    const kw = e.target.closest('.kw'); if (kw && document.body.classList.contains('hideKw')) { kw.classList.toggle('show'); snd('tap'); return; }
    const a = e.target.closest('.side a'); if (a) { e.preventDefault(); quiet = Date.now() + 1200; scrollToEl(v.querySelector(`.sec[data-si="${a.dataset.sec}"]`)); return; }
    const c = e.target.closest('[data-card]'); if (c) return go('st/card/' + c.dataset.card);
    const nn = e.target.closest('[data-n]'); if (nn) { snd('page'); return go('read/' + nn.dataset.n); }
    const id2 = e.target.closest('[id]')?.id;
    if (id2 === 'toQuiz') { quizStart({ scope: 'node', id }); }
    if (id2 === 'tHub') go('hub/' + (cards[0]?.name || node.title));
    if (id2 === 'tKw') { const on = document.body.classList.toggle('hideKw'); e.target.classList.toggle('on', on); toast(on ? '핵심어를 가렸습니다. 눌러서 확인하세요.' : '핵심어를 다시 보입니다.'); }
    if (id2 === 'tFs') { S.fs = S.fs >= 1.3 ? .9 : +(S.fs + .1).toFixed(2); saveSet(); toast(`글자 크기 ${Math.round(S.fs * 100)}%`); }
    if (id2 === 'tTts') tts(v, e.target);
  });
  v.addEventListener('dblclick', e => {
    const blk = e.target.closest('.blk'); if (!blk || e.target.closest('.memo,.ex,.pens')) return;
    const list = bmsAll(), had = list.some(x => x.block === blk.dataset.id);
    const d2 = BLOCKS[blk.dataset.id];
    store.set('bms', had ? list.filter(x => x.block !== blk.dataset.id) : [{ id: 'b' + Date.now(), block: blk.dataset.id, node: id, page: d2.b.page, text: blk.textContent.slice(0, 120), at: Date.now() }, ...list]);
    getSelection().removeAllRanges(); snd('pop'); toast(had ? '책갈피를 뺐습니다.' : '🔖 이 문단을 책갈피했습니다.'); paintBlock(blk);
  });
});
document.addEventListener('selectionchange', () => { clearTimeout(window._selT); window._selT = setTimeout(onSelection, 250); });
document.addEventListener('click', e => { const b = e.target.closest('#selBar button'); if (b) selAction(b.dataset.k); });

function scrollToEl(el) { if (!el) return; const y = el.getBoundingClientRect().top + scrollY - 110; window.scrollTo({ top: y, behavior: 'smooth' }); }

// 기출 표기 → (학년도, 번호) 열쇠: 2017-A-5 → 2017-A5, 2009-객-15 → 2009-15, 2014-A서-5 → 2014-A5
function tagKey(t) {
  const m = String(t).trim().match(/^(\d{4})-(.*)$/); if (!m) return t;
  return m[1] + '-' + m[2].replace(/객|서|기입|논술|-|\s/g, '');
}
function examSheet(node, tags) {
  snd('tap');
  sheet(`<div class="h1" style="font-size:1.15rem">📌 기출 표기</div>
    ${tags.map(t => {
      const k = tagKey(t), [y] = k.split('-'), names = ST.qindex[k] || [];
      const yp = ST.yearPage[y];
      const rows = names.map(n => ({ n, r: ST.cards[n].rows.find(r => `${r[0]}-${String(r[1]).replace(/[(][^)]*[)]/g, '').replace(/[^A-Z0-9]/g, '')}` === k) })).filter(x => x.r);
      return `<div class="card" style="border-left:6px solid var(--ex)"><b>${esc(t)}</b> <span class="small">${+y <= 2013 ? '객관식기' : '전공 A·B'}</span>
        ${rows.length ? rows.map(({ n, r }) => `<div style="margin:6px 0">${r[0]}학년도 ${esc(r[1])}번 · <b>${esc(r[2])}</b>${r.length > 4 ? ` · ${esc(r[4])}${r[3] && r[3] !== '—' ? ' (함께: ' + esc(r[3]) + ')' : ''}${r[5] && r[5] !== '—' ? ' · ' + esc(r[5]) + '점' : ''}` : ''} <span class="small">— ${esc(n)} 카드</span></div>`).join('') : '<div class="small" style="margin:6px 0">통계분석서 카드에서 이 문항을 찾지 못했습니다. 연도별 분석 쪽에서 확인하세요.</div>'}
        <div class="row" style="flex-wrap:wrap">${rows.map(({ n }) => `<button class="btn sm" data-go="st/card/${esc(n)}/${k}">📊 ${esc(n)} 카드</button>`).join('')}
        ${yp ? `<button class="btn ghost sm" data-go="st/page/${yp}">${y}학년도 상세 분석 (통계 ${yp}쪽)</button>` : ''}</div></div>`;
    }).join('')}`, b => b.onclick = e => { const g = e.target.closest('[data-go]'); if (g) { closeSheet(); go(g.dataset.go); } });
}

// 소리 내어 읽기: 지금 보고 있는 소단원부터
function tts(v, btn) {
  if (!('speechSynthesis' in window)) return toast('이 기기는 읽어주기를 지원하지 않습니다.');
  if (speechSynthesis.speaking) { speechSynthesis.cancel(); btn.classList.remove('on'); return; }
  const top = $('#locBar').getBoundingClientRect().bottom;
  const secs = $$('.sec', v), i = Math.max(0, secs.findIndex(s => s.getBoundingClientRect().bottom > top));
  const text = secs.slice(i).map(s => { const c = s.cloneNode(true); c.querySelectorAll('.pens,.fig,.memoZone').forEach(x => x.remove()); return c.innerText; }).join('\n').replace(/[→⇄↔]/g, ', ').replace(/\(\d{4}-[^)]*\)/g, '');
  const parts = text.split(/(?<=[.다함음임됨])\s+|\n/).filter(x => x.trim());
  const ko = speechSynthesis.getVoices().find(x => /ko/i.test(x.lang));
  if (!parts.length) return toast('읽을 글이 없습니다.');
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p); u.lang = 'ko-KR'; if (ko) u.voice = ko; u.rate = 1.02;
    if (i === parts.length - 1) u.onend = () => btn.classList.remove('on');
    speechSynthesis.speak(u);
  });
  btn.classList.add('on'); toast('읽어주기를 시작합니다. 다시 누르면 멈춥니다.');
}
