// node tests/sw.test.js : sw.js 의 저장 목록이 저장소 파일과 맞는지, 모든 페이지가 서비스 워커를 등록하는지 검사한다.
const assert = require('assert');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const list = (name) => new Function('return ' + sw.match(new RegExp('var ' + name + ' = (\\[[\\s\\S]*?\\]);'))[1])();
const CORE = list('CORE'), SAMPLES = list('SAMPLES');
const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name).split(path.sep).join('/')]);

// 1. 목록의 파일은 모두 실제로 있다 (하나라도 없으면 설치가 통째로 실패한다)
for (const f of CORE.concat(SAMPLES)) assert(fs.existsSync(path.join(root, f)), 'sw.js 목록에 있지만 파일이 없음: ' + f);

// 2. 실행에 필요한 파일은 모두 목록에 있다
const pages = fs.readdirSync(root).filter((f) => f.endsWith('.html'));
const scripts = fs.readdirSync(root).filter((f) => f.endsWith('.js') && f !== 'sw.js');
const vendor = walk('vendor').filter((f) => f.endsWith('.js'));
for (const f of pages.concat(scripts, vendor)) assert(CORE.includes(f), 'sw.js CORE 목록에 빠짐: ' + f);
for (const f of walk('samples').filter((f) => f.endsWith('.flac'))) assert(SAMPLES.includes(f), 'sw.js SAMPLES 목록에 빠짐: ' + f);
for (const icon of JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8')).icons) assert(CORE.includes(icon.src), '아이콘이 목록에 빠짐: ' + icon.src);

// 3. 모든 페이지가 서비스 워커를 등록한다
for (const p of pages) {
  const html = fs.readFileSync(path.join(root, p), 'utf8');
  assert(/<script src="offline\.js"><\/script>/.test(html) || /serviceWorker\.register\('sw\.js'\)/.test(html), '서비스 워커 등록 없음: ' + p);
}
console.log('sw.test.js 통과: 페이지 ' + pages.length + '개, 저장 파일 ' + (CORE.length + SAMPLES.length) + '개');
