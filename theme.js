/* 테마: config.js의 theme(색 조합·밝게/어둡게)를 화면에 입혀요.
   방문자가 위쪽 ☾/☀ 버튼으로 바꾼 밝기는 그 브라우저에 기억돼요. */
(function () {
  var C = window.SITE_CONFIG || {}, T = C.theme || {}, h = document.documentElement;
  var KEYS = ['bg', 'fg', 'muted', 'line', 'panel', 'soft', 'accent'];
  h.setAttribute('data-theme', T.preset || 'basic');
  function wanted() {
    var m = null;
    if (T.toggle !== false) { try { m = localStorage.getItem('theme_mode'); } catch (e) {} }
    m = m || T.mode || 'light';
    if (m === 'auto') m = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    return m === 'dark' ? 'dark' : 'light';
  }
  function apply(m) {
    h.setAttribute('data-mode', m);
    var c = T.colors || {};
    // 직접 고른 색: 밝은 화면에서는 전부, 어두운 화면에서는 강조색만 써요
    KEYS.forEach(function (k) { if (c[k] && (m === 'light' || k === 'accent')) h.style.setProperty('--' + k, c[k]); else h.style.removeProperty('--' + k); });
  }
  apply(wanted());
  window.SiteTheme = {
    mode: function () { return h.getAttribute('data-mode'); },
    set: function (m) { try { localStorage.setItem('theme_mode', m); } catch (e) {} apply(m); }
  };
})();
