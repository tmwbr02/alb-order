const L = require('./lib'), A = require('./adm'); const { act } = L;
const ok = (n, c, x) => console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' | ' + x : ''));
const shim = off => { const D = Date; const O = off; class F extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + O); } static now() { return D.now() + O; } } window.Date = F; };
(async () => {
  const s = await L.serve(), br = await L.launch();
  try {
    const boss = await L.device(br, 'boss'); const code = await L.makeStore(boss); const sc = code.split('-')[0];
    await A.patch('stores/' + sc + '/config/shop', { plan: 'pro' });
    const target = new Date('2026-12-24T03:59:35+08:00').getTime(); const off = target - Date.now();
    const od = await L.device(br, 'order', { init: shim, initArg: off }); await L.join(od, code, '#order');
    const kt = await L.device(br, 'kitchen', { ipad: true, init: shim, initArg: off }); await L.join(kt, code, '#kitchen');
    await kt.waitForFunction(() => /已連線|已连线/.test(document.querySelector('#conn-kitchen-text').textContent), null, { timeout: 15000 });
    await act(kt, '#sound'); await kt.waitForTimeout(200); const snd0 = await kt.textContent('#sound');
    await L.addItem(od, 0); await L.sendOrder(od); await act(od, '#again');
    await kt.waitForFunction(() => document.querySelectorAll('#orders .order').length === 1, null, { timeout: 8000 });
    console.log('  換日前：', await kt.evaluate(() => new Date().toLocaleTimeString()), snd0, '待做 1 張');
    await kt.waitForFunction(() => new Date().getHours() >= 4, null, { timeout: 60000, polling: 1000 });
    await kt.waitForTimeout(34000);
    await kt.waitForTimeout(9000); await kt.screenshot({path:'s_roll.png'}); console.log('  換日後畫面：', await kt.evaluate(() => location.hash + ' | ' + document.querySelector('#conn-kitchen-text').textContent + ' | gate hidden=' + document.querySelector('#gate').hidden + ' | ' + new Date().toString().slice(0,24)));
    const o = (await A.list('stores/' + sc + '/orders'))[0]; ok('凌晨 4 點自動結掉前一天沒做完的單', o.status === 'done' && o.autoClosed, o.day);
    const sndA = await kt.textContent('#sound'); await kt.mouse.click(5, 400); await kt.waitForTimeout(200); const snd1 = await kt.textContent('#sound'); console.log('  重新整理後：', sndA, '；碰一下畫面後：', snd1); ok('換日重新整理後，新單提示音仍開著', /開|开$/.test(snd1) && !/關|关/.test(snd1), snd0 + ' → ' + snd1);
    await L.addItem(od, 0); await L.sendOrder(od); await od.waitForTimeout(1200);
    const n = (await A.list('stores/' + sc + '/orders')).sort((a, b) => b.createdAt - a.createdAt)[0]; ok('新的一天號碼重新開始', n.no === 1 && n.day === '20261224', '流水 ' + n.no + '，日期 ' + n.day);
  } catch (e) { console.log('ERR', e.stack.split('\n').slice(0, 6).join('\n')); }
  console.log('page errors:', L.errors); await br.close(); s.close();
})();
