// 기출통계: 차례(Ⅰ~Ⅹ) · 129쪽 쪽 보기(그림+확대+메모) · 사상가 카드 99명(서브노트로 이동) · 먼저 볼 사상가
'use strict';
const CH_COLOR = { 'Ⅰ': '#334155', 'Ⅱ': '#4338ca', 'Ⅲ': '#0f766e', 'Ⅳ': '#c2410c', 'Ⅴ': '#be123c', 'Ⅵ': '#7e22ce', 'Ⅶ': '#0369a1', 'Ⅷ': '#a16207', 'Ⅸ': '#4d7c0f', 'Ⅹ': '#92400e' };
const AREA_COLOR = { '서양윤리': '#2563eb', '동양윤리': '#dc2626', '한국윤리': '#15803d', '사회사상': '#7c3aed', '도덕교육': '#ea580c', '응용윤리': '#0891b2', '통일·북한': '#64748b' };
const stImg = p => `img/st/p${String(p).padStart(3, '0')}.webp`;
function secOfPage(p) {
  let best = null;
  ST.toc.forEach(c => { if (c.page <= p) best = { c, s: null }; c.secs.forEach(s => { if (s.page <= p) best = { c, s }; }); });
  return best;
}
const pageLoc = p => { const w = secOfPage(p); return `(통계분석서 ${p}/${ST.total}쪽${w ? ' · ' + w.c.num + ' ' + w.c.title + (w.s ? ' › ' + w.s.code + ' ' + w.s.title : '') : ''})`; };
// 카드 문항 → 서브노트: 그 기출 표기가 있는 항목을 먼저 찾는다
function rowKey(r) { return `${r[0]}-${String(r[1]).replace(/[(][^)]*[)]/g, '').replace(/[^A-Z0-9]/g, '')}`; }
let _tagIdx = null;      // 기출 표기 → 그 표기가 있는 항목들 (표·상자 속까지)
function tagIndex() {
  if (_tagIdx) return _tagIdx;
  _tagIdx = {};
  const walk = (o, id) => {
    if (!o || typeof o !== 'object') return;
    if (o.k === 'ex') (o.tags || []).forEach(t => { const a = _tagIdx[tagKey(t)] = _tagIdx[tagKey(t)] || []; a.includes(id) || a.push(id); });
    Object.values(o).forEach(x => walk(x, id));
  };
  Object.values(NODES).forEach(({ node }) => walk(node, node.id));
  return _tagIdx;
}
function nodeForRow(name, key) {
  const ids = ST.cardNode[name] || [], has = tagIndex()[key] || [];
  return ids.find(id => has.includes(id)) || has[0] || ids[0];
}

route('st', (v, sub, a, b) => {
  if (sub === 'page') return stPage(v, +a);
  if (sub === 'card') return stCard(v, a, b);
  if (sub === 'cards') return stCards(v);
  if (sub === 'prio') return stPrio(v);
  setTitle('기출통계분석');
  const mainCards = Object.values(ST.cards).filter(c => !c.mini).length;
  v.innerHTML = `<div class="small" style="margin:6px 2px">『19년치 윤리임용 기출 통계 데이터 초정밀 분석 및 해설』 전 ${ST.total}쪽 · 장마다 고유색</div>
  <div class="feat">
    <div class="card rise" data-go="st/prio" style="--c:#c2410c"><b>🏁 먼저 볼 사상가</b><span class="small">예측·누적·최근·공백·서술형 기준</span></div>
    <div class="card rise" data-go="st/cards" style="--c:#15803d"><b>🗂 사상가 카드 99명</b><span class="small">카드 ${mainCards}명 + 2~4회·1회 → 서브노트 연결</span></div>
    <div class="card rise" data-go="st/page/33" style="--c:#4338ca"><b>📊 19년 누적 순위</b><span class="small">4-1 · 33쪽</span></div>
    <div class="card rise" data-go="st/page/${ST.toc.find(c => c.num === 'Ⅷ').secs[1]?.page || 99}" style="--c:#a16207"><b>🔮 2028~2030 예측</b><span class="small">8-2 사상가 예측 순위</span></div>
  </div>
  <div class="row" style="margin:12px 0 4px"><button class="btn ghost sm" data-go="st/page/1">📖 처음 쪽부터 넘겨 보기</button><button class="btn ghost sm" data-go="st/page/2">차례 쪽</button></div>
  ${ST.toc.map(c => `<div class="chap rise" style="--c:${CH_COLOR[c.num]}"><div class="chH"><span class="rn">${c.num}</span><b>${esc(c.title)}</b><span class="pg">${c.page}쪽 ▾</span></div>
    <div class="secs"><div class="sItem" data-p="${c.page}"><span>장 시작</span><span></span><span class="pg">${c.page}쪽</span></div>${c.secs.map(s => `<div class="sItem" data-p="${s.page}"><span>${esc(s.code)}</span><span>${esc(s.title)}</span><span class="pg">${s.page}쪽</span></div>`).join('')}</div></div>`).join('')}`;
  v.onclick = e => {
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    const h = e.target.closest('.chH'); if (h) { h.parentElement.classList.toggle('open'); snd('tap'); return; }
    const s = e.target.closest('.sItem'); if (s) go('st/page/' + s.dataset.p);
  };
});

