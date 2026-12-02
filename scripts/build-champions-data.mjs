#!/usr/bin/env node
/**
 * Genera los datos de la interfaz Champions:
 *   - src/js/data/champions-i18n.js       nombres en español (Latinoamérica y España)
 *   - src/js/data/champions-learnsets.js  movimientos que aprende cada Pokémon en Champions
 *
 * Fuentes:
 *   - data/fuentes/champions-i18n.json y champions-learnsets.json: datos del
 *     juego (projectpokemon/champout, ver SOURCE-champout.json), los mismos que
 *     usa VGC CR Manager.
 *   - PokeAPI (CSV): nombres oficiales en español para lo que no está en
 *     Champions. Se descargan a data/fuentes/pokeapi/ si no están.
 *
 * Uso: node scripts/build-champions-data.mjs
 * Necesita calc compilado (npm run compile) para saber los nombres del motor.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const fuentes = path.join(root, 'data/fuentes');
const pokeapiDir = path.join(fuentes, 'pokeapi');

const calc = require(path.join(root, 'calc/dist/index.js'));
const {SPECIES} = require(path.join(root, 'calc/dist/data/species.js'));
const {MOVES} = require(path.join(root, 'calc/dist/data/moves.js'));
const {ITEMS} = require(path.join(root, 'calc/dist/data/items.js'));
const {ABILITIES} = require(path.join(root, 'calc/dist/data/abilities.js'));
const {TYPE_CHART} = require(path.join(root, 'calc/dist/data/types.js'));
const {NATURES} = require(path.join(root, 'calc/dist/data/natures.js'));

const id = s => calc.toID(s);

// ---------- PokeAPI ----------
const CSVS = ['move_names', 'ability_names', 'item_names', 'nature_names', 'type_names', 'moves', 'abilities', 'items', 'natures', 'types'];
const ES = '7';
const EN = '9';

async function ensurePokeapi() {
  fs.mkdirSync(pokeapiDir, {recursive: true});
  for (const name of CSVS) {
    const file = path.join(pokeapiDir, name + '.csv');
    if (fs.existsSync(file)) continue;
    const url = `https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/${name}.csv`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`No se pudo descargar ${url}: ${res.status}`);
    fs.writeFileSync(file, await res.text());
  }
}

function readCsv(name) {
  const text = fs.readFileSync(path.join(pokeapiDir, name + '.csv'), 'utf8').trim();
  const rows = [];
  for (const line of text.split('\n').slice(1)) {
    // CSV simple: los nombres pueden traer comillas con comas adentro.
    const cells = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (quoted && line[i + 1] === '"') { cur += '"'; i++; } else quoted = !quoted;
      } else if (c === ',' && !quoted) { cells.push(cur); cur = ''; } else cur += c;
    }
    cells.push(cur);
    rows.push(cells);
  }
  return rows;
}

/** {idEnInglés: nombreEnEspañol} a partir de un *_names.csv de PokeAPI. */
function spanishByEnglishId(namesCsv) {
  const en = new Map();
  const es = new Map();
  for (const [objId, lang, name] of readCsv(namesCsv)) {
    if (lang === EN) en.set(objId, name);
    if (lang === ES) es.set(objId, name);
  }
  const out = {};
  for (const [objId, name] of en) {
    if (es.has(objId)) out[id(name)] = es.get(objId);
  }
  return out;
}

// ---------- Construcción ----------
function translate(names, table, champions) {
  const out = {};
  for (const n of names) {
    const t = (champions && champions[n]) || table[id(n)];
    if (t && t !== n) out[n] = t;
  }
  return out;
}

