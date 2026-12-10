// 필터 칩, 보기 전환, 검색. 데이터는 HTML의 data-* 속성에 있다.
(function () {
  function group(root, name) { return root.querySelectorAll('[data-group="' + name + '"]'); }
  function press(btns, el) { btns.forEach(function (b) { b.setAttribute('aria-pressed', b === el ? 'true' : 'false'); }); }

  // 프로젝트 갤러리
  var gal = document.querySelector('[data-gallery]');
  if (gal) {
    var st = '*', ar = '*';
    var items = gal.querySelectorAll('[data-item]');
    var empty = gal.querySelector('.empty');
    function apply() {
      var shown = 0;
      items.forEach(function (it) {
        var ok = (st === '*' || it.dataset.status === st) && (ar === '*' || it.dataset.area === ar);
        it.hidden = !ok; if (ok && it.closest('.tiles')) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    }
    group(gal, 'status').forEach(function (b) { b.addEventListener('click', function () { st = b.dataset.v; press(group(gal, 'status'), b); apply(); }); });
    group(gal, 'area').forEach(function (b) { b.addEventListener('click', function () { ar = b.dataset.v; press(group(gal, 'area'), b); apply(); }); });
    group(gal, 'view').forEach(function (b) {
      b.addEventListener('click', function () {
        press(group(gal, 'view'), b);
        var v = b.dataset.v, tiles = gal.querySelector('.tiles'), list = gal.querySelector('.list');
        tiles.hidden = v === 'list'; list.hidden = v !== 'list';
        if (v !== 'list') tiles.style.setProperty('--tile', { g2: '520px', g3: '340px', g4: '260px' }[v]);
      });
    });
  }

  // 노트 피드
  var feed = document.querySelector('[data-feed]');
  if (feed) {
    var kind = '*', q = '';
    var entries = feed.querySelectorAll('[data-item]');
    var weeks = feed.querySelectorAll('.wk');
    var none = feed.querySelector('.empty');
    var input = feed.querySelector('.q');
    function run() {
      entries.forEach(function (e) {
        e.hidden = !((kind === '*' || e.dataset.kind === kind) && (!q || e.dataset.text.indexOf(q) >= 0));
      });
      var any = 0;
      weeks.forEach(function (w) { var v = w.querySelectorAll('[data-item]:not([hidden])').length; w.hidden = !v; any += v; });
      if (none) none.hidden = any > 0;
    }
    group(feed, 'kind').forEach(function (b) { b.addEventListener('click', function () { kind = b.dataset.v; press(group(feed, 'kind'), b); run(); }); });
    if (input) input.addEventListener('input', function () { q = input.value.trim().toLowerCase(); run(); });
  }

  // Growth: Focus 영역 선택
  var gr = document.querySelector('[data-growth]');
  if (gr) {
    var cur = '';
    var rows = gr.querySelectorAll('[data-area]');
    group(gr, 'focus').forEach(function (b) {
      b.addEventListener('click', function () {
        cur = cur === b.dataset.v ? '' : b.dataset.v;
        group(gr, 'focus').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.v === cur ? 'true' : 'false'); });
        rows.forEach(function (r) { r.hidden = !!cur && r.dataset.area !== cur; });
      });
    });
  }
})();
