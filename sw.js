/* 오프라인 실행용 서비스 워커.
   등록만으로는 아무것도 받지 않는다. 메인 화면에서 설치(또는 받기) 버튼을 누르면 'offline-download' 메시지가 오고,
   그때 모든 페이지·스크립트·악기 샘플과, 화면 글자에 필요한 웹 폰트 조각을 기기에 저장한다.
   그 뒤로는 저장본으로 바로 응답하고, 온라인이면 뒤에서 새 버전을 받아 다음에 열 때 반영한다.
   파일을 추가·삭제하면 아래 목록도 고친다 (tests/sw.test.js 가 저장소와 맞는지 검사한다). */
'use strict';
var CACHE = 'inkplay-v1';
var CORE = [
  'bounce.html',
  'charpaint.js',
  'offline.js',
  'garden.html',
  'garden3d.html',
  'gaze.html',
  'glide.html',
  'index.html',
  'slash.html',
  'sling.html',
  'synth.html',
  'vendor/matter.min.js',
  'vendor/three.core.min.js',
  'vendor/three.module.min.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
];
var SAMPLES = [
  'samples/flute/A4.flac',
  'samples/flute/A5.flac',
  'samples/flute/A6.flac',
  'samples/flute/C4.flac',
  'samples/flute/C5.flac',
  'samples/flute/C6.flac',
  'samples/flute/C7.flac',
  'samples/flute/E4.flac',
  'samples/flute/E5.flac',
  'samples/flute/E6.flac',
  'samples/guitar/As2.flac',
  'samples/guitar/As3.flac',
  'samples/guitar/As4.flac',
  'samples/guitar/C3.flac',
  'samples/guitar/C4.flac',
  'samples/guitar/C5.flac',
  'samples/guitar/D2.flac',
  'samples/guitar/D3.flac',
  'samples/guitar/D4.flac',
  'samples/guitar/D5.flac',
  'samples/guitar/E2.flac',
  'samples/guitar/E3.flac',
  'samples/guitar/E4.flac',
  'samples/guitar/Fs2.flac',
  'samples/guitar/Fs3.flac',
  'samples/guitar/Fs4.flac',
  'samples/guitar/Gs2.flac',
  'samples/guitar/Gs3.flac',
  'samples/guitar/Gs4.flac',
  'samples/harmonica/C4.flac',
  'samples/harmonica/C5.flac',
  'samples/harmonica/C6.flac',
  'samples/harmonica/C7.flac',
  'samples/harmonica/E4.flac',
  'samples/harmonica/E5.flac',
  'samples/harmonica/E6.flac',
  'samples/harmonica/G5.flac',
  'samples/harmonica/G6.flac',
  'samples/piano/A1.flac',
  'samples/piano/A2.flac',
  'samples/piano/A3.flac',
  'samples/piano/A4.flac',
  'samples/piano/A5.flac',
  'samples/piano/A6.flac',
  'samples/piano/C1.flac',
  'samples/piano/C2.flac',
  'samples/piano/C3.flac',
  'samples/piano/C4.flac',
  'samples/piano/C5.flac',
  'samples/piano/C6.flac',
  'samples/piano/C7.flac',
  'samples/piano/Ds1.flac',
  'samples/piano/Ds2.flac',
  'samples/piano/Ds3.flac',
  'samples/piano/Ds4.flac',
  'samples/piano/Ds5.flac',
  'samples/piano/Ds6.flac',
  'samples/piano/Fs1.flac',
  'samples/piano/Fs2.flac',
  'samples/piano/Fs3.flac',
  'samples/piano/Fs4.flac',
  'samples/piano/Fs5.flac',
  'samples/piano/Fs6.flac',
  'samples/saxophone/A4.flac',
  'samples/saxophone/A5.flac',
  'samples/saxophone/As3.flac',
  'samples/saxophone/As4.flac',
  'samples/saxophone/B3.flac',
  'samples/saxophone/B4.flac',
  'samples/saxophone/C4.flac',
  'samples/saxophone/C5.flac',
  'samples/saxophone/Cs4.flac',
  'samples/saxophone/Cs5.flac',
  'samples/saxophone/D3.flac',
  'samples/saxophone/D4.flac',
  'samples/saxophone/D5.flac',
  'samples/saxophone/Ds3.flac',
  'samples/saxophone/Ds4.flac',
  'samples/saxophone/Ds5.flac',
  'samples/saxophone/E3.flac',
  'samples/saxophone/E4.flac',
  'samples/saxophone/E5.flac',
  'samples/saxophone/F3.flac',
  'samples/saxophone/F4.flac',
  'samples/saxophone/F5.flac',
  'samples/saxophone/Fs3.flac',
  'samples/saxophone/Fs4.flac',
  'samples/saxophone/Fs5.flac',
  'samples/saxophone/G3.flac',
  'samples/saxophone/G4.flac',
  'samples/saxophone/G5.flac',
  'samples/saxophone/Gs3.flac',
  'samples/saxophone/Gs4.flac',
  'samples/saxophone/Gs5.flac',
];
var FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
var MATCH = { ignoreSearch: true, ignoreVary: true };   // 우리 파일용
var FONT_MATCH = { ignoreVary: true };                    // 폰트 CSS 는 ?family=… 로 구분되므로 쿼리를 본다

function tell(msg) {
  return self.clients.matchAll({ includeUncontrolled: true, type: 'window' }).then(function (cs) {
    cs.forEach(function (c) { c.postMessage(msg); });
  });
}
function pool(items, n, fn) {           // 한 번에 n개씩 처리
  var i = 0;
  function next() { return i < items.length ? fn(items[i++]).then(next) : Promise.resolve(); }
  var runs = [];
  for (var k = 0; k < n; k++) runs.push(next());
  return Promise.all(runs);
}
function get(url, opts) {
  return fetch(url, opts).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r; });
}

