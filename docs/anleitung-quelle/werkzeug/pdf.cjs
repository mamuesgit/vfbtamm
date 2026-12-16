const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [quelle, ziel] = process.argv.slice(2);
(async () => {
  let html = fs.readFileSync(quelle, 'utf8')
    .replace('FONT_ARCHIVO', 'file:///home/user/vfbtamm/node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')
    .replace('LOGO_NEGATIV', 'file:///home/user/vfbtamm/public/logo-negativ.png');
  const tmp = path.join(path.dirname(quelle), '_druck.html'); fs.writeFileSync(tmp, html);
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + tmp, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  console.log('Schrift geladen:', await p.evaluate(() => document.fonts.check('800 20px Archivo')));
  await p.pdf({ path: ziel, format: 'A4', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-family:Arial;font-size:8px;color:#777;width:100%;text-align:center;padding-bottom:6mm"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
  await b.close();
})();
