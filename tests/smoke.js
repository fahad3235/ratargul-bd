// ratargul-bd smoke test - raw CDP over file:// (headless_shell).
// Usage: node tests/smoke.js [width] [height]
// Writes tests/smoke-<WxH>.png and prints PASS/FAIL lines + console errors.
const { execFile } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const W = parseInt(process.argv[2] || '1280', 10);
const H = parseInt(process.argv[3] || '900', 10);
const CHROME = process.env.CHROME || '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell';
const PAGE = 'file:///home/hatch/workspace/muse-project-factory/builds/ratargul-bd/index.html';
const PORT = 9477 + (W === 390 ? 1 : 0);

function get(p) {
  return new Promise((res, rej) => {
    http.get({ host: '127.0.0.1', port: PORT, path: p }, r => {
      let d = ''; r.on('data', c => d += c); r.on('end', () => res(d));
    }).on('error', rej);
  });
}
function wsConnect(url) {
  const crypto = require('crypto');
  const net = require('net');
  const u = new URL(url);
  const key = crypto.randomBytes(16).toString('base64');
  return new Promise((resolve, reject) => {
    const sock = net.connect(u.port, u.hostname, () => {
      sock.write(`GET ${u.pathname} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let buf = Buffer.alloc(0), hs = false, id = 0;
    const pending = new Map();
    const events = [];
    function send(method, params) {
      return new Promise((res2, rej2) => {
        const mid = ++id;
        pending.set(mid, { res: res2, rej: rej2 });
        const payload = Buffer.from(JSON.stringify({ id: mid, method, params: params || {} }));
        const mask = crypto.randomBytes(4);
        let header;
        if (payload.length < 126) header = Buffer.from([0x81, 0x80 | payload.length]);
        else if (payload.length < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 0xFE; header.writeUInt16BE(payload.length, 2); }
        else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 0xFF; header.writeBigUInt64BE(BigInt(payload.length), 2); }
        const masked = Buffer.from(payload);
        for (let i = 0; i < masked.length; i++) masked[i] ^= mask[i % 4];
        sock.write(Buffer.concat([header, mask, masked]));
      });
    }
    function parseFrames() {
      while (true) {
        if (buf.length < 2) return;
        const fin = buf[0] & 0x80, op = buf[0] & 0x0f;
        let len = buf[1] & 0x7f, off = 2;
        if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
        if (buf.length < off + len) return;
        const payload = buf.slice(off, off + len);
        buf = buf.slice(off + len);
        if (op === 1) {
          try {
            const msg = JSON.parse(payload.toString());
            if (msg.id && pending.has(msg.id)) { pending.get(msg.id).res(msg); pending.delete(msg.id); }
            else if (msg.method) events.push(msg);
          } catch (e) { /* ignore */ }
        }
      }
    }
    sock.on('data', d => {
      buf = Buffer.concat([buf, d]);
      if (!hs) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx === -1) return;
        buf = buf.slice(idx + 4); hs = true;
        resolve({ send, events, close: () => sock.destroy() });
      } else parseFrames();
    });
    sock.on('error', reject);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const chrome = execFile(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--remote-debugging-port=${PORT}`, '--window-size=' + W + ',' + H, 'about:blank'
  ], () => {});
  let fails = 0;
  const fail = m => { fails++; console.log('FAIL - ' + m); };
  const ok = m => console.log('ok - ' + m);
  try {
    let targets = null;
    for (let i = 0; i < 30; i++) { await sleep(500); try { targets = JSON.parse(await get('/json')); break; } catch (e) {} }
    if (!targets) throw new Error('chrome did not start');
    const page = targets.find(t => t.type === 'page');
    const ws = await wsConnect(page.webSocketDebuggerUrl);
    await ws.send('Page.enable');
    await ws.send('Runtime.enable');
    await ws.send('Log.enable');
    await ws.send('Network.enable');
    await ws.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W <= 500 });
    await ws.send('Page.navigate', { url: PAGE });
    await sleep(2500);

    const evalJs = async expr => {
      const r = await ws.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text));
      return r.result && r.result.result ? r.result.result.value : undefined;
    };

    // 1. No console errors / failed requests
    const errs = ws.events.filter(e => (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') ||
      (e.method === 'Runtime.exceptionThrown'));
    if (errs.length) fail('console errors: ' + JSON.stringify(errs.slice(0, 3)));
    else ok('no console errors / exceptions');
    const failedReq = ws.events.filter(e => e.method === 'Network.loadingFailed' || (e.method === 'Log.entryAdded' && /Failed to load resource/.test(e.params.entry.text || '')));
    if (failedReq.length) fail('failed requests: ' + JSON.stringify(failedReq.slice(0, 2)));
    else ok('no failed requests');

    // 2. Rendered content: hero stats 6/3,325.61/6–9 m/3; 6 facts; 8 glossary;
    //    8 species; 12 months; 8 checklist items; 7 tabs; 3 ghat options
    const stats = await evalJs(`[...document.querySelectorAll('#stats .stat strong')].map(e=>e.textContent).join(',')`);
    if (stats !== '6,3,325.61,6–9 m,3') fail('hero stats should be 6,3,325.61,6–9 m,3, got ' + stats);
    else ok('hero stats 6/3,325.61/6–9 m/3');
    const facts = await evalJs(`document.querySelectorAll('#fact-grid .fact').length`);
    if (facts !== 6) fail('expected 6 fact cards, got ' + facts); else ok('6 fact cards rendered');
    const ftext = await evalJs(`document.getElementById('fact-grid').textContent`);
    if (!/only freshwater swamp forest/.test(ftext) || !/26 km/.test(ftext) || !/3,325\.61 acres/.test(ftext) || !/31 May 2015/.test(ftext) || !/4,162 mm/.test(ftext)) fail('fact cards should carry only-freshwater / 26 km / 3,325.61 / 31 May 2015 / 4,162 mm');
    else ok('fact cards carry verified numbers');
    const gloss = await evalJs(`document.querySelectorAll('#glossary .fact').length`);
    if (gloss !== 8) fail('expected 8 glossary terms, got ' + gloss); else ok('8 glossary terms rendered');
    const gtext = await evalJs(`document.getElementById('glossary').textContent`);
    if (!/Ghat/.test(gtext) || !/Traller/.test(gtext) || !/Chengir Khal/.test(gtext)) fail('glossary should mention Ghat + Traller + Chengir Khal'); else ok('glossary: Ghat, Traller, Chengir Khal');
    const area = await evalJs(`document.getElementById('area-body').textContent`);
    if (!/3,325\.61/.test(area) || !/504/.test(area) || !/31 May 2015/.test(area)) fail('area table should show 3,325.61 / 504 / 31 May 2015, got ' + area.slice(0, 150)); else ok('area table: 3,325.61 total vs 504 core, 31 May 2015');
    const flood = await evalJs(`document.getElementById('flood-text').textContent`);
    if (!/Chengir Khal/.test(flood) || !/4,162 mm/.test(flood)) fail('flood explainer should name Chengir Khal + 4,162 mm'); else ok('flood explainer names Chengir Khal + 4,162 mm');
    const sps = await evalJs(`document.querySelectorAll('#sp-grid .variety').length`);
    if (sps !== 8) fail('expected 8 species cards, got ' + sps); else ok('8 species cards rendered');
    const sptext = await evalJs(`document.getElementById('sp-grid').textContent`);
    if (!/Hijol/.test(sptext) || !/Koroch/.test(sptext) || !/Barringtonia acutangula/.test(sptext) || !/Pongamia pinnata/.test(sptext) || !/Murta/.test(sptext)) fail('species grid should name Hijol / Koroch / Barringtonia / Pongamia / Murta'); else ok('species grid names Hijol, Koroch, Murta + scientific names');
    const months = await evalJs(`document.querySelectorAll('#month-grid .month').length`);
    if (months !== 12) fail('expected 12 month cards, got ' + months); else ok('12 month cards rendered');
    const jul = await evalJs(`[...document.querySelectorAll('#month-grid .month')].find(m=>/July/.test(m.textContent)).className`);
    if (!/l3/.test(jul)) fail('July should be high (l3), got ' + jul); else ok('July high (l3)');
    const mar = await evalJs(`[...document.querySelectorAll('#month-grid .month')].find(m=>/March/.test(m.textContent)).className`);
    if (!/l0/.test(mar)) fail('March should be low (l0), got ' + mar); else ok('March low (l0)');
    const checks = await evalJs(`document.querySelectorAll('#check-list .check').length`);
    if (checks !== 8) fail('expected 8 checklist items, got ' + checks); else ok('8 checklist items rendered');
    const navs = await evalJs(`document.querySelectorAll('.tabs .tab').length`);
    if (navs !== 7) fail('expected 7 tabs, got ' + navs); else ok('7 tabs rendered');
    const ghats = await evalJs(`document.querySelectorAll('#plan-ghat option').length`);
    if (ghats !== 3) fail('expected 3 ghat options, got ' + ghats); else ok('3 ghat options rendered');

    // 3. Season bar: low water in December + countdown text
    const pill = await evalJs(`document.getElementById('season-pill').textContent`);
    if (!/Water is low/.test(pill)) fail('December season pill should say Water is low, got ' + pill); else ok('season pill Water is low in December');
    const snote = await evalJs(`document.getElementById('season-note').textContent`);
    if (!/days to the next high-water season/.test(snote)) fail('season note should carry days-to-high-water countdown, got ' + snote.slice(0, 120)); else ok('season note carries days-to-high-water countdown');

    // 4. Season picker: July -> 6–9 m, Boat only, peak
    await evalJs(`document.getElementById('month-pick').value='7'; document.getElementById('month-pick').dispatchEvent(new Event('change')); 'x'`);
    await sleep(300);
    const md = await evalJs(`document.getElementById('month-detail').textContent`);
    if (!/6–9 m/.test(md) || !/Boat only/.test(md) || !/High/.test(md)) fail('July detail should show 6–9 m / Boat only / High, got ' + md.slice(0, 150)); else ok('season picker July -> 6–9 m, Boat only, High');
    await evalJs(`document.getElementById('month-pick').value='3'; document.getElementById('month-pick').dispatchEvent(new Event('change')); 'x'`);
    await sleep(300);
    const md3 = await evalJs(`document.getElementById('month-detail').textContent`);
    if (!/walk in parts/i.test(md3)) fail('March detail should mention walk in parts, got ' + md3.slice(0, 150)); else ok('season picker March -> walk in parts');

    // 5. Species: search 'hijol' -> 1, tree filter -> 4, no-match message, clear -> 8
    await evalJs(`document.getElementById('sp-search').value='hijol'; document.getElementById('sp-search').dispatchEvent(new Event('input')); 'x'`);
    await sleep(200);
    const sr = await evalJs(`document.querySelectorAll('#sp-grid .variety').length`);
    if (sr !== 1) fail("search hijol should show 1 species, got " + sr); else ok("search hijol -> 1 species");
    await evalJs(`document.getElementById('sp-search').value=''; document.getElementById('sp-search').dispatchEvent(new Event('input')); 'x'`);
    await evalJs(`document.querySelector('[data-type="tree"]').click(); 'x'`);
    await sleep(200);
    const st = await evalJs(`document.querySelectorAll('#sp-grid .variety').length`);
    if (st !== 4) fail('tree filter should show 4 species, got ' + st); else ok('tree filter -> 4 species');
    await evalJs(`document.querySelector('[data-type="all"]').click(); 'x'`);
    await evalJs(`document.getElementById('sp-search').value='zzz'; document.getElementById('sp-search').dispatchEvent(new Event('input')); 'x'`);
    await sleep(200);
    const nm = await evalJs(`document.getElementById('sp-nomatch').hidden`);
    if (nm !== false) fail('no-match message should show for zzz'); else ok('no-match message shows for empty search');
    await evalJs(`document.getElementById('sp-search').value=''; document.getElementById('sp-search').dispatchEvent(new Event('input')); 'x'`);
    await sleep(200);
    const sall = await evalJs(`document.querySelectorAll('#sp-grid .variety').length`);
    if (sall !== 8) fail('all filter should show 8 species, got ' + sall); else ok('all filters -> 8 species');

    // 6. Planner: 4 Majher -> Tk 980; 6 Motor + 2 students -> Tk 1990; group 9 -> error
    const pr1 = await evalJs(`document.getElementById('plan-result').textContent`);
    if (!/Tk 980/.test(pr1)) fail('default 4 Majher should estimate Tk 980, got ' + pr1.slice(0, 150)); else ok('planner 4 Majher -> Tk 980');
    await evalJs(`document.getElementById('plan-ghat').value='motor'; document.getElementById('plan-ghat').dispatchEvent(new Event('change')); document.getElementById('plan-group').value='6'; document.getElementById('plan-group').dispatchEvent(new Event('input')); document.getElementById('plan-students').value='2'; document.getElementById('plan-students').dispatchEvent(new Event('input')); 'x'`);
    await sleep(300);
    const pr2 = await evalJs(`document.getElementById('plan-result').textContent`);
    if (!/Tk 1990/.test(pr2) || !/2 boats/.test(pr2)) fail('6 Motor + 2 students should estimate Tk 1990 with 2 boats, got ' + pr2.slice(0, 150)); else ok('planner 6 Motor + 2 students -> Tk 1990, 2 boats');
    await evalJs(`document.getElementById('plan-group').value='9'; document.getElementById('plan-group').dispatchEvent(new Event('input')); 'x'`);
    await sleep(300);
    const perr = await evalJs(`document.getElementById('plan-msg').textContent`);
    if (!/1–8/.test(perr)) fail('group 9 should show the 1–8 error, got ' + perr); else ok('planner group 9 -> validation error');
    await evalJs(`document.getElementById('plan-ghat').value='majher'; document.getElementById('plan-ghat').dispatchEvent(new Event('change')); document.getElementById('plan-group').value='4'; document.getElementById('plan-group').dispatchEvent(new Event('input')); document.getElementById('plan-students').value='0'; document.getElementById('plan-students').dispatchEvent(new Event('input')); 'x'`);
    await sleep(300);

    // 7. Checklist: tick 2 -> 2/8 plan; tick all 8 -> Ready to go!
    await evalJs(`document.querySelector('[data-check="water"]').click(); document.querySelector('[data-check="jacket"]').click(); 'x'`);
    await sleep(300);
    const cv1 = await evalJs(`document.getElementById('check-verdict').textContent`);
    if (!/2 \/ 8/.test(cv1) || !/Plan a little more/.test(cv1)) fail('2 checks should show 2 / 8 + plan verdict, got ' + cv1.slice(0, 120)); else ok('checklist 2/8 -> plan verdict');
    await evalJs(`for (const cb of document.querySelectorAll('#check-list input:not(:checked)')) cb.click(); 'x'`);
    await sleep(300);
    const cv2 = await evalJs(`document.getElementById('check-verdict').textContent`);
    if (!/8 \/ 8/.test(cv2) || !/Ready to go!/.test(cv2)) fail('8 checks should show 8 / 8 Ready to go!, got ' + cv2.slice(0, 120)); else ok('checklist 8/8 -> Ready to go!');
    await evalJs(`document.getElementById('check-reset').click(); 'x'`);
    await sleep(200);

    // 8. Quiz: start, answer Q1 correctly, fact shows, advance to Q2
    await evalJs(`document.getElementById('quiz-start').click(); 'x'`);
    await sleep(300);
    const qopts = await evalJs(`document.querySelectorAll('#quiz-box .quiz-opt').length`);
    if (qopts !== 4) fail('quiz should show 4 options, got ' + qopts); else ok('quiz starts with 4 options');
    const qtext = await evalJs(`document.querySelector('#quiz-box p b').textContent`);
    const correctMap = {
      'How far is Ratargul': 'About 26 km',
      'What makes Ratargul special': 'It is the only freshwater swamp forest of its kind',
      'How large is the wider': '3,325.61 acres',
      'When was the 504-acre': '31 May 2015',
      'How deep does the water': '6–9 m',
      'For how many months': '4–7 months',
      'peak flooded-forest': 'July–October',
      'Which two trees dominate': 'Hijol and koroch',
      'reported boat cost from Motor': 'About Tk 850',
      'reported entry fee': 'Tk 57.50 (students Tk 30)'
    };
    let correctText = null;
    for (const k of Object.keys(correctMap)) { if (qtext.includes(k)) { correctText = correctMap[k]; break; } }
    if (!correctText) fail('quiz question did not match any known question: ' + qtext);
    else {
      await evalJs(`[...document.querySelectorAll('#quiz-box .quiz-opt')].find(b=>b.textContent.trim()==='${correctText}').click(); 'x'`);
      await sleep(300);
      const qfb = await evalJs(`document.querySelector('#quiz-box .quiz-fb').textContent`);
      if (!/Correct!/.test(qfb)) fail('quiz correct answer should show Correct!, got ' + qfb.slice(0, 120)); else ok('quiz correct answer shows Correct! + fact');
      await evalJs(`document.getElementById('quiz-next').click(); 'x'`);
      await sleep(300);
      const q2 = await evalJs(`document.querySelector('#quiz-box p b').textContent`);
      if (!/^2\./.test(q2)) fail('quiz should advance to question 2, got ' + q2); else ok('quiz advances to question 2');
    }

    // 9. My Visit: favourite Hijol, add a sighting, export contains ratargul-bd, wrong-app import rejected
    await evalJs(`document.querySelector('.star[data-fav="hijol"]').click(); 'x'`);
    await sleep(300);
    const favOn = await evalJs(`document.querySelector('.star[data-fav="hijol"]').classList.contains('on')`);
    if (!favOn) fail('favourite star for Hijol should turn on'); else ok('favourite Hijol star toggles on');
    await evalJs(`document.getElementById('sight-date').value='2026-08-15'; document.getElementById('sight-species').value='hijol'; document.getElementById('sight-ghat').value='majher'; document.getElementById('sight-note').value='Trees in deep water'; document.getElementById('sight-add').click(); 'x'`);
    await sleep(300);
    const slist = await evalJs(`document.getElementById('sight-list').textContent`);
    if (!/2026-08-15/.test(slist) || !/Hijol/.test(slist) || !/Majher Ghat/.test(slist) || !/Trees in deep water/.test(slist)) fail('added sighting should appear in the log, got ' + slist.slice(0, 150)); else ok('added Hijol sighting at Majher Ghat appears in log');
    await evalJs(`document.getElementById('my-export').click(); 'x'`);
    await sleep(300);
    const exp = await evalJs(`document.getElementById('io-box').value`);
    if (!/ratargul-bd/.test(exp) || !/hijol/.test(exp)) fail('export should contain ratargul-bd and hijol'); else ok('export JSON contains ratargul-bd + hijol');
    await evalJs(`window.alert = function(){}; document.getElementById('io-box').value='{"app":"shapla-bd","state":{}}'; document.getElementById('my-import').click(); 'x'`);
    await sleep(300);
    const stillThere = await evalJs(`document.getElementById('sight-list').textContent`);
    if (!/Hijol/.test(stillThere)) fail('wrong-app import should leave the log untouched'); else ok('wrong-app import rejected, log untouched');

    // 10. Language toggle to Bangla: tagline, stats digits, species name
    await evalJs(`document.getElementById('langBtn').click(); 'x'`);
    await sleep(400);
    const bnT = await evalJs(`document.querySelector('.tagline').textContent`);
    if (!/জলাবন/.test(bnT)) fail('Bangla toggle did not translate tagline: ' + bnT); else ok('Bangla toggle translates UI');
    const bnStat = await evalJs(`document.querySelector('#stats .stat strong').textContent`);
    if (!/[\u09E6-\u09EF]/.test(bnStat)) fail('Bengali digits expected in stats, got ' + bnStat); else ok('Bengali digits shown in stats');
    const bnVar = await evalJs(`document.querySelector('#sp-grid .variety h4').textContent`);
    if (!/[\u0980-\u09FF]/.test(bnVar)) fail('Bangla species name expected, got ' + bnVar); else ok('Bangla species name shown');
    await evalJs(`document.getElementById('langBtn').click(); 'x'`);
    await sleep(400);

    // 11. Persistence: favourite + sighting survive reload
    await ws.send('Page.navigate', { url: PAGE });
    await sleep(2000);
    const persisted = await evalJs(`document.querySelector('.star[data-fav="hijol"]').classList.contains('on')`);
    if (!persisted) fail('favourite Hijol should persist after reload'); else ok('favourite persists after reload');
    const plist = await evalJs(`document.getElementById('sight-list').textContent`);
    if (!/Hijol/.test(plist)) fail('sighting should persist after reload'); else ok('sighting persists after reload');
    await evalJs(`localStorage.clear(); 'x'`);

    // 12. No network requests: only file:// resources
    const reqs = ws.events.filter(e => e.method === 'Network.requestWillBeSent');
    const nonFile = reqs.filter(e => !(e.params.request.url || '').startsWith('file://') && !(e.params.request.url || '').startsWith('data:'));
    if (nonFile.length) fail('non-file requests: ' + JSON.stringify(nonFile.slice(0, 2).map(e => e.params.request.url)));
    else ok('zero non-file network requests (' + reqs.length + ' file:// requests seen)');

    // 13. No horizontal overflow
    const overflow = await evalJs(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
    if (overflow > 1) fail('horizontal overflow: ' + overflow + 'px at width ' + W);
    else ok('no horizontal overflow at width ' + W);

    // Screenshot
    const shot = await ws.send('Page.captureScreenshot', { format: 'png' });
    const out = path.join(__dirname, 'smoke-' + W + 'x' + H + '.png');
    fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
    console.log('screenshot: ' + out);
    ws.close();
  } catch (e) {
    fail('harness error: ' + e.message);
  } finally {
    chrome.kill();
  }
  console.log(fails === 0 ? '\nSMOKE PASS' : '\nSMOKE FAIL (' + fails + ' failures)');
  process.exit(fails === 0 ? 0 : 1);
})();
