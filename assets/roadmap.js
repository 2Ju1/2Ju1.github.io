// 로드맵 페이지: 탭(구조 보드·노선도·주차·최신 흐름), 보드·노선도·패널 연동. 데이터는 #rm-data.
(function () {
  var src = document.getElementById('rm-data');
  if (!src) return;
  var D = JSON.parse(src.textContent);
  var root = document.documentElement;
  root.classList.add('rm-js');
  var grid = document.querySelector('.rm-grid'), panel = document.getElementById('rm-panel');
  var scroller = document.querySelector('.rm-scroll'), board = document.querySelector('.rb');
  var detail = document.getElementById('rb-detail'), rd = document.getElementById('rb-rd');
  var sel = { k: 'w', id: 1 }, part = null, hov = 0;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pct(p) { return Math.round((p || 0) * 100) + '%'; }
  function bar(p) { return '<span class="rm-bar"><u><em style="width:' + pct(p) + ';background:var(--plum)"></em></u><b>' + pct(p) + '</b></span>'; }
  function wk(n) { return D.weeks[n] || D.weeks[String(n)]; }
  function month(i) { return D.months[i - 1]; }
  function link(x) { return x.href ? '<a href="' + esc(x.href) + '">' + esc(x.label) + '</a>' : esc(x.label); }
  function weekRows(ns) { return ns.map(function (n) { var w = wk(n); return w ? '<button class="rm-wr" data-w="' + n + '"><b>' + n + '주</b><span>' + esc(w.title) + '</span>' + bar(w.p) + '</button>' : ''; }).join(''); }
  function threadsOf(n) { return D.threads.filter(function (t) { return t.weeks.indexOf(n) >= 0; }); }
  function weeksOfPart(p) { var r = []; for (var k in D.weeks) if (D.weeks[k].parts.indexOf(p) >= 0) r.push(D.weeks[k].n); return r.sort(function (a, b) { return a - b; }); }
  function tchips(ts) { return '<div class="rm-chips">' + ts.map(function (t) { return '<button data-t="' + t.i + '"><i class="dot" style="background:' + esc(t.color) + '"></i>' + esc(t.name) + '</button>'; }).join('') + '</div>'; }

  function weekPanel(n) {
    var w = wk(n), m = month(w.month) || { name: '' }, h = '';
    h += '<div class="k">' + n + '주 · ' + esc(m.name) + (D.cur === n ? ' · 이번 주' : '') + '</div><h2>' + esc(w.title) + '</h2>' + bar(w.p);
    if (w.question) h += '<p class="rm-q">' + esc(w.question) + '</p>';
    h += '<div><h4>자료집</h4>' + (w.packet ? '<a class="rm-pdf" href="' + esc(w.packet) + '">PDF 자료집 열기 ↗</a>' : '<p class="rm-soon">PDF 준비 중 · 아래 범위로 공부해요</p>');
    if (w.sources.length) h += '<ul class="rm-src">' + w.sources.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (w.ctext) h += '<p class="rm-small">' + esc(w.ctext) + '</p>';
    if (w.hours) h += '<p class="rm-small">' + esc(w.hours) + '</p>';
    h += '</div>';
    if (w.lab || w.steps.length) {
      h += '<div><h4>실습</h4>' + (w.lab ? '<p>' + esc(w.lab) + '</p>' : '');
      if (w.steps.length) h += '<ol class="rm-steps">' + w.steps.map(function (x) { var m = x.match(/^([^:]{1,6}):\s*(.*)$/); return '<li>' + (m ? '<b>' + esc(m[1]) + '</b>' + esc(m[2]) : esc(x)) + '</li>'; }).join('') + '</ol>';
      if (w.gain) h += '<div class="rm-gain"><small>얻는 능력</small>' + esc(w.gain) + '</div>';
      h += '</div>';
    }
    if (w.changed) h += '<div class="rm-chg">' + esc(w.changed) + '</div>';
    h += '<div><h4>완료 기준 · Obsidian에서 체크</h4>' + w.crit.map(function (c) { return '<div class="rm-ck' + (c[1] ? ' ok' : '') + '"><i>' + (c[1] ? '☑' : '☐') + '</i><span>' + esc(c[0]) + '</span></div>'; }).join('') + '</div>';
    h += '<div><h4>이번 주 노트 · week: ' + n + '</h4>' + w.slots.map(function (s) {
      var ok = s.pub.length || s.priv, sub = s.pub.map(link).join(', ') + (s.priv ? (s.pub.length ? ' · ' : '') + '비공개 ' + s.priv + '개' : '');
      return '<div class="rm-ck' + (ok ? ' ok' : '') + '"><i>' + (ok ? '☑' : '☐') + '</i><span>' + esc(s.label) + (sub ? '<small>' + sub + '</small>' : '') + '</span></div>';
    }).join('') + '</div>';
    var chips = w.links.filter(function (x) { return x.kind === 'concept' || x.kind === 'project'; });
    var reads = w.links.filter(function (x) { return x.kind !== 'concept' && x.kind !== 'project'; });
    if (chips.length) h += '<div><h4>개념 · 프로젝트</h4><div class="rm-chips">' + chips.map(function (x) {
      var dot = '<i class="dot" style="background:' + (D.kindcol[x.kind] || '#e4d6dc') + '"></i>';
      return x.href ? '<a href="' + esc(x.href) + '">' + dot + esc(x.label) + '</a>' : '<span>' + dot + esc(x.label) + '</span>';
    }).join('') + '</div></div>';
    if (reads.length) h += '<div><h4>읽을 것</h4>' + reads.map(function (x) { return '<div class="rm-rd"><b>' + link(x) + '</b> <span>' + esc((D.kindname[x.kind] || '') + (x.note ? ' · ' + x.note : '')) + '</span></div>'; }).join('') + '</div>';
    if (w.parts.length) h += '<div><h4>다루는 부품</h4><div class="rm-chips">' + w.parts.map(function (p) { return '<button data-part="' + esc(p) + '">' + esc(D.names[p] || p) + '</button>'; }).join('') + '</div></div>';
    var ts = threadsOf(n);
    if (ts.length) h += '<div><h4>지나가는 스레드</h4>' + tchips(ts) + '</div>';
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
  function partPanel(p) {
    var ns = weeksOfPart(p), done = ns.filter(function (n) { return wk(n).p >= 0.999; }).length;
    return '<div class="k">컴퓨터 부품</div><h2>' + esc(D.names[p] || p) + '</h2><p>' + ns.length + '개 주차에서 다뤄요 · ' + done + '개 완료</p><h4>다루는 주차</h4>' + weekRows(ns);
  }

  // 그리기
  function paintLines() {
    if (!grid) return;
    var w = sel.k === 'w' ? sel.id : 0, t = sel.k === 't' ? String(sel.id) : null, col = hov || w;
    grid.querySelectorAll('.hi').forEach(function (x) { x.classList.remove('hi'); });
    if (col) grid.querySelectorAll('[data-w="' + col + '"]').forEach(function (x) { if (!x.classList.contains('rm-st')) x.classList.add('hi'); });
    grid.querySelectorAll('.rm-st').forEach(function (x) { x.classList.toggle('sel', +x.dataset.w === w); });
    grid.querySelectorAll('[data-tr],.rm-tl').forEach(function (x) { var id = x.dataset.tr || x.dataset.t; x.classList.toggle('dimr', t !== null && id !== t); });
  }
  function paintBoard() {
    if (!board) return;
    var ws = part ? null : (sel.k === 'w' ? wk(sel.id).parts : null);
    board.querySelectorAll('.rb-c').forEach(function (g) {
      var p = g.dataset.p;
      g.classList.toggle('dim', !!ws && ws.indexOf(p) < 0);
      g.classList.toggle('pick', (!!ws && ws.indexOf(p) >= 0) || part === p);
    });
    board.querySelectorAll('.rb-w').forEach(function (b) {
      var n = +b.dataset.bw;
      b.classList.toggle('sel', part ? weeksOfPart(part).indexOf(n) >= 0 : sel.k === 'w' && sel.id === n);
    });
    if (part) { rd.textContent = (D.names[part] || part) + ' ← ' + weeksOfPart(part).map(function (n) { return n + '주 ' + wk(n).short + (wk(n).p >= 0.999 ? ' ✓' : ''); }).join(', '); detail.innerHTML = partPanel(part); }
    else if (sel.k === 'w') { var w = wk(sel.id); rd.textContent = w.n + '주 ' + w.short + ' → ' + w.parts.map(function (p) { return D.names[p] || p; }).join(', ') + ' · ' + pct(w.p); detail.innerHTML = weekPanel(sel.id); }
  }
  function render() {
    if (panel) panel.innerHTML = sel.k === 'w' ? weekPanel(sel.id) : sel.k === 'm' ? monthPanel(sel.id) : threadPanel(sel.id);
    paintLines(); paintBoard();
    var m = sel.k === 'm' ? sel.id : (sel.k === 'w' ? wk(sel.id).month : 0);
    document.querySelectorAll('.rm-m').forEach(function (x) { x.classList.toggle('on', +x.dataset.m === m); });
    document.querySelectorAll('.rm-wc').forEach(function (x) { x.classList.toggle('on', sel.k === 'w' && +x.dataset.w === sel.id); });
  }
  function toWeek(n) {
    var el = grid && grid.querySelector('.rm-wh[data-w="' + n + '"]');
    if (el && scroller) scroller.scrollLeft = Math.max(0, el.offsetLeft - 150 - (scroller.clientWidth - 150) / 2);
  }

  // 탭
  var views = document.querySelectorAll('.rm-view'), tabs = document.querySelectorAll('.rm-tabs a');
  function tab(k) {
    var ok = false;
    views.forEach(function (v) { var on = v.dataset.view === k; v.classList.toggle('on', on); ok = ok || on; });
    if (!ok) return tab('board');
    tabs.forEach(function (a) { var on = a.dataset.tab === k; a.classList.toggle('on', on); a.setAttribute('aria-selected', on); });
    if (k === 'lines' && sel.k === 'w') toWeek(sel.id);
  }
  function go(k) { if (location.hash !== '#' + k) history.replaceState(null, '', '#' + k); tab(k); }
  window.addEventListener('hashchange', function () { tab(location.hash.slice(1)); });

  // 클릭
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var pb = t.closest('[data-part]');
    if (pb && !pb.closest('.rb-svg')) { part = pb.dataset.part; render(); go('board'); return; }
    var g = t.closest('.rb-svg [data-p]');
    if (g) { part = part === g.dataset.p ? null : g.dataset.p; render(); return; }
    var bw = t.closest('[data-bw]');
    if (bw) { part = null; sel = { k: 'w', id: +bw.dataset.bw }; render(); return; }
    var el = t.closest('[data-w],[data-t],.rm-m');
    if (!el || el.classList.contains('rm-cell') || !el.closest('.rm-grid,.rm-panel,.rm-board,.rm-months,.rm-meta')) return;
    part = null;
    if (el.dataset.w) sel = { k: 'w', id: +el.dataset.w };
    else if (el.dataset.t !== undefined) sel = { k: 't', id: +el.dataset.t };
    else if (el.dataset.m) sel = { k: 'm', id: +el.dataset.m };
    render();
    if (sel.k !== 'w') go('lines');
    else if (el.closest('.rm-board')) go('board');
    if (sel.k === 'w') toWeek(sel.id); else if (sel.k === 'm' && month(sel.id).weeks.length) toWeek(month(sel.id).weeks[0]);
  });
  if (grid) {
    grid.addEventListener('pointerover', function (ev) { var c = ev.target.closest('[data-w]'); var k = c ? +c.dataset.w : 0; if (k !== hov) { hov = k; paintLines(); } });
    grid.addEventListener('pointerleave', function () { hov = 0; paintLines(); });
  }

  var first = D.cur;
  if (!first) { for (var k in D.weeks) { if (D.weeks[k].p < 1) { first = +k; break; } } }
  sel = { k: 'w', id: first || 1 };
  render();
  tab(location.hash.slice(1) || 'board');
})();
