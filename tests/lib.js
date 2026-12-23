const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.APP_ROOT || path.join(__dirname, '..');
const FB = path.join(__dirname, 'node_modules/firebase/');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
exports.PORT = 8123;
exports.serve = () => new Promise(r => {
  const s = http.createServer((q, a) => {
    let p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/alb-order\//, '/'); if (p === '/') p = '/index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); a.end(fs.readFileSync(f));
  }).listen(exports.PORT, '127.0.0.1', () => r(s));
});
exports.launch = () => chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const IPHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
const IPAD = { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
exports.errors = [];
exports.device = async (br, name, opt = {}) => {
  const ctx = await br.newContext(Object.assign({}, opt.ipad ? IPAD : IPHONE, { locale: opt.locale || 'zh-TW', timezoneId: 'Asia/Taipei', serviceWorkers: opt.sw ? 'allow' : 'block', permissions: [] }));
  await ctx.addInitScript(() => { window.__EMU = { fs: 8085, auth: 9099 }; });
  if (opt.init) await ctx.addInitScript(opt.init, opt.initArg);
  await ctx.route(/^https:\/\/www\.gstatic\.com\/firebasejs\//, r => { const f = FB + r.request().url().split('/').pop(); r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(f) }); });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|www\.gstatic\.com\/firebasejs)/, r => r.abort());
  const pg = await ctx.newPage(); pg.__name = name;
  pg.on('pageerror', e => { exports.errors.push(name + ': ' + e.message); });
  pg.on('dialog', d => d.accept());
  pg.url0 = (h, f) => `http://127.0.0.1:${exports.PORT}/alb-order/${f || ''}${h || ''}`;
  return pg;
};
exports.act = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel);
exports.makeStore = async (pg, name = '測試攤', pw = '1357') => {
  await pg.goto(pg.url0('', 'admin.html'));
  await pg.waitForSelector('#gate:not([hidden])');
  await exports.act(pg, '#gate-newbtn');
  await pg.fill('#gate-sn', name); await pg.fill('#gate-ap', pw); await pg.fill('#gate-ap2', pw);
  await exports.act(pg, '[data-act="gate-make"]');
  await pg.waitForFunction(() => { const c = document.querySelector('#gate-code'); const e = document.querySelector('#gate-cerr'); return (c && c.textContent.length > 8 && !document.querySelector('#gate-done').hidden) || (e && !e.hidden); }, null, { timeout: 20000 });
  const err = await pg.evaluate(() => { const e = document.querySelector('#gate-cerr'); return e.hidden ? '' : e.textContent; });
  if (err) throw new Error('makeStore: ' + err);
  return (await pg.textContent('#gate-code')).trim();
};
exports.adminLogin = async (pg, pw = '1357') => {
  await pg.waitForSelector('#admin-login:not([hidden])', { timeout: 20000 });
  await pg.fill('#admin-pw', pw); await exports.act(pg, '#admin-pw-go');
  await pg.waitForSelector('#admin-body:not([hidden])', { timeout: 20000 });
};
exports.join = async (pg, code, hash) => {
  await pg.goto(pg.url0(hash || ''));
  await pg.waitForSelector('#gate:not([hidden])');
  await pg.waitForTimeout(600);
  await pg.fill('#gate-pw', code); await pg.click('#gate-join button[type=submit]');
  await pg.waitForFunction(() => document.querySelector('#gate').hidden || !document.querySelector('#gate-err').hidden, null, { timeout: 20000 });
  const e = await pg.evaluate(() => document.querySelector('#gate-err').hidden ? '' : document.querySelector('#gate-err').textContent);
  if (e) throw new Error('join: ' + e);
};
exports.addItem = async (pg, idx = 0, box = '#menu-main', n = 1) => {
  await pg.evaluate(([b, i]) => { const t = document.querySelectorAll(b + ' button, ' + b + ' [data-act]'); if (!t[i]) throw new Error('no tile ' + b + i); t[i].click(); }, [box, idx]);
  await pg.waitForSelector('#pick:not([hidden])');
  await exports.act(pg, '#pick .pk-add');
  await pg.waitForTimeout(60);
};
exports.sendOrder = async (pg) => {
  await exports.act(pg, '#bar-open');
  await pg.waitForSelector('#sheet:not([hidden])');
  await pg.evaluate(() => { const b = [...document.querySelectorAll('#sheet button')].find(x => /送出/.test(x.textContent)); if (!b) throw new Error('no send btn: ' + document.querySelector('#sheet-title').textContent + ' | ' + document.querySelector('#sheet-body').innerText.slice(0,200) + ' | hash ' + location.hash + ' cart ' + document.querySelector('#bar-count').textContent); b.click(); });
};
