// Gemeinsame Helfer: Browser mit lokal umgeleiteten CMS-Ressourcen und Testspeicher (OPFS) mit Repo-Kopie
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const REPO = '/home/user/vfbtamm', S = '/tmp/claude-0/s/902850422277/scratchpad';
const FONT = S + '/fonts/node_modules/@fontsource-variable/';
async function umgebung({ breite = 1280, hoehe = 800 } = {}) {
  const b = await chromium.launch({ args: ['--lang=de-DE', '--accept-lang=de-DE'], env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de', LC_ALL: 'de_DE.UTF-8' } });
  const ctx = await b.newContext({ locale: 'de-DE', timezoneId: 'Europe/Berlin', viewport: { width: breite, height: hoehe }, deviceScaleFactor: 2 });
  await ctx.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await ctx.route(/unpkg\.com\/@sveltia\/cms\/package\.json/, r => r.fulfill({ path: REPO + '/node_modules/@sveltia/cms/package.json' }));
  await ctx.route(/unpkg\.com\/@sveltia\/cms@[^/]+\/locales\/(.+)$/, r => r.fulfill({ path: REPO + '/node_modules/@sveltia/cms/locales/' + r.request().url().split('/locales/')[1] }));
  await ctx.route(/cdn\.jsdelivr\.net\/fontsource\/fonts\/source-sans-3.*\/latin-wght-(normal|italic)\.woff2/, r => r.fulfill({ path: FONT + 'source-sans-3/files/source-sans-3-latin-wght-' + (r.request().url().includes('italic') ? 'italic' : 'normal') + '.woff2', contentType: 'font/woff2' }));
  await ctx.route(/cdn\.jsdelivr\.net\/fontsource\/fonts\/material-symbols-outlined.*\.woff2/, r => r.fulfill({ path: FONT + 'material-symbols-outlined/files/material-symbols-outlined-latin-wght-normal.woff2', contentType: 'font/woff2' }));
  await ctx.route(/githubstatus\.com/, r => r.fulfill({ json: { status: { indicator: 'none' } } }));
  await ctx.route(/cloudflareinsights\.com/, r => r.abort());
  // „Lokales Repository“: Verzeichnisauswahl liefert den Browser-Testspeicher (OPFS)
  await ctx.addInitScript(() => {
    window.showDirectoryPicker = async () => navigator.storage.getDirectory();
    const P = FileSystemHandle.prototype;
    P.requestPermission = async () => 'granted'; P.queryPermission = async () => 'granted';
  });
  return { b, ctx };
}
// Testspeicher mit einer Auswahl echter Dateien füllen
async function fuelleSpeicher(p, anzahlBeitraege = 24) {
  await p.goto('http://localhost:4321/impressum/');
  const beitraege = fs.readdirSync(REPO + '/src/content/beitraege').filter(f => f.endsWith('.md')).sort().reverse().slice(0, anzahlBeitraege);
  const dateien = [['src/data/veranstaltungen.yaml', fs.readFileSync(REPO + '/src/data/veranstaltungen.yaml').toString('base64')]];
  const bilder = new Set();
  for (const f of beitraege) { const t = fs.readFileSync(REPO + '/src/content/beitraege/' + f, 'utf8'); dateien.push(['src/content/beitraege/' + f, Buffer.from(t).toString('base64')]);
    const m = t.match(/^cover: (\S+)$/m); if (m) bilder.add(m[1]); }
  for (const bild of bilder) { const pf = REPO + '/public' + bild; if (fs.existsSync(pf)) dateien.push(['public' + bild, fs.readFileSync(pf).toString('base64')]); }
  for (let i = 0; i < dateien.length; i += 8) {
    await p.evaluate(async (teil) => { const root = await navigator.storage.getDirectory(); await root.getDirectoryHandle('.git', { create: true });
      for (const [pfad, b64] of teil) { const teile = pfad.split('/'); let d = root; for (const t of teile.slice(0, -1)) d = await d.getDirectoryHandle(t, { create: true });
        const fh = await d.getFileHandle(teile.at(-1), { create: true }); const w = await fh.createWritable(); await w.write(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await w.close(); } }, dateien.slice(i, i + 8));
  }
  return { beitraege: beitraege.length, bilder: bilder.size };
}
module.exports = { umgebung, fuelleSpeicher, S, REPO };
