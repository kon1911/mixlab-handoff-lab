const { readFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const ratioFor = { T02: '4:5', T03: '9:16' };
const heightFor = { '1:1': 1080, '4:5': 1350, '9:16': 1920 };
const ids = Array.from({ length: 10 }, (_, i) => 'T' + String(i + 1).padStart(2, '0'));
const key = 'Control+z';
const buttonName = '이동 되돌리기';

function requireBrowserDriver() {
  try { return require('playwright-core'); }
  catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
  const install = spawnSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund'],
    { cwd: root, shell: process.platform === 'win32', stdio: 'inherit' });
  if (install.status !== 0) throw Error('검사 준비 실패 · Node.js 22 이상과 npm이 필요합니다.');
  return require('playwright-core');
}

function assert(ok, why) { if (!ok) throw Error(why); }
function near(actual, expected, label) {
  assert(actual.every((n, i) => Number.isFinite(n) && Math.abs(n - expected[i]) <= 1),
    label + ' · 기대 ' + expected.join(', ') + ' / 관측 ' + actual.map(n => n.toFixed(2)).join(', '));
}
const position = page => page.evaluate(() => [bounds.left, bounds.top]);

async function setup(page, ratio) {
  await page.locator('[data-ratio="' + ratio + '"]').click();
  await page.locator('#copy').fill('MM');
  for (const [id, value] of [['size', '40'], ['ink', '#ff00ff']]) {
    await page.locator('#' + id).evaluate((input, v) => {
      input.value = v;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
  }
  // Read-only geometry. Pointer movement goes through the real browser input path.
  const origin = [54, heightFor[ratio] * 0.565];
  near(await position(page), origin, '시작 좌표');
  return origin;
}

async function move(page, start, dx, dy) {
  const canvas = page.locator('.board canvas');
  await canvas.scrollIntoViewIfNeeded();
  const [sx, sy, ox, oy] = await canvas.evaluate(c => {
    const r = c.getBoundingClientRect();
    return [r.width / c.width, r.height / c.height, r.left, r.top];
  });
  const x = ox + (start[0] + 20) * sx, y = oy + (start[1] + 20) * sy;
  await page.mouse.move(x, y);
  await page.mouse.down();
  if (dx || dy) await page.mouse.move(x + dx * sx, y + dy * sy, { steps: 4 });
  await page.mouse.up();
  const end = [start[0] + dx, start[1] + dy];
  near(await position(page), end, '드래그 또는 클릭 직후 좌표');
  return end;
}

async function undoButton(page, enabled) {
  const button = page.getByRole('button', { name: buttonName, exact: true });
  assert(await button.count() === 1, '이동 되돌리기 버튼을 찾을 수 없음');
  assert(await button.isVisible(), '이동 되돌리기 버튼이 보이지 않음');
  assert(await button.isEnabled() === enabled, enabled ? '이동 뒤 버튼이 비활성' : '버튼이 활성 상태로 남음');
  return button;
}

// Measure opaque magenta glyph pixels in either the preview or the downloaded PNG.
async function pixelBox(page, base64) {
  return page.evaluate(async data => {
    let c = document.querySelector('.board canvas');
    if (data) {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      c = document.createElement('canvas');
      c.width = image.naturalWidth; c.height = image.naturalHeight;
      c.getContext('2d').drawImage(image, 0, 0);
    }
    const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let left = c.width, top = c.height, right = -1, bottom = -1;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] !== 255 || pixels[i+1] !== 0 || pixels[i+2] !== 255 || pixels[i+3] !== 255) continue;
      const x = (i / 4) % c.width, y = Math.floor(i / 4 / c.width);
      left = Math.min(left,x); top = Math.min(top,y); right = Math.max(right,x); bottom = Math.max(bottom,y);
    }
    if (right < 0) throw Error('문구색 픽셀을 찾을 수 없음');
    return { width:c.width, height:c.height, edges:[left,top,right,bottom] };
  }, base64);
}

async function check(page, id) {
  await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
  if (id === 'T05') {
    near(await position(page), [54, 610.2], '새 편집기의 기본 문구 위치');
    await undoButton(page, false);
    return '첫 로드 직후 버튼이 보이고 비활성';
  }
  const origin = await setup(page, ratioFor[id] || '1:1');
  if (id === 'T06') {
    await move(page, origin, 0, 0);
    await undoButton(page, false);
    return '미이동 상태에서 버튼 비활성, 시작 좌표 유지';
  }
  const before = id === 'T10' ? await pixelBox(page) : null;
  const dx = id === 'T02' ? 0 : 160;
  const dy = ['T02', 'T03'].includes(id) ? 120 : 0;
  const end = await move(page, origin, dx, dy);
  if (id === 'T09') {
    const field = page.locator('#copy');
    await field.focus();
    await field.press('End'); await field.press('x');
    assert(await field.inputValue() === 'MMx', '문자 입력 실패');
    await field.press(key);
    assert(await field.inputValue() === 'MM', '입력란의 x 편집이 취소되지 않음');
    near(await position(page), end, '입력란 Ctrl+Z 뒤 위치');
    return 'MMx → MM, 드래그 도착 좌표 유지';
  }
  if (id === 'T04') await move(page, end, 0, 120);
  if (id === 'T08') await page.keyboard.press(key);
  else await (await undoButton(page, true)).click();
  const expected = id === 'T04' ? end : origin;
  near(await position(page), expected, '복원 좌표');
  if (id === 'T07') {
    const button = await undoButton(page, false);
    const box = await button.boundingBox();
    await page.mouse.click(box.x + box.width/2, box.y + box.height/2);
    near(await position(page), origin, '두 번째 누름 뒤 위치');
    await undoButton(page, false);
  }
  if (id === 'T10') {
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()]);
    const bytes = readFileSync(await download.path());
    assert(bytes.subarray(0,8).toString('hex') === '89504e470d0a1a0a', 'PNG 서명 불일치');
    const png = await pixelBox(page, bytes.toString('base64'));
    assert(png.width === before.width && png.height === before.height, 'PNG 크기 불일치');
    near(png.edges, before.edges, 'PNG 문구 픽셀 경계');
    return '저장 PNG와 드래그 전 캔버스의 크기·문구 픽셀 경계 일치';
  }
  return '실제 드래그 확인 후 (' + expected.map(n=>+n.toFixed(2)).join(', ') + ') 복원' +
    (id === 'T07' ? ', 버튼 비활성 및 재클릭 위치 유지' : '');
}

async function main() {
  let browser, setupError, passes = 0;
  try {
    const { chromium } = requireBrowserDriver();
    for (const channel of ['chrome', 'msedge', 'chromium']) {
      try { browser = await chromium.launch({channel}); break; } catch {}
    }
    assert(browser, '검사 준비 실패 · Chrome 또는 Edge 설치를 확인하세요.');
  } catch (e) { setupError = e; }
  for (const id of ids) {
    let context;
    try {
      if (setupError) throw setupError;
      context = await browser.newContext({viewport:{width:1500,height:1000}});
      context.setDefaultTimeout(5000);
      const reason = await check(await context.newPage(), id);
      console.log(id + ' PASS · ' + reason); passes++;
    } catch (e) { console.log(id + ' FAIL · ' + e.message.split('\n')[0]); }
    finally { if (context) await context.close(); }
  }
  if (browser) await browser.close();
  console.log('전체 ' + ids.length + '개 · PASS ' + passes + ' · FAIL ' + (ids.length - passes));
  process.exitCode = passes === ids.length ? 0 : 1;
}
main().catch(e => { console.error(e.message); process.exitCode = 2; });
