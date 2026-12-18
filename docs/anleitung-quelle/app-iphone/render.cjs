const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await p.goto('file://' + process.argv[2], { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  console.log('Höhe Inhalt:', await p.evaluate(() => document.body.scrollHeight));
  await p.screenshot({ path: process.argv[3] }); await b.close(); })();
