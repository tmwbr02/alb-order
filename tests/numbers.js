const L = require('./lib'), A = require('./adm'); const { act } = L;
(async () => {
  const s = await L.serve(), br = await L.launch();
  try {
    const boss = await L.device(br, 'boss'); const code = await L.makeStore(boss); const sc = code.split('-')[0];
    await A.patch('stores/' + sc + '/config/shop', { qopen: true, plan: 'pro' });
    const od = await L.device(br, 'order'); await L.join(od, code, '#order');
    const N = 6, G = [];
    for (let i = 0; i < N; i++) { const g = await L.device(br, 'g' + i); await g.goto(g.url0('#queue/s-' + sc)); await g.waitForFunction(() => document.querySelector('#cust-closed').hidden && document.querySelectorAll('#cust-main .tile').length, null, { timeout: 20000 }); G.push(g); }
    await od.waitForTimeout(800); let prev = 0, dup = 0, mism = 0, moved = 0;
    for (let r = 0; r < 24; r++) {
      const k = r % 3 === 0 ? 3 : 2; const grp = []; for (let j = 0; j < k; j++) grp.push(G[(r + j) % N]);
      for (const p of grp) { await L.addItem(p, 0, '#cust-main'); await act(p, '#bar-open'); }
      const before = await Promise.all(grp.map(p => p.evaluate(() => ({ b: document.querySelector('#bar-count').textContent, s: document.querySelector('#sheet-title').textContent }))));
      await Promise.all(grp.map(p => p.evaluate(() => { [...document.querySelectorAll('#sheet button')].find(x => /送出/.test(x.textContent)).click(); })));
      for (let q = 0; q < 40; q++) { await od.waitForTimeout(300); if ((await A.list('stores/' + sc + '/orders')).length >= prev + k) break; }
      const os = (await A.list('stores/' + sc + '/orders')).sort((a, b) => a.no - b.no); const n = os.length - prev; const last = os.slice(-n);
      const act2 = os.filter(o => o.status === 'pending').map(o => o.shown); if (new Set(act2).size < act2.length) { dup++; const seen = {}; os.filter(o => o.status === 'pending').forEach(o => { (seen[o.shown] = seen[o.shown] || []).push(o.no + '@' + (o.createdAt % 1000000)); }); console.log('  round', r, Object.entries(seen).filter(e => e[1].length > 1).map(e => e[0] + ':' + e[1].join(',')).join(' ')); } const ui = await Promise.all(grp.map(p => p.evaluate(() => (document.querySelector('.done-no') || {}).textContent + (document.querySelector('.done-moved') ? '*' : '')))); await od.waitForTimeout(200); const dbs = last.map(o => String(o.shown).padStart(3, '0')).sort().join(); if (ui.map(x => x.replace('*', '')).sort().join() !== dbs) mism++; if (ui.some(x => /\*/.test(x))) moved++;
            prev = os.length;
      for (const p of grp) await p.evaluate(() => { const x = document.querySelector('#sheet [data-act="close"]'); if (x) x.click(); });
      if (r % 5 === 4) for (const o of os) if (o.status === 'pending') await A.patch('stores/' + sc + '/orders/' + o.id, { status: 'done', doneAt: Date.now() });
    }
    const os = await A.list('stores/' + sc + '/orders'); console.log('total', os.length, 'uniq no', new Set(os.map(o => o.no)).size, '| 出現重複取餐號的次數', dup, '/ 24 | 客人看到的號碼和出餐端不同', mism, '| 有自動換號並提示', moved);
  } catch (e) { console.log('ERR', e.stack.split('\n').slice(0, 6).join('\n')); }
  console.log('page errors:', L.errors);
  await br.close(); s.close();
})();
