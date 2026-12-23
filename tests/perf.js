const L = require('./lib'), A = require('./adm'); const { act } = L;
const ok = (n, c, x) => console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' | ' + x : ''));
(async () => {
  const s = await L.serve(), br = await L.launch();
  try {
    const boss = await L.device(br, 'boss'); const code = await L.makeStore(boss); const sc = code.split('-')[0];
    await A.patch('stores/' + sc + '/config/shop', { plan: 'pro', qopen: true });
    const now = Date.now(); const dk = '20261223'; const names = ['小笼包', '蒸饺', '豆浆', '奶茶', '红茶']; const P = [];
    for (let d = 0; d < 30; d++) { const day = new Date(now - d * 864e5 - 4 * 36e5); const k = day.getFullYear() + String(day.getMonth() + 1).padStart(2, '0') + String(day.getDate()).padStart(2, '0');
      for (let i = 0; i < 150; i++) { const pend = d === 0 && i >= 115; const at = now - d * 864e5 - (pend ? (150 - i) * 30000 : 3600000 + i * 60000);
        P.push(['stores/' + sc + '/orders/p' + d + '_' + i, { no: i + 1, shown: (i % 40) + 1, day: k, createdAt: at, doneAt: pend ? null : at + 120000, status: pend ? 'pending' : 'done', payStatus: pend ? null : 'paid', payMethod: pend ? null : (i % 4 ? '现金' : 'LINE Pay'), total: 150, dine: '外带', cutlery: '要餐具', bag: '要塑胶袋', rush: false, lines: [{ name: names[i % 5], unit: '份', qty: 2, price: 50, opts: ['不辣'] }, { name: names[(i + 1) % 5], unit: '份', qty: 1, price: 50, opts: ['甜辣酱', '备注：<img src=x onerror=window.__xss=1>'] }] }]); } }
    for (let i = 0; i < P.length; i += 60) await Promise.all(P.slice(i, i + 60).map(p => A.set(p[0], p[1])));
    console.log('  已灌入', P.length, '張單（30 天，每天 150 張），今天待做 35 張');
    const kt = await L.device(br, 'kitchen', { ipad: true }); let t = Date.now(); await L.join(kt, code, '#kitchen');
    await kt.waitForFunction(() => document.querySelectorAll('#orders .order').length === 35, null, { timeout: 30000 }); console.log('  出餐端載入 35 張待做：', Date.now() - t, 'ms');
    const rt = await kt.evaluate(() => { const c = document.querySelectorAll('#orders .order').length; const t = performance.now(); for (let i = 0; i < 5; i++) document.querySelector('[data-act="size"]').click(); return Math.round((performance.now() - t) / 5) + 'ms/次重畫，' + c + ' 張'; }); console.log('  重畫速度：', rt);
    ok('備註夾帶程式碼不會被執行', !(await kt.evaluate(() => window.__xss)));
    await kt.screenshot({ path: 's_k35.png' });
    await kt.setViewportSize({ width: 390, height: 844 }); await kt.waitForTimeout(400); await kt.screenshot({ path: 's_k35p.png' });
    const od = await L.device(br, 'order'); await L.join(od, code, '#order'); await od.waitForFunction(() => /35/.test(document.querySelector("#open-orders-label").textContent), null, { timeout: 20000 }); t = Date.now(); await act(od, '#open-orders'); await od.waitForTimeout(300); console.log('  打開今天 150 張訂單清單：', Date.now() - t - 300, 'ms'); await od.screenshot({ path: 's_orders150.png' });
    await act(boss, '[data-act="gate-go"]'); await L.adminLogin(boss); await act(boss, '[data-act="wiz-later"]').catch(() => {}); await boss.waitForTimeout(1500);
    t = Date.now(); await act(boss, '#ar-month'); await boss.waitForFunction(() => /30 \/ 30|更新/.test(document.querySelector('#admin-status').textContent) && document.querySelectorAll('#admin-out .kpi').length && /4500|4,500/.test(document.querySelector('#admin-out').innerText), null, { timeout: 60000 }).then(() => ok('近一個月統計', true, (Date.now() - t) + 'ms，讀取 4,500 張單'), async () => ok('近一個月統計', false, await boss.textContent('#admin-status') + (await boss.evaluate(() => document.querySelector('#admin-out').innerText.slice(0, 80)))));
    ok('統計頁也不會執行夾帶的程式碼', !(await boss.evaluate(() => window.__xss))); await boss.screenshot({ path: 's_stats.png', fullPage: false });
  } catch (e) { console.log('ERR', e.stack.split('\n').slice(0, 6).join('\n')); }
  console.log('page errors:', L.errors); await br.close(); s.close();
})();