/* 폰트: 페이지들이 쓰는 글자를 모아, 그 글자가 들어 있는 조각(unicode-range)만 받는다. 실패해도 설치는 계속한다. */
function parseRange(s) {
  return s.split(',').map(function (p) {
    var m = /U\+([0-9A-Fa-f?]+)(?:-([0-9A-Fa-f]+))?/.exec(p);
    if (!m) return null;
    if (m[1].indexOf('?') >= 0) return [parseInt(m[1].replace(/\?/g, '0'), 16), parseInt(m[1].replace(/\?/g, 'F'), 16)];
    var a = parseInt(m[1], 16);
    return [a, m[2] ? parseInt(m[2], 16) : a];
  }).filter(Boolean);
}
function cacheFonts(cache, texts) {
  var chars = {}, cssUrls = {};
  texts.forEach(function (t) {
    for (var i = 0; i < t.length; i++) chars[t.charCodeAt(i)] = 1;
    (t.match(/https:\/\/fonts\.googleapis\.com\/css2[^"']+/g) || []).forEach(function (u) { cssUrls[u] = 1; });
  });
  var codes = Object.keys(chars).map(Number);
  return Promise.all(Object.keys(cssUrls).map(function (cssUrl) {
    return get(cssUrl).then(function (r) {
      return Promise.all([r.clone().text(), cache.put(cssUrl, r)]);
    }).then(function (a) {
      var files = {};
      (a[0].match(/@font-face\s*\{[^}]*\}/g) || []).forEach(function (block) {
        var src = /url\(([^)]+)\)/.exec(block), ur = /unicode-range:\s*([^;]+);/.exec(block);
        if (!src) return;
        var ranges = ur ? parseRange(ur[1]) : null;
        var need = !ranges || codes.some(function (c) { return ranges.some(function (g) { return c >= g[0] && c <= g[1]; }); });
        if (need) files[src[1].replace(/["']/g, '')] = 1;
      });
      return pool(Object.keys(files), 6, function (u) {
        return cache.match(u, FONT_MATCH).then(function (hit) {
          return hit || get(u).then(function (r) { return cache.put(u, r); });
        }).catch(function () {});
      });
    }).catch(function () {});
  }));
}

/* 전부 받기. 끝나면 READY 표시를 남긴다. */
var READY = 'offline-ready';
function download(cache) {
  var total = CORE.length + SAMPLES.length, done = 0, texts = [];
  function step() { done++; if (done % 4 === 0 || done === total) tell({ type: 'offline-progress', done: done, total: total }); }
  return pool(CORE, 6, function (f) {
    return get(f, { cache: 'reload' }).then(function (r) {
      var keep = /\.html$|^charpaint\.js$/.test(f) ? r.clone().text().then(function (t) { texts.push(t); }) : Promise.resolve();
      return Promise.all([keep, cache.put(f, r)]);
    }).then(step);
  }).then(function () {
    return pool(SAMPLES, 6, function (f) {          // 샘플은 바뀌지 않으므로 이미 있으면 다시 받지 않는다
      return cache.match(f, MATCH).then(function (hit) {
        return hit || get(f).then(function (r) { return cache.put(f, r); });
      }).then(step);
    });
  }).then(function () {
    return cacheFonts(cache, texts);
  }).then(function () {
    return cache.put(READY, new Response('1'));
  });
}
function isDone(cache) {
  return cache.match(READY).then(function (mark) {
    if (mark) return true;                           // 표시가 생기기 전 버전에서 받아 둔 기기는 파일로 확인한다
    return Promise.all(CORE.concat(SAMPLES).map(function (f) { return cache.match(f, MATCH); }))
      .then(function (all) { return all.every(Boolean); });
  });
}
var job = null;                                      // 진행 중인 받기 (겹쳐 돌지 않게)
function run() {
  if (!job) job = caches.open(CACHE).then(download).then(function () {
    job = null; return tell({ type: 'offline-done' });
  }, function () {
    job = null; return tell({ type: 'offline-failed' });
  });
  return job;
}

/* 새 버전 설치: 이미 받아 둔 기기에서만 목록을 다시 맞춘다. 처음 온 기기는 버튼을 누를 때까지 받지 않는다. */
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(isDone).then(function (done) {
    return done ? run() : null;
  }).catch(function () {}).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('message', function (e) {
  var type = (e.data || {}).type, src = e.source;
  if (type === 'offline-download') e.waitUntil(run());
  else if (type === 'offline-status') e.waitUntil(caches.open(CACHE).then(isDone).then(function (done) {
    src.postMessage({ type: 'offline-status', done: done, busy: !!job });
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var same = url.origin === self.location.origin;
  if (!same && FONT_HOSTS.indexOf(url.hostname) < 0) return;
  var key = same && /\/$/.test(url.pathname) ? url.pathname + 'index.html' : req;
  var fresh = function (cache) {
    return fetch(req).then(function (r) {
      if (r.ok || r.type === 'opaque') cache.put(key, r.clone());
      return r;
    });
  };
  e.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(key, same ? MATCH : FONT_MATCH).then(function (hit) {
      var fixed = !same || url.pathname.indexOf('/samples/') >= 0;      // 폰트와 샘플은 저장본을 그대로 쓴다
      if (hit && fixed) return hit;
      var net = fresh(cache);
      if (!hit) return net;
      e.waitUntil(net.catch(function () {}));                           // 저장본으로 답하고 뒤에서 갱신
      return hit;
    });
  }));
});
