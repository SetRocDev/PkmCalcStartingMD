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
  /** 'especulacion' mientras no esté confirmado por el juego. */
  estado: 'especulacion' | 'confirmado';
  fuentes: string[];
  notas: string[];
  /** Cambios por especie (o especie nueva completa). */
  especies: {[name: string]: DeepPartial<SpeciesData>};
  /** Especies que pasan a ser legales (se suman a las de Champions). */
  especiesLegales: string[];
  /** Cambios por movimiento (o movimiento nuevo completo). Todo movimiento listado cuenta como legal. */
  movimientos: {[name: string]: DeepPartial<MoveData>};
  /** Objetos que pasan a ser legales. */
  objetosLegales: string[];
  /** Habilidades que pasan a ser legales. */
  habilidadesLegales: string[];
}

export const REGULACION: Regulacion = {
  nombre: 'Champions — nueva regulación (especulación)',
  fecha: '2026-12-02',
  estado: 'especulacion',
  fuentes: [],
  notas: [],
  especies: {},
  especiesLegales: [],
  movimientos: {},
  objetosLegales: [],
  habilidadesLegales: [],
};
