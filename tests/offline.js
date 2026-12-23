const L = require('./lib'), A = require('./adm'); const { act } = L;
const ok = (n, c, x) => console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' | ' + x : ''));
(async () => {
  const s = await L.serve(), br = await L.launch();
  try {
    const boss = await L.device(br, 'boss'); const code = await L.makeStore(boss); const sc = code.split('-')[0];
    const od = await L.device(br, 'order'); await L.join(od, code, '#order');
    const kt = await L.device(br, 'kitchen', { ipad: true }); await L.join(kt, code, '#kitchen');
    await kt.waitForFunction(() => /已連線|已连线/.test(document.querySelector('#conn-kitchen-text').textContent), null, { timeout: 15000 });
    const one = async () => { await L.addItem(od, 0); await L.sendOrder(od); await od.waitForTimeout(250); await act(od, '#again').catch(() => {}); };
    await one(); await kt.waitForFunction(() => document.querySelectorAll('#orders .order').length === 1, null, { timeout: 8000 });
    // order device goes offline
    await od.context().setOffline(true); await od.waitForTimeout(300);
    const t0 = Date.now(); await one(); await one(); await one(); const dt = Date.now() - t0;
    const nos = await od.evaluate(() => document.querySelector('#open-orders-label').textContent);
    ok('斷網時仍可點 3 張單', /4/.test(nos), nos + '，共 ' + dt + 'ms');
    const conn = await od.evaluate(() => document.querySelector('#conn-order-text').textContent + ' / ' + document.querySelector('#banner-order').innerText);
    console.log('  斷網時點餐畫面顯示：', conn);
    await od.waitForTimeout(3000); ok('斷網時出餐端收不到（預期）', await kt.evaluate(() => document.querySelectorAll('#orders .order').length) === 1);
    await od.context().setOffline(false); const t1 = Date.now();
    await kt.waitForFunction(() => document.querySelectorAll('#orders .order').length === 4, null, { timeout: 90000 }).then(() => ok('恢復網路後自動補送', true, (Date.now() - t1) + 'ms'), () => ok('恢復網路後自動補送', false));
    const os = await A.list('stores/' + sc + '/orders'); ok('流水號沒有重複', new Set(os.map(o => o.no)).size === os.length, os.map(o => o.no + '→' + o.shown).join(', '));
    // kitchen offline, marks done
    await kt.context().setOffline(true); await kt.waitForTimeout(300); const kconn0 = await kt.evaluate(() => document.querySelector('#conn-kitchen-text').textContent);
    await act(kt, '#orders .order [data-act="done-front"]'); await kt.waitForTimeout(1200);
    ok('出餐端斷網仍可消單', await kt.evaluate(() => document.querySelectorAll('#orders .order').length) === 3);
    await kt.waitForTimeout(4000); console.log('  出餐端斷網時的連線標示：', await kt.evaluate(() => document.querySelector('#conn-kitchen-text').textContent));
    await one(); await kt.waitForTimeout(500);
    await kt.context().setOffline(false); await kt.waitForFunction(() => document.querySelectorAll('#orders .order').length === 4, null, { timeout: 90000 }).then(() => ok('出餐端恢復後拿到新單', true), () => ok('出餐端恢復後拿到新單', false));
    await od.waitForTimeout(800); ok('出餐端離線消單有同步回來', (await A.list('stores/' + sc + '/orders')).filter(o => o.status === 'done').length === 1);
    // slow network: 3G like
    const cdp = await od.context().newCDPSession(od); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 800, downloadThroughput: 40000, uploadThroughput: 20000 });
    const t2 = Date.now(); await L.addItem(od, 0); await L.sendOrder(od); await od.waitForFunction(() => /取餐號碼|取餐号码/.test(document.querySelector('#sheet-body').innerText)); const t3 = Date.now(); const n0 = await kt.evaluate(() => document.querySelectorAll('#orders .order').length);
    await kt.waitForFunction(n => document.querySelectorAll('#orders .order').length > n, n0, { timeout: 30000 }); ok('訊號很差時（延遲 0.8 秒）', true, '顯示號碼 ' + (t3 - t2) + 'ms，出餐端看到 ' + (Date.now() - t2) + 'ms');
  } catch (e) { console.log('ERR', e.stack.split('\n').slice(0, 6).join('\n')); }
  console.log('page errors:', L.errors); await br.close(); s.close();
})();
