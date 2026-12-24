const L = require('./lib'), A = require('./adm'); const { act } = L; const PW = (require('fs').readFileSync(require('path').join(__dirname, '../index.html'), 'utf8').match(/SHOP_PASSWORD\s*=\s*["']([^"']+)/) || [])[1];
const ok = (n, c, x) => console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' | ' + x : ''));
(async () => {
  const s = await L.serve(), br = await L.launch();
  try {
    await A.wipe();
    await A.set('config/shop', { name: '爸媽小籠包', cur: 'TWD', pay: [], qlim: 35, qcap: 150, skin: 'default', qopen: true, qfrom: '', qto: '', setup: true });
    await A.set('config/admin', { pw: '246810' });
    const od = await L.device(br, 'order'); await L.join(od, PW, '#order'); const kt = await L.device(br, 'kitchen', { ipad: true }); await L.join(kt, PW, '#kitchen');
    await od.waitForFunction(() => document.querySelectorAll('#menu-main .tile').length, null, { timeout: 15000 });
    ok('【轉移前】舊密碼登入後看得到菜單', true, await od.evaluate(() => document.querySelector('#menu-main').innerText.slice(0, 12).replace(/\n/g, ' ')));
    await L.addItem(od, 0); await L.sendOrder(od); await kt.waitForFunction(() => document.querySelectorAll('#orders .order').length === 1, null, { timeout: 10000 }); ok('【轉移前】舊版點餐→出餐正常', true);
    const g = await L.device(br, 'guest'); await g.goto(g.url0('#queue/s--')); await g.waitForFunction(() => document.querySelector('#cust-closed').hidden && document.querySelectorAll('#cust-main .tile').length, null, { timeout: 15000 }); ok('【轉移前】舊 QR 碼可點餐', true);
    const cut = await L.device(br, 'cut'); await cut.goto(cut.url0('#migrate', 'admin.html')); await cut.waitForTimeout(1200);
    await cut.evaluate(() => { const P = Object.getPrototypeOf(firebase.firestore().batch()), o = P.commit; let n = 0; P.commit = function () { return ++n > 1 ? Promise.reject({ code: 'unavailable' }) : o.apply(this, arguments); }; });
    await cut.fill('#gate-oldpw', PW); await act(cut, '[data-act="gate-migrate"]'); await cut.waitForSelector('#gate-oerr:not([hidden])', { timeout: 20000 });
    ok('轉移到一半斷線：新店還沒開張，舊店照常', !(await A.get('stores/XLB88888/config/shop')) && !(await A.get('config/moved')), (await cut.textContent('#gate-oerr')).slice(0, 24)); await cut.context().close();
    const boss = await L.device(br, 'boss'); await boss.goto(boss.url0('', 'admin.html')); await boss.waitForSelector('#gate:not([hidden])'); await boss.waitForTimeout(800); await act(boss, '[data-act="gate-old"]'); await boss.fill('#gate-oldpw', PW); await act(boss, '[data-act="gate-migrate"]');
    await boss.waitForFunction(() => !document.querySelector('#gate-done').hidden || !document.querySelector('#gate-oerr').hidden, null, { timeout: 30000 }); const code = (await boss.textContent('#gate-code')).trim(); ok('一鍵轉移', /^XLB88888-/.test(code), code.replace(/-.*/, '-******') + ' ' + await boss.textContent('#gate-oerr'));
    await act(boss, '[data-act="gate-go"]'); await boss.waitForTimeout(500); await L.adminLogin(boss, '246810'); ok('轉移後後台用原本的管理者密碼可登入', true);
    const n = await A.list('stores/XLB88888/orders'); ok('舊訂單有搬過去', n.length >= 1, n.length + ' 張');
    const od2 = await L.device(br, 'order2'); await L.join(od2, code, '#order'); await od2.waitForFunction(() => document.querySelectorAll('#menu-main .tile').length, null, { timeout: 15000 }); await L.addItem(od2, 0); await L.sendOrder(od2); await od2.waitForTimeout(1200); ok('員工用新代碼可點餐', (await A.list('stores/XLB88888/orders')).length === n.length + 1);
    const g2 = await L.device(br, 'guest2'); await g2.goto(g2.url0('#queue/s--')); await g2.waitForFunction(() => /XLB88888/.test(location.hash) && document.querySelectorAll('#cust-main .tile').length, null, { timeout: 20000 }).then(() => ok('轉移後舊 QR 碼自動轉到新店', true), async () => ok('轉移後舊 QR 碼自動轉到新店', false, await g2.evaluate(() => location.hash)));
    await od.reload(); await od.waitForSelector('#devblock:not([hidden])', { timeout: 12000 }).then(() => ok('舊手機會看到「已升級，請輸入新代碼」', true), () => ok('舊手機會看到「已升級」', false));
    // delete store
    await boss.waitForTimeout(500); await act(boss, '#at-reset'); await boss.waitForSelector('#kill-card:not([hidden])', { timeout: 5000 }); await boss.screenshot({ path: 's_kill.png', fullPage: true });
    await boss.fill('#kill-in', 'WRONG'); await act(boss, '[data-act="kill-ask"]'); ok('代碼打錯不會刪', /不對/.test(await boss.textContent('#kill-box')));
    await boss.fill('#kill-in', 'XLB88888'); await act(boss, '[data-act="kill-ask"]'); await act(boss, '[data-act="kill-yes"]'); await boss.waitForSelector('#gate:not([hidden])', { timeout: 40000 });
    let left = 0; for (const c of ['orders', 'config', 'meta', 'soldout', 'secret', 'staff', 'owners']) left += (await A.list('stores/XLB88888/' + c)).length; ok('刪除整家店：資料庫裡一筆不剩', left === 0, '剩 ' + left + ' 筆');
    await od2.waitForSelector('#devblock:not([hidden])', { timeout: 15000 }).then(() => ok('員工手機自動退出', true), () => ok('員工手機自動退出', false));
  } catch (e) { console.log('ERR', e.stack.split('\n').slice(0, 6).join('\n')); }
  console.log('page errors:', L.errors); await br.close(); s.close();
})();
