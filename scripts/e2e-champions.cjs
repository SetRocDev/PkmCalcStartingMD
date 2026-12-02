#!/usr/bin/env node
/**
 * Prueba de punta a punta de la página de la calculadora Champions.
 *
 * Levanta dist/ en un puerto local, abre la página con Playwright (Chromium) y
 * comprueba lo que agrega este proyecto: filtro de legales, learnsets, dex
 * completa, idioma y que el daño mostrado sea el que calcula el motor.
 *
 * Uso: npm run build && node scripts/e2e-champions.cjs
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..', 'dist');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.gif': 'image/gif'};

function serve() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split('?')[0]);
      const file = path.join(root, url === '/' ? 'index.html' : url);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404); res.end(); return;
      }
      res.writeHead(200, {'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream'});
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, () => resolve(server));
  });
}

let failures = 0;
function check(name, ok, detail) {
  console.log((ok ? 'ok   ' : 'FALLA') + ' ' + name + (ok || detail === undefined ? '' : ' → ' + JSON.stringify(detail)));
  if (!ok) failures++;
}

(async () => {
  const server = await serve();
  const base = 'http://localhost:' + server.address().port + '/champions.html';
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1300, height: 900}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base, {waitUntil: 'load'});
  await page.waitForFunction(() => document.querySelector('#mainResult').textContent !== 'Loading...');

  // Por defecto: español latino y solo legales.
  const main = await page.textContent('#mainResult');
  check('el resultado sale en español', /OHKO asegurado|probabilidad|posible|no hace/.test(main), main);

  // Buscador de especies: en legales no aparece Flutter Mane, en dex completa sí.
  async function searchSpecies(term) {
    return page.evaluate(t => new Promise(resolve => {
      const $s = $('#p1 .set-selector');
      $s.data('select2').opts.query({term: t, page: 1, callback: r => resolve(r.results.map(x => x.pokemon))});
    }), term);
  }
  check('legales: Garchomp aparece', (await searchSpecies('Garchomp')).includes('Garchomp'));
  check('legales: Flutter Mane no aparece', !(await searchSpecies('Flutter')).includes('Flutter Mane'));
  check('M-D: Dondozo y Mega Heatran son legales', (await searchSpecies('Dondozo')).includes('Dondozo') &&
    (await searchSpecies('Heatran')).includes('Heatran'));
  await page.click('label[for="champ-dex-full"]');
  check('dex completa: Flutter Mane aparece', (await searchSpecies('Flutter')).includes('Flutter Mane'));
  await page.click('label[for="champ-dex-legal"]');

  // Learnset: el buscador de movimientos de Incineroar muestra Fake Out y no Moonblast.
  const learn = await page.evaluate(() => {
    const ls = window.ChampionsCalc.learnsetOf('Incineroar');
    return {fakeOut: ls.includes('Fake Out'), moonblast: ls.includes('Moonblast'), size: ls.length};
  });
  check('learnset de Incineroar con Fake Out y sin Moonblast', learn.fakeOut && !learn.moonblast, learn);
  const megaLearn = await page.evaluate(() => !!window.ChampionsCalc.learnsetOf('Garchomp-Mega'));
  check('una Mega usa el learnset de su especie base', megaLearn);

  // Elegir un set en blanco y movimientos: el daño mostrado es el del motor.
  await page.evaluate(() => {
    $('#p1 .set-selector').val('Garchomp (Blank Set)').change();
    $('#p2 .set-selector').val('Incineroar (Blank Set)').change();
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    $('#p1 .at .sps').val(32).keyup().change();
    $('#p1 .nature').val('Adamant').change();
    $('#p2 .hp .sps').val(32).keyup().change();
    $('#p1 .move1 select.move-selector').val('Earthquake').change();
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => $('#resultMoveL1').prop('checked', true).change());
  await page.waitForTimeout(200);
  const shown = await page.evaluate(() => {
    const g = calc.Generations.get(0);
    const r = calc.calculate(g,
      new calc.Pokemon(g, 'Garchomp', {nature: 'Adamant', evs: {atk: 32}}),
      new calc.Pokemon(g, 'Incineroar', {evs: {hp: 32}}),
      new calc.Move(g, 'Earthquake'));
    return {text: $('#mainResult').attr('data-text-en'), shownEs: $('#mainResult').text(), expected: r.desc()};
  });
  check('el daño de la página coincide con el motor', shown.text === shown.expected, shown);
  check('el movimiento sale traducido en el resultado', shown.shownEs.includes('Terremoto'), shown.shownEs);

  // Idioma: inglés y España.
  await page.selectOption('#champ-lang', 'en');
  await page.waitForTimeout(100);
  const en = await page.textContent('#mainResult');
  check('en inglés el resultado vuelve al original', en === shown.expected, en);
  check('en inglés las etiquetas vuelven', (await page.textContent('#p1 .nature-label, #p1')).includes('Nature'));
  await page.selectOption('#champ-lang', 'esp');
  const sd = await page.evaluate(() => $('#p1 .move1 select.move-selector option[value="Swords Dance"]').text());
  check('España: Swords Dance = Danza Espada', sd === 'Danza Espada', sd);
  await page.selectOption('#champ-lang', 'latam');
  const sd2 = await page.evaluate(() => $('#p1 .move1 select.move-selector option[value="Swords Dance"]').text());
  check('Latam: Swords Dance = Danza de Espadas', sd2 === 'Danza de Espadas', sd2);

  // Importar un paste de Showdown con puntos de Champions.
  const imported = await page.evaluate(() => {
    $('#p1 .import-team-text').val([
      'Sneasler @ Focus Sash',
      'Ability: Unburden',
      'Level: 50',
      'EVs: 2 HP / 32 Atk / 32 Spe',
      'Jolly Nature',
      '- Dire Claw',
      '- Close Combat',
      '- Fake Out',
      '- Protect',
    ].join('\n'));
    $('#p1 #import').click();
    return Object.keys(setdex['Sneasler'] || {});
  });
  check('importar un paste de Showdown agrega el set', imported.length > 0, imported);

  // Buscador de Pokémon (como el de Showdown): por nombre, tipo, habilidad y movimiento.
  async function search(side, steps) {
    await page.evaluate(() => { if (window.ChampionsSearch) window.ChampionsSearch.ui.filters.length = 0; });
    await page.click(side + ' .champ-search-btn');
    for (const s of steps) {
      await page.fill('#champ-search-input', s.text);
      if (s.enter) await page.press('#champ-search-input', 'Enter');
    }
    return page.evaluate(() => ({
      names: $('#champ-search tbody tr[data-name]').map((i, e) => e.getAttribute('data-name')).get(),
      filters: window.ChampionsSearch.ui.filters.map(f => f.kind + ':' + f.value),
    }));
  }
  const fire = await search('#p1', [{text: 'Fire', enter: true}, {text: 'Intimidate', enter: true}]);
  check('buscador: tipo Fuego + Intimidación da Incineroar y no Garchomp',
    fire.names.includes('Incineroar') && !fire.names.includes('Garchomp') &&
    fire.filters.join() === 'type:Fire,ability:Intimidate', fire);
  check('buscador: con filtro de tipo todos son de ese tipo', await page.evaluate(() =>
    $('#champ-search tbody tr[data-name]').get().every(e => pokedex[e.getAttribute('data-name')].types.includes('Fire'))));
  await page.press('#champ-search-input', 'Escape');
  const legalMoon = await search('#p1', [{text: 'Moonblast', enter: true}]);
  check('buscador legal: Moonblast con learnset de Champions (Gardevoir sí, Flutter Mane no)',
    legalMoon.names.includes('Gardevoir') && !legalMoon.names.includes('Flutter Mane'), legalMoon.names.slice(0, 10));
  await page.press('#champ-search-input', 'Escape');
  await page.click('label[for="champ-dex-full"]');
  const fullMoon = await search('#p1', [{text: 'Moonblast', enter: true}]);
  check('buscador dex completa: Moonblast incluye a Flutter Mane', fullMoon.names.includes('Flutter Mane'),
    fullMoon.names.length);
  await page.press('#champ-search-input', 'Escape');
  await page.click('label[for="champ-dex-legal"]');
  await search('#p1', []);
  await page.click('#champ-search th[data-sort="sp"]');
  const speeds = await page.evaluate(() =>
    $('#champ-search tbody tr[data-name]').slice(0, 5).map((i, e) => pokedex[e.getAttribute('data-name')].bs.sp).get());
  check('buscador: ordenar por Velocidad (mayor primero)', speeds.every((v, i) => !i || speeds[i - 1] >= v), speeds);
  await page.press('#champ-search-input', 'Escape');
  await search('#p2', [{text: 'dondozo'}]);
  await page.click('#champ-search tbody tr[data-name="Dondozo"]');
  const picked = await page.evaluate(() => ({
    shown: $('#p2 .select2-container.set-selector .select2-chosen').text(),
    type: $('#p2 .type1').val(),
    closed: $('#champ-search').prop('hidden'),
  }));
  check('buscador: elegir una fila carga el Pokémon y el selector lo muestra',
    /^Dondozo/.test(picked.shown) && picked.type === 'Water' && picked.closed, picked);

  check('sin errores de JavaScript en la página', errors.length === 0, errors);
  await browser.close();
  server.close();
  console.log(failures ? `\n${failures} prueba(s) fallaron` : '\nTodo bien');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
