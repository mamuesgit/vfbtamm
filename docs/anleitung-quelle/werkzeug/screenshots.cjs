const { umgebung, fuelleSpeicher, S, REPO } = require('./cms-umgebung.cjs');
const z = (ms) => new Promise(r => setTimeout(r, ms));
const LINKS = { x: 0, y: 52, width: 597, height: 748 };   // Bearbeiten-Spalte unter der Kopfzeile
(async () => { const { b, ctx } = await umgebung(); const p = await ctx.newPage(); const fehler = []; p.on('pageerror', e => fehler.push(e.message));
  const shot = (n, clip) => p.screenshot({ path: `${S}/shots/${n}.png`, ...(clip ? { clip } : {}) });
  // 1 Anmeldung (live)
  await p.goto('https://www.vfbtamm.de/admin/', { waitUntil: 'networkidle' }); await z(1200); await shot('01-anmelden', { x: 340, y: 170, width: 600, height: 420 });
  await fuelleSpeicher(p);
  await p.goto('http://localhost:4321/admin/', { waitUntil: 'networkidle' }); await p.getByText('Mit lokalem Repository arbeiten').click(); await z(4000);
  await shot('02-uebersicht');
  // 3 Neu
  await p.getByRole('button', { name: 'Neuen Eintrag anlegen' }).click(); await z(2500);
  await p.locator('input[type=text]:visible:not([role=searchbox])').first().fill('Herren 1: VfB Tamm – TSV Musterstadt 2:1 (1:0)');
  await p.getByRole('radio', { name: 'Fußball' }).click(); await z(800);
  console.log('Datum-Feld:', await p.locator('input[type=datetime-local]').inputValue(), '| sichtbar als:', await p.locator('input[type=datetime-local]').evaluate(e => e.value));
  await shot('03-formular-oben', LINKS);
  await shot('03b-kopfzeile', { x: 0, y: 0, width: 1280, height: 54 });
  // 4 Titelbild
  await p.locator('input[type=file]').nth(0).setInputFiles(REPO + '/public/uploads/2025/06/2025_ah-turnier_mannschaftsbild.webp'); await z(3500);
  await p.getByText('Auf der Startseite hervorheben', { exact: true }).first().evaluate(e => e.scrollIntoView({ block: 'start' })); await z(600);
  await shot('04-schalter-titelbild', LINKS);
  // 5 Text
  const ed = p.locator('[contenteditable=true]').first(); await ed.scrollIntoViewIfNeeded(); await ed.click();
  await p.keyboard.type('Starke zweite Halbzeit'); await p.keyboard.press('Enter');
  await p.keyboard.type('Nach dem frühen 1:0 durch Max Muster drehte unsere Erste nach der Pause richtig auf. Am Sonntag geht es auswärts weiter.');
  await p.keyboard.press('Control+Home'); await p.keyboard.down('Shift'); await p.keyboard.press('End'); await p.keyboard.up('Shift');
  await p.getByRole('button', { name: /^Fett/ }).first().click(); await z(500);
  await p.getByText('Bildergalerie', { exact: true }).first().evaluate(e => e.scrollIntoView({ block: 'start' })); await z(600);
  await shot('05-galerie-text', LINKS);
  // Textstil-Menü (¶) zeigen
  await p.getByRole('button', { name: 'Textstil-Optionen anzeigen' }).click(); await z(600);
  console.log('Textstil-Menü:', (await p.$$eval('[role=menuitem],[role=menuitemradio],[role=option]', es => es.map(e => e.innerText.trim().replace(/\s+/g, ' ')))).join(' | '));
  await shot('05b-textstil', LINKS); await p.keyboard.press('Escape'); await z(300);
  // 6 Speichern
  await p.getByRole('button', { name: 'Speichern', exact: true }).click(); await z(2500);
  await shot('06-gespeichert');
  // 7 Filter
  await p.getByRole('button', { name: /^Filtern/ }).click(); await z(600); await shot('07-filter', { x: 560, y: 52, width: 720, height: 380 });
  console.log('Filter:', (await p.$$eval('[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox]', es => es.map(e => e.innerText.trim()))).join(' | '));
  await p.keyboard.press('Escape'); await z(300);
  // 8 Bestehenden Beitrag öffnen + Menü (Löschen)
  await p.getByText('Weihnachtszeit', { exact: false }).first().click(); await z(2500);
  await shot('08-bearbeiten', LINKS);
  await p.getByRole('button', { name: 'Editor-Optionen anzeigen' }).click(); await z(600);
  console.log('Editor-Optionen:', (await p.$$eval('[role=menuitem],[role=menuitemcheckbox]', es => es.map(e => e.innerText.trim().replace(/\s+/g, ' ')))).join(' | '));
  await shot('08b-menue', { x: 900, y: 0, width: 380, height: 460 }); await p.keyboard.press('Escape'); await z(300);
  // 9 Termine
  await p.goto('http://localhost:4321/admin/#/collections/termine', { waitUntil: 'networkidle' }); await z(2500);
  await shot('09a-termine-sammlung');
  await p.getByText('Veranstaltungen – Verein').first().click(); await z(2500);
  await shot('09-termine', LINKS);
  await p.locator('button', { hasText: 'hinzufügen' }).first().click(); await z(1200);
  await shot('09b-termin-neu', LINKS);
  // Website: Startseite und Beitrag (live)
  await p.goto('https://www.vfbtamm.de/', { waitUntil: 'networkidle' }); await z(1500); await shot('10-website-start');
  const link = await p.$eval('.beitrag-kurz h3 a, .kompaktliste a', a => a.href).catch(() => null);
  await p.goto('https://www.vfbtamm.de/fussball/beitraege/', { waitUntil: 'networkidle' }); await z(800);
  const beitrag = await p.$eval('.beitrag-kurz:not(.beitrag-kurz--ohne-bild) h3 a', a => a.href);
  await p.goto(beitrag, { waitUntil: 'networkidle' }); await z(1200); await shot('11-website-beitrag'); console.log('Beitrag:', beitrag);
  console.log('Termine-Knöpfe:', (await p.$$eval('button', bs => bs.map(b => (b.getAttribute('aria-label') || b.innerText || '').trim()).filter(Boolean))).slice(-25).join(' | '));
  console.log('Fehler', fehler.slice(0, 3)); await b.close(); })();
