// 로드맵 노선도: 정거장·주차·스레드·월을 누르면 오른쪽 패널에 내용이 나온다. 데이터는 #rm-data.
(function () {
  var src = document.getElementById('rm-data');
  if (!src) return;
  var D = JSON.parse(src.textContent);
  var grid = document.querySelector('.rm-grid'), panel = document.getElementById('rm-panel');
  var scroller = document.querySelector('.rm-scroll');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sel = { k: 'w', id: 0 }, hov = 0;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pct(p) { return Math.round((p || 0) * 100) + '%'; }
  function bar(p, col) { return '<span class="rm-bar"><u><em style="width:' + pct(p) + ';background:' + (col || 'var(--plum)') + '"></em></u><b>' + pct(p) + '</b></span>'; }
  function wk(n) { return D.weeks[n] || D.weeks[String(n)]; }
  function month(i) { return D.months[i - 1]; }
  function link(x) { return x.href ? '<a href="' + esc(x.href) + '">' + esc(x.label) + '</a>' : esc(x.label); }
  function weekRows(ns) {
    return ns.map(function (n) { var w = wk(n); return w ? '<button class="rm-wr" data-w="' + n + '"><b>' + n + '주</b><span>' + esc(w.title) + '</span>' + bar(w.p) + '</button>' : ''; }).join('');
  }
  function threadsOf(n) { return D.threads.filter(function (t) { return t.weeks.indexOf(n) >= 0; }); }
  function tchips(ts) { return '<div class="rm-chips">' + ts.map(function (t) { return '<button data-t="' + t.i + '"><i class="dot" style="background:' + esc(t.color) + '"></i>' + esc(t.name) + '</button>'; }).join('') + '</div>'; }

  function weekPanel(n) {
    var w = wk(n), m = month(w.month) || { name: '' }, h = '';
    h += '<div class="k">' + n + '주 · ' + esc(m.name) + (D.cur === n ? ' · 이번 주' : '') + '</div><h2>' + esc(w.title) + '</h2>' + bar(w.p);
    if (w.lab) h += '<h4>실습</h4><p>' + esc(w.lab) + '</p>';
    if (w.changed) h += '<div class="rm-chg">' + esc(w.changed) + '</div>';
    h += '<h4>완료 기준 · Obsidian에서 체크</h4>' + w.crit.map(function (c) { return '<div class="rm-ck' + (c[1] ? ' ok' : '') + '"><i>' + (c[1] ? '☑' : '☐') + '</i><span>' + esc(c[0]) + '</span></div>'; }).join('');
    h += '<h4>이번 주 노트 · week: ' + n + '</h4>' + w.slots.map(function (s) {
      var ok = s.pub.length || s.priv;
      var sub = s.pub.map(link).join(', ') + (s.priv ? (s.pub.length ? ' · ' : '') + '비공개 ' + s.priv + '개' : '');
      return '<div class="rm-ck' + (ok ? ' ok' : '') + '"><i>' + (ok ? '☑' : '☐') + '</i><span>' + esc(s.label) + (sub ? '<small>' + sub + '</small>' : '') + '</span></div>';
    }).join('');
    var chips = w.links.filter(function (x) { return x.kind === 'concept' || x.kind === 'project'; });
    var reads = w.links.filter(function (x) { return x.kind !== 'concept' && x.kind !== 'project'; });
    if (chips.length) h += '<h4>개념 · 프로젝트</h4><div class="rm-chips">' + chips.map(function (x) {
      var dot = '<i class="dot" style="background:' + (D.kindcol[x.kind] || '#e4d6dc') + '"></i>';
      return x.href ? '<a href="' + esc(x.href) + '">' + dot + esc(x.label) + '</a>' : '<span>' + dot + esc(x.label) + '</span>';
    }).join('') + '</div>';
    if (reads.length) h += '<h4>읽을 것</h4>' + reads.map(function (x) { return '<div class="rm-rd"><b>' + link(x) + '</b> <span>' + esc((D.kindname[x.kind] || '') + (x.note ? ' · ' + x.note : '')) + '</span></div>'; }).join('');
    if (w.parts && w.parts.length) h += '<h4>다루는 부품</h4><div class="rm-chips">' + w.parts.map(function (p) { return '<button data-part="' + esc(p) + '">' + esc(D.names[p] || p) + '</button>'; }).join('') + '</div>';
    var ts = threadsOf(n);
    if (ts.length) h += '<h4>지나가는 스레드</h4>' + tchips(ts);
    if (w.href) h += '<a class="rm-open" href="' + esc(w.href) + '">주차 노트 열기 →</a>';
    return h;
  }
  function monthPanel(i) {
    var m = month(i), h = '<div class="k">' + i + '개월 차</div><h2>' + esc(m.name) + '</h2><div class="rm-big">' + pct(m.p) + '</div>';
    h += '<h4>목표</h4><p>' + esc(m.goal) + '</p><h4>최종 실습</h4><p>' + esc(m.final) + '</p><h4>도구</h4><p>' + esc(m.tools) + '</p>';
    if (m.changed) h += '<div class="rm-chg">' + esc(m.changed) + '</div>';
    return h + '<h4>주차</h4>' + weekRows(m.weeks);
  }
  function threadPanel(i) {
    var t = D.threads[i], h = '<div class="k">연구 스레드</div><h2>' + esc(t.name) + '</h2><div class="rm-big">' + pct(t.p) + '</div><p>' + esc(t.desc) + '</p>';
    h += '<h4>정거장</h4>' + weekRows(t.weeks);
    if (t.to.length) h += '<h4>도착지</h4><div class="rm-chips">' + t.to.map(function (x) { return x.href ? '<a href="' + esc(x.href) + '">' + esc(x.full) + '</a>' : '<span>' + esc(x.full) + '</span>'; }).join('') + '</div>';
    return h;
  }

  function paint() {
    var w = sel.k === 'w' ? sel.id : 0, t = sel.k === 't' ? String(sel.id) : null, col = hov || w;
    grid.querySelectorAll('.hi').forEach(function (x) { x.classList.remove('hi'); });
    if (col) grid.querySelectorAll('[data-w="' + col + '"]').forEach(function (x) { if (!x.classList.contains('rm-st')) x.classList.add('hi'); });
    grid.querySelectorAll('.rm-st').forEach(function (x) { x.classList.toggle('sel', +x.dataset.w === w); });
    grid.querySelectorAll('[data-tr],.rm-tl').forEach(function (x) { var id = x.dataset.tr || x.dataset.t; x.classList.toggle('dimr', t !== null && id !== t); });
    var m = sel.k === 'm' ? sel.id : (w && wk(w) ? wk(w).month : 0);
    document.querySelectorAll('.rm-m').forEach(function (x) { x.classList.toggle('on', +x.dataset.m === m); });
    document.querySelectorAll('.rm-wc').forEach(function (x) { x.classList.toggle('on', +x.dataset.w === w); });
  }
  function show() {
    panel.innerHTML = sel.k === 'w' ? weekPanel(sel.id) : sel.k === 'm' ? monthPanel(sel.id) : threadPanel(sel.id);
    paint();
  }
  function toWeek(n) {
    var el = grid.querySelector('.rm-wh[data-w="' + n + '"]');
    if (el && scroller) scroller.scrollLeft = Math.max(0, el.offsetLeft - 150 - (scroller.clientWidth - 150) / 2);
  }
  function pick(el) {
    if (el.dataset.w) { sel = { k: 'w', id: +el.dataset.w }; }
    else if (el.dataset.t !== undefined) { sel = (sel.k === 't' && sel.id === +el.dataset.t) ? { k: 'w', id: D.cur || D.threads[+el.dataset.t].weeks[0] } : { k: 't', id: +el.dataset.t }; }
    else if (el.dataset.m) { sel = { k: 'm', id: +el.dataset.m }; var m = month(sel.id); if (m && m.weeks.length) toWeek(m.weeks[0]); }
    show();
  }

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('.rm-grid [data-w],.rm-grid [data-t],.rm-panel [data-w],.rm-panel [data-t],.rm-m,.rm-wc,.rm-meta [data-t]');
    if (!el || el.classList.contains('rm-cell')) return;
    pick(el);
    if (el.closest('.rm-board,.rm-trends')) {
      if (sel.k === 'w') toWeek(sel.id);
      document.querySelector('.rm-map').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    } else if (el.closest('.rm-panel') && sel.k === 'w') toWeek(sel.id);
  });
  grid.addEventListener('pointerover', function (ev) { var c = ev.target.closest('[data-w]'); var k = c ? +c.dataset.w : 0; if (k !== hov) { hov = k; paint(); } });
  grid.addEventListener('pointerleave', function () { hov = 0; paint(); });

  // 컴퓨터 구조 보드
  var board = document.querySelector('.rb'), rd = document.getElementById('rb-rd'), bsel = null;
  function weeksOfPart(p) { var r = []; for (var k in D.weeks) if (D.weeks[k].parts.indexOf(p) >= 0) r.push(D.weeks[k]); return r.sort(function (a, b) { return a.n - b.n; }); }
  function paintBoard() {
    if (!board) return;
    var ws = bsel && bsel.k === 'w' ? (wk(bsel.v) || { parts: [] }).parts : null, ps = bsel && bsel.k === 'p' ? bsel.v : null;
    board.querySelectorAll('.rb-c').forEach(function (g) {
      var p = g.dataset.p;
      g.classList.toggle('dim', !!ws && ws.indexOf(p) < 0);
      g.classList.toggle('pick', (!!ws && ws.indexOf(p) >= 0) || ps === p);
    });
    board.querySelectorAll('.rb-w').forEach(function (b) {
      var n = +b.dataset.bw;
      b.classList.toggle('sel', (bsel && bsel.k === 'w' && bsel.v === n) || (!!ps && wk(n).parts.indexOf(ps) >= 0));
    });
    if (bsel && bsel.k === 'w') { var w = wk(bsel.v); rd.textContent = w.n + '주 ' + w.short + ' → ' + w.parts.map(function (p) { return D.names[p] || p; }).join(', ') + ' · ' + pct(w.p); }
    else if (ps) { rd.textContent = (D.names[ps] || ps) + ' ← ' + weeksOfPart(ps).map(function (w) { return w.n + '주 ' + w.short + (w.p >= 0.999 ? ' ✓' : ''); }).join(', '); }
  }
  if (board) board.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-bw]'), g = ev.target.closest('[data-p]');
    if (b) { var n = +b.dataset.bw; bsel = bsel && bsel.k === 'w' && bsel.v === n ? null : { k: 'w', v: n }; if (bsel) { sel = { k: 'w', id: n }; show(); toWeek(n); } }
    else if (g) { var p = g.dataset.p; bsel = bsel && bsel.k === 'p' && bsel.v === p ? null : { k: 'p', v: p }; }
    else return;
    paintBoard();
  });
  document.addEventListener('click', function (ev) {
    var c = ev.target.closest('.rm-panel [data-part]');
    if (!c) return;
    bsel = { k: 'p', v: c.dataset.part }; paintBoard();
    board.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  });

  var first = D.cur;
  if (!first) { for (var k in D.weeks) { if (D.weeks[k].p < 1) { first = +k; break; } } }
  sel = { k: 'w', id: first || 1 };
  show();
  paintBoard();
  toWeek(sel.id);
})();
