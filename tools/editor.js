/* 글 에디터 — 티스토리처럼 보이는 그대로 쓰는 본문 편집기.
   textarea 하나를 받아서 툴바 + 편집 칸으로 바꿔요. 오른쪽 위 모드 메뉴로 기본 · 마크다운 · HTML 모드를 오가고, 글 안에 마크다운 블록 · HTML 블록도 넣을 수 있어요.
   본문에 넣은 사진은 저장할 때 finalize(upload)로 올라가요 (upload가 압축·업로드 후 경로를 돌려줘요). */
(function () {
  const CSS = `
  .re { position: relative; border: 1px solid #e5e5e5; border-radius: 8px; background: #fff; }
  .re:focus-within { border-color: #111; }
  .re-bar { position: sticky; top: 0; z-index: 3; display: flex; flex-wrap: nowrap; align-items: center; gap: 1px; padding: 6px 8px; border-bottom: 1px solid #ececec; background: #fff; border-radius: 8px 8px 0 0; overflow-x: auto; scrollbar-width: none; }
  .re-bar::-webkit-scrollbar { display: none; }
  .re-bar button, .re-bar select { flex: none; display: inline-grid; place-items: center; margin: 0; height: 30px; min-width: 30px; padding: 0 7px; border: 0; border-radius: 6px; background: transparent; color: #444; font: 500 13px/1 -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif; cursor: pointer; opacity: 1; }
  .re-bar button:hover, .re-bar select:hover { background: #f2f2f2; color: #111; opacity: 1; }
  .re-bar button.on { background: #111; color: #fff; }
  .re-bar button.t { font-size: 12px; font-weight: 600; letter-spacing: .01em; }
  .re-bar select { width: auto; height: 30px; padding: 0 24px 0 8px; color: #444; font-size: 12.5px; background-position: right 6px center; }
  .re-bar .sep { flex: none; width: 1px; height: 16px; margin: 0 6px; background: #e5e5e5; }
  .re-bar .c { position: relative; }
  .re-bar .c i { position: absolute; left: 8px; right: 8px; bottom: 5px; height: 2px; border-radius: 1px; }
  .re-bar .html { margin-left: auto !important; font: 600 11px/1 ui-monospace, Menlo, monospace; letter-spacing: .04em; }
  .re-pop { position: absolute; z-index: 5; display: none; padding: 8px; border: 1px solid rgba(0,0,0,.12); border-radius: 8px; background: #fff; box-shadow: 0 8px 24px rgba(0,0,0,.12); }
  .re-pop.open { display: block; }
  .re-pop .sw { display: grid; grid-template-columns: repeat(8, 22px); gap: 4px; }
  .re-pop .sw button { width: 22px; height: 22px; min-width: 0; margin: 0; padding: 0; border: 1px solid rgba(0,0,0,.12); border-radius: 4px; cursor: pointer; }
  .re-pop .row { display: flex; align-items: center; gap: 6px; margin-top: 8px; font-size: 12px; color: #6e6e73; }
  .re-pop .row input[type=color] { width: 34px; height: 24px; padding: 0; border: 1px solid rgba(0,0,0,.12); border-radius: 4px; background: none; }
  .re-pop .row button { margin: 0 0 0 auto; padding: 4px 8px; border: 1px solid rgba(0,0,0,.12); border-radius: 4px; background: #fff; color: #1d1d1f; font-size: 11.5px; font-weight: 500; cursor: pointer; }
  .re-area .spoiler { background: #e9edf1; border-bottom: 1px dashed #8e9aa6; border-radius: 3px; }
  .re-area { min-height: 320px; max-height: 70vh; overflow-y: auto; padding: 20px 22px; outline: none; white-space: pre-line; word-break: break-word; font: 400 15px/1.85 -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; color: #222; }
  .re-area:empty::before { content: attr(data-ph); color: #b5b5b5; }
  .re-area p { margin: 0 0 16px; }
  .re-area img { display: block; width: auto; max-width: 100%; max-height: 360px; height: auto; margin: 6px 0; cursor: pointer; }
  .re-area img.sel { outline: 2px solid #86c4ee; }
  .re-area blockquote { margin: 0 0 12px; padding: 2px 0 2px 12px; border-left: 2px solid #c0d1dc; color: #6e6e73; }
  .re-area hr { border: 0; border-top: 1px solid #c0d1dc; margin: 18px 0; }
  .re-area a { color: #2a6f9c; }
  .re-area ul, .re-area ol { margin: 0 0 12px; padding-left: 22px; white-space: normal; }
  .re-bar .mode { margin-left: auto !important; border: 1px solid #e5e5e5 !important; color: #111; font-weight: 600; }
  .re-area .mdb, .re-area .hb { position: relative; margin: 8px 0; padding: 24px 12px 10px; border: 1px dashed #9fb3c2; border-radius: 6px; background: #f7fafc; white-space: normal; cursor: pointer; }
  .re-area .mdb::before, .re-area .hb::before { content: "MARKDOWN 블록 · 눌러서 고치기"; position: absolute; top: 6px; left: 10px; font: 600 9.5px/1 ui-monospace, Menlo, monospace; letter-spacing: .06em; color: #7f97a9; }
  .re-area .hb::before { content: "HTML 블록 · 눌러서 고치기"; }
  .re-area .hb code { display: block; max-height: 4.8em; overflow: hidden; font: 11.5px/1.6 ui-monospace, Menlo, monospace; color: #6e6e73; white-space: pre-wrap; word-break: break-all; }
  .re-blk iframe { display: block; width: 100%; height: 360px; border: 0; }
  .re-blk { position: fixed; inset: 0; z-index: 60; display: none; align-items: center; justify-content: center; padding: 16px; background: rgba(20,24,28,.28); }
  .re-blk.open { display: flex; }
  .re-blk .box { width: min(720px, 100%); max-height: 92vh; overflow: auto; padding: 14px; border-radius: 10px; background: #fff; box-shadow: 0 16px 48px rgba(0,0,0,.18); }
  .re-blk h6 { margin: 0 0 8px; font: 600 13px/1.4 -apple-system, sans-serif; color: #1d1d1f; }
  .re-blk textarea { display: block; width: 100%; height: 260px; margin: 0; padding: 10px 12px; border: 1px solid rgba(0,0,0,.14); border-radius: 6px; font: 12.5px/1.6 ui-monospace, Menlo, monospace; resize: vertical; }
  .re-blk .lbl { margin: 10px 0 4px; font-size: 11px; font-weight: 600; letter-spacing: .06em; color: #8e96a0; }
  .re-blk .prev { max-height: 220px; overflow: auto; padding: 10px 12px; border: 1px solid rgba(0,0,0,.08); border-radius: 6px; font-size: 13px; line-height: 1.7; }
  .re-blk .acts { display: flex; gap: 6px; margin-top: 12px; }
  .re-blk .acts button { margin: 0; padding: 8px 14px; border: 1px solid rgba(0,0,0,.12); border-radius: 6px; background: #fff; color: #1d1d1f; font-size: 12.5px; font-weight: 600; cursor: pointer; }
  .re-blk .acts .go { margin-left: auto; background: #1d1d1f; border-color: #1d1d1f; color: #fff; }
  .re-blk .acts .del { color: #c2393e; }
  .re-msg { padding: 6px 12px; font-size: 11.5px; color: #6e6e73; border-bottom: 1px solid rgba(0,0,0,.06); background: #f7fafc; display: none; }
  .re-msg.on { display: block; }
  .re textarea.re-src { display: block; width: 100%; min-height: 320px; margin: 0; border: 0; border-radius: 0 0 8px 8px; padding: 14px 16px; font: 12px/1.6 ui-monospace, Menlo, monospace; resize: vertical; }
  `;
  const COLORS = ['#1d1d1f', '#6e6e73', '#b0b0b5', '#ffffff', '#c0d1dc', '#86c4ee', '#6fb0dc', '#2a6f9c',
                  '#e5484d', '#f08c8c', '#f5a524', '#f7d070', '#46a758', '#9bd18f', '#8e4ec6', '#e8a6c8'];
  const SIZES = { small: '11px', big: '16px', bigger: '20px' };

  const ICON = {
    left: '<path d="M4 6h16M4 12h10M4 18h14"/>',
    center: '<path d="M4 6h16M7 12h10M5 18h14"/>',
    right: '<path d="M4 6h16M10 12h10M6 18h14"/>',
    quote: '<path d="M7 7v4a3 3 0 0 1-3 3M14 7v4a3 3 0 0 1-3 3"/><path d="M4 7h3v4H4zM11 7h3v4h-3z"/>',
    hr: '<path d="M4 12h16"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".8" fill="currentColor"/><circle cx="4.5" cy="12" r=".8" fill="currentColor"/><circle cx="4.5" cy="18" r=".8" fill="currentColor"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m20.5 16-4.5-4.5L7 19"/>',
    clear: '<path d="M6 5h12M12 5 9 19M15 13l5 5M20 13l-5 5"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'
  };
  const ic = n => '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>';

  function RichEditor(ta, opts) {
    opts = opts || {};
    const base = opts.base || '../'; // 도구 페이지는 /tools/ 안에 있어서 img/... 를 보려면 ../ 이 필요해요
    if (!document.getElementById('re-css')) {
      const s = document.createElement('style'); s.id = 're-css'; s.textContent = CSS; document.head.appendChild(s);
    }
    const wrap = document.createElement('div'); wrap.className = 're';
    wrap.innerHTML =
      '<div class="re-bar">' +
        '<button type="button" data-cmd="bold" title="굵게"><b>B</b></button>' +
        '<button type="button" data-cmd="italic" title="기울임"><i style="font-family:Georgia,serif">I</i></button>' +
        '<button type="button" data-cmd="underline" title="밑줄"><u>U</u></button>' +
        '<button type="button" data-cmd="strikeThrough" title="취소선"><s>S</s></button>' +
        '<span class="sep"></span>' +
        '<select data-size title="글자 크기"><option value="">크기</option><option value="small">작게</option><option value="normal">보통</option><option value="big">크게</option><option value="bigger">아주 크게</option></select>' +
        '<button type="button" class="c" data-pop="fore" title="글자색">가<i style="background:#e5484d"></i></button>' +
        '<button type="button" class="c" data-pop="back" title="글자 배경색"><span style="padding:0 2px;background:#f7d070">가</span><i style="background:#f7d070"></i></button>' +
        '<span class="sep"></span>' +
        '<button type="button" data-cmd="justifyLeft" title="왼쪽 정렬">' + ic('left') + '</button>' +
        '<button type="button" data-cmd="justifyCenter" title="가운데 정렬">' + ic('center') + '</button>' +
        '<button type="button" data-cmd="justifyRight" title="오른쪽 정렬">' + ic('right') + '</button>' +
        '<span class="sep"></span>' +
        '<button type="button" data-act="quote" title="인용">' + ic('quote') + '</button>' +
        '<button type="button" data-act="hr" title="구분선">' + ic('hr') + '</button>' +
        '<button type="button" data-cmd="insertUnorderedList" title="목록">' + ic('list') + '</button>' +
        '<button type="button" data-act="link" title="링크">' + ic('link') + '</button>' +
        '<button type="button" data-act="image" title="사진">' + ic('image') + '</button>' +
        '<button type="button" data-act="mdblock" title="마크다운 블록: 마크다운으로 쓴 부분을 글 안에 넣어요" class="t">MD</button>' +
        '<button type="button" data-act="htmlblock" title="HTML 블록: HTML 코드를 그대로 글 안에 넣어요" class="t">HTML</button>' +
        '<button type="button" data-act="spoiler" title="블러: 선택한 글을 흐리게 가려요 (누르면 보임). 블러된 글 안에서 누르면 풀려요" class="t">블러</button>' +
        '<span class="sep"></span>' +
        '<button type="button" data-cmd="removeFormat" title="서식 지우기">' + ic('clear') + '</button>' +
        '<button type="button" data-cmd="undo" title="되돌리기">' + ic('undo') + '</button>' +
        '<button type="button" data-cmd="redo" title="다시">' + ic('redo') + '</button>' +
        '<select class="mode" title="편집 모드: 기본 / 마크다운 / HTML"><option value="rich">기본</option><option value="md">마크다운</option><option value="html">HTML</option></select>' +
      '</div>' +
      '<div class="re-area" contenteditable="true"></div>' +
      '<div class="re-pop"><div class="sw"></div><div class="row">직접 고르기 <input type="color" value="#6fb0dc"><button type="button" data-none>없애기</button></div></div>' +
      '<div class="re-blk"><div class="box"><h6></h6><textarea spellcheck="false"></textarea><div class="lbl">미리보기</div><div class="prev"></div>' +
        '<div class="acts"><button type="button" class="del" data-bdel>블록 지우기</button><button type="button" data-bno>취소</button><button type="button" class="go" data-bok>넣기</button></div></div></div>' +
      '<textarea class="re-src re-md" spellcheck="false" placeholder="# 제목&#10;&#10;**굵게**, *기울임*, > 인용, - 목록, [링크](https://...)"></textarea>' +
      '<input type="file" accept="image/*" multiple hidden>';
    ta.parentNode.insertBefore(wrap, ta);
    wrap.appendChild(ta); ta.classList.add('re-src'); ta.style.display = 'none';
    const bar = wrap.querySelector('.re-bar'), area = wrap.querySelector('.re-area'), pop = wrap.querySelector('.re-pop'),
          fileIn = wrap.querySelector('input[type=file]'), modeSel = bar.querySelector('select.mode'), blk = wrap.querySelector('.re-blk'), mdTa = wrap.querySelector('textarea.re-md');
    area.dataset.ph = ta.getAttribute('placeholder') && !/^</.test(ta.getAttribute('placeholder')) ? ta.getAttribute('placeholder') : '여기에 글을 써주세요';
    const pending = new Map(); let seq = 0, saved = null, popMode = null, srcMode = false, mode = 'rich';
    mdTa.style.display = 'none';

    // 툴바를 눌러도 글 선택이 풀리지 않게 마지막 선택 위치를 기억해요
    document.addEventListener('selectionchange', () => {
      const s = getSelection();
      if (s.rangeCount && area.contains(s.anchorNode)) saved = s.getRangeAt(0).cloneRange();
    });
    function restore() {
      const s = getSelection();
      if (s.rangeCount && area.contains(s.anchorNode)) saved = s.getRangeAt(0).cloneRange(); // 지금 선택이 편집 칸 안이면 그걸 써요
      area.focus();
      if (saved) { s.removeAllRanges(); s.addRange(saved); }
    }
    function exec(cmd, val, css) {
      restore();
      document.execCommand('styleWithCSS', false, !!css);
      document.execCommand(cmd, false, val);
      const sel = getSelection(); if (sel.rangeCount && area.contains(sel.anchorNode)) saved = sel.getRangeAt(0).cloneRange();
      sync(); state();
    }
    function sync() { if (mode === 'rich') ta.value = getHTML(); else if (mode === 'md') ta.value = mdHTML(); }

    // 툴바 버튼 상태 (지금 커서 위치가 굵게인지 등)
    function state() {
      bar.querySelectorAll('[data-cmd]').forEach(b => {
        const c = b.dataset.cmd;
        if (/^(bold|italic|underline|strikeThrough|justify|insertUnorderedList)/.test(c)) {
          try { b.classList.toggle('on', document.queryCommandState(c)); } catch (e) {}
        }
      });
    }
    document.addEventListener('selectionchange', () => { if (area.contains(getSelection().anchorNode)) state(); });

    bar.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cmd) return exec(b.dataset.cmd);
      if (b.dataset.pop) return openPop(b);
      const a = b.dataset.act;
      if (a === 'quote') {
        restore();
        const blk = getSelection().anchorNode && (getSelection().anchorNode.nodeType === 1 ? getSelection().anchorNode : getSelection().anchorNode.parentNode).closest('blockquote');
        exec('formatBlock', blk && area.contains(blk) ? 'div' : 'blockquote');
      }
      if (a === 'hr') exec('insertHTML', '<hr>');
      if (a === 'spoiler') { // 블러: 선택한 글을 <span class="spoiler">로 감싸요. 이미 블러된 곳에서 누르면 풀어요
        restore(); if (srcMode) return;
        const sel = getSelection(); if (!sel.rangeCount) return;
        const r = sel.getRangeAt(0), at = r.commonAncestorContainer, el = at.nodeType === 1 ? at : at.parentNode;
        const on = el.closest && el.closest('.spoiler');
        if (on && area.contains(on)) { on.replaceWith(...on.childNodes); area.normalize(); sync(); return; }
        if (r.collapsed || !area.contains(at)) return;
        const sp = document.createElement('span'); sp.className = 'spoiler';
        sp.appendChild(r.extractContents()); sp.querySelectorAll('.spoiler').forEach(x => x.replaceWith(...x.childNodes));
        r.insertNode(sp); sel.removeAllRanges(); const nr = document.createRange(); nr.selectNodeContents(sp); sel.addRange(nr);
        area.normalize(); sync();
      }
      if (a === 'link') {
        const url = prompt('링크 주소를 넣어주세요', 'https://');
        if (url && url !== 'https://') {
          exec('createLink', url);
          area.querySelectorAll('a[href]').forEach(x => { x.target = '_blank'; x.rel = 'noopener'; });
          sync();
        }
      }
      if (a === 'image') fileIn.click();
      if (a === 'mdblock') openBlk('md');
      if (a === 'htmlblock') openBlk('html');
    });
    bar.querySelector('[data-size]').addEventListener('change', e => {
      const v = e.target.value; e.target.value = ''; if (!v) return;
      exec('fontSize', '7');
      let first = null, last = null;
      area.querySelectorAll('font[size="7"]').forEach(f => {
        const sp = document.createElement('span');
        if (SIZES[v]) sp.style.fontSize = SIZES[v];
        while (f.firstChild) sp.appendChild(f.firstChild);
        f.replaceWith(sp); if (SIZES[v]) { first = first || sp; last = sp; }
        if (!SIZES[v]) { // 보통: 안쪽에 남아있던 크기도 같이 지워요
          sp.querySelectorAll('[style*="font-size"]').forEach(x => x.style.fontSize = '');
          sp.replaceWith(...sp.childNodes);
        }
      });
      cleanSpans();
      if (first) { // 바꾼 글자를 계속 선택된 상태로 둬요
        const r = document.createRange(); r.setStartBefore(first); r.setEndAfter(last);
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); saved = r.cloneRange();
      }
      sync();
    });

    // 색 고르기 팝업
    pop.querySelector('.sw').innerHTML = COLORS.map(c => '<button type="button" data-c="' + c + '" style="background:' + c + '" title="' + c + '"></button>').join('');
    function openPop(b) {
      if (popMode === b.dataset.pop && pop.classList.contains('open')) return closePop();
      popMode = b.dataset.pop;
      pop.classList.add('open');
      pop.style.top = (b.offsetTop + b.offsetHeight + 4) + 'px';
      pop.style.left = Math.max(4, Math.min(b.offsetLeft, wrap.clientWidth - pop.offsetWidth - 4)) + 'px';
    }
    function closePop() { pop.classList.remove('open'); popMode = null; }
    function applyColor(c) {
      const btn = bar.querySelector('[data-pop="' + popMode + '"]');
      if (popMode === 'fore') { exec('foreColor', c || '#3c3c43', true); if (c) btn.querySelector('i').style.background = c; }
      else { exec('hiliteColor', c || 'transparent', true); if (c) btn.querySelector('i').style.background = c; }
      cleanSpans(); sync(); closePop();
    }
    pop.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    pop.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.c) applyColor(b.dataset.c);
      if (b.hasAttribute('data-none')) applyColor('');
    });
    pop.querySelector('input[type=color]').addEventListener('change', e => applyColor(e.target.value));
    document.addEventListener('mousedown', e => { if (!pop.contains(e.target) && !e.target.closest('[data-pop]')) closePop(); });

    // 엔터는 줄바꿈(<br>)만 — 사이트에서 보이는 줄 간격이랑 똑같이
    area.addEventListener('beforeinput', e => {
      if (e.inputType === 'insertParagraph' && !getSelection().anchorNode.parentNode.closest('li')) {
        e.preventDefault();
        lineBreak();
      }
    });
    area.addEventListener('input', () => { sync(); });
    // 줄바꿈은 항상 <br>로 — 어느 카테고리에서든 사이트에 똑같이 보이게
    function lineBreak() {
      const sel = getSelection(); if (!sel.rangeCount) return;
      const r = sel.getRangeAt(0); r.deleteContents();
      const br = document.createElement('br'); r.insertNode(br);
      // 맨 끝에서 줄을 바꾸면 빈 줄이 보이도록 하나 더 넣어요
      let n = br.nextSibling; while (n && n.nodeType === 3 && !n.data.length) n = n.nextSibling;
      if (!n) br.after(document.createElement('br'));
      r.setStartAfter(br); r.collapse(true); sel.removeAllRanges(); sel.addRange(r);
      saved = r.cloneRange(); sync();
    }

    // 붙여넣기: 사진 파일은 사진으로, 글은 서식 없이 (다른 곳 스타일이 딸려오지 않게)
    area.addEventListener('paste', e => {
      const files = [...(e.clipboardData.files || [])].filter(f => f.type.startsWith('image/'));
      e.preventDefault();
      if (files.length) return (window.uniqueImages ? uniqueImages(files) : Promise.resolve(files)).then(addImages);
      const t = e.clipboardData.getData('text/plain');
      if (t) document.execCommand('insertHTML', false, esc(t).replace(/\r?\n/g, '<br>'));
      if (t && /\n$/.test(t)) lineBreak();
      sync();
    });
    area.addEventListener('drop', e => {
      const files = [...(e.dataTransfer.files || [])].filter(f => f.type.startsWith('image/'));
      if (!files.length) return;
      e.preventDefault();
      const r = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
      if (r) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); saved = r.cloneRange(); }
      addImages(files);
    });
    fileIn.addEventListener('change', () => { addImages([...fileIn.files]); fileIn.value = ''; });
    function addImages(files) {
      const html = files.map(f => {
        const id = 'p' + (++seq); pending.set(id, f);
        return '<img src="' + URL.createObjectURL(f) + '" data-pending="' + id + '" width="100%"><br>';
      }).join('');
      exec('insertHTML', html);
    }
    // 사진을 누르면 선택돼서 Delete/Backspace로 지울 수 있어요
    area.addEventListener('click', e => {
      area.querySelectorAll('img.sel').forEach(x => x.classList.remove('sel'));
      if (e.target.tagName === 'IMG') {
        e.target.classList.add('sel');
        const r = document.createRange(); r.selectNode(e.target);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      }
    });

    function cleanSpans() {
      // 스타일이 다 빠진 빈 span은 풀어요
      area.querySelectorAll('span').forEach(sp => { if (!sp.getAttribute('style') && !sp.className) sp.replaceWith(...sp.childNodes); });
    }
    function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

    // 편집 칸 <-> 저장용 HTML (사진 경로 앞의 ../ 만 바꿔요)
    function setHTML(html, inner) {
      if (!inner && mode !== 'rich') { mode = 'rich'; srcMode = false; modeSel.value = 'rich'; area.style.display = ''; ta.style.display = 'none'; mdTa.style.display = 'none'; bar.querySelectorAll('button').forEach(x => x.disabled = false); }
      pending.clear();
      const t = document.createElement('template'); t.innerHTML = html || '';
      t.content.querySelectorAll('.hb').forEach(x => { if (t.content.contains(x)) x.replaceWith(hbBox(x.innerHTML)); });
      area.innerHTML = ''; area.appendChild(t.content);
      lockBlocks(area);
      area.querySelectorAll('img').forEach(img => {
        const s = img.getAttribute('src') || '';
        if (s && !/^(https?:|data:|blob:|\/)/.test(s)) { img.dataset.orig = s; img.setAttribute('src', base + s); }
      });
      ta.value = html || '';
      if (!inner && wholeMd(html) != null) setModeTo('md'); // 마크다운 모드로 쓴 글은 마크다운 모드로 열어요
    }
    function getHTML() {
      const c = area.cloneNode(true);
      c.querySelectorAll('[contenteditable]').forEach(x => x.removeAttribute('contenteditable'));
      const raws = [];
      c.querySelectorAll('[data-hb]').forEach(x => { const d = document.createElement('div'); d.className = 'hb'; d.textContent = '\uE010' + raws.length + '\uE011'; raws.push(hbRaw.get(x.dataset.hb) || ''); x.replaceWith(d); });
      c.querySelectorAll('img').forEach(img => {
        if (img.dataset.orig) { img.setAttribute('src', img.dataset.orig); img.removeAttribute('data-orig'); }
        img.classList.remove('sel'); if (!img.className) img.removeAttribute('class');
      });
      // 글자가 하나도 없는 빈 서식 태그는 빼요
      let again = true;
      while (again) {
        again = false;
        c.querySelectorAll('b,strong,i,em,u,s,strike,span,font,a').forEach(x => { if (!x.textContent && !x.querySelector('img,br,hr')) { x.remove(); again = true; } });
      }
      return c.innerHTML.replace(/\uE010(\d+)\uE011/g, (m, i) => raws[+i]);
    }
    // HTML 블록: 코드는 편집 칸(contenteditable)에 넣으면 브라우저가 <style>·<script>나 빈 태그를 바꿔버려서,
    // 원본 코드는 hbRaw에 그대로 두고 편집 칸에는 자리표시 상자만 보여요. 저장할 때 원본 코드로 바꿔 넣어요
    const hbRaw = new Map(); let hbSeq = 0;
    function hbBox(raw) {
      const id = 'h' + (++hbSeq); hbRaw.set(id, raw);
      const d = document.createElement('div'); d.className = 'hb'; d.dataset.hb = id; d.setAttribute('contenteditable', 'false');
      const c = document.createElement('code'); const lines = raw.split('\n').map(s => s.trim()).filter(Boolean);
      c.textContent = lines.slice(0, 3).join('\n') + (lines.length > 3 ? '\n… (' + lines.length + '줄)' : ''); d.appendChild(c); return d;
    }
    // ===== 마크다운 · HTML =====
    // 마크다운 변환 도구는 처음 쓸 때만 불러와요 (marked: 마크다운→HTML, turndown: HTML→마크다운)
    const LIBS = { marked: 'https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js', TurndownService: 'https://cdn.jsdelivr.net/npm/turndown@7.2.0/dist/turndown.js' };
    function lib(name) {
      if (window[name]) return Promise.resolve(window[name]);
      return new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIBS[name]; s.onload = () => ok(window[name]); s.onerror = () => no(new Error('변환 도구를 못 불러왔어요')); document.head.appendChild(s); });
    }
    const escA = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    // 마크다운 → HTML. 태그 사이 줄바꿈은 빼요 (LOG처럼 줄바꿈이 보이는 글에서 빈 줄이 생기지 않게). <pre> 안은 그대로
    function md2html(src) {
      const h = window.marked.parse(src || '', { gfm: true, breaks: true });
      return h.split(/(<pre[\s\S]*?<\/pre>)/).map((p, i) => i % 2 ? p : p.replace(/>\s*\n\s*</g, '><').replace(/\n/g, ' ')).join('').trim();
    }
    // 마크다운 칸 내용을 저장용 HTML로: 원문은 data-md에 넣어 둬서 다시 열면 마크다운으로 고칠 수 있어요
    function mdHTML() { const src = mdTa.value; return src.trim() ? '<div class="mdb md-all" data-md="' + escA(src) + '">' + md2html(src) + '</div>' : ''; }
    function wholeMd(html) { // 글 전체가 마크다운 모드로 쓴 글이면 그 원문을 돌려줘요
      const d = document.createElement('div'); d.innerHTML = (html || '').trim();
      const k = d.children.length === 1 && !d.textContent.replace(d.children[0].textContent, '').trim() && d.children[0];
      return k && k.classList.contains('md-all') && k.hasAttribute('data-md') ? k.getAttribute('data-md') : null;
    }
    const say = (() => { const m = document.createElement('div'); m.className = 're-msg'; bar.after(m); let t; return s => { m.textContent = s; m.classList.toggle('on', !!s); clearTimeout(t); if (s) t = setTimeout(() => m.classList.remove('on'), 6000); }; })();
    async function setModeTo(m) {
      if (m === mode) return;
      // 지금 모드의 내용을 HTML로
      const html = mode === 'rich' ? getHTML() : mode === 'html' ? ta.value : (mdTa.value.trim() ? md2html(mdTa.value) : ''); // 마크다운에서 나갈 땐 변환된 HTML로
      try {
        if (m === 'md') {
          await lib('marked');
          let src = wholeMd(html);
          if (src == null && html.replace(/<[^>]*>|&nbsp;|\s/g, '')) {
            await lib('TurndownService');
            src = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' }).turndown(html);
            say('지금 글을 마크다운으로 바꿨어요. 글자색·크기·블러 같은 꾸밈은 마크다운에 없어서 빠질 수 있어요.');
          }
          mdTa.value = src || '';
        }
      } catch (err) { say(err.message); modeSel.value = mode; return; }
      if (m === 'rich') {
        const keep = new Map(pending); setHTML(html, true);
        area.querySelectorAll('.md-all').forEach(x => x.replaceWith(...x.childNodes)); // 기본 모드에서는 마크다운 원문 없이 보통 글로
        keep.forEach((f, id) => { if (area.querySelector('[data-pending="' + id + '"]')) pending.set(id, f); });
        if (mode === 'md') say('마크다운을 기본 모드 글로 바꿨어요.');
      }
      if (m === 'html') ta.value = html;
      mode = m; srcMode = m !== 'rich'; modeSel.value = m;
      area.style.display = m === 'rich' ? '' : 'none'; ta.style.display = m === 'html' ? 'block' : 'none'; mdTa.style.display = m === 'md' ? 'block' : 'none';
      bar.querySelectorAll('button').forEach(x => x.disabled = m !== 'rich');
      sync();
    }
    modeSel.addEventListener('change', () => setModeTo(modeSel.value));
    mdTa.addEventListener('input', sync);

    // ===== 마크다운 블록 · HTML 블록 =====
    // 글 안에 <div class="mdb" data-md="원문">변환된 HTML</div> 또는 <div class="hb">HTML 그대로</div>로 들어가요.
    // 편집 칸에서는 점선 상자로 보이고, 누르면 다시 고칠 수 있어요
    let bk = null; // { type, el(고치는 중인 블록) }
    const bTa = blk.querySelector('textarea'), bPrev = blk.querySelector('.prev');
    function lockBlocks(root) { root.querySelectorAll('.mdb:not(.md-all), .hb').forEach(x => x.setAttribute('contenteditable', 'false')); }
    async function openBlk(type, el) {
      if (srcMode) return;
      if (!el) restore();
      if (type === 'md') { try { await lib('marked'); } catch (err) { say(err.message); return; } }
      bk = { type, el: el || null, range: !el && saved ? saved.cloneRange() : null };
      blk.querySelector('h6').textContent = (type === 'md' ? '마크다운 블록' : 'HTML 블록') + (el ? ' 고치기' : ' 넣기');
      bTa.placeholder = type === 'md' ? '# 제목\n\n**굵게**, *기울임*, > 인용, - 목록, `코드`, [링크](https://...)' : '<div style="...">HTML 코드를 그대로 넣어요</div>';
      bTa.value = el ? (type === 'md' ? el.getAttribute('data-md') || '' : hbRaw.get(el.dataset.hb) || '') : '';
      blk.querySelector('[data-bdel]').style.display = el ? '' : 'none';
      blk.querySelector('[data-bok]').textContent = el ? '고치기' : '넣기';
      preview(); blk.classList.add('open'); bTa.focus();
    }
    function blockNode() {
      const v = bTa.value; if (!v.trim()) return null;
      if (bk.type === 'html') return hbBox(v);
      const t = document.createElement('template'); t.innerHTML = '<div class="mdb" data-md="' + escA(v) + '">' + md2html(v) + '</div>'; return t.content.firstChild;
    }
    // 미리보기: HTML 블록은 따로 떨어진 칸(iframe)에서 스크립트·스타일까지 실제처럼 돌려 봐요 (에디터 화면엔 영향 없음)
    let pvT = null;
    function preview() {
      if (!bk) return; const v = bTa.value;
      if (!v.trim()) { bPrev.innerHTML = '<span style="color:#b0b0b5">여기에 미리보기가 보여요</span>'; return; }
      if (bk.type === 'md') { bPrev.innerHTML = md2html(v); return; }
      clearTimeout(pvT); pvT = setTimeout(() => {
        const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts');
        f.srcdoc = '<!doctype html><meta charset="utf-8"><body style="margin:0;font-family:-apple-system,sans-serif">' + v; bPrev.replaceChildren(f);
      }, 400);
    }
    bTa.addEventListener('input', preview);
    blk.addEventListener('click', e => {
      if (e.target === blk || e.target.hasAttribute('data-bno')) { blk.classList.remove('open'); bk = null; return; }
      if (e.target.hasAttribute('data-bdel') && bk && bk.el) { bk.el.remove(); blk.classList.remove('open'); bk = null; sync(); return; }
      if (e.target.hasAttribute('data-bok') && bk) {
        const node = blockNode();
        if (bk.el) { if (node) bk.el.replaceWith(node); else bk.el.remove(); }
        else if (node) { // execCommand 대신 직접 넣어요 (브라우저가 코드를 바꾸지 않게)
          let r = bk.range && area.contains(bk.range.startContainer) ? bk.range : null;
          if (!r) { r = document.createRange(); r.selectNodeContents(area); r.collapse(false); }
          r.deleteContents(); const br = document.createElement('br'); r.insertNode(br); r.insertNode(node);
          const s = getSelection(), after = document.createRange(); after.setStartAfter(br); after.collapse(true); s.removeAllRanges(); s.addRange(after); saved = after.cloneRange();
        }
        lockBlocks(area); blk.classList.remove('open'); bk = null; sync();
      }
    });
    blk.addEventListener('keydown', e => { if (e.key === 'Escape') { blk.classList.remove('open'); bk = null; } });
    area.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('.mdb:not(.md-all), .hb');
      if (b && area.contains(b)) { e.preventDefault(); openBlk(b.classList.contains('hb') ? 'html' : 'md', b); }
    });

    return {
      setHTML,
      // 사이트에서 줄바꿈이 보이는 방식에 맞춰요 (LOG는 글 안의 줄바꿈이 그대로 보여요)
      setMode(ws) { area.style.whiteSpace = ws; },
      getHTML: () => mode === 'html' ? ta.value : mode === 'md' ? mdHTML() : getHTML(),
      isEmpty() { const h = this.getHTML(); return !h.replace(/<br\s*\/?>|&nbsp;|\s/g, '').length; },
      clear() { setHTML(''); },
      // 본문 안 새 사진을 올리고 진짜 경로로 바꾼 최종 HTML을 돌려줘요
      async finalize(upload) {
        if (mode === 'md') return mdHTML();
        if (mode === 'html') await setModeTo('rich');
        const imgs = [...area.querySelectorAll('img[data-pending]')];
        for (let i = 0; i < imgs.length; i++) {
          const img = imgs[i], id = img.dataset.pending, f = pending.get(id);
          if (!f) continue;
          const path = await upload(f, i + 1, imgs.length);
          img.removeAttribute('data-pending'); img.dataset.orig = path; img.setAttribute('src', base + path);
          pending.delete(id);
        }
        sync();
        return getHTML();
      }
    };
  }
  window.RichEditor = RichEditor;
})();
