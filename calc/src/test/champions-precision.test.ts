/**
 * Pruebas de precisión de la calculadora en formato Pokémon Champions.
 *
 * Los valores de estadísticas están comprobados contra la pestaña Stats del
 * juego (ver packages/core/src/champions/stats.ts en VGC CR Manager). El daño
 * se compara con la fórmula oficial hecha paso a paso, con sus redondeos.
 */
import * as calc from '../index';
import {CHAMPIONS_LEGAL_SPECIES} from '../data/species';
import {CHAMPIONS_LEGAL_MOVES} from '../data/moves';
import {CHAMPIONS_LEGAL_ITEMS} from '../data/items';
import {REGULACION} from '../data/regulacion';

const gen = calc.Generations.get(0);
const {Pokemon, Move, Field} = calc;

/** Redondeo de Pokémon: hacia abajo si la parte decimal es 0.5 o menos. */
const pokeRound = (n: number) => (n % 1 > 0.5 ? Math.ceil(n) : Math.floor(n));
/** Aplica un modificador en base 4096 como hace el juego. */
const applyMod = (n: number, mod: number) => pokeRound((n * mod) / 4096);

describe('Champions: estadísticas a nivel 50', () => {
  test('Gardevoir, 32 puntos en Sp. Atk y naturaleza Quiet = 194 (valor del juego)', () => {
    const g = new Pokemon(gen, 'Gardevoir', {nature: 'Quiet', evs: {spa: 32}});
    expect(g.stats.spa).toBe(194);
  });

  test('PS = base + puntos + 75 y el resto = (base + puntos + 20) × naturaleza', () => {
    const p = new Pokemon(gen, 'Garchomp', {nature: 'Jolly', evs: {hp: 2, atk: 32, spe: 32}});
    expect(p.level).toBe(50);
    expect(p.stats.hp).toBe(108 + 2 + 75);
    expect(p.stats.atk).toBe(130 + 32 + 20);
    expect(p.stats.spe).toBe(Math.floor((102 + 32 + 20) * 1.1));
    expect(p.stats.spa).toBe(Math.floor((80 + 0 + 20) * 0.9));
  });

  test('Shedinja conserva 1 PS', () => {
    expect(new Pokemon(gen, 'Shedinja', {evs: {hp: 32}}).stats.hp).toBe(1);
  });

  test('el nivel siempre es 50 aunque se pida otro', () => {
    expect(new Pokemon(gen, 'Pikachu', {level: 100}).level).toBe(50);
  });
});

describe('Champions: fórmula de daño', () => {
  test('Garchomp Earthquake a Incineroar coincide con la fórmula hecha a mano', () => {
    const attacker = new Pokemon(gen, 'Garchomp', {nature: 'Adamant', evs: {atk: 32}});
    const defender = new Pokemon(gen, 'Incineroar', {nature: 'Careful', evs: {hp: 32, def: 10}});
    const result = calc.calculate(gen, attacker, defender, new Move(gen, 'Earthquake'));

    const A = attacker.stats.atk;
    const D = defender.stats.def;
    const base = Math.floor(Math.floor(Math.floor((2 * 50) / 5 + 2) * 100 * A / D) / 50) + 2;
    const expected = [];
    for (let r = 85; r <= 100; r++) {
      let d = Math.floor((base * r) / 100);
      d = applyMod(d, 6144); // STAB ×1.5
      d = d * 2; // supereficaz
      expected.push(d);
    }
    expect(result.damage).toEqual(expected);
  });

  test('en dobles, un movimiento de área hace ×0.75', () => {
    const attacker = new Pokemon(gen, 'Garchomp', {nature: 'Adamant', evs: {atk: 32}});
    const defender = new Pokemon(gen, 'Incineroar', {evs: {hp: 32}});
    const single = calc.calculate(gen, attacker, defender, new Move(gen, 'Rock Slide'));
    const doubles = calc.calculate(
      gen, attacker, defender, new Move(gen, 'Rock Slide'), new Field({gameType: 'Doubles'})
    );
    expect((doubles.damage as number[])[15]).toBeLessThan((single.damage as number[])[15]);
    expect((doubles.damage as number[])[15]).toBeGreaterThanOrEqual(
      Math.floor((single.damage as number[])[15] * 0.75) - 2
    );
  });
});

