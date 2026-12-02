# Calculadora Champions

Calculadora de daño para **Pokémon Champions** (VGC y singles), en español e
inglés, con **toda la Pokédex** para especular con la nueva regulación.

Proyecto personal basado en la
[calculadora de daño de Smogon](https://github.com/smogon/damage-calc)
(licencia MIT, ver `LICENSE`), que ya implementa la mecánica de Champions.

## Regulación cargada: M-D (versión 1.3.0)

Del 2 de diciembre de 2026 al 3 de marzo de 2027. Sale del **datamine de los
textos del juego 1.3.0** ([projectpokemon/champout](https://github.com/projectpokemon/champout))
y de las notas del parche:

- **Pokémon nuevos**: Grumpig, Flygon, Zangoose, Seviper, Kecleon, Regirock,
  Regice, Registeel, Regigigas, Regieleki, Regidrago, Latias, Latios,
  Porygon-Z, Heatran, Cryogonal, Cobalion, Terrakion, Virizion, Greninja
  (Battle Bond), Dondozo, Flamigo, Grafaiai y Tatsugiri (3 formas).
- **Megas nuevas**: Mega Heatran (Water Compaction), Mega Tatsugiri en sus 3
  formas (habilidad nueva *Special Order*: At. Esp. +1 al entrar), Mega
  Latias y Mega Latios.
- **Objetos nuevos**: Choice Band, Choice Specs, Assault Vest, Weakness
  Policy, Toxic Orb, Flame Orb, Adrenaline Orb, Mirror Herb y las 4 piedras.
- **Parche 1.3.0**: Rock Slide 95% y 20% de retroceso; Screech, Steel Wing,
  Metal Sound y Frost Breath 100%; Flash Fire da *Fire Boost* (se mantiene al
  megaevolucionar); Stalwart ignora sustitutos; 33 Pokémon con movimientos
  nuevos (Psych Up, Slack Off, Roost, Tailwind, Wonder Room, Play Rough).

**Por confirmar** (el juego aún no publica su *masterdata* 1.3.0): las
estadísticas de las 4 Megas nuevas (se usan las de Leyendas Z-A / ROZA) y los
learnsets de los Pokémon nuevos (en «Solo legales» se les muestran todos los
movimientos legales). Cuando salgan, se actualiza `calc/src/data/regulacion.ts`.

## Qué tiene

- **Formato Champions**: nivel 50 fijo, Stat Points (66 en total, 32 por
  estadística) en vez de EVs/IVs, sin Tera ni Dinamax ni movimientos Z, Megas
  (incluidas las nuevas de Champions) y los cambios de potencia, tipo y
  habilidades exclusivas del juego (Dragonize, Mega Sol, Piercing Drill…).
- **Pokédex**:
  - *Solo legales*: lo que existe hoy en Champions, y el buscador de
    movimientos muestra solo el **learnset real** de cada Pokémon.
  - *Dex completa (especulación)*: todos los Pokémon, movimientos, objetos y
    habilidades, con la mecánica de Champions.
- **Idioma**: Español (Latinoamérica), Español (España) o English. Los nombres
  de movimientos, objetos y habilidades usan la traducción oficial de Champions
  y, para lo que no está en el juego, la de PokeAPI. Se puede buscar en español
  o en inglés.
- **Buscador de Pokémon** (botón «🔎 Buscar Pokémon», como el del
  teambuilder de Showdown): por nombre, tipo, habilidad o movimiento que
  aprende, combinando filtros, con tipos, habilidades y estadísticas base
  ordenables. En «Solo legales» usa los learnsets de Champions; en la dex
  completa, los de toda la saga. Al elegir una fila se carga en el panel.
- **Dobles e individuales**, clima, campos, pantallas, Refuerzo,
  Compiescolta, Viento Afín, etc.
- **Importar / exportar** pastes de Showdown (acepta puntos de Champions).
- Sets de ejemplo de Champions VGC que se **actualizan solos cada 3 días**.

## Precisión

- La fórmula de estadísticas está comprobada contra el juego (ej.: Gardevoir
  con 32 puntos en At. Esp. y naturaleza Quiet = 194).
- Las pruebas de `calc/src/test/champions-precision.test.ts` comparan el daño
  del motor con la fórmula hecha a mano, con todos sus redondeos.
- `scripts/e2e-champions.cjs` abre la página en un navegador y comprueba que
  el daño mostrado sea el del motor, el filtro de legales, los learnsets y el
  idioma.

## Cuando sale información nueva de la regulación

Todo cambio de datos va en **un solo archivo**:
[`calc/src/data/regulacion.ts`](calc/src/data/regulacion.ts).

- Estadísticas base, tipos o habilidades de una especie (o una especie nueva).
- Potencia, tipo, precisión o categoría de un movimiento (o uno nuevo).
- Qué especies, objetos y habilidades pasan a ser legales.
- `fecha` y `estado` (`especulacion` → `confirmado`): se muestran arriba en la
  calculadora («Datos: … · fecha · estado»).

Un **efecto nuevo** de una habilidad u objeto no es un dato: se programa en
`calc/src/mechanics/champions.ts` con su prueba.

Cuando se confirmen los learnsets nuevos, se actualiza
`data/fuentes/champions-learnsets.json` (y `champions-i18n.json`) y se corre
`node scripts/build-champions-data.mjs` (también regenera el índice del
buscador, `src/js/data/champions-dex.js`).

### Actualizaciones automáticas

| Qué | Cuándo | Workflow |
|-----|--------|----------|
| Sets de ejemplo (Smogon, incluye Champions VGC) | cada 3 días | `update.yml` |
| Aviso si Smogon cambia datos o mecánica de Champions | cada lunes, abre un issue | `revisar-smogon.yml` |
| Pruebas y publicación en GitHub Pages | cada push a `main` | `publicar.yml` |

## Desarrollo

```bash
npm install
npm run build          # compila y deja el sitio en dist/
cd calc && npx jest    # pruebas del motor
node scripts/e2e-champions.cjs   # prueba en el navegador (necesita Playwright)
```

Abrir `dist/champions.html` (o servir `dist/` con cualquier servidor estático).

## Publicar en GitHub Pages

1. Hacer el repositorio **público** (Settings → General → Danger Zone →
   Change visibility). Con GitHub Pro también funciona privado.
2. Settings → **Pages** → *Build and deployment* → Source: **GitHub Actions**.
3. Settings → Actions → General → *Workflow permissions*: **Read and write**
   (para que se actualicen los sets solos).
4. Hacer merge a `main`. El workflow *Pruebas y publicación* publica en
   `https://setrocdev.github.io/PkmCalcStartingMD/`.

## Créditos

Calculadora original de Honko, mantenida por Austin, Kris y colaboradores de
[smogon/damage-calc](https://github.com/smogon/damage-calc) (MIT). Datos de
Champions de [projectpokemon/champout](https://github.com/projectpokemon/champout),
nombres en español de [PokeAPI](https://pokeapi.co/) y learnsets y habilidades
de toda la saga de [@pkmn/dex](https://github.com/pkmn/ps) (MIT). Pokémon es marca de
Nintendo, Game Freak y The Pokémon Company; este proyecto no está afiliado a
ellos.
