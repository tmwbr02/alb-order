const L = require('./lib'); const { act } = L;
const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' | ' + x : '')); };
(async () => {
  const s = await L.serve(), br = await L.launch();
  try {
    const boss = await L.device(br, 'boss');
    const t0 = Date.now(); const code = await L.makeStore(boss); ok('建立店家', /^[A-Z2-9]{8}-[A-Z2-9]{6}$/.test(code), code + ' ' + (Date.now() - t0) + 'ms');
    await act(boss, '[data-act="gate-go"]').catch(e => console.log(e.message));
    await L.adminLogin(boss);
    await boss.waitForSelector('#wiz:not([hidden])', { timeout: 8000 }).then(() => ok('開店精靈自動打開', true), () => ok('開店精靈自動打開', false));
    await boss.screenshot({ path: 's_wiz0.png' });
    await act(boss, '[data-act="wiz-next"]'); await act(boss, '[data-act="wiz-tpl"][data-k="xlb"]');
    await boss.waitForFunction(() => /已套用|已套用/.test(document.querySelector('#wiz-body').textContent), null, { timeout: 8000 });
    await act(boss, '[data-act="wiz-pay-save"]'); await boss.waitForFunction(() => document.querySelector('#wiz-body .codebig'), null, { timeout: 8000 });
    const wc = (await boss.textContent('#wiz-body .codebig')).trim(); ok('精靈顯示完整代碼', wc === code, wc);
    await act(boss, '[data-act="wiz-next"]'); await act(boss, '[data-act="wiz-finish"]'); await boss.waitForTimeout(800); await act(boss, '[data-act="wiz-close"]');
    const od = await L.device(br, 'order'); await L.join(od, code, '#order'); 
    const kt = await L.device(br, 'kitchen', { ipad: true }); await L.join(kt, code, '#kitchen');
    await kt.waitForFunction(() => /已連線|已连线/.test(document.querySelector('#conn-kitchen-text').textContent), null, { timeout: 15000 });
    await od.waitForTimeout(1000);
    await L.addItem(od, 0); await L.addItem(od, 1); await od.screenshot({ path: 's_order.png' });
    const t1 = Date.now(); await L.sendOrder(od);
    await kt.waitForFunction(() => document.querySelectorAll('#orders .order').length === 1, null, { timeout: 8000 }); ok('點餐→出餐畫面', true, (Date.now() - t1) + 'ms');
    await od.screenshot({ path: 's_done.png' }); await kt.screenshot({ path: 's_kitchen1.png' });
    await act(od, '#again'); 
    // third device on free plan
    const d3 = await L.device(br, 'third'); await L.join(d3, code, '#order');
    await d3.waitForSelector('#devblock:not([hidden])', { timeout: 8000 }).then(() => ok('免費版第3台被擋', true), () => ok('免費版第3台被擋', false));
    await d3.screenshot({ path: 's_block.png' });
    // guest scanning when closed
    const sc = code.split('-')[0];
    const g = await L.device(br, 'guest'); await g.goto(g.url0('#queue/s-' + sc)); await g.waitForFunction(() => !document.querySelector('#cust-closed').hidden, null, { timeout: 15000 });
    ok('未開放時客人不能點', true, (await g.textContent('#cust-closed')).slice(0, 30));
    // staff opens
    await act(kt, '#accept-btn'); await g.waitForFunction(() => document.querySelector('#cust-closed').hidden, null, { timeout: 8000 }); ok('店員開放後客人立刻可點', true); await g.waitForFunction(() => document.querySelectorAll('#cust-main .tile').length, null, { timeout: 8000 });
    await L.addItem(g, 0, '#cust-main'); await L.sendOrder(g);
    await kt.waitForFunction(() => document.querySelectorAll('#orders .order').length === 2, null, { timeout: 8000 }); ok('客人掃碼單進出餐', true);
    await g.waitForTimeout(500); await g.screenshot({ path: 's_guest.png' });
    // board
    const bd = await L.device(br, 'board', { ipad: true }); await bd.goto(bd.url0('#board/s-' + sc)); await bd.waitForFunction(() => document.querySelectorAll('#board-prep .bcard, #board-prep > *').length >= 2, null, { timeout: 15000 }); await bd.screenshot({ path: 's_board.png' }); ok('看板顯示製作中', true);
    await act(kt, '#orders .order [data-act="done-front"]'); await od.waitForFunction(() => document.querySelectorAll('#collect .crow').length === 1, null, { timeout: 8000 }); ok('出餐後前面收到收款提醒', true); await od.screenshot({ path: 's_collect.png' });
    await act(od, '#collect [data-act="collect"]'); await od.waitForTimeout(700); ok('收款後提醒消失', await od.evaluate(() => document.querySelectorAll('#collect .crow').length === 0));
  } catch (e) { console.log('ERR', e.stack.split('\n').slice(0, 5).join('\n')); }
  console.log('page errors:', L.errors);
  await br.close(); s.close();
})();
