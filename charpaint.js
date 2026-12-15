/* 내 캐릭터 그림판 (GLIDE · SLING · BOUNCE 공용)
   그림 한 장을 기기에 저장해 두고, 게임마다 기본 방울 대신 그 그림을 그린다.
   판정은 바꾸지 않는다: 그림판의 점선 원이 게임의 원 판정과 같은 크기다.
   외부 라이브러리 없음. window.InkChar 하나만 내보낸다. */
(function () {
  'use strict';
  var SIZE = 512;          // 그림 한 변(px)
  var HIT = 0.38;          // 판정 원 반지름 / 그림 한 변
  var K_ART = 'inkwave.char', K_USE = 'inkwave.char.use.', K_FACE = 'inkwave.char.face';
  var COLORS = ['#2E3B36', '#F7F4E8', '#8de3c1', '#3F5F8A', '#B5544A', '#D9AC4C', '#6B5596', '#f08a6c'];
  var COLOR_NAMES = ['먹색', '흰색', '민트', '파랑', '빨강', '노랑', '보라', '살구'];
  var WIDTHS = [{ n: '얇게', w: 8 }, { n: '보통', w: 18 }, { n: '굵게', w: 38 }];
  var BACKS = [{ n: '종이', c: '#F7F4E8' }, { n: '청록', c: '#142a29' }];

  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- 저장된 그림 ---------- */
  var art = document.createElement('canvas'); art.width = art.height = SIZE;
  var actx = art.getContext('2d');
  var has = false, use = {}, face = load(K_FACE) === '1';
  (function () {
    var d = load(K_ART);
    if (!d || d.indexOf('data:image/png') !== 0) return;
    var im = new Image();
    im.onload = function () { actx.clearRect(0, 0, SIZE, SIZE); actx.drawImage(im, 0, 0, SIZE, SIZE); };
    im.onerror = function () { has = false; };
    has = true; im.src = d;
  })();
  function active(game) {
    if (!has) return false;
    if (!(game in use)) use[game] = load(K_USE + game) === '1';
    return use[game];
  }
  function setActive(game, on) { use[game] = !!on; store(K_USE + game, on ? '1' : '0'); }

  /* 판정 원(중심 x,y 반지름 r)에 맞춰 그림을 그린다. 그림을 쓰지 않는 게임이면 false. */
  function draw(g, game, x, y, r, o) {
    if (!active(game)) return false;
    o = o || {};
    var half = r / HIT;
    g.save();
    g.translate(x, y);
    if (o.rot) g.rotate(o.rot);
    if (o.sx || o.sy) g.scale(o.sx || 1, o.sy || 1);
    if (o.alpha != null) g.globalAlpha = o.alpha;
    g.drawImage(art, -half, -half, half * 2, half * 2);
    g.restore();
    return true;
  }

  /* ---------- 그림판 ---------- */
  var CSS = [
    '.cp{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:10px;background:var(--cp-back);-webkit-user-select:none;user-select:none}',
    '.cp[hidden]{display:none}',
    '.cp.paper{--cp-bg:#F7F4E8;--cp-text:#2E3B36;--cp-line:rgba(46,59,54,.28);--cp-accent:#527A60;--cp-on:#F7F4E8;--cp-back:rgba(46,59,54,.5)}',
    '.cp.teal{--cp-bg:#1a3433;--cp-text:#e6f2ec;--cp-line:#3b5f5b;--cp-accent:#8de3c1;--cp-on:#142a29;--cp-back:rgba(8,18,17,.72)}',
    '.cp-box{background:var(--cp-bg);color:var(--cp-text);border:1.5px solid var(--cp-line);border-radius:16px;padding:14px 16px 16px;max-width:100%;max-height:100%;overflow:auto;touch-action:pan-y;display:grid;gap:10px 18px;grid-template-columns:auto;font-size:14px;line-height:1.4}',
    '.cp-head{display:flex;align-items:center;justify-content:space-between;gap:12px;grid-column:1/-1}',
    '.cp-head h2{margin:0;font:inherit;font-size:19px;font-weight:700}',
    '.cp-wrap{position:relative;width:min(84vw,40vh,400px);aspect-ratio:1;border:1.5px solid var(--cp-line);border-radius:12px;overflow:hidden;justify-self:center}',
    '.cp-wrap canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:crosshair}',
    '.cp-guide{position:absolute;left:12%;top:12%;width:76%;height:76%;border-radius:50%;border:2px dashed rgba(128,128,128,.75);pointer-events:none}',
    '.cp-side{display:flex;flex-direction:column;gap:8px;min-width:0;width:min(84vw,400px);justify-self:center}',
    '.cp-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}',
    '.cp-row>span{flex:0 0 38px;font-size:12px;opacity:.75}',
    '.cp button{font:inherit;font-size:13px;color:var(--cp-text);background:transparent;border:1.5px solid var(--cp-line);border-radius:9px;padding:8px 11px;cursor:pointer;min-height:36px}',
    '.cp button:hover{border-color:var(--cp-accent)}',
    '.cp button:disabled{opacity:.4;cursor:default}',
    '.cp button[aria-pressed="true"]{border-color:var(--cp-accent);box-shadow:inset 0 0 0 1.5px var(--cp-accent)}',
    '.cp button:focus-visible,.cp input:focus-visible{outline:3px solid var(--cp-accent);outline-offset:2px}',
    '.cp .cp-sw{width:32px;height:32px;min-height:0;padding:0;border-radius:50%}',
    '.cp .cp-sw[aria-pressed="true"]{box-shadow:0 0 0 2px var(--cp-bg),0 0 0 4.5px var(--cp-accent)}',
    '.cp input[type=color]{width:34px;height:34px;padding:0;border:1.5px solid var(--cp-line);border-radius:9px;background:transparent;cursor:pointer}',
    '.cp .cp-wd{width:40px;padding:0;display:flex;align-items:center;justify-content:center}',
    '.cp .cp-wd i{display:block;border-radius:50%;background:var(--cp-text)}',
    '.cp .cp-pv{padding:4px 8px 4px 4px;display:flex;align-items:center;gap:7px}',
    '.cp .cp-pv canvas{position:static;width:40px;height:40px;border-radius:6px;display:block}',
    '.cp label{display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer}',
    '.cp label input{width:18px;height:18px;accent-color:var(--cp-accent)}',
    '.cp-msg{margin:0;font-size:12.5px;min-height:1.4em;opacity:.85;grid-column:1/-1}',
    '.cp-foot{display:flex;gap:8px;margin-top:auto}',
    '.cp-foot button{flex:1;padding:11px 8px;font-size:14px}',
    '.cp .cp-main{background:var(--cp-accent);border-color:var(--cp-accent);color:var(--cp-on);font-weight:700}',
    '@media (min-width:720px) and (min-aspect-ratio:1/1){.cp-box{grid-template-columns:auto minmax(250px,300px)}.cp-wrap{width:min(50vw,64vh,400px)}.cp-side{width:auto;justify-self:stretch}}'
  ].join('\n');

  var ui = null, opts = null, isOpen = false, lastFocus = null;
  var tool = 'brush', color = COLORS[0], widthIx = 1, backIx = 0;
  var undo = [], stroke = null, penSeen = false;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function btn(text, cls, fn) {
    var b = el('button', cls, text); b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function row(label) { var r = el('div', 'cp-row'); r.appendChild(el('span', '', label)); return r; }

  function build() {
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    var root = el('div', 'cp'); root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', '내 캐릭터 그리기');
    var box = el('div', 'cp-box'); root.appendChild(box);

    var head = el('div', 'cp-head');
    head.appendChild(el('h2', '', '내 캐릭터 그리기'));
    var x = btn('취소', '', function () { close(false); });
    head.appendChild(x); box.appendChild(head);
    var msg = el('p', 'cp-msg'); msg.setAttribute('role', 'status');
    box.appendChild(msg);

    var wrap = el('div', 'cp-wrap');
    var pc = el('canvas'); pc.width = pc.height = SIZE;
    pc.setAttribute('aria-label', '그림을 그리는 곳. 점선 원이 게임에서의 판정 크기입니다.');
    wrap.appendChild(pc); wrap.appendChild(el('div', 'cp-guide'));
    box.appendChild(wrap);

    var side = el('div', 'cp-side'); box.appendChild(side);

    var rTool = row('도구');
    var bBrush = btn('붓', '', function () { tool = 'brush'; sync(); });
    var bErase = btn('지우개', '', function () { tool = 'erase'; sync(); });
    var bUndo = btn('되돌리기', '', undoOnce);
    var bClear = btn('모두 지우기', '', function () { pushUndo(); pctx.clearRect(0, 0, SIZE, SIZE); changed(); });
    [bBrush, bErase, bUndo, bClear].forEach(function (b) { rTool.appendChild(b); });
    side.appendChild(rTool);

    var rCol = row('색'), sw = [];
    COLORS.forEach(function (c, i) {
      var b = btn('', 'cp-sw', function () { color = c; tool = 'brush'; sync(); });
      b.style.background = c; b.setAttribute('aria-label', COLOR_NAMES[i]);
      sw.push(b); rCol.appendChild(b);
    });
    var pick = el('input'); pick.type = 'color'; pick.value = '#ff7ab0'; pick.setAttribute('aria-label', '다른 색 고르기');
    pick.addEventListener('input', function () { color = pick.value; tool = 'brush'; sync(); });
    pick.addEventListener('click', function () { color = pick.value; tool = 'brush'; sync(); });
    rCol.appendChild(pick);
    side.appendChild(rCol);

    var rWid = row('굵기'), wd = [];
    WIDTHS.forEach(function (w, i) {
      var b = btn('', 'cp-wd', function () { widthIx = i; sync(); });
      var dot = el('i'); dot.style.width = dot.style.height = (5 + i * 6) + 'px';
      b.appendChild(dot); b.setAttribute('aria-label', '붓 굵기 ' + w.n);
      wd.push(b); rWid.appendChild(b);
    });
    var bFill = btn('동그라미 채우기', '', function () {
      pushUndo();
      pctx.globalCompositeOperation = 'source-over'; pctx.fillStyle = color;
      pctx.beginPath(); pctx.arc(SIZE / 2, SIZE / 2, SIZE * HIT, 0, 6.2832); pctx.fill();
      changed();
    });
    rWid.appendChild(bFill);
    side.appendChild(rWid);

    var rPv = row('배경'), pv = [];
    BACKS.forEach(function (b, i) {
      var t = btn('', 'cp-pv', function () { backIx = i; sync(); });
      var c = el('canvas'); c.width = c.height = 88;
      t.appendChild(c); t.appendChild(el('span', '', b.n));
      t.setAttribute('aria-label', b.n + ' 배경에서 보기');
      pv.push({ b: t, c: c }); rPv.appendChild(t);
    });
    side.appendChild(rPv);

    var faceLab = el('label'), faceBox = el('input'); faceBox.type = 'checkbox';
    faceLab.appendChild(faceBox); faceLab.appendChild(el('span', '', '그림 위에 눈·입 표정 얹기'));
    side.appendChild(faceLab);


    var foot = el('div', 'cp-foot');
    foot.appendChild(btn('기본 방울 쓰기', '', function () { finish(false); }));
    foot.appendChild(btn('저장하고 쓰기', 'cp-main', function () { finish(true); }));
    side.appendChild(foot);

    document.body.appendChild(root);
    var pctx = pc.getContext('2d', { willReadFrequently: true });
    ui = { root: root, wrap: wrap, pc: pc, pctx: pctx, bBrush: bBrush, bErase: bErase, bUndo: bUndo, sw: sw, pick: pick, wd: wd, pv: pv,
      faceLab: faceLab, faceBox: faceBox, msg: msg, close: x };

    /* ----- 그리기 입력 ----- */
    function pos(e) { var r = pc.getBoundingClientRect(); return { x: (e.clientX - r.left) * SIZE / r.width, y: (e.clientY - r.top) * SIZE / r.height }; }
    function lineW(e) {
      var p = e.pointerType === 'pen' ? (e.pressure > 0 ? e.pressure : 0.5) : 0.55;   // 필압이 없는 입력은 고정 굵기
      return WIDTHS[widthIx].w * (0.3 + 1.1 * p) * (tool === 'erase' ? 1.6 : 1);
    }
    function ink() {
      pctx.globalCompositeOperation = tool === 'erase' ? 'destination-out' : 'source-over';
      pctx.strokeStyle = pctx.fillStyle = tool === 'erase' ? '#000' : color;
      pctx.lineCap = 'round'; pctx.lineJoin = 'round';
    }
    function seg(e) {
      var p = pos(e), w = stroke.w + (lineW(e) - stroke.w) * 0.4;
      ink(); pctx.lineWidth = (stroke.w + w) / 2;
      pctx.beginPath(); pctx.moveTo(stroke.x, stroke.y); pctx.lineTo(p.x, p.y); pctx.stroke();
      stroke.x = p.x; stroke.y = p.y; stroke.w = w;
    }
    pc.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (e.pointerType === 'pen') penSeen = true;
      if (e.pointerType === 'touch' && penSeen) return;            // 펜을 쓰는 동안 손바닥 터치 무시
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (stroke) return;
      pushUndo();
      try { pc.setPointerCapture(e.pointerId); } catch (err) {}
      var p = pos(e), w = lineW(e);
      stroke = { id: e.pointerId, x: p.x, y: p.y, w: w };
      ink(); pctx.beginPath(); pctx.arc(p.x, p.y, w / 2, 0, 6.2832); pctx.fill();
      ui.msg.textContent = '';
    });
    pc.addEventListener('pointermove', function (e) {
      if (!stroke || e.pointerId !== stroke.id) return;
      var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      if (list && list.length) for (var i = 0; i < list.length; i++) seg(list[i]); else seg(e);
    });
    function end(e) {
      if (!stroke || e.pointerId !== stroke.id) return;
      stroke = null; changed();
    }
    pc.addEventListener('pointerup', end);
    pc.addEventListener('pointercancel', end);
    pc.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(false); }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undoOnce(); }
      else if (e.key === 'Tab') {   // 초점이 그림판 밖으로 나가지 않게 한다
        var f = root.querySelectorAll('button:not(:disabled),input'), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  function pushUndo() {
    undo.push(ui.pctx.getImageData(0, 0, SIZE, SIZE));
    if (undo.length > 12) undo.shift();
  }
  function undoOnce() {
    if (!undo.length || stroke) return;
    ui.pctx.putImageData(undo.pop(), 0, 0);
    changed();
  }
  function changed() { sync(); }
  function sync() {
    var i;
    ui.bBrush.setAttribute('aria-pressed', String(tool === 'brush'));
    ui.bErase.setAttribute('aria-pressed', String(tool === 'erase'));
    ui.bUndo.disabled = !undo.length;
    for (i = 0; i < ui.sw.length; i++) ui.sw[i].setAttribute('aria-pressed', String(tool === 'brush' && color === COLORS[i]));
    for (i = 0; i < ui.wd.length; i++) ui.wd[i].setAttribute('aria-pressed', String(widthIx === i));
    ui.wrap.style.background = BACKS[backIx].c;
    for (i = 0; i < ui.pv.length; i++) {
      var c = ui.pv[i].c, g = c.getContext('2d'), s = c.width;
      ui.pv[i].b.setAttribute('aria-pressed', String(backIx === i));
      g.fillStyle = BACKS[i].c; g.fillRect(0, 0, s, s);
      g.drawImage(ui.pc, s * 0.08, s * 0.08, s * 0.84, s * 0.84);
    }
  }
  function isBlank() {
    var d = ui.pctx.getImageData(0, 0, SIZE, SIZE).data, n = 0;
    for (var i = 3; i < d.length; i += 4) if (d[i] > 16 && ++n > 60) return false;
    return true;
  }

  function open(o) {
    if (isOpen) return;
    if (!ui) build();
    opts = o || {};
    isOpen = true; lastFocus = document.activeElement;
    ui.root.className = 'cp ' + (opts.theme === 'paper' ? 'paper' : 'teal');
    backIx = opts.theme === 'paper' ? 0 : 1;
    ui.pctx.globalCompositeOperation = 'source-over';
    ui.pctx.clearRect(0, 0, SIZE, SIZE);
    if (has) ui.pctx.drawImage(art, 0, 0);
    undo = []; stroke = null; tool = 'brush';
    ui.faceLab.hidden = !opts.face; ui.faceLab.style.display = opts.face ? '' : 'none';
    ui.faceBox.checked = face;
    ui.msg.textContent = '점선 원이 게임에서 부딪히는 크기예요. 세게 누르면 선이 굵어집니다.';
    ui.root.hidden = false;
    sync();
    ui.close.focus();
  }
  function close(didChange) {
    if (!isOpen) return;
    isOpen = false; stroke = null; undo = [];
    ui.root.hidden = true;
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    if (opts.onClose) opts.onClose(!!didChange);
  }
  /* 그림은 두 경우 모두 저장하고, 이 게임에서 쓸지만 다르다 */
  function finish(useIt) {
    var blank = isBlank();
    if (useIt && blank) { ui.msg.textContent = '그림이 비어 있어요. 먼저 캐릭터를 그려 주세요.'; return; }
    if (opts.face) { face = ui.faceBox.checked; store(K_FACE, face ? '1' : '0'); }
    actx.clearRect(0, 0, SIZE, SIZE);
    if (blank) { has = false; store(K_ART, null); }
    else {
      actx.drawImage(ui.pc, 0, 0); has = true;
      try { store(K_ART, art.toDataURL('image/png')); } catch (e) {}
    }
    setActive(opts.game, useIt && !blank);
    close(true);
  }

  window.InkChar = {
    open: open,
    isOpen: function () { return isOpen; },
    has: function () { return has; },
    active: active,
    setActive: setActive,
    face: function () { return face; },
    draw: draw,
    canvas: art
  };
})();
