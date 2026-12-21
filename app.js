/* ─────────────────────────────────────────────
   홈페이지 동작 (뼈대)
   - data/*.json 으로 목록을 만들고, posts/<카테고리>/<id>.html 을 창 안에 띄워요
   - 잠긴 글(관리 도구에서 비밀번호로 잠근 글)은 비밀번호를 넣어야 열려요
   - 관리 토큰이 있는 브라우저에서만 글쓰기·글 수정·사진·배너·설정 버튼이 보여요
   디자인은 style.css 에서 바꾸고, 내용은 config.js 와 data/ 에서 바꿔요.
   ───────────────────────────────────────────── */
(function () {
  var C = window.SITE_CONFIG || {};
  var L = C.labels || {};
  var CATS = ['characters', 'prompt', 'diary', 'cat1', 'cat2', 'gallery', 'banners', 'timeline'];
  var POST_CATS = { characters: 1, prompt: 1, diary: 1, cat1: 1, cat2: 1, gallery: 1 };
  var D = {};
  var $ = function (id) { return document.getElementById(id); };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function label(it) { return it.label || it.name || it.thumbLabel || it.id; }
  function title(k) { return L[k] || (k === 'search' ? 'Search' : k); }
  function tagsOf(it) { return Array.isArray(it.tags) ? it.tags : []; }
  // 제목·이름·한 줄 소개·태그 안에서 찾아요 (글 본문은 찾지 않아요)
  function hit(it, q, tag) {
    if (tag && tagsOf(it).indexOf(tag) < 0) return false;
    if (!q) return true;
    var t = [label(it), it.name, it.blurb, tagsOf(it).join(' ')].join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).every(function (w) { return !w || t.indexOf(w) >= 0; });
  }

  document.title = C.title || document.title;
  $('brand').textContent = C.title || 'HOMEPAGE';

  // ── 데이터 불러오기 ──
  var READY = Promise.all(CATS.map(function (k) {
    return fetch('data/' + k + '.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .catch(function () { return []; })
      .then(function (v) { D[k] = Array.isArray(v) ? v : []; });
  }));

  // 한글 파일명이 Mac에서 NFD로 저장된 경우 한 번 더 찾아봐요
  function fetchPost(cat, id) {
    var p = 'posts/' + cat + '/' + encodeURIComponent(id) + '.html';
    return fetch(p, { cache: 'no-cache' }).then(function (r) {
      if (r.ok) return r.text();
      var n = p.normalize('NFD');
      return n !== p ? fetch(n, { cache: 'no-cache' }).then(function (r2) { if (r2.ok) return r2.text(); throw 0; }) : Promise.reject();
    });
  }
  document.addEventListener('error', function (e) {
    var t = e.target; if (!t || t.tagName !== 'IMG' || t.dataset.nfd) return;
    var s = t.getAttribute('src') || '', n = s.normalize('NFD'); t.dataset.nfd = 1; if (n !== s) t.src = n;
  }, true);

  // ── 잠긴 글 풀기 (tools/encrypt.html, 글쓰기 도구의 잠금과 같은 방식: PBKDF2 + AES-GCM) ──
  function lockedOf(html) { var m = html && html.match(/<div class="locked-post" data-salt="([^"]+)" data-iv="([^"]+)" data-cipher="([^"]+)">/); return m ? { salt: m[1], iv: m[2], cipher: m[3] } : null; }
  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function decrypt(l, pw) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey'])
      .then(function (k) { return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(l.salt), iterations: 100000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']); })
      .then(function (key) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(l.iv) }, key, b64(l.cipher)); })
      .then(function (buf) { return new TextDecoder().decode(buf); });
  }

  // ── 내용 창 ──
  var sheet = $('sheet'), win = $('win'), body = $('body'), homeEl = $('home'), cur = null;
  // 화면 방식: 'popup'이면 가운데 창으로, 'page'(웹형)면 첫 화면 자리에 바로 열려요
  var PAGE = C.view === 'page';
  var HOME = C.pageHome && C.pageHome !== 'home' ? C.pageHome : '';
  if (PAGE) { document.body.classList.add('mode-page'); homeEl.parentNode.insertBefore(sheet, homeEl.nextSibling); }
  else document.body.classList.add('mode-popup');
  function setHead(t) { $('wttl').textContent = t || ''; }
  function render(html) { body.innerHTML = html; body.scrollTop = 0; runScripts(body); }
  // 글이나 위젯 안의 <script>도 돌아가게 해요 (관리자가 올린 글·config의 위젯만 들어와요)
  function runScripts(root) {
    root.querySelectorAll('script').forEach(function (old) {
      var s = document.createElement('script');
      [].forEach.call(old.attributes, function (a) { s.setAttribute(a.name, a.value); });
      s.textContent = old.textContent; old.replaceWith(s);
    });
  }
  function show() {
    sheet.classList.add('open'); sideOpen(false);
    if (PAGE) { homeEl.hidden = true; scrollTo(0, 0); } else $('close').focus();
  }
  function goHome() {
    sheet.classList.remove('open'); cur = null; markMenu('');
    if (PAGE) homeEl.hidden = false;
    body.querySelectorAll('audio, video').forEach(function (m) { try { m.pause(); } catch (e) {} });
  }
  function close() {
    if (PAGE && HOME) return open(HOME); // 첫 화면을 다른 메뉴로 정했으면 그 메뉴로
    goHome(); nav('/');
  }
  $('close').onclick = close;
  // 사이트 이름을 누르면 첫 화면으로 (페이지를 새로 불러오지 않고)
  $('brand').onclick = function (e) { e.preventDefault(); if (PAGE && HOME) open(HOME); else { goHome(); nav('/'); } };
  sheet.addEventListener('click', function (e) { if (e.target === sheet && !PAGE) close(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !PAGE && sheet.classList.contains('open')) close(); });

  // ── 주소 (예: /diary/글제목) ──
  // ROOT: 사이트가 놓인 위치 ('/' 또는 '/저장소/'). path는 '/diary/글제목'처럼 ROOT 기준이에요.
  var ROOT = window.SITE_ROOT || '/';
  function nav(path) { var full = ROOT + path.replace(/^\//, ''); if (location.pathname !== full) history.pushState(null, '', full); }
  function route() {
    var here = location.pathname.indexOf(ROOT) === 0 ? location.pathname.slice(ROOT.length) : location.pathname;
    var parts = here.replace(/^\/+|\/+$/g, '').split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    if (!parts[0]) {
      if (PAGE && HOME) return open(HOME, { noNav: true });
      return goHome();
    }
    if (parts[0] === 'admin') return openAdmin(['post', 'edit', 'upload', 'banner', 'settings'].indexOf(parts[1]) >= 0 ? parts[1] : 'post', true);
    if (parts[1] && POST_CATS[parts[0]]) return openPost(parts[0], parts[1], true);
    open(parts[0], { noNav: true });
  }
  addEventListener('popstate', route);

  // ── 왼쪽 사이드바: 프로필 · 카테고리 · 링크 · 추가 링크 ──
  // GitHub Pages에는 방명록 서버가 없어서 방명록 메뉴를 빼요
  var GH_PAGES = C.host === 'github';
  function shown(k) { return !(GH_PAGES && k === 'guest'); }
  var SB = C.sidebar || {};
  // 아이콘: 글자·이모지면 그대로, img/ 경로나 주소면 그림으로 넣어요
  function icon(v) {
    if (!v) return '';
    return '<i class="ic">' + (/^(img\/|https?:|\.\/|\/)/.test(v) ? '<img src="' + esc(v) + '" alt="">' : esc(v)) + '</i>';
  }
  function buildMenu() {
    var ix = $('index');
    $('menuTitle').textContent = SB.menuTitle || 'CATEGORY';
    (C.menu || []).map(function (m) { return m.sub ? Object.assign({}, m, { sub: m.sub.filter(shown) }) : m; })
      .filter(function (m) { return m.sub ? m.sub.length : shown(m.key); })
      .forEach(function (m) {
        var li = document.createElement('li'), b = document.createElement('button');
        b.innerHTML = icon(m.icon) + '<span>' + esc(m.title || title(m.key)) + '</span>';
        li.appendChild(b);
        if (m.sub) {
          // 묶음: 누르면 아래로 펼쳐져요 (› 화살표가 돌아가요)
          li.className = 'grp'; b.className = 'drop'; b.setAttribute('aria-expanded', 'false');
          b.insertAdjacentHTML('beforeend', '<em class="arr" aria-hidden="true">›</em>');
          var sub = document.createElement('ul'); sub.className = 'ssub';
          sub.innerHTML = m.sub.map(function (k) { return '<li><button data-k="' + esc(k) + '">' + esc(title(k)) + '</button></li>'; }).join('');
          sub.querySelectorAll('button').forEach(function (sb) { sb.onclick = function () { open(sb.dataset.k); }; });
          b.onclick = function () { var on = !li.classList.contains('open'); li.classList.toggle('open', on); b.setAttribute('aria-expanded', on); };
          li.appendChild(sub);
        } else { b.dataset.k = m.key; b.onclick = function () { open(m.key); }; }
        ix.appendChild(li);
      });
    // 링크 · 추가 링크 (밖으로 나가는 주소)
    function linkList(box, list, out) {
      box.innerHTML = list.map(function (l) { return '<li><a href="' + esc(l[1]) + '" target="_blank" rel="noopener">' + icon(l[2]) + '<span>' + esc(l[0]) + '</span>' + (out ? '<em class="arr" aria-hidden="true">↗</em>' : '') + '</a></li>'; }).join('');
    }
    var LK = (C.links || []).filter(function (l) { return l && l[0] && l[1]; }), EX = (SB.extra || []).filter(function (l) { return l && l[0] && l[1]; });
    $('linksBox').hidden = !LK.length; $('linksTitle').textContent = SB.linksTitle || 'LINKS'; linkList($('links'), LK, false);
    $('extraBox').hidden = !EX.length; $('extraTitle').textContent = SB.extraTitle || 'MORE'; linkList($('extra'), EX, true);
  }
  // 작은 화면: ☰ 버튼으로 사이드바를 열고 닫아요
  function sideOpen(on) { document.body.classList.toggle('side-open', !!on); }
  $('sideBtn').onclick = function () { sideOpen(!document.body.classList.contains('side-open')); };
  $('sideDim').onclick = function () { sideOpen(false); };

  // 지금 보고 있는 메뉴를 표시해요 (묶음 안에 있으면 묶음도)
  function markMenu(k) {
    document.querySelectorAll('#index [data-k]').forEach(function (b) { b.classList.toggle('on', b.dataset.k === k); });
    document.querySelectorAll('#index li.grp').forEach(function (li) {
      var has = !!li.querySelector('[data-k="' + k + '"]');
      li.firstChild.classList.toggle('on', has);
      if (has) { li.classList.add('open'); li.firstChild.setAttribute('aria-expanded', 'true'); }
    });
  }

  // ── 창 열기 ──
  function open(k, o) {
    o = o || {};
    if (cur === 'search' && k !== 'search') searchDraw = null;
    cur = k;
    if (!o.noNav) nav('/' + k);
    win.className = 'win w-' + k;
    markMenu(k);
    setHead(title(k));
    if (k === 'profile') profileView();
    else if (k === 'timeline') timelineView();
    else if (k === 'banner') bannerView();
    else if (k === 'guest') guestView();
    else if (k === 'widget') widgetView(0);
    else if (k === 'gallery') galleryView(0, C.galleryGroups && C.galleryGroups[0] ? C.galleryGroups[0][0] : 'A');
    else if (k === 'characters') charactersView();
    else if (k === 'search') searchView(o.q);
    else if (POST_CATS[k]) listView(k, 0);
    else { setHead(''); render('<p class="empty">없는 페이지예요.</p>'); }
    if (!sheet.classList.contains('open')) show();
  }

  var LOCK = '<span class="lock" aria-label="잠김">🔒</span>';

  // 더 보기: 다음 묶음을 아래에 이어 붙여요 (쪽 번호 대신)
  function pager(pg, pages, attr, shown, total) {
    if (pg >= pages - 1) return '';
    return '<div class="pager"><button class="morebtn" ' + attr + '="' + (pg + 1) + '">더 보기<small>' + shown + ' / ' + total + '</small></button></div>';
  }


  // 글 목록 (diary / cat1 / cat2 / prompt): 검색칸, 태그, 고정 글(📌)이 있어요
  function listView(k, pg, q, tag) {
    var src = D[k] || [], num = {}, per = C.perPage || 12;
    src.forEach(function (it, i) { num[it.id] = src.length - i; });
    var tagCount = {};
    src.forEach(function (it) { tagsOf(it).forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; }); });
    var tags = Object.keys(tagCount).sort(function (a, b) { return tagCount[b] - tagCount[a] || a.localeCompare(b); });
    q = q || ''; tag = tag || '';
    render(src.length ? '<div class="lbar"><input type="search" class="lq" placeholder="이 카테고리에서 찾기" value="' + esc(q) + '">' +
      (tags.length ? '<nav class="tags">' + tags.map(function (t) { return '<button data-tag="' + esc(t) + '"' + (t === tag ? ' class="on"' : '') + '>#' + esc(t) + '</button>'; }).join('') + '</nav>' : '') +
      '</div><div class="lres"></div>' : '<p class="empty">아직 글이 없어요.</p>');
    if (!src.length) return;
    var box = body.querySelector('.lres'), qi = body.querySelector('.lq');
    function draw(p) {
      var found = src.filter(function (it) { return hit(it, q, tag); });
      var all = found.filter(function (it) { return it.pinned; }).concat(found.filter(function (it) { return !it.pinned; }));
      var pages = Math.max(1, Math.ceil(all.length / per));
      p = Math.max(0, Math.min(p, pages - 1));
      var items = all.slice(0, p * per + per);
      box.innerHTML = items.length
        ? '<ol class="rows">' + items.map(function (it) { return '<li' + (it.pinned ? ' class="pinned"' : '') + '><button data-id="' + esc(it.id) + '">' + (it.pinned ? '<em class="pin">📌 고정</em>' : '') + '<span>' + esc(label(it)) + '</span>' + (tagsOf(it).length ? '<small class="rtags">' + tagsOf(it).map(function (t) { return '#' + esc(t); }).join(' ') + '</small>' : '') + (it.locked ? LOCK : '') + '</button></li>'; }).join('') + '</ol>' + pager(p, pages, 'data-pg', items.length, all.length)
        : '<p class="empty">찾는 글이 없어요.</p>';
      box.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { openPost(k, b.dataset.id); }; });
      box.querySelectorAll('[data-pg]').forEach(function (b) { b.onclick = function () { draw(+b.dataset.pg); }; });
    }
    qi.oninput = function () { q = qi.value.trim(); draw(0); };
    body.querySelectorAll('[data-tag]').forEach(function (b) { b.onclick = function () {
      tag = tag === b.dataset.tag ? '' : b.dataset.tag;
      body.querySelectorAll('[data-tag]').forEach(function (x) { x.classList.toggle('on', x.dataset.tag === tag); });
      draw(0);
    }; });
    draw(pg || 0);
  }

  // 전체 검색: 글·갤러리·캐릭터의 제목과 태그에서 찾아요
  // 전체 검색: 위쪽 검색창에 쓰면 글·갤러리·캐릭터의 제목과 태그에서 찾아요
  var searchDraw = null;
  function searchView(q) {
    var CATS_S = ['diary', 'cat1', 'cat2', 'prompt', 'gallery', 'characters'], qi = $('q');
    if (q != null && qi.value !== q) qi.value = q;
    render('<div class="lres"></div>');
    var box = body.querySelector('.lres');
    searchDraw = function () {
      var w = qi.value.trim();
      setHead(w ? '“' + w + '” 찾기' : title('search'));
      if (!w) { box.innerHTML = '<p class="empty">위쪽 검색창에 찾을 말을 써주세요. 제목과 태그에서 찾아요.</p>'; return; }
      var out = CATS_S.map(function (c) {
        var f = (D[c] || []).filter(function (it) { return hit(it, w, ''); });
        return f.length ? '<section class="sres"><h4>' + esc(title(c)) + '</h4><ol class="rows">' + f.slice(0, 50).map(function (it) {
          return '<li><button data-c="' + c + '" data-id="' + esc(it.id) + '"><span>' + esc(label(it)) + '</span>' + (tagsOf(it).length ? '<small class="rtags">' + tagsOf(it).map(function (t) { return '#' + esc(t); }).join(' ') + '</small>' : '') + (it.locked ? LOCK : '') + '</button></li>';
        }).join('') + '</ol></section>' : '';
      }).join('');
      box.innerHTML = out || '<p class="empty">찾는 글이 없어요.</p>';
      box.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { openPost(b.dataset.c, b.dataset.id); }; });
    };
    searchDraw();
  }

  // 캐릭터: 사진 위주 카드 (사진 · 이름 · 한 줄 소개)
  function charactersView() {
    var all = D.characters || [];
    render(all.length
      ? '<div class="chars">' + all.map(function (c) {
        return '<button class="ch" data-id="' + esc(c.id) + '">' + (c.thumb ? '<img src="' + esc(c.thumb) + '" alt="" loading="lazy">' : '<span class="noimg"></span>') +
          '<span class="chtx"><b>' + esc(c.name || c.id) + '</b>' + (c.blurb ? '<span>' + esc(c.blurb) + '</span>' : '') + '</span></button>';
      }).join('') + '</div>'
      : '<p class="empty">아직 캐릭터가 없어요.</p>');
    body.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { openPost('characters', b.dataset.id); }; });
  }

  // 갤러리 (config의 galleryGroups로 탭이 나뉘어요)
  function galleryView(pg, g) {
    var G = C.galleryGroups || [['A', 'ALL']];
    var all = (D.gallery || []).filter(function (x) { return G.length < 2 || (x.group || G[0][0]) === g; });
    var per = (C.perPage || 12) * 2, pages = Math.max(1, Math.ceil(all.length / per));
    pg = Math.max(0, Math.min(pg, pages - 1));
    var items = all.slice(0, pg * per + per);
    var tabs = G.length > 1 ? '<nav class="tabs gtabs">' + G.map(function (t) { return '<button data-g="' + esc(t[0]) + '"' + (t[0] === g ? ' class="on"' : '') + '>' + esc(t[1]) + '</button>'; }).join('') + '</nav>' : '';
    var GS = C.gallery || {}, list = GS.style === 'list';
    function thumb(it) { return it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy"' + (it.blur ? ' class="blur"' : '') + '>' : '<span class="noimg"></span>'; }
    var html = list
      // 목록형: 작은 썸네일 + 제목 한 줄씩
      ? '<ol class="rows glist">' + items.map(function (it) { return '<li><button data-id="' + esc(it.id) + '"><span class="gthumb">' + thumb(it) + '</span><span>' + esc(label(it)) + '</span>' + (it.locked ? LOCK : '') + '</button></li>'; }).join('') + '</ol>'
      // 사진형: 썸네일 바둑판 (비율·칸 수는 config.js의 gallery에서)
      : '<div class="grid ggrid" style="--ratio:' + esc(GS.ratio || '1/1') + ';--cols:' + (+GS.columns || 4) + '">' + items.map(function (it) { return '<button class="gitem" data-id="' + esc(it.id) + '" title="' + esc(label(it)) + '">' + (it.locked ? LOCK : '') + '<span class="gimg">' + thumb(it) + '</span><span class="gcap">' + esc(label(it)) + '</span></button>'; }).join('') + '</div>';
    render(tabs + (items.length ? html + pager(pg, pages, 'data-pg', items.length, all.length) : '<p class="empty">아직 사진이 없어요.</p>'));
    body.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { galleryView(0, b.dataset.g); }; });
    body.querySelectorAll('[data-pg]').forEach(function (b) { b.onclick = function () { galleryView(+b.dataset.pg, g); }; });
    body.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { openPost('gallery', b.dataset.id); }; });
  }

  // 글 하나 열기: 제목, 본문, 태그, 아래에 같은 카테고리의 다른 글
  function openPost(cat, id, fromRoute) {
    if (!fromRoute) nav('/' + cat + '/' + encodeURIComponent(id));
    cur = cat; searchDraw = null;
    var list = D[cat] || [], i = -1;
    list.forEach(function (x, j) { if (x.id === id) i = j; });
    var it = list[i] || { id: id };
    win.className = 'win w-post w-' + cat;
    markMenu(cat);
    setHead('');
    var head = '<h2 class="ptitle">' + esc(it.name || label(it)) + '</h2>';
    // 다른 글: 이 글 앞뒤로 최대 4개
    var near = list.filter(function (x, j) { return j !== i && Math.abs(j - i) <= 2; }).slice(0, 4);
    var foot = (cat !== 'characters' && near.length ? '<section class="others"><h4>' + esc(title(cat)) + '의 다른 글</h4><ul>' +
      near.map(function (x) { return '<li><button data-go="' + esc(x.id) + '">' + esc(label(x)) + (x.locked ? ' ' + LOCK : '') + '</button></li>'; }).join('') + '</ul></section>' : '') +
      (C.footer ? '<p class="pnote">' + esc(C.footer) + '</p>' : '');
    function wire() {
      var b = body.querySelector('[data-back]'); if (b) b.onclick = function () { open(cat); };
      body.querySelectorAll('[data-go]').forEach(function (x) { x.onclick = function () { openPost(cat, x.dataset.go); }; });
    }
    var ptags = tagsOf(it).length ? '<nav class="tags ptags">' + tagsOf(it).map(function (t) { return '<button data-tag="' + esc(t) + '">#' + esc(t) + '</button>'; }).join('') + '</nav>' : '';
    function showHtml(html) {
      // 프롬프트 글: 본문을 통째로 복사하는 버튼
      var cpy = cat === 'prompt' ? '<div class="pcopy"><button type="button" class="pcopybtn">프롬프트 복사</button></div>' : '';
      render(head + cpy + '<article class="post">' + html + '</article>' + ptags + foot); wire();
      var cb = body.querySelector('.pcopybtn');
      if (cb) cb.onclick = function () {
        var txt = body.querySelector('.post').innerText.trim();
        var done = function () { cb.textContent = '복사했어요'; cb.classList.add('on'); setTimeout(function () { cb.textContent = '프롬프트 복사'; cb.classList.remove('on'); }, 1500); };
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(done, function () {
          var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); done();
        });
      };
      body.querySelectorAll('.ptags [data-tag]').forEach(function (b) { b.onclick = function () { if (cat === 'diary' || cat === 'cat1' || cat === 'cat2' || cat === 'prompt') { nav('/' + cat); cur = cat; setHead(title(cat)); win.className = 'win w-' + cat; listView(cat, 0, '', b.dataset.tag); } else open('search', { q: b.dataset.tag }); }; });
      zoomable(body.querySelector('.post'));
    }
    render(head + '<p class="empty">불러오는 중…</p>'); wire();
    if (!sheet.classList.contains('open')) show();
    fetchPost(cat, id).then(function (html) {
      var lk = lockedOf(html);
      if (!lk) return showHtml(html);
      render(head + '<form class="lockbox"><span class="lkic" aria-hidden="true">🔒</span><p>비밀번호를 넣으면 볼 수 있어요</p><div class="lkrow"><input type="password" placeholder="비밀번호" autocomplete="off"><button>열기</button></div><p class="err" hidden>비밀번호가 달라요.</p></form>'); wire();
      var f = body.querySelector('.lockbox');
      f.querySelector('input').focus();
      f.onsubmit = function (e) {
        e.preventDefault();
        decrypt(lk, f.querySelector('input').value).then(showHtml, function () { f.querySelector('.err').hidden = false; });
      };
    }, function () { showHtml('<p class="empty">글을 찾지 못했어요.</p>'); });
  }

  // 소개: 사진 옆에 이름·아이디, 아래에 소개 글, 공지, 링크 목록
  function profileView() {
    var P = C.profile || {};
    var links = (C.links || []).filter(function (l) { return l && l[0] && l[1]; });
    render('<div class="about">' +
      '<div class="ahead">' + (P.image ? '<img class="aimg" src="' + esc(P.image) + '" alt="">' : '') +
      '<div><b>' + (P.name || C.title || '') + '</b>' + (P.handle ? '<small>' + esc(P.handle) + '</small>' : '') + '</div></div>' +
      ((P.lines || []).length ? '<div class="atext">' + P.lines.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div>' : '') +
      ((P.notice || []).length ? '<div class="anote"><span>공지</span><div>' + P.notice.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div></div>' : '') +
      (links.length ? '<ul class="alinks">' + links.map(function (l) { return '<li><a href="' + esc(l[1]) + '" target="_blank" rel="noopener">' + icon(l[2]) + '<span>' + esc(l[0]) + '</span><small>' + esc(String(l[1]).replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</small></a></li>'; }).join('') + '</ul>' : '') +
      '</div>');
  }

  // 연표: 왼쪽 날짜, 오른쪽 제목과 내용 (data/timeline.json: { date, title, text })
  function timelineView() {
    var all = (D.timeline || []).filter(function (x) { return x && (x.title || x.text || x.date); });
    render(all.length
      ? '<dl class="chrono">' + all.map(function (x) { return '<div><dt>' + esc(x.date) + '</dt><dd><b>' + esc(x.title) + '</b>' + (x.text ? '<p>' + esc(x.text) + '</p>' : '') + '</dd></div>'; }).join('') + '</dl>'
      : '<p class="empty">아직 기록이 없어요.</p>');
  }

  // 배너 (data/banners.json: { img, name, link, mine }): 친구 배너는 한 줄씩, 내 배너는 아래에 가져갈 코드와 함께
  function bannerView() {
    var all = D.banners || [], mine = all.filter(function (b) { return b.mine; })[0], fr = all.filter(function (b) { return !b.mine; });
    function host(u) { try { return new URL(u, location.href).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
    function row(b) {
      var inner = '<span class="bimg">' + (b.img ? '<img src="' + esc(b.img) + '" alt="" loading="lazy">' : '<span class="noimg"></span>') + '</span>' +
        '<span class="btx"><b>' + esc(b.name || '이름 없음') + '</b>' + (b.link ? '<small>' + esc(host(b.link)) + '</small>' : '') + '</span>';
      return '<li>' + (b.link ? '<a href="' + esc(b.link) + '" target="_blank" rel="noopener">' + inner + '</a>' : '<div>' + inner + '</div>') + '</li>';
    }
    var code = '';
    if (mine && mine.img) {
      var abs = new URL(mine.img, location.href).href, site = location.origin + ROOT;
      code = '<a href="' + site + '"><img src="' + abs + '" alt="' + (mine.name || document.title) + '"></a>';
    }
    var BS = C.banner || {}, bc = Math.min(4, Math.max(1, +BS.columns || 1)), br = BS.ratio === '3/1' ? '3/1' : '4/1';
    render('<div class="bnr" style="--bratio:' + br + ';--bcols:' + bc + '">' +
      (fr.length ? '<ul class="blist' + (bc > 1 ? ' bgrid' : '') + '">' + fr.map(row).join('') + '</ul>' : '<p class="empty">아직 걸린 배너가 없어요.</p>') +
      (mine ? '<section class="bmine"><h4>내 배너 가져가기</h4><div class="bmrow">' + (mine.img ? '<img src="' + esc(mine.img) + '" alt="">' : '') +
        (code ? '<div class="bcode"><input readonly value="' + esc(code) + '"><button type="button" class="bcopy">코드 복사</button></div>' : '') + '</div></section>' : '') + '</div>');
    var cp = body.querySelector('.bcopy');
    if (cp) cp.onclick = function () {
      var inp = body.querySelector('.bcode input'); inp.select();
      (navigator.clipboard ? navigator.clipboard.writeText(inp.value) : Promise.reject()).catch(function () { document.execCommand('copy'); })
        .then(function () { cp.textContent = '복사했어요'; setTimeout(function () { cp.textContent = '코드 복사'; }, 1500); });
    };
  }

  // 방명록: 티스토리처럼 사이트 안에서 쓰고 읽어요 (api/guestbook.js 가 저장해요)
  function fmtDate(iso) { var d = new Date(iso), p = function (v) { return String(v).padStart(2, '0'); }; return isNaN(d) ? '' : d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function gbApi(method, data) {
    var h = { Accept: 'application/json' }, t = tok(); if (t) h['x-admin-token'] = t;
    if (data) h['Content-Type'] = 'application/json';
    return fetch('api/guestbook', { method: method, headers: h, body: data ? JSON.stringify(data) : undefined, cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw j; return j; }); });
  }
  function guestView(pg) {
    pg = pg || 0;
    if (GH_PAGES) { render('<p class="empty">이 사이트에서는 방명록을 쓰지 않아요.</p>'); return; }
    var GB = C.guestbook || {};
    var form = '<form class="gb-form">' + (GB.hint ? '<p class="hint">' + esc(GB.hint) + '</p>' : '') +
      '<div class="gb-row"><input name="name" maxlength="20" placeholder="이름" required><input name="password" type="password" minlength="4" placeholder="비밀번호 (지울 때 써요)" required></div>' +
      '<textarea name="text" rows="4" maxlength="1000" placeholder="남기고 싶은 말을 적어주세요" required></textarea>' +
      '<input name="website" tabindex="-1" autocomplete="off" class="gb-hp" aria-hidden="true">' +
      '<div class="gb-row"><label><input type="checkbox" name="secret"> 비밀글 (주인만 봐요)</label><button>남기기</button></div><p class="status" aria-live="polite"></p></form>';
    render(form + '<div class="gb-list"><p class="empty">불러오는 중…</p></div>');
    var f = body.querySelector('.gb-form'), st = f.querySelector('.status'), box = body.querySelector('.gb-list');
    var F = f.elements;
    f.onsubmit = function (e) {
      e.preventDefault(); st.textContent = '남기는 중…';
      gbApi('POST', { action: 'add', name: F.name.value, password: F.password.value, text: F.text.value, secret: F.secret.checked, website: F.website.value })
        .then(function () { F.text.value = ''; F.secret.checked = false; st.textContent = ''; load(0); }, function (j) { st.textContent = (j && j.message) || '남기지 못했어요. 잠시 뒤에 다시 해주세요.'; });
    };
    function load(p) {
      gbApi('GET').then(function (d) { draw(d.entries || [], !!d.owner, p); }, function (j) {
        box.innerHTML = '<p class="empty">' + esc((j && j.message) || '방명록을 불러오지 못했어요.') + '</p>';
      });
    }
    function draw(all, owner, p) {
      var per = C.perPage || 12, pages = Math.max(1, Math.ceil(all.length / per));
      p = Math.max(0, Math.min(p, pages - 1));
      var items = all.slice(0, p * per + per);
      box.innerHTML = (items.length ? '<ol class="gb-items">' + items.map(function (e) {
        var hidden = e.text == null;
        return '<li data-gid="' + esc(e.id) + '"><div class="gb-head"><b>' + esc(e.name) + '</b><time>' + fmtDate(e.date) + '</time>' + (e.secret ? '<span class="gb-secret">비밀글</span>' : '') +
          '<span class="gb-acts">' + (owner ? '<button data-reply>답글</button>' : '') + '<button data-del>삭제</button></span></div>' +
          '<p class="gb-text">' + (hidden ? '🔒 비밀글이에요.' : esc(e.text).replace(/\n/g, '<br>')) + '</p>' +
          (e.reply && e.reply.text != null ? '<div class="gb-reply"><small>↳ 주인 · ' + fmtDate(e.reply.date) + '</small><p>' + esc(e.reply.text).replace(/\n/g, '<br>') + '</p></div>' : '') +
          (owner ? '<form class="gb-rform" hidden><textarea rows="2" maxlength="1000" placeholder="답글 (비우고 저장하면 답글이 지워져요)">' + esc(e.reply && e.reply.text || '') + '</textarea><button>저장</button></form>' : '') + '</li>';
      }).join('') + '</ol>' : '<p class="empty">아직 남겨진 글이 없어요.</p>') + pager(p, pages, 'data-gpg', items.length, all.length);
      box.querySelectorAll('[data-gpg]').forEach(function (b) { b.onclick = function () { draw(all, owner, +b.dataset.gpg); }; });
      box.querySelectorAll('li[data-gid]').forEach(function (li) {
        var id = li.dataset.gid, rb = li.querySelector('[data-reply]'), rf = li.querySelector('.gb-rform');
        li.querySelector('[data-del]').onclick = function () {
          var pw = owner ? '' : prompt('글을 남길 때 쓴 비밀번호를 넣어주세요');
          if (!owner && !pw) return; if (owner && !confirm('이 글을 지울까요?')) return;
          gbApi('POST', { action: 'delete', id: id, password: pw }).then(function () { load(p); }, function (j) { alert((j && j.message) || '지우지 못했어요.'); });
        };
        if (rb) rb.onclick = function () { rf.hidden = !rf.hidden; if (!rf.hidden) rf.querySelector('textarea').focus(); };
        if (rf) rf.onsubmit = function (e) {
          e.preventDefault();
          gbApi('POST', { action: 'reply', id: id, text: rf.querySelector('textarea').value }).then(function () { load(p); }, function (j) { alert((j && j.message) || '저장하지 못했어요.'); });
        };
      });
    }
    load(pg);
  }

  // 위젯 칸: config.widgets 하나가 탭 하나예요. 내용은 키트를 받은 사람이 채워요.
  function widgetView(i) {
    var W = C.widgets || [];
    if (!W.length) return render('<p class="empty">아직 위젯이 없어요. 관리 화면의 설정 → 위젯에서 넣을 수 있어요.</p>');
    i = Math.max(0, Math.min(i, W.length - 1));
    render((W.length > 1 ? '<nav class="tabs">' + W.map(function (w, j) { return '<button data-w="' + j + '"' + (j === i ? ' class="on"' : '') + '>' + esc(w.tab || ('WIDGET ' + (j + 1))) + '</button>'; }).join('') + '</nav>' : '') +
      '<div class="widget">' + (W[i].html || '') + '</div>');
    body.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { widgetView(+b.dataset.w); }; });
  }
  // ── 사이드바 프로필과 첫 화면 ──
  function renderHome() {
    var P = C.profile || {};
    var pf = document.createElement('section'); pf.className = 'sprof';
    pf.innerHTML = (P.image ? '<img class="savatar" src="' + esc(P.image) + '" alt="">' : '') +
      '<b>' + (P.name || C.title || '') + '</b>' + (P.handle ? '<small>' + esc(P.handle) + '</small>' : '');
    pf.onclick = function () { open('profile'); };
    $('side').insertBefore(pf, $('side').firstChild);
    $('hero').innerHTML = ((P.notice || []).length ? '<div class="anote"><span>공지</span><div>' + P.notice.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div></div>' : '');
    $('hero').hidden = !(P.notice || []).length;
    if (C.copyright) { var ft = document.createElement('footer'); ft.className = 'sitefoot'; ft.textContent = C.copyright; $('content').appendChild(ft); }
    // 메뉴에 있는 글 카테고리마다 새 글 3개씩
    var inMenu = {}; (C.menu || []).forEach(function (m) { (m.sub || [m.key]).forEach(function (k) { inMenu[k] = 1; }); });
    var cats = ['diary', 'cat1', 'cat2', 'prompt'].filter(function (k) { return inMenu[k] && (D[k] || []).length; });
    var gal = inMenu.gallery ? (D.gallery || []).filter(function (g) { return g.thumb && !g.locked; }).slice(0, 6) : [];
    $('recent').innerHTML = (gal.length ? '<div class="sechd"><h2>새 사진</h2><button data-open="gallery">더 보기</button></div><div class="rgal">' + gal.map(function (g) { return '<button data-c="gallery" data-id="' + esc(g.id) + '"><img src="' + esc(g.thumb) + '" alt=""' + (g.blur ? ' class="blur"' : '') + ' loading="lazy"></button>'; }).join('') + '</div>' : '') +
      cats.map(function (k) {
        var items = D[k].filter(function (it) { return !it.pinned; }).slice(0, 4);
        return '<div class="sechd"><h2>' + esc(title(k)) + '</h2><button data-open="' + k + '">더 보기</button></div><ol class="rows">' +
          items.map(function (it) { return '<li><button data-c="' + k + '" data-id="' + esc(it.id) + '"><span>' + esc(label(it)) + '</span>' + (it.locked ? LOCK : '') + '</button></li>'; }).join('') + '</ol>';
      }).join('');
    $('recent').querySelectorAll('[data-open]').forEach(function (b) { b.onclick = function () { open(b.dataset.open); }; });
    $('recent').querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { openPost(b.dataset.c, b.dataset.id); }; });
  }
  function homeWidgets() {
    var host = $('homeWidgets'), W = (C.widgets || []).filter(function (w) { return w.home; });
    host.hidden = !W.length;
    host.innerHTML = W.map(function (w) { return '<div class="widget">' + (w.html || '') + '</div>'; }).join('');
    runScripts(host);
  }

  // ── 사진 크게 보기: 글 안의 사진을 누르면 화면 가득 펼쳐져요 (← → 키, 옆으로 밀기, ESC) ──
  var lb = document.createElement('div');
  lb.className = 'lb'; lb.hidden = true;
  lb.innerHTML = '<button class="lb-x" aria-label="닫기">×</button><button class="lb-p" aria-label="이전 사진">‹</button><img alt=""><button class="lb-n" aria-label="다음 사진">›</button><span class="lb-c"></span>';
  document.body.appendChild(lb);
  var lbImgs = [], lbI = 0, lbImg = lb.querySelector('img');
  function lbShow(i) {
    lbI = (i + lbImgs.length) % lbImgs.length;
    lbImg.src = lbImgs[lbI].currentSrc || lbImgs[lbI].src;
    lb.querySelector('.lb-c').textContent = lbImgs.length > 1 ? (lbI + 1) + ' / ' + lbImgs.length : '';
    lb.classList.toggle('one', lbImgs.length < 2);
  }
  function lbClose() { lb.hidden = true; lbImg.removeAttribute('src'); document.documentElement.classList.remove('lb-open'); }
  function zoomable(root) {
    if (!root) return;
    var imgs = [].filter.call(root.querySelectorAll('img'), function (im) { return !im.closest('a, button') && !im.classList.contains('nozoom'); });
    imgs.forEach(function (im, i) { im.classList.add('zoom'); im.onclick = function () { lbImgs = imgs; lb.hidden = false; document.documentElement.classList.add('lb-open'); lbShow(i); }; });
  }
  lb.querySelector('.lb-x').onclick = lbClose;
  lb.querySelector('.lb-p').onclick = function () { lbShow(lbI - 1); };
  lb.querySelector('.lb-n').onclick = function () { lbShow(lbI + 1); };
  lb.addEventListener('click', function (e) { if (e.target === lb) lbClose(); });
  addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') lbClose(); else if (e.key === 'ArrowLeft') lbShow(lbI - 1); else if (e.key === 'ArrowRight') lbShow(lbI + 1); else return;
    e.stopImmediatePropagation(); e.preventDefault();
  }, true);
  var tx = null;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) { if (tx == null) return; var dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) lbShow(lbI + (dx < 0 ? 1 : -1)); });

  // ── 위쪽 바: 검색창, ▦ 갤러리, ⋯ 더보기, 강조 버튼, 밝게·어둡게 ──
  $('q').addEventListener('input', function () {
    if (cur === 'search' && searchDraw) searchDraw();
    else { open('search'); setTimeout(function () { $('q').focus(); }, 0); }
  });
  $('q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (cur !== 'search') open('search'); } });
  var TB = C.topbar || {};
  var MORE = (TB.more || []).filter(shown);
  $('moreBtn').parentNode.hidden = !MORE.length;
  $('morePop').innerHTML = MORE.map(function (k) { return '<button data-k="' + esc(k) + '">' + esc(title(k)) + '</button>'; }).join('');
  $('morePop').querySelectorAll('button').forEach(function (b) { b.onclick = function () { $('moreBtn').parentNode.classList.remove('open'); open(b.dataset.k); }; });
  $('moreBtn').onclick = function (e) { e.stopPropagation(); var p = $('moreBtn').parentNode; p.classList.toggle('open'); $('moreBtn').setAttribute('aria-expanded', p.classList.contains('open')); };
  document.addEventListener('click', function (e) { if (!e.target.closest('.more')) $('moreBtn').parentNode.classList.remove('open'); });
  var CTA = TB.button || null;
  if (CTA && CTA.label && (CTA.url || shown(CTA.key))) {
    var cb = $('ctaBtn'); cb.hidden = false; cb.textContent = CTA.label;
    cb.onclick = function () { if (CTA.url) window.open(CTA.url, '_blank', 'noopener'); else open(CTA.key); };
  }
  var mb = $('modeBtn'), TH = C.theme || {};
  if (TH.toggle !== false && window.SiteTheme) {
    mb.hidden = false;
    var mIcon = function () { mb.textContent = SiteTheme.mode() === 'dark' ? '라이트 모드' : '다크 모드'; };
    mIcon();
    mb.onclick = function () { SiteTheme.set(SiteTheme.mode() === 'dark' ? 'light' : 'dark'); mIcon(); };
  }

  // ── 관리: 토큰이 이 저장소에 쓸 수 있을 때만 메뉴가 보여요 ──
  var G = C.github || {};
  function tok() { try { return localStorage.getItem('gh_token') || ''; } catch (e) { return ''; } }
  function admSync() {
    var t = tok(); $('adm').hidden = true;
    if (!t || !G.owner || !G.repo) return;
    var ck = ''; try { ck = sessionStorage.getItem('adm_ok') || ''; } catch (e) {}
    if (ck && ck === t.slice(-8)) { $('adm').hidden = false; return; }
    fetch('https://api.github.com/repos/' + G.owner + '/' + G.repo, { headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.permissions || !d.permissions.push) return;
        $('adm').hidden = false;
        try { sessionStorage.setItem('adm_ok', t.slice(-8)); } catch (e) {}
      }).catch(function () {});
  }
  function openAdmin(tab, fromRoute) {
    if (!fromRoute) nav('/admin' + (tab && tab !== 'post' ? '/' + tab : ''));
    cur = 'admin';
    var T = [['post', '글쓰기'], ['edit', '글 수정'], ['upload', '사진 업로드'], ['banner', '배너'], ['settings', '설정']];
    win.className = 'win w-admin'; setHead('');
    render('<nav class="tabs">' + T.map(function (t) { return '<button data-t="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') +
      (tok() ? '<button data-out>로그아웃</button>' : '') + '</nav><iframe class="admframe" src="tools/' + tab + '.html?embed=1&v=' + Date.now() + '" title="관리"></iframe>');
    body.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { openAdmin(b.dataset.t, true); }; });
    var o = body.querySelector('[data-out]');
    if (o) o.onclick = function () { if (!confirm('이 브라우저에서 관리 메뉴를 끌까요? (토큰이 지워져요)')) return; try { localStorage.removeItem('gh_token'); sessionStorage.removeItem('adm_ok'); } catch (e) {} admSync(); close(); };
    if (!sheet.classList.contains('open')) show();
  }
  document.querySelectorAll('[data-adm]').forEach(function (b) { b.onclick = function () { openAdmin(b.dataset.adm); }; });
  addEventListener('storage', function (e) { if (e.key === 'gh_token') admSync(); });

  // ── 배경음악 (config.music) ──
  function player() {
    var T = C.music || [];
    if (!T.length) return;
    $('player').hidden = false;
    var ti = 0, au = $('au'), lyr = $('lyr'), line = -1;
    function load(i) {
      ti = (i + T.length) % T.length; var tr = T[ti];
      au.src = tr.src; $('tt').textContent = tr.title + (tr.artist ? ' · ' + tr.artist : '');
      lyr.textContent = ''; line = -1;
    }
    // 가사: 지금 부르는 줄 한 줄만 보여줘요
    function sync() {
      var ly = T[ti].lyrics || [], t = au.currentTime, k = -1;
      for (var i = 0; i < ly.length; i++) if (ly[i][0] <= t) k = i;
      if (k === line) return; line = k;
      lyr.textContent = k < 0 ? '' : ly[k][1];
    }
    au.addEventListener('play', function () { $('pp').textContent = '멈춤'; });
    au.addEventListener('pause', function () { $('pp').textContent = '재생'; });
    au.addEventListener('timeupdate', sync);
    au.addEventListener('ended', function () { load(ti + 1); au.play().catch(function () {}); });
    $('pp').onclick = function () { au.paused ? au.play().catch(function () {}) : au.pause(); };
    $('prev').onclick = function () { if (au.currentTime > 3) au.currentTime = 0; else load(ti - 1); au.play().catch(function () {}); };
    $('next').onclick = function () { load(ti + 1); au.play().catch(function () {}); };
    load(0);
  }

  READY.then(function () {
    buildMenu();
    renderHome();
    homeWidgets();
    player();
    admSync();
    // 다른 기기에서 처음 쓸 때: 주소 뒤에 /admin 을 붙여 들어와서 토큰을 한 번 넣으면 돼요
    if (location.hash === '#admin') history.replaceState(null, '', ROOT + 'admin');
    route();
  });
})();
