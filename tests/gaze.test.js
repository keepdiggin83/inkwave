// node tests/gaze.test.js : 수용 테스트 + 봇으로 레벨 공정성과 기준 시간을 검증한다.
const assert = require('assert');
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'gaze.html'), 'utf8');
const m = { exports: {} };
new Function('module', html.match(/<script>([\s\S]*)<\/script>/)[1])(m);   // document 가 없으면 코어만 실행된다
const { CONFIG, LEVEL, minCover, pSafe, createSim, stepSim } = m.exports;
const DT = CONFIG.STEP;
const near = (a, b, e = 0.5) => assert(Math.abs(a - b) <= e, `${a} != ${b}`);

// 1. 필압 / 자세
for (const [p, v, h] of [[0, 240, 72], [0.5, 120, 45], [1, 0, 18]]) {
  const s = createSim(CONFIG, { exitX: 1e9, segs: [[-1e9, 1e9, 86]] }, false);
  s.doorLimit = 1e9;
  for (let i = 0; i < 60; i++) stepSim(s, p, DT);
  near(s.v, v); near(s.h, h, 0.2);
}

// 2. 은신 / 발각
function watchAt(cover, p, sec) {
  const s = createSim(CONFIG, { exitX: 1e9, segs: [[-1e9, 1e9, cover]] }, false);
  s.doorLimit = 1e9; s.p = p; s.watcher.state = 'WATCH'; s.watcher.t = 0;
  let t = 0;
  while (t < sec && s.mode === 'RUNNING') { stepSim(s, p, DT); t += DT; }
  return { s, t };
}
assert.strictEqual(watchAt(45, 0.5, 2).s.mode, 'RUNNING');            // h=45, cover=45 안전
{ const r = watchAt(28, 0.5, 2); assert.strictEqual(r.s.mode, 'CAPTURED'); near(r.t, 0.40, 0.03); }
{ // 휴식 중에는 안전
  const s = createSim(CONFIG, { exitX: 1e9, segs: [[-1e9, 1e9, 0]] }, false);
  s.watcher.state = 'REST';
  for (let i = 0; i < 120; i++) stepSim(s, 0, DT);
  assert.strictEqual(s.exposure, 0);
}
{ // 끊어 달리기 악용 방지: 감시 중에는 게이지가 줄지 않는다
  const s = createSim(CONFIG, { exitX: 1e9, segs: [[-1e9, 1e9, 28]] }, false);
  s.doorLimit = 1e9; s.watcher.state = 'WATCH';
  for (let i = 0; i < 12; i++) stepSim(s, 0, DT);
  const e = s.exposure; assert(e > 0);
  for (let i = 0; i < 30; i++) stepSim(s, 1, DT);
  assert(s.exposure >= e);
}
near(pSafe(CONFIG, 45), 0.5, 0.001);
assert.strictEqual(minCover(LEVEL, 1495, 36), 0);                     // 경계는 판정 폭 내 최저 높이

// 3. 레벨: 빈 구간 직전에 정지 가능한 엄폐가 있고, 예고가 울린 순간 진입해도 통과 가능
LEVEL.segs.forEach((g, i) => {
  if (g[2] >= CONFIG.hmin) return;
  assert(LEVEL.segs[i - 1][2] >= 28, '빈 구간 직전 엄폐');
  const cross = (g[1] - g[0] + CONFIG.bodyW) / CONFIG.vmax;
  assert(cross <= CONFIG.warning + CONFIG.graceNormal, `빈 구간 ${g[0]} 통과 ${cross.toFixed(2)}초`);
});

// 4. 봇 주행
function gapAhead(x) { // 곧 진입할 빈 구간
  return LEVEL.segs.find((g) => g[2] < CONFIG.hmin && x + 18 > g[0] - 30 && x - 18 < g[1]);
}
function run(kind, easy) {
  const s = createSim(CONFIG, LEVEL, easy);
  while (s.mode === 'RUNNING') {
    const w = s.watcher, c = CONFIG;
    const tillWatch = w.state === 'REST' ? c.rest - w.t + c.warning : w.state === 'WARNING' ? c.warning - w.t
      : w.state === 'IDLE' ? 99 : 0;
    const g = gapAhead(s.x);
    let p;
    if (g && s.x + 18 > g[0]) p = 0;                                   // 빈 구간 안: 달린다
    else if (g && tillWatch < (g[1] - s.x + 18) / c.vmax + 0.15) p = 1; // 시간이 모자라면 기다린다
    else if (tillWatch > 0.12) p = 0;
    else if (kind === 'binary') p = 1;                                 // 감시 중에는 그냥 정지
    else p = Math.min(1, pSafe(c, Math.min(s.cover, minCover(LEVEL, s.x + 14, 36))) + 0.04);
    stepSim(s, p, DT);
  }
  return s;
}
const out = {};
for (const kind of ['binary', 'skilled']) {
  const s = run(kind, false);
  assert.strictEqual(s.mode, 'CLEAR', `${kind}: ${s.mode} x=${s.x.toFixed(0)}`);
  out[kind] = `${s.t.toFixed(1)}초 별${s.stars}`;
}
assert.strictEqual(run('binary', false).stars, 1);   // 멈췄다 달리기만으로는 별 1개
assert.strictEqual(run('skilled', false).stars, 3);  // 연속 필압 조절로 별 3개
console.log('모든 테스트 통과', out);
