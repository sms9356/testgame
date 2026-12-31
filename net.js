// 네트워크 부하 완화 (index.html <head> 맨 앞에서 동기 실행 · 일반 스크립트)
// 1) 서비스 워커(sw.js) 등록: 버전(?v=)별 캐시 — 재방문 · 새로고침 때 에셋을 다시 받지 않는다.
//    http(s) 배포본에서만 켠다. localhost 는 개발 중 수정이 바로 보이도록 기본 끔(?sw 로 켬) · ?nosw 는 어디서나 끔.
//    데스크톱(app://) 은 serviceWorker 를 쓰지 않는다.
// 2) fetch 감싸기: 같은 주소의 동시 요청은 한 번만 받아 나눠 주고(in-flight dedupe),
//    서버가 바쁠 때(네트워크 오류 · 408/429/5xx) 지수 백오프로 다시 시도하며, 서비스 워커가 없을 때는 동시 요청 수를 제한한다.
(function () {
  if (typeof window === 'undefined' || window.__netLayer) return;
  window.__netLayer = true;
  var cur = document.currentScript && document.currentScript.src || '';
  var ver = (cur.match(/[?&]v=([^&]+)/) || [])[1] || '0';
  var qs = location.search, local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var swOn = /^https?:$/.test(location.protocol) && 'serviceWorker' in navigator && !/[?&]nosw\b/.test(qs) && (!local || /[?&]sw\b/.test(qs));
  if (swOn) {
    // 새 워커는 설치 뒤 대기한다(sw.js). 넘겨받기(skipWaiting)는 세 경우에만:
    //  (1) 이 페이지가 막 열렸고(게임 시작 전) 예전 워커가 잡고 있을 때 → 로딩을 멈추고 넘겨받은 뒤(또는 8초 뒤) 한 번 새로고침
    //  (2) 플레이 중 새 버전이 설치되면 배너 '새 버전이 있습니다 — 저장 후 새로고침' → 플레이어가 누르고 저장(window.__saveForUpdate)된 뒤에만
    //  (3) (1)에서 8초 안에 설치가 안 끝나 새 페이지가 예전 워커 아래에서 시작했을 때: 설치가 끝나는 대로 새로고침 없이 조용히 넘겨받는다
    //      (페이지와 워커가 같은 판이 되므로 섞이지 않는다 — 그러지 않으면 창을 닫을 때까지 새 코드가 예전 그림 · 모형을 받는다)
    //  플레이 중에는 절대 저장 없이 새로고침하지 않는다.
    var verOf = function (w) { return w && ((w.scriptURL.match(/[?&]v=([^&]+)/) || [])[1]); };
    var older = function (w) { return Number(verOf(w)) < Number(ver); }, newer = function (w) { return Number(verOf(w)) > Number(ver); };   // 이 페이지보다 예전 판 · 새 판의 워커인가
    var ctl = navigator.serviceWorker.controller, ctlVer = verOf(ctl), behind = !!ctl && older(ctl);   // behind: 새 페이지를 예전 워커가 잡고 있다
    var once = false; try { once = sessionStorage.getItem('swBump') === ver; } catch (e) { /* ignore */ }
    var bootSwap = !!(ctl && ctlVer !== ver && !once), wantReload = false, startedWithCtl = !!ctl;
    var asked = false, skip = function (w) { if (w) try { asked = true; w.postMessage({ type: 'skipWaiting' }); } catch (e) { /* ignore */ } };
    var again = function () { if (wantReload) { wantReload = false; location.reload(); } };   // 새로고침은 한 번만
    if (bootSwap) {
      try { sessionStorage.setItem('swBump', ver); } catch (e) { /* ignore */ }
      try { window.stop(); } catch (e) { /* ignore */ }
      // 8초가 되었을 때 이미 넘겨받는 중이면 그 끝(controllerchange)을 8초까지 더 기다린다: 워커가 바뀌는 한가운데서 새로고침하면 페이지가 영영 뜨지 않는 때가 있었다
      wantReload = true; setTimeout(function () { if (asked) setTimeout(again, 8000); else again(); }, 8000);
    }
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      var c = navigator.serviceWorker.controller;
      if (wantReload) { if (!older(c)) again(); return; }   // 예전 판의 워커로 바뀐 것이면 우리 판을 더 기다린다
      // 다른 탭이 먼저 새 버전으로 넘겨받았다: 이 탭은 새로고침하지 않고(예전 ?v 요청은 sw 가 직전 캐시에서 준다) 배너만 띄운다
      if (startedWithCtl && !applying && newer(c)) showBanner(null);
    });
    var watch = function (reg) {
      var offer = function (w) {
        if (!w || older(w)) return;   // 배포 뒤 브라우저가 예전 주소(sw.js?v=<이전>)를 다시 읽어 깔아 둔 것: 넘겨받게 해도 소용없다 — 우리 판이 곧 설치된다
        if (bootSwap || (behind && verOf(w) === ver)) { skip(w); return; }
        if (navigator.serviceWorker.controller) showBanner(reg); else skip(w);   // 컨트롤러가 없으면(첫 방문) 바로 넘겨받는다
      };
      var seen = null, track = function (w) {
        if (!w || w === seen) return; seen = w;
        w.addEventListener('statechange', function () { if (w.state === 'installed') offer(w); });
      };
      if (reg.waiting) offer(reg.waiting);
      track(reg.installing);   // 새로고침하기 전의 페이지가 시작한 설치가 아직 도는 중이면 updatefound 는 이미 지나갔다
      reg.addEventListener('updatefound', function () { track(reg.installing); });
      // 오래 켜 둔 탭도 새 버전을 알아채도록 30분마다 · 탭으로 돌아올 때 확인: sw.js 본문은 버전마다 같을 수 있어 reg.update() 로는
      // 못 알아챈다 → index.html(네트워크)의 net.js?v= 를 읽어 다르면 그 버전의 sw.js?v= 를 등록(설치 → 대기 → 배너)
      var check = function () {
        fetch('index.html', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
          var nv = (t.match(/net\.js\?v=(\d+)/) || [])[1];
          if (nv && nv !== ver && Number(nv) > Number(ver)) navigator.serviceWorker.register('sw.js?v=' + nv).catch(function () {});
          else reg.update().catch(function () {});
        }).catch(function () {});
      };
      window.__checkUpdate = check;
      setInterval(check, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
    };
    navigator.serviceWorker.register('sw.js?v=' + ver).then(watch).catch(function () {});
    // 이 탭의 버전을 워커에 알린다(?v= 없는 요청도 예전 탭이면 예전 캐시에서 받게) — 지금 · 컨트롤러가 바뀔 때마다
    var hello = function () { try { var c = navigator.serviceWorker.controller; if (c) c.postMessage({ type: 'hello', v: ver }); } catch (e) { /* ignore */ } };
    hello(); navigator.serviceWorker.addEventListener('controllerchange', hello); setInterval(hello, 20000);   // 워커가 쉬다 다시 뜨면 기억을 잃는다
    // 첫 방문: 워커가 페이지를 넘겨받기 전에 받은 파일(HTML · CSS · 폰트 · 첫 모듈)은 워커 캐시에 없다 →
    // 넘겨받은 직후 그 목록을 보내 브라우저 HTTP 캐시에서 옮겨 담게 한다(대개 서버 왕복 없음).
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController) return; hadController = true;
      setTimeout(function () {
        try {
          var urls = performance.getEntriesByType('resource').map(function (e) { return e.name; })
            .filter(function (u) { return u.indexOf(location.origin + '/') === 0 && !/\.html?(\?|$)|\/(\?|$)|\/music\//.test(u); });
          var c = navigator.serviceWorker.controller; if (c) c.postMessage({ type: 'warm', urls: urls });
        } catch (e) { /* ignore */ }
      }, 4000);
    });
  } else if (/^https?:$/.test(location.protocol) && 'serviceWorker' in navigator) {
    // 꺼진 환경에서 예전에 등록된 워커가 남아 있으면 정리한다(개발 중 오래된 캐시 방지)
    try { navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { if (/\/sw\.js/.test((r.active || r.installing || r.waiting || {}).scriptURL || '')) r.unregister(); }); }).catch(function () {}); } catch (e) { /* ignore */ }
  }


  // ── 업데이트 배너(4개 언어) — 저장 없이 새로고침하지 않는다 ─────────────────
  var T = {
    ko: ['새 버전이 있습니다 — 저장 후 새로고침', '저장 후 새로고침', '나중에', '지금은 저장할 수 없습니다. 안전한 곳에서 다시 눌러 주세요.'],
    en: ['A new version is available — save, then reload', 'Save & reload', 'Later', "Can't save right now. Try again somewhere safe."],
    ja: ['新しいバージョンがあります — セーブしてから再読み込み', 'セーブして再読み込み', 'あとで', '今はセーブできません。安全な場所でもう一度押してください。'],
    zh: ['有新版本 — 保存后刷新', '保存并刷新', '稍后', '现在无法保存，请到安全的地方再试。']
  };
  function langCode() { try { var l = JSON.parse(localStorage.getItem('haegyo_set') || '{}').lang; return T[l] ? l : 'ko'; } catch (e) { return 'ko'; } }
  var bannerEl = null, bannerReg = null, applying = false;
  function showBanner(reg) {
    if (reg) bannerReg = reg;
    var mount = function () {
      if (!document.body) { setTimeout(mount, 500); return; }
      var t = T[langCode()];
      if (!bannerEl) {
        bannerEl = document.createElement('div'); bannerEl.id = 'updateBanner'; bannerEl.setAttribute('role', 'status');
        bannerEl.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483000;max-width:min(92vw,420px);background:rgba(12,14,18,.94);color:#e8e6e1;border:1px solid rgba(255,255,255,.18);border-radius:8px;padding:10px 12px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5)';
        bannerEl.innerHTML = '<div class="ub-msg"></div><div class="ub-err" style="color:#f0b07a;font-size:12px;margin-top:4px;display:none"></div><div style="margin-top:8px;display:flex;gap:8px;justify-content:flex-end"><button class="ub-later" style="background:none;border:1px solid #555;color:#bbb;border-radius:5px;padding:4px 10px;cursor:pointer"></button><button class="ub-go" style="background:#c9a24a;border:0;color:#111;border-radius:5px;padding:4px 10px;cursor:pointer;font-weight:600"></button></div>';
        bannerEl.querySelector('.ub-later').onclick = function () { bannerEl.style.display = 'none'; };
        bannerEl.querySelector('.ub-go').onclick = applyUpdate;
        document.body.appendChild(bannerEl);
      }
      bannerEl.querySelector('.ub-msg').textContent = t[0]; bannerEl.querySelector('.ub-go').textContent = t[1]; bannerEl.querySelector('.ub-later').textContent = t[2];
      bannerEl.style.display = '';
    };
    mount();
  }
  // 저장(게임이 window.__saveForUpdate 제공: 저장했거나 저장할 게 없으면 true, 저장 못 하면 false) → 새 워커 넘겨받기 → 새로고침
  function applyUpdate() {
    var ok = true;
    try { if (typeof window.__saveForUpdate === 'function') ok = window.__saveForUpdate() !== false; } catch (e) { ok = false; }
    if (!ok) { if (bannerEl) { var er = bannerEl.querySelector('.ub-err'); er.textContent = T[langCode()][3]; er.style.display = ''; } return false; }
    applying = true;
    var w = bannerReg && bannerReg.waiting, done = false, go = function () { if (!done) { done = true; location.reload(); } };
    if (w) { navigator.serviceWorker.addEventListener('controllerchange', go); w.postMessage({ type: 'skipWaiting' }); setTimeout(go, 4000); }
    else go();   // 이미 다른 탭이 넘겨받았다
    return true;
  }
  window.__updateBanner = { show: showBanner, apply: applyUpdate };

  var orig = window.fetch && window.fetch.bind(window);
  if (!orig) return;
  // 3) 분산 받기(선택): 정적 에셋(assets/)을 원 서버와 jsDelivr(GitHub 저장소 미러)에 나눠 받는다. 미러가 실패하거나 200 이 아니면 원 서버로.
  //    미러 주소는 고정된 커밋(ref)이 있어야 내용이 배포본과 같다 → <meta name="cdn-ref" content="<커밋 SHA>"> 가 있을 때만 켠다
  //    (github.io 배포본에서 기본 켬 · ?nocdn 끔 · ?cdn 은 localhost 에서도). 파일마다 경로 해시로 한쪽을 정해 브라우저 캐시가 갈리지 않게 한다.
  var CDN = (function () {
    try {
      var m = document.querySelector('meta[name="cdn-ref"]'), ref = m && m.content && m.content.trim();
      var repo = (document.querySelector('meta[name="cdn-repo"]') || {}).content || 'sms9356/testgame';
      if (!/^https?:$/.test(location.protocol)) return null;   // 데스크톱(app:// · file:) 은 로컬 디스크에서 읽는다 — 미러 없음
      if (!ref || !/^[0-9a-f]{7,40}$/i.test(ref) || /[?&]nocdn\b/.test(qs)) return null;
      if (!/\.github\.io$/.test(location.hostname) && !/[?&]cdn\b/.test(qs)) return null;
      var base = location.pathname.replace(/[^/]*$/, '');
      return { root: 'https://cdn.jsdelivr.net/gh/' + repo + '@' + ref + '/', base: base, bad: 0 };
    } catch (e) { return null; }
  })();
  window.__cdn = CDN;
  var cdnPick = function (u) {   // assets/ 아래 GET 만, 경로 해시로 절반 · 미러가 3번 실패하면 이번 세션은 끈다
    if (!CDN || CDN.bad >= 3 || u.origin !== location.origin || u.pathname.indexOf(CDN.base + 'assets/') !== 0) return null;
    var p = u.pathname.slice(CDN.base.length), h = 0; for (var i = 0; i < p.length; i++) h = (h * 31 + p.charCodeAt(i)) | 0;
    return (h & 1) ? CDN.root + p : null;
  };
  var inflight = new Map(), queue = [], active = 0;
  var LIMIT = 8, TRIES = 4;
  var controlled = function () { return !!(navigator.serviceWorker && navigator.serviceWorker.controller); };
  var acquire = function () { if (controlled() || active < LIMIT) { active++; return Promise.resolve(); } return new Promise(function (r) { queue.push(r); }); };
  var release = function () { active--; var n = queue.shift(); if (n) { active++; n(); } };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var retryable = function (s) { return s === 408 || s === 429 || s >= 500; };
  function attempt(url, init, n) {
    return acquire().then(function () {
      return orig(url, init).then(function (r) { release(); return r; }, function (e) { release(); throw e; });
    }).then(function (r) {
      if (retryable(r.status) && n + 1 < TRIES) return wait(400 * Math.pow(3, n) + Math.random() * 250).then(function () { return attempt(url, init, n + 1); });
      return r;
    }, function (e) {
      if (n + 1 < TRIES && !(e && e.name === 'AbortError')) return wait(400 * Math.pow(3, n) + Math.random() * 250).then(function () { return attempt(url, init, n + 1); });
      throw e;
    });
  }
  window.fetch = function (input, init) {
    try {
      var isReq = typeof Request !== 'undefined' && input instanceof Request;
      var method = ((init && init.method) || (isReq && input.method) || 'GET').toUpperCase();
      var hasHeaders = (init && init.headers) || (isReq && [...input.headers.keys()].length);
      var u = new URL(isReq ? input.url : String(input), location.href);
      if (method !== 'GET' || (init && (init.body || init.signal)) || isReq || hasHeaders || u.origin !== location.origin) return orig(input, init);
      var mirror = cdnPick(u);
      var key = u.href + '|' + ((init && init.cache) || '') + '|' + ((init && init.credentials) || '');
      var shared = inflight.get(key);
      if (!shared) {
        shared = mirror ? orig(mirror, { mode: 'cors', credentials: 'omit' }).then(function (r) { if (r.ok) return r; CDN.bad++; return attempt(u.href, init, 0); }, function () { CDN.bad++; return attempt(u.href, init, 0); }) : attempt(u.href, init, 0);
        inflight.set(key, shared);
        var drop = function () { inflight.delete(key); };
        shared.then(drop, drop);
      }
      // 각 호출자는 원본의 복제본을 받는다(원본 본문은 아무도 읽지 않으므로 언제든 복제 가능)
      return shared.then(function (r) { return r.clone(); });
    } catch (e) { return orig(input, init); }
  };
})();
