# 自动测试

在本机模拟 Firebase（不会碰到正式资料），用真的浏览器开好几台「装置」点餐、出餐。需要 Node 和 Java。

```
cd tests
npm install
npx playwright install chromium
npm run emu        # 另开一个终端机视窗，让它一直开着
TZ=Asia/Taipei npm test
```

| 文件 | 测什么 |
|---|---|
| `flow.js` | 建店 → 点餐 → 出餐 → 收款、免费版装置上限、客人扫码 |
| `numbers.js` | 好几台同时送单 24 轮，取餐号有没有重复 |
| `offline.js` | 断网时的提示、离线点餐、连上后补送、慢网路 |
| `rollover.js` | 凌晨 4 点换日、重新整理后音效还在 |
| `legacy.js` | 旧版单店登入、转移到一半断线再重来、转移到 XLB88888、旧 QR 码、删除店家 |
| `screens.js` | 26 个画面有没有漏翻成繁体、有没有程式错误 |
| `perf.js` | 灌入 4,500 张单，看出餐画面和统计的速度 |