function stPage(v, p) {
  p = Math.max(1, Math.min(ST.total, p || 1));
  setTitle(`기출통계 ${p}/${ST.total}쪽`);
  const prev = p > 1 ? p - 1 : 0, next = p < ST.total ? p + 1 : 0;
  const link = Object.values(ST.cards).filter(c => c.page === p);
  store.set('stPos', p);
  v.innerHTML = `<div class="small">${pageLoc(p)}</div>
  <div class="pgNav"><button class="btn ghost sm" ${prev ? `data-go="st/page/${prev}"` : 'disabled'}>‹ 이전</button><span class="cur">${p}/${ST.total}</span>
    <button class="btn ghost sm" id="zo">－</button><button class="btn ghost sm" id="zi">＋</button><button class="btn ghost sm" ${next ? `data-go="st/page/${next}"` : 'disabled'}>다음 ›</button></div>
  <div class="pageView" id="pv">${asImg(stImg(p), '통계분석서 ' + p + '쪽')}</div>
  ${link.length ? `<div class="row" style="flex-wrap:wrap;margin:10px 0">${link.map(c => { const nid = nodeOfCard(c.name); return `${nid ? `<button class="btn sm" data-go="read/${nid}">❖ 서브노트 ${esc(NODES[nid].node.title)}</button>` : ''}<button class="btn ghost sm" data-go="st/card/${esc(c.name)}">🗂 ${esc(c.name)} 카드</button>`; }).join('')}</div>` : ''}
  <div class="row" style="margin:8px 0"><button class="btn ghost sm" id="bmPg">${bmsAll().some(x => x.st === p) ? '🔖 책갈피 빼기' : '🔖 이 쪽 책갈피'}</button><input class="field" id="jump" type="number" min="1" max="${ST.total}" placeholder="쪽 번호로 이동" style="width:150px"></div>
  ${memoZoneHtml('st', `st@${p}`, `통계 ${p}쪽에`)}`;
  let z = 1; const pv = $('#pv');
  const zoom = d => { z = Math.min(3, Math.max(1, z + d)); pv.style.setProperty('--z', z); snd('tap'); };
  bindMemos(v);
  v.onclick = e => {
    const g = e.target.closest('[data-go]'); if (g) { snd('page'); return go(g.dataset.go); }
    if (e.target.id === 'zi') zoom(.5); if (e.target.id === 'zo') zoom(-.5);
    if (e.target.id === 'bmPg') {
      const l = bmsAll(), w = secOfPage(p), had = l.some(x => x.st === p);
      store.set('bms', had ? l.filter(x => x.st !== p) : [{ id: 'b' + Date.now(), st: p, text: `통계 ${p}쪽 · ${w?.s?.title || w?.c.title || ''}`, at: Date.now() }, ...l]);
      e.target.textContent = had ? '🔖 이 쪽 책갈피' : '🔖 책갈피 빼기'; snd('pop'); toast(had ? '이 쪽 책갈피를 뺐습니다.' : '🔖 통계 쪽을 책갈피했습니다.');
    }
  };
  const jump = el => { if (+el.value) go('st/page/' + Math.max(1, Math.min(ST.total, Math.round(+el.value)))); };
  v.onchange = e => { if (e.target.id === 'jump') jump(e.target); };
  onEnter(v, t => t.id === 'jump', jump);
  pv.addEventListener('dblclick', () => zoom(z > 1 ? -2 : 1));
  // 좌우로 밀어 쪽 넘기기 (위아래로 훑을 때는 넘기지 않음)
  let sx = 0, sy = 0, multi = false; pv.addEventListener('touchstart', e => { multi = e.touches.length > 1; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  pv.addEventListener('touchend', e => { if (z > 1 || multi || e.touches.length || pinched()) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) { const t = dx < 0 ? next : prev; t && (snd('page'), go('st/page/' + t)); } });
}

// 두 손가락으로 화면을 키워 둔 상태 (이때 옆으로 미는 것은 쪽 넘기기가 아니라 화면 옮기기)
const pinched = () => (window.visualViewport?.scale || 1) > 1.05;

function stCards(v) {
  setTitle('사상가 카드 99명');
  const q = store.get('cardQ', '');
  const groups = {};
  Object.values(ST.cards).forEach(c => (groups[c.sec || '기타'] = groups[c.sec || '기타'] || []).push(c));
  v.innerHTML = `<input class="field" id="cq" placeholder="사상가 이름으로 찾기 (초성도 됨)" value="${esc(q)}">
  <div class="tiny" style="margin:6px 2px">5회 이상은 카드, 2~4회·1회는 작은 카드입니다. 누르면 카드가 열리고, 카드에서 서브노트로 이동합니다.</div>
  ${Object.entries(groups).map(([sec, cs]) => `<div class="h2">${esc(sec)}</div><div class="cardGrid">${cs.map(c => `<button class="cItem${c.mini ? ' mini' : ''}" data-n="${esc(c.name)}" style="--c:${AREA_COLOR[c.area] || '#64748b'}"><b>${esc(c.name)}</b><span>${c.rows.length}문항${c.years.length ? ' · ' + String(Math.max(...c.years)).slice(2) + '년' : ''}</span></button>`).join('')}</div>`).join('')}`;
  const filt = () => { const s = $('#cq').value.trim(); store.set('cardQ', s); $$('.cItem', v).forEach(b => b.style.display = !s || b.dataset.n.includes(s) || choseong(b.dataset.n).includes(s) ? '' : 'none'); };
  v.oninput = filt; filt();
  v.onclick = e => { const b = e.target.closest('[data-n]'); if (b) { snd('tap'); go('st/card/' + b.dataset.n); } };
}

function stCard(v, name, hiKey) {
  const c = ST.cards[name];
  if (!c) { v.innerHTML = `<div class="card empty">${esc(name)} 카드가 없습니다.</div>`; return; }
  setTitle(name + ' 기출 카드');
  const nids = ST.cardNode[name] || [];
  const yrs = Array.from({ length: 19 }, (_, i) => 2009 + i);
  const col = AREA_COLOR[c.area] || '#be123c';
  v.innerHTML = `<div class="small">${pageLoc(c.page)}</div>
  <div class="stCard rise" style="--ac:${col}"><h2>${esc(name)} ${c.area ? `<span class="chip fill" style="color:${col}"><span>${esc(c.area)}</span></span>` : ''}${(c.types || []).map(t => `<span class="chip" style="color:${col}">${esc(t)}</span>`).join('')}${c.mini ? `<span class="chip" style="color:var(--muted)">${c.count}회 · 작은 카드</span>` : ''}</h2>
    ${c.stats ? `<div class="sGrid">${c.stats.map(s => `<div><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div>`).join('')}</div>` : ''}
    <div class="yStrip">${yrs.map((y, i) => `<i class="${c.years.includes(y) ? 'on' : ''}" style="animation-delay:${i * 40}ms">${String(y).slice(2)}</i>`).join('')}</div>
    <div class="small" style="margin:6px 0 2px">문항을 누르면 <b>서브노트의 해당 내용</b>으로 이동합니다.</div>
    <div class="qRows"><div class="qRow head"><span>학년도</span><span>번호</span><span>다룬 내용${c.mini ? '' : ' · 함께 나온 사상가'}</span><span>${c.mini ? '' : '비중·배점'}</span></div>
    ${c.rows.map(r => { const k = rowKey(r); return `<div class="qRow${hiKey === k ? ' flash' : ''}" data-k="${k}"><b>${r[0]}</b><span>${esc(r[1])}</span><span>${esc(r[2])}${r[3] && r[3] !== '—' ? ` <span class="small">+${esc(r[3])}</span>` : ''}${nids.length ? '<br><span class="go">❖ 서브노트 보기 ›</span>' : ''}</span>${r[4] ? `<span class="pill">${esc(r[4])}${r[5] && r[5] !== '—' ? ' ' + esc(r[5]) + '점' : ''}</span>` : '<span></span>'}</div>`; }).join('')}</div>
    ${c.words?.length ? `<div class="row" style="flex-wrap:wrap;gap:5px;margin:10px 0">${c.words.map(w => `<span class="chip" style="color:${col}">${esc(w[0])} <b>${w[1]}</b></span>`).join('')}</div>` : ''}
    ${c.pair || c.point ? `<div class="pointBox">${c.pair ? `<b style="color:#be123c">자주 함께 나온 짝</b> ${esc(c.pair)}<br>` : ''}${c.point ? `<b style="color:#be123c">공부 포인트</b> ${esc(c.point)}` : ''}</div>` : ''}
  </div>
  <div class="row" style="flex-wrap:wrap;margin:12px 0">${nids.map(id => `<button class="btn" data-go="read/${id}">❖ 서브노트 ${esc(NODES[id]?.node.title || '')}</button>`).join('')}<button class="btn ghost" data-go="st/page/${c.page}">원본 쪽 (${c.page}쪽)</button><button class="btn ghost" data-go="hub/${esc(name)}">🧭 허브</button></div>
  <div class="h2">통계분석서에서 ${esc(name)}이(가) 나오는 쪽 ${c.mentions.length}곳</div>
  <div class="row" style="flex-wrap:wrap;gap:6px">${c.mentions.map(p => `<button class="pill" data-go="st/page/${p}">${p}쪽</button>`).join('')}</div>`;
  const hi = v.querySelector('.qRow.flash'); hi && setTimeout(() => hi.scrollIntoView({ block: 'center', behavior: 'smooth' }), 200);
  v.onclick = e => {
    const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
    const r = e.target.closest('.qRow[data-k]'); if (r && nids.length) { snd('tap'); go(`read/${nodeForRow(name, r.dataset.k)}/tag/${r.dataset.k}`); }
  };
}

const PRIO = { p3: ['3년 안 출제 확률', x => x.p3 >= 99.5 ? '99%+' : x.p3 + '%', 1], cum: ['19년 누적', x => x.cum + '문항', 1], recent5: ['최근 5년', x => x.recent5 + '문항', 1], gap: ['오래 안 나옴', x => x.gap + '년', 1], essay: ['서술형 비중', x => x.essay + '%', 1] };
function stPrio(v) {
  setTitle('먼저 볼 사상가');
  const by = store.get('prioBy', 'p3'), area = store.get('prioArea', ''), done = store.get('prioDone', {}), minCum = by === 'gap' || by === 'essay' ? 5 : 0;
  let list = ST.priority.filter(x => x[by] != null && x.cum >= minCum && (!area || x.area === area || (ST.cards[x.name]?.area || '') === area)).sort((a, b) => b[by] - a[by] || b.cum - a.cum).slice(0, 40);
  const max = Math.max(1, ...list.map(x => x[by]));
  v.innerHTML = `<div class="small" style="margin:4px 2px">통계분석서의 수치로 공부 순서를 정합니다. 날짜 배분은 하지 않습니다. 끝낸 사상가는 체크하세요.</div>
  <div class="seg" id="by" style="flex-wrap:wrap">${Object.entries(PRIO).map(([k, x]) => `<button data-b="${k}" class="${by === k ? 'on' : ''}">${x[0]}</button>`).join('')}</div>
  <div class="row" style="flex-wrap:wrap;gap:5px;margin-bottom:6px"><button class="chip" data-a="" style="color:${area ? 'var(--muted)' : 'var(--brand)'}">전체</button>${Object.entries(AREA_COLOR).map(([a, c]) => `<button class="chip" data-a="${a}" style="color:${c};${area === a ? 'background:color-mix(in srgb,' + c + ' 14%,transparent)' : ''}">${a}</button>`).join('')}</div>
  <div class="card">${list.map((x, i) => `<div class="prio${done[x.name] ? ' done' : ''}" style="--c:${AREA_COLOR[x.area || ST.cards[x.name]?.area] || '#64748b'};animation-delay:${i * 20}ms"><span class="rk">${i + 1}</span>
    <div><span class="nm" data-n="${esc(x.name)}">${esc(x.name)}</span> <span class="small">${esc(x.area || '')} · 누적 ${x.cum}</span><div class="bar"><i style="width:${x[by] / max * 100}%;animation-delay:${i * 25}ms"></i></div></div>
    <span class="v">${PRIO[by][1](x)}</span><input type="checkbox" data-d="${esc(x.name)}" ${done[x.name] ? 'checked' : ''}></div>`).join('') || '<div class="empty">해당 사상가가 없습니다.</div>'}</div>
  <div class="tiny">기준: ${esc(ST.src[by])}${minCum ? ' · 5회 이상 나온 사상가만' : ''} · 위에서 40명까지 · 이름을 누르면 허브가 열립니다.</div>`;
  v.onclick = e => {
    const b = e.target.closest('[data-b]'); if (b) { store.set('prioBy', b.dataset.b); snd('tap'); return stPrio(v); }
    const a = e.target.closest('[data-a]'); if (a) { store.set('prioArea', a.dataset.a); snd('tap'); return stPrio(v); }
    const c = e.target.closest('[data-d]'); if (c) { const d = store.get('prioDone', {}); d[c.dataset.d] = c.checked; store.set('prioDone', d); c.closest('.prio').classList.toggle('done', c.checked); c.checked && (snd('ok'), burst(e.clientX, e.clientY, 14)); return; }
    const nm = e.target.closest('[data-n]'); if (nm) go('hub/' + nm.dataset.n);
  };
}
