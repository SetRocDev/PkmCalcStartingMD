/**
 * CAMBIOS DE LA REGULACIÓN DE POKÉMON CHAMPIONS
 * ==============================================
 *
 * Este es el ÚNICO archivo que hay que tocar cuando se anuncian o confirman
 * cambios: estadísticas base, tipos, habilidades de una especie, potencia o
 * tipo de un movimiento, y qué es legal. Se aplica ENCIMA de los datos de
 * Champions que ya trae la calculadora (Smogon), así que solo se escribe lo
 * que cambia.
 *
 * Los nombres van en inglés, tal como en Showdown ("Garchomp-Mega",
 * "Close Combat", "Life Orb").
 *
 * Al cambiar algo:
 *   1. Actualizar `fecha` y, si aplica, `estado` (de 'especulacion' a 'confirmado').
 *   2. Anotar de dónde sale en `fuentes` y explicar en `notas`.
 *   3. `npm test` tiene que pasar.
 *
 * Lo que la calculadora muestra arriba («Datos al …») sale de acá.
 *
 * Efectos NUEVOS de habilidades u objetos no son datos: se programan en
 * `calc/src/mechanics/champions.ts` con su prueba en `calc/src/test/`.
 */
import type {DeepPartial} from '../util';
import type {SpeciesData} from './species';
import type {MoveData} from './moves';

export interface Regulacion {
  /** Nombre que se muestra en la calculadora. */
  nombre: string;
  /** Fecha de la última actualización de estos datos (AAAA-MM-DD). */
  fecha: string;
  /**
   * 'especulacion': anunciado o rumor. 'parcial': confirmado por el juego o su
   * datamine, con algunos datos supuestos (ver `notas`). 'confirmado': todo verificado.
   */
  estado: 'especulacion' | 'parcial' | 'confirmado';
  fuentes: string[];
  notas: string[];
  /** Cambios por especie (o especie nueva completa). */
  especies: {[name: string]: DeepPartial<SpeciesData>};
  /** Especies que pasan a ser legales (se suman a las de Champions). */
  especiesLegales: string[];
  /** Cambios por movimiento (o uno nuevo completo). Todo movimiento listado cuenta como legal. */
  movimientos: {[name: string]: DeepPartial<MoveData>};
  /** Objetos que pasan a ser legales. */
  objetosLegales: string[];
  /** Habilidades que pasan a ser legales. */
  habilidadesLegales: string[];
  /**
   * Movimientos que aprenden ahora algunos Pokémon: {movimiento: [Pokémon]}.
   * Se suman al learnset de Champions con `node scripts/build-champions-data.mjs`.
   */
  aprende: {[move: string]: string[]};
}

export const REGULACION: Regulacion = {
  nombre: 'Regulación M-D (versión 1.3.0)',
  fecha: '2026-12-02',
  estado: 'parcial',
  fuentes: [
    'Datamine de los textos del juego 1.3.0: projectpokemon/champout, commit 27d584a (2026-12-01)',
    'Notas del parche 1.3.0 (Nintendo Life, 2026-12-02)',
    'Anuncio oficial de la Regulación M-D: del 2 de diciembre de 2026 al 3 de marzo de 2027',
  ],
  notas: [
    'Las especies nuevas salen del datamine (sus pesos nuevos en zkn_weight 1.3.0).',
    'Las estadísticas de Mega Heatran, Mega Tatsugiri, Mega Latias y Mega Latios son las de ' +
      'Leyendas Z-A / ROZA: la masterdata 1.3.0 de Champions todavía no está publicada.',
    'Mega Tatsugiri: habilidad nueva Special Order (Menú Especial), At. Esp. +1 al entrar.',
    'Mega Heatran: Water Compaction (Hidrorrefuerzo).',
    'Flash Fire ahora da el estado Fire Boost, que se mantiene al megaevolucionar. Para un ' +
      'Mega Heatran que lo activó antes de evolucionar, elegir la habilidad Flash Fire ' +
      'y marcarla activa.',
    'Precisión: Screech, Steel Wing, Metal Sound y Frost Breath 100%; Rock Slide 95% ' +
      'y 20% de retroceso. No cambia el daño.',
    'Stalwart ahora ignora los sustitutos. No cambia el daño.',
    'Learnsets de los Pokémon nuevos: aún no publicados; en «Solo legales» se muestran ' +
      'todos los movimientos legales.',
  ],
  especies: {
    'Heatran-Mega': {abilities: {0: 'Water Compaction'}},
    'Tatsugiri-Curly-Mega': {abilities: {0: 'Special Order'}},
    'Tatsugiri-Droopy-Mega': {abilities: {0: 'Special Order'}},
    'Tatsugiri-Stretchy-Mega': {abilities: {0: 'Special Order'}},
  },
  especiesLegales: [
    'Grumpig', 'Flygon', 'Zangoose', 'Seviper', 'Kecleon',
    'Regirock', 'Regice', 'Registeel', 'Regigigas', 'Regieleki', 'Regidrago',
    'Latias', 'Latias-Mega', 'Latios', 'Latios-Mega',
    'Porygon-Z', 'Heatran', 'Heatran-Mega', 'Cryogonal',
    'Cobalion', 'Terrakion', 'Virizion',
    'Greninja-Bond', 'Dondozo', 'Flamigo', 'Grafaiai',
    'Tatsugiri', 'Tatsugiri-Droopy', 'Tatsugiri-Stretchy',
    'Tatsugiri-Curly-Mega', 'Tatsugiri-Droopy-Mega', 'Tatsugiri-Stretchy-Mega',
  ],
  movimientos: {
    // Movimientos que entran al juego con los Pokémon nuevos (textos nuevos en 1.3.0).
    'Conversion': {},
    'Conversion 2': {},
    'Luster Purge': {},
    'Mist Ball': {},
    'Crush Grip': {},
    'Magma Storm': {},
    'Thunder Cage': {},
    'Dragon Energy': {},
    'Order Up': {},
    'Doodle': {},
  },
  objetosLegales: [
    'Choice Band', 'Choice Specs', 'Toxic Orb', 'Flame Orb', 'Weakness Policy', 'Assault Vest',
    'Adrenaline Orb', 'Mirror Herb', 'Latiasite', 'Latiosite', 'Heatranite', 'Tatsugirinite',
  ],
  habilidadesLegales: [
    'Color Change', 'Water Veil', 'Download', 'Slow Start', 'Storm Drain', 'Toxic Boost',
    'Water Compaction', 'Battle Bond', 'Transistor', "Dragon's Maw", 'Commander', 'Costar',
    'Special Order',
  ],
  aprende: {
    'Psych Up': [
      'Alakazam', 'Starmie', 'Mr. Mime', 'Mawile', 'Altaria', 'Castform', 'Absol', 'Roserade',
      'Weavile', 'Rotom', 'Rotom-Heat', 'Rotom-Wash', 'Rotom-Frost', 'Rotom-Fan', 'Rotom-Mow',
      'Liepard', 'Musharna', 'Audino', 'Cofagrigus', 'Slurpuff', 'Drampa', 'Annihilape',
    ],
    'Slack Off': ['Emboar'],
    'Roost': ['Beedrill', 'Hydreigon'],
    'Tailwind': ['Emolga'],
    'Wonder Room': ['Umbreon'],
    'Play Rough': ['Vaporeon', 'Jolteon', 'Flareon', 'Espeon', 'Umbreon', 'Leafeon', 'Glaceon'],
  },
};