async function main() {
  await ensurePokeapi();
  const champ = JSON.parse(fs.readFileSync(path.join(fuentes, 'champions-i18n.json'), 'utf8'));

  const moveNames = Object.keys(MOVES[0]).filter(m => m !== '(No Move)');
  const abilityNames = ABILITIES[0];
  const itemNames = ITEMS[0];
  const typeNames = Object.keys(TYPE_CHART[0]).filter(t => t !== '???');
  const natureNames = Object.keys(NATURES);

  const tables = {
    moves: spanishByEnglishId('move_names'),
    abilities: spanishByEnglishId('ability_names'),
    items: spanishByEnglishId('item_names'),
    natures: spanishByEnglishId('nature_names'),
    types: spanishByEnglishId('type_names'),
  };

  const i18n = {};
  for (const lang of ['latam', 'esp']) {
    const c = champ[lang];
    i18n[lang] = {
      moves: translate(moveNames, tables.moves, c.moves),
      abilities: translate(abilityNames, tables.abilities, c.abilities),
      items: translate(itemNames, tables.items, c.items),
      natures: translate(natureNames, tables.natures, c.natures),
      types: translate(typeNames, tables.types),
    };
  }

  const missing = {};
  for (const [cat, names] of Object.entries({moves: moveNames, abilities: abilityNames, items: itemNames})) {
    missing[cat] = names.filter(n => !i18n.latam[cat][n] && !tables[cat][id(n)]);
  }

  // ---------- Learnsets ----------
  const learnsetsRaw = JSON.parse(fs.readFileSync(path.join(fuentes, 'champions-learnsets.json'), 'utf8'));
  const speciesById = new Map(Object.keys(SPECIES[0]).map(n => [id(n), n]));
  const moveById = new Map(moveNames.map(n => [id(n), n]));
  // Nombres de champout que no coinciden con Showdown (mismo mapa que VGC CR Manager).
  const FORMAS = {
    'Vivillon-Meadow': 'Vivillon',
    'Gourgeist-Jumbo': 'Gourgeist-Super',
    'Maushold-Family of Four': 'Maushold-Four',
    'Aegislash': 'Aegislash-Shield',
  };
  const learnsets = {};
  const sinEspecie = [];
  const sinMovimiento = new Set();
  for (const [rawName, moves] of Object.entries(learnsetsRaw)) {
    const name = speciesById.get(id(FORMAS[rawName] || rawName));
    // Formas solo de color (Vivillon, Florges, Furfrou, Alcremie): mismo learnset que la base.
    if (!name) { sinEspecie.push(rawName); continue; }
    const list = [];
    for (const m of moves) {
      const mv = moveById.get(id(m));
      if (mv) list.push(mv); else sinMovimiento.add(m);
    }
    learnsets[name] = [...new Set([...(learnsets[name] || []), ...list])].sort();
  }

  // Movimientos nuevos de la regulación (calc/src/data/regulacion.ts → aprende).
  const {REGULACION} = require(path.join(root, 'calc/dist/data/regulacion.js'));
  for (const [move, who] of Object.entries(REGULACION.aprende || {})) {
    const mv = moveById.get(id(move));
    if (!mv) { sinMovimiento.add(move); continue; }
    for (const raw of who) {
      const name = speciesById.get(id(raw));
      if (!name) { sinEspecie.push(raw); continue; }
      learnsets[name] = [...new Set([...(learnsets[name] || []), mv])].sort();
    }
  }

  const header = '/* Generado por scripts/build-champions-data.mjs — no editar a mano. */\n';
  fs.writeFileSync(path.join(root, 'src/js/data/champions-i18n.js'),
    header + 'var CHAMPIONS_I18N = ' + JSON.stringify(i18n) + ';\n');
  fs.writeFileSync(path.join(root, 'src/js/data/champions-learnsets.js'),
    header + 'var CHAMPIONS_LEARNSETS = ' + JSON.stringify(learnsets) + ';\n');

  // ---------- Índice del buscador de Pokémon ----------
  // Habilidades: las de Champions cuando la especie está en el juego; si no, las
  // de Showdown (@pkmn/dex, MIT). Learnsets de toda la saga (Showdown), para la
  // dex completa y para los Pokémon nuevos cuyo learnset de Champions aún no se
  // conoce. Siempre incluye la primera habilidad que usa el motor (así entran
  // los cambios de regulacion.ts, como Water Compaction de Mega Heatran).
  const {Dex} = require(path.join(root, 'calc/node_modules/@pkmn/dex'));
  const champAbilities = JSON.parse(fs.readFileSync(path.join(fuentes, 'champions-abilities.json'), 'utf8'));
  const champAbById = new Map(Object.entries(champAbilities).map(([n, a]) => [id(n), a]));
  const moveIndex = new Map(moveNames.map((n, i) => [n, i]));
  const ownLearnset = new Map();
  async function rawLearnset(speciesId) {
    if (ownLearnset.has(speciesId)) return ownLearnset.get(speciesId);
    const data = await Dex.learnsets.get(speciesId);
    const moves = new Set();
    for (const m of Object.keys((data && data.learnset) || {})) {
      const mv = moveById.get(m);
      if (mv) moves.add(mv);
    }
    ownLearnset.set(speciesId, moves);
    return moves;
  }
  /** Lo que aprende una forma: lo suyo, lo de su forma base y lo de sus preevoluciones. */
  async function fullLearnset(name) {
    const out = new Set();
    let s = Dex.species.get(name);
    const seen = new Set();
    while (s && s.exists && !seen.has(s.id)) {
      seen.add(s.id);
      for (const m of await rawLearnset(s.id)) out.add(m);
      const base = s.changesFrom || (s.battleOnly && typeof s.battleOnly === 'string' ? s.battleOnly : null) ||
        (s.baseSpecies !== s.name && !(await rawLearnset(s.id)).size ? s.baseSpecies : null);
      if (base && !seen.has(id(base))) {
        for (const m of await fullLearnset(base)) out.add(m);
      }
      s = s.prevo ? Dex.species.get(s.prevo) : null;
    }
    return out;
  }
  const dexAbilities = {};
  const dexLearnsets = {};
  for (const name of Object.keys(SPECIES[0])) {
    const engineAbility = SPECIES[0][name].abilities && SPECIES[0][name].abilities[0];
    const fromChampions = champAbById.get(id(name)) || champAbById.get(id(FORMAS[name] || name));
    const s = Dex.species.get(name);
    const fromDex = s && s.exists ? Object.values(s.abilities) : [];
    // Una Mega tiene una sola habilidad: la que usa el motor (con los cambios de la regulación).
    const list = /-Mega/.test(name) ? [engineAbility] :
      [...new Set([engineAbility, ...(fromChampions || fromDex)].filter(Boolean))];
    dexAbilities[name] = list;
    const moves = await fullLearnset(name);
    if (learnsets[name]) for (const m of learnsets[name]) moves.add(m);
    if (moves.size) dexLearnsets[name] = [...moves].map(m => moveIndex.get(m)).sort((a, b) => a - b);
  }
  fs.writeFileSync(path.join(root, 'src/js/data/champions-dex.js'),
    header + 'var CHAMPIONS_DEX = ' + JSON.stringify({moves: moveNames, abilities: dexAbilities, learnsets: dexLearnsets}) + ';\n');
  console.log('Índice del buscador:', Object.keys(dexAbilities).length, 'especies,',
    Object.keys(dexLearnsets).length, 'con learnset de la saga');

  console.log('Traducciones (latam):', Object.fromEntries(Object.entries(i18n.latam).map(([k, v]) => [k, Object.keys(v).length])));
  console.log('Sin traducción:', Object.fromEntries(Object.entries(missing).map(([k, v]) => [k, v.length])));
  console.log('Learnsets:', Object.keys(learnsets).length, 'especies');
  if (sinEspecie.length) console.log('Especies de champout sin equivalente:', sinEspecie.join(', '));
  if (sinMovimiento.size) console.log('Movimientos de champout sin equivalente:', [...sinMovimiento].join(', '));
}

main().catch(e => { console.error(e); process.exit(1); });