describe('Champions: datos', () => {
  test('el motor conoce toda la Pokédex para especular, no solo lo legal', () => {
    expect(gen.species.get('fluttermane' as any)).toBeDefined();
    expect(gen.species.get('garchompmega' as any)).toBeDefined();
    expect(CHAMPIONS_LEGAL_SPECIES).toContain('Garchomp');
    expect(CHAMPIONS_LEGAL_SPECIES.length).toBeLessThan(Array.from(gen.species).length);
  });

  test('no hay Dinamax, movimientos Z ni formas Tera', () => {
    for (const move of gen.moves) {
      expect(move.isMax || move.isZ).toBeFalsy();
    }
    expect(gen.species.get('ogerponwellspringtera' as any)).toBeUndefined();
    expect(gen.species.get('eternatuseternamax' as any)).toBeUndefined();
  });

  test('las listas de legales solo nombran cosas que existen en el motor', () => {
    for (const m of CHAMPIONS_LEGAL_MOVES) expect(gen.moves.get(calc.toID(m))).toBeDefined();
    for (const i of CHAMPIONS_LEGAL_ITEMS) expect(gen.items.get(calc.toID(i))).toBeDefined();
    for (const s of CHAMPIONS_LEGAL_SPECIES) expect(gen.species.get(calc.toID(s))).toBeDefined();
  });

  test('los cambios de potencia de Champions siguen aplicados', () => {
    expect(gen.moves.get('slash' as any)!.basePower).toBe(80);
    expect(gen.moves.get('bonerush' as any)!.basePower).toBe(30);
  });

  test('el archivo de la regulación tiene fecha válida y estado', () => {
    expect(REGULACION.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(['especulacion', 'parcial', 'confirmado']).toContain(REGULACION.estado);
  });
});

describe('Champions: Regulación M-D (versión 1.3.0)', () => {
  test('los Pokémon, Megas y objetos nuevos son legales', () => {
    const especies = [
      'Dondozo', 'Tatsugiri-Droopy', 'Heatran-Mega', 'Latios-Mega', 'Regieleki', 'Greninja-Bond',
    ];
    for (const s of especies) {
      expect(CHAMPIONS_LEGAL_SPECIES).toContain(s);
    }
    const objetos = ['Choice Band', 'Choice Specs', 'Assault Vest', 'Heatranite', 'Tatsugirinite'];
    for (const i of objetos) {
      expect(CHAMPIONS_LEGAL_ITEMS).toContain(i);
    }
    expect(CHAMPIONS_LEGAL_MOVES).toContain('Magma Storm');
  });

  test('Mega Heatran tiene Water Compaction y Mega Tatsugiri Special Order', () => {
    expect(gen.species.get('heatranmega' as any)!.abilities!['0']).toBe('Water Compaction');
    expect(gen.species.get('tatsugiridroopymega' as any)!.abilities!['0']).toBe('Special Order');
  });

  test('Special Order sube el At. Esp. 1 nivel al entrar', () => {
    const defender = new Pokemon(gen, 'Incineroar', {evs: {hp: 32}});
    const move = new Move(gen, 'Draco Meteor');
    const mega = 'Tatsugiri-Droopy-Mega';
    const on = new Pokemon(gen, mega, {ability: 'Special Order', abilityOn: true});
    const off = new Pokemon(gen, mega, {ability: 'Special Order', abilityOn: false});
    const boosted = new Pokemon(gen, mega, {ability: 'Special Order', boosts: {spa: 1}});
    const rOn = calc.calculate(gen, on, defender, move).range();
    expect(rOn).toEqual(calc.calculate(gen, boosted, defender, move).range());
    expect(rOn[1]).toBeGreaterThan(calc.calculate(gen, off, defender, move).range()[1]);
  });

  test('Choice Specs multiplica el At. Esp. por 1.5', () => {
    const plain = new Pokemon(gen, 'Latios-Mega', {nature: 'Timid', evs: {spa: 32}});
    const specs = new Pokemon(gen, 'Latios-Mega', {
      nature: 'Timid', evs: {spa: 32}, item: 'Choice Specs',
    });
    const def = new Pokemon(gen, 'Dondozo', {evs: {hp: 32}});
    const move = new Move(gen, 'Luster Purge');
    const a = calc.calculate(gen, plain, def, move).range()[1];
    const b = calc.calculate(gen, specs, def, move).range()[1];
    expect(b / a).toBeGreaterThan(1.45);
    expect(b / a).toBeLessThan(1.55);
  });
});

describe('Champions: objetos y habilidades que llegan con M-D', () => {
  const ratio = (a: calc.Pokemon, b: calc.Pokemon, d: calc.Pokemon, m: string) =>
    calc.calculate(gen, b, d, new Move(gen, m)).range()[1] /
    calc.calculate(gen, a, d, new Move(gen, m)).range()[1];

  test('Choice Band ×1.5 en ataques físicos', () => {
    const d = new Pokemon(gen, 'Dondozo', {evs: {hp: 32}});
    const r = ratio(
      new Pokemon(gen, 'Garchomp', {evs: {atk: 32}}),
      new Pokemon(gen, 'Garchomp', {evs: {atk: 32}, item: 'Choice Band'}), d, 'Earthquake'
    );
    expect(r).toBeGreaterThan(1.45);
    expect(r).toBeLessThan(1.55);
  });

  test('Assault Vest reduce el daño especial y no el físico', () => {
    const a = new Pokemon(gen, 'Latios-Mega', {evs: {spa: 32, atk: 32}});
    const plain = new Pokemon(gen, 'Dondozo', {evs: {hp: 32}});
    const vest = new Pokemon(gen, 'Dondozo', {evs: {hp: 32}, item: 'Assault Vest'});
    const hit = (d: calc.Pokemon, m: string) =>
      calc.calculate(gen, a, d, new Move(gen, m)).range()[1];
    const sp = (d: calc.Pokemon) => hit(d, 'Luster Purge');
    const ph = (d: calc.Pokemon) => hit(d, 'Dragon Claw');
    expect(sp(vest)).toBeLessThan(sp(plain));
    expect(ph(vest)).toBe(ph(plain));
  });

  test('Transistor ×1.3 (5325/4096) en movimientos eléctricos', () => {
    const d = new Pokemon(gen, 'Dondozo', {evs: {hp: 32}});
    const r = ratio(
      new Pokemon(gen, 'Regieleki', {ability: 'Levitate' as any, evs: {spa: 32}}),
      new Pokemon(gen, 'Regieleki', {ability: 'Transistor', evs: {spa: 32}}), d, 'Thunderbolt'
    );
    expect(r).toBeGreaterThan(1.25);
    expect(r).toBeLessThan(1.35);
  });

  test('Toxic Boost ×1.5 con Zangoose envenenado', () => {
    const d = new Pokemon(gen, 'Dondozo', {evs: {hp: 32}});
    const r = ratio(
      new Pokemon(gen, 'Zangoose', {ability: 'Toxic Boost', evs: {atk: 32}}),
      new Pokemon(gen, 'Zangoose', {ability: 'Toxic Boost', evs: {atk: 32}, status: 'tox'}),
      d, 'Facade'
    );
    // Facade también se duplica con estado: 1.5 × 2 = 3 (con redondeos queda cerca de 2.9).
    expect(r).toBeGreaterThan(2.8);
    expect(r).toBeLessThan(3.1);
  });

  test('Download sube el At. Esp. si la Defensa rival es mayor', () => {
    const d = new Pokemon(gen, 'Registeel', {evs: {hp: 32}});
    const r = ratio(
      new Pokemon(gen, 'Porygon-Z', {ability: 'Adaptability', evs: {spa: 32}}),
      new Pokemon(gen, 'Porygon-Z', {ability: 'Download', evs: {spa: 32}}), d, 'Dark Pulse'
    );
    expect(r).toBeGreaterThan(1.45);
  });
});
