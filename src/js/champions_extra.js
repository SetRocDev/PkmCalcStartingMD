/*
 * Calculadora Champions: lo que se agrega sobre la interfaz de Smogon.
 *
 *  - Idioma: Español (Latinoamérica), Español (España) o English. Solo cambia
 *    lo que se ve: los valores internos siguen en inglés, así el cálculo y los
 *    pastes de Showdown no cambian.
 *  - Pokédex: «Solo legales» (lo que existe hoy en Champions, con el learnset
 *    real de cada Pokémon) o «Dex completa» (todo, para especular).
 *  - Cabecera con el nombre y la fecha de los datos de la regulación.
 *
 * Se carga después de shared_controls.js e index_randoms_controls.js.
 */
/* global $, calc, WeakMap, CHAMPIONS_DEX, pokedex:true, setdex, moves, items:true, abilities:true,
   getSetOptions:true, getSelectOptions, CHAMPIONS_I18N, CHAMPIONS_LEARNSETS */
(function () {
	'use strict';

	// ---------- Preferencias (si el navegador no deja guardar, se usan las de siempre) ----------
	function load(key, fallback) {
		try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
	}
	function save(key, value) {
		try { localStorage.setItem(key, value); } catch (e) { /* sin almacenamiento */ }
	}

	var state = {
		lang: load('champLang', 'latam'), // 'latam' | 'esp' | 'en'
		dex: load('champDex', 'legal'), // 'legal' | 'full'
	};

	function toSet(arr) {
		var s = {};
		for (var i = 0; i < (arr || []).length; i++) s[arr[i]] = true;
		return s;
	}
	var LEGAL = {
		species: toSet(calc.CHAMPIONS_LEGAL_SPECIES),
		moves: toSet(calc.CHAMPIONS_LEGAL_MOVES),
		items: toSet(calc.CHAMPIONS_LEGAL_ITEMS),
		abilities: toSet(calc.CHAMPIONS_LEGAL_ABILITIES),
	};
	var ALL_ITEMS = calc.ITEMS[0].slice();
	var ALL_ABILITIES = calc.ABILITIES[0].slice();

	// Mensajes de los buscadores (select2).
	if ($.fn.select2 && $.fn.select2.defaults) {
		$.extend($.fn.select2.defaults, {
			formatNoMatches: function () { return state.lang === 'en' ? 'No matches found' : 'Sin resultados'; },
			formatSearching: function () { return state.lang === 'en' ? 'Searching…' : 'Buscando…'; },
			formatLoadMore: function () { return state.lang === 'en' ? 'Loading more results…' : 'Cargando más…'; },
		});
	}

	// ---------- Nombres traducidos ----------
	function names(category) {
		if (state.lang === 'en') return null;
		var t = CHAMPIONS_I18N[state.lang];
		return t && t[category];
	}
	function tr(category, value) {
		var t = names(category);
		return (t && t[value]) || value;
	}

	// ---------- Textos de la interfaz ----------
	var UI_ES = {
		'Champions Damage Calculator': 'Calculadora de daño',
		'48th': '48avos',
		'Copied': 'Copiado',
		'Pokémon 1': 'Pokémon 1',
		'Pokémon 2': 'Pokémon 2',
		'Only show imported sets': 'Solo sets importados',
		'Clear Imported Sets': 'Borrar sets importados',
		'Type': 'Tipo',
		'Smogon analysis': 'Análisis de Smogon',
		'Forme': 'Forma',
		'Gender': 'Género',
		'Weight (kg)': 'Peso (kg)',
		'Base': 'Base',
		'SPs': 'Puntos',
		'HP': 'PS',
		'Attack': 'Ataque',
		'Defense': 'Defensa',
		'Sp. Atk': 'At. Esp.',
		'Sp. Def': 'Def. Esp.',
		'Speed': 'Velocidad',
		'Total': 'Total',
		'Nature': 'Naturaleza',
		'Ability': 'Habilidad',
		'Item': 'Objeto',
		'Status': 'Estado',
		'Current HP': 'PS actuales',
		'Health': 'Salud',
		'Crit': 'Crít.',
		'Field': 'Campo',
		'Singles': 'Individual',
		'Doubles': 'Dobles',
		'Electric': 'Eléctrico',
		'Grassy': 'Hierba',
		'Misty': 'Niebla',
		'Psychic Terrain': 'Psíquico',
		'None': 'Ninguno',
		'Sun': 'Sol',
		'Rain': 'Lluvia',
		'Sand': 'Arena',
		'Snow': 'Nieve',
		'Magic Room': 'Zona Mágica',
		'Wonder Room': 'Zona Extraña',
		'Gravity': 'Gravedad',
		'Stealth Rock': 'Trampa Rocas',
		'3 Spikes': '3 Púas',
		'Reflect': 'Reflejo',
		'Light Screen': 'Pantalla de Luz',
		'Protect': 'Protección',
		'Leech Seed': 'Drenadoras',
		'Nightmare': 'Pesadilla',
		'Salt Cure': 'Salazón',
		'Charge': 'Carga',
		'Helping Hand': 'Refuerzo',
		'Tailwind': 'Viento Afín',
		'Power Trick': 'Truco Fuerza',
		'Friend Guard': 'Compiescolta',
		'Aurora Veil': 'Velo Aurora',
		'+1 All Stats': '+1 a todo',
		'Switching Out': 'Cambiando',
		'Export': 'Exportar',
		'Import / Export': 'Importar / Exportar',
		'Import': 'Importar',
		'Custom Set': 'Set personalizado',
		// Opciones de listas
		'(Select)': '(Elegir)',
		'Male': 'Macho',
		'Female': 'Hembra',
		'Genderless': 'Sin género',
		'Healthy': 'Sano',
		'Poisoned': 'Envenenado',
		'Badly Poisoned': 'Gravemente envenenado',
		'Burned': 'Quemado',
		'Paralyzed': 'Paralizado',
		'Asleep': 'Dormido',
		'Frozen': 'Congelado',
		'Physical': 'Físico',
		'Special': 'Especial',
		'Status ': 'Estado',
		'2 hits': '2 golpes',
		'3 hits': '3 golpes',
		'4 hits': '4 golpes',
		'5 hits': '5 golpes',
		'Once': 'Una vez',
		'Twice': 'Dos veces',
		'3 times': '3 veces',
		'4 times': '4 veces',
		'5 times': '5 veces',
		'Never': 'Nunca',
		'Zero allies fainted': 'Ningún aliado debilitado',
		'One ally fainted': 'Un aliado debilitado',
		'Two allies fainted': 'Dos aliados debilitados',
		'Three allies fainted': 'Tres aliados debilitados',
		'Four allies fainted': 'Cuatro aliados debilitados',
		'Five allies fainted': 'Cinco aliados debilitados',
		'(none)': '(ninguno)',
		'(other)': '(otra)',
		'(No Move)': '(Sin movimiento)',
		'Blank Set': 'Set vacío',
	};
	var TITLES_ES = {
		'Select the output notation.': 'Elige cómo mostrar el daño.',
		'Select a move to show detailed results.': 'Elige un movimiento para ver el detalle.',
		'Click to copy.': 'Clic para copiar.',
		'Is this ability active?': '¿Está activa la habilidad?',
		'Force this attack to be a critical hit?': '¿Forzar golpe crítico?',
		'How many times was this move used in a row?': '¿Cuántas veces seguidas se usó este movimiento?',
		'Select the battle format.': 'Elige el formato del combate.',
		'Select the current terrain.': 'Elige el campo activo.',
		'Select the current weather condition.': 'Elige el clima activo.',
		'Is gravity in effect?': '¿Hay Gravedad?',
		'Is Stealth Rock affecting this side of the field?': '¿Hay Trampa Rocas en este lado?',
		'Are there Spikes on this side of the field?': '¿Hay Púas en este lado?',
		'Is this Pokémon protected by Reflect and/or Light Screen?': '¿Está protegido por Reflejo o Pantalla de Luz?',
		'Is this Pokémon protected?': '¿Se está protegiendo?',
		"Has this Pokémon's power been boosted by an ally's Helping Hand?": '¿Un aliado le usó Refuerzo?',
		"Has this Pokémon's speed been boosted by Tailwind?": '¿Tiene Viento Afín?',
		"Is the Pokémon protected by an ally's Friend Guard?": '¿Un aliado tiene Compiescolta?',
		"Is the Pokémon protected by an ally's Aurora Veil?": '¿Está bajo Velo Aurora?',
		'Is the defending Pokémon switching out?': '¿El defensor está cambiando?',
		'Export the leftmost Pokémon set': 'Exportar el set de la izquierda',
		'Export the rightmost Pokémon set': 'Exportar el set de la derecha',
	};

	var originalText = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

	function translateStaticText() {
		if (!originalText) return;
		var spanish = state.lang !== 'en';
		var root = document.querySelector('.wrapper');
		if (!root) return;
		var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
		var node;
		while ((node = walker.nextNode())) {
			var parent = node.parentElement;
			if (!parent || parent.closest('select, textarea, script, .select2-container, #mainResult, .champ-keep') ||
				parent.closest('.move-result-group')) continue;
			if (!originalText.has(node)) originalText.set(node, node.nodeValue);
			var orig = originalText.get(node);
			var key = orig.trim();
			if (spanish && UI_ES[key]) node.nodeValue = orig.replace(key, UI_ES[key]);
			else node.nodeValue = orig;
		}
		$('[title]').each(function () {
			if (!this.hasAttribute('data-title-en')) this.setAttribute('data-title-en', this.title);
			var en = this.getAttribute('data-title-en');
			this.title = spanish && TITLES_ES[en] ? TITLES_ES[en] : en;
		});
		$('select').not('.move-selector, .item, .ability, .nature, .type1, .type2, .move-type, .forme').find('option').each(function () {
			if (!this.hasAttribute('data-text-en')) this.setAttribute('data-text-en', this.textContent);
			var en = this.getAttribute('data-text-en');
			this.textContent = spanish && UI_ES[en] ? UI_ES[en] : en;
		});
		document.documentElement.lang = spanish ? 'es' : 'en';
	}

	// Opciones de las listas con nombres del juego: valor en inglés, texto traducido.
	function translateOptions() {
		var map = {
			'select.move-selector': 'moves',
			'select.item': 'items',
			'select.ability': 'abilities',
			'select.nature': 'natures',
			'select.type1, select.type2, select.move-type': 'types',
		};
		Object.keys(map).forEach(function (selector) {
			var category = map[selector];
			$(selector).find('option').each(function () {
				var v = this.value;
				if (!v || v.charAt(0) === '(') {
					if (!this.hasAttribute('data-text-en')) this.setAttribute('data-text-en', this.textContent);
					var en = this.getAttribute('data-text-en');
					this.textContent = state.lang !== 'en' && UI_ES[en] ? UI_ES[en] : en;
					return;
				}
				if (category === 'natures') {
					if (!this.hasAttribute('data-text-en')) this.setAttribute('data-text-en', this.textContent);
					var label = this.getAttribute('data-text-en');
					var name = tr('natures', v);
					if (name !== v) label = label.replace(v, name);
					this.textContent = translateStats(label);
				} else {
					this.textContent = tr(category, v);
				}
			});
		});
		// Lo que muestra cada selector de movimiento ya elegido.
		$('select.move-selector').each(function () {
			var $s = $(this);
			if ($s.data('select2')) $s.select2('val', $s.val());
		});
	}

	function translateStats(text) {
		if (state.lang === 'en') return text;
		return text.replace(/\bSpA\b/g, 'AtEsp').replace(/\bSpD\b/g, 'DefEsp')
			.replace(/\bAtk\b/g, 'Atq').replace(/\bDef\b/g, 'Def').replace(/\bSpe\b/g, 'Vel').replace(/\bHP\b/g, 'PS');
	}

	// ---------- Traducción del resultado ----------
	var namePattern = null;
	var nameLookup = null;
	function buildNamePattern() {
		namePattern = null;
		nameLookup = {};
		if (state.lang === 'en') return;
		var all = [];
		['moves', 'items', 'abilities'].forEach(function (cat) {
			var t = names(cat) || {};
			Object.keys(t).forEach(function (en) {
				if (!(en in nameLookup)) { nameLookup[en] = t[en]; all.push(en); }
			});
		});
		all.sort(function (a, b) { return b.length - a.length; });
		var escaped = all.map(function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
		namePattern = new RegExp('(^|[^A-Za-z])(' + escaped.join('|') + ')(?![A-Za-z])', 'g');
	}

	var PHRASES = [
		[/guaranteed OHKO/g, 'OHKO asegurado'],
		[/guaranteed (\d)HKO/g, '$1HKO asegurado'],
		[/([\d.]+)% chance to OHKO/g, '$1% de probabilidad de OHKO'],
		[/([\d.]+)% chance to (\d)HKO/g, '$1% de probabilidad de $2HKO'],
		[/possible (\d)HKO/g, 'posible $1HKO'],
		[/possibly the worst move ever/g, 'no hace daño'],
		[/not a KO/g, 'no hace KO'],
		[/KO in (\d+) turns/g, 'KO en $1 turnos'],
		[/ on a critical hit/g, ' con golpe crítico'],
		[/ through Reflect/g, ' a través de Reflejo'],
		[/ through Light Screen/g, ' a través de Pantalla de Luz'],
		[/ in Harsh Sunshine/g, ' con sol abrasador'],
		[/ in Heavy Rain/g, ' con diluvio'],
		[/ in Sun/g, ' con sol'],
		[/ in Rain/g, ' con lluvia'],
		[/ in Sand/g, ' con tormenta de arena'],
		[/ in Snow/g, ' con nieve'],
		[/ in Electric Terrain/g, ' en Campo Eléctrico'],
		[/ in Grassy Terrain/g, ' en Campo de Hierba'],
		[/ in Misty Terrain/g, ' en Campo de Niebla'],
		[/ in Psychic Terrain/g, ' en Campo Psíquico'],
		[/ in Wonder Room/g, ' en Zona Extraña'],
		[/ with Power Trick/g, ' con Truco Fuerza'],
		[/ after /g, ' tras '],
		[/ and /g, ' y '],
		[/burned /g, 'quemado '],
		[/protected /g, 'protegido '],
		[/approx\. /g, 'aprox. '],
		[/recoil damage/g, 'de daño por retroceso'],
		[/crash damage/g, 'de daño al fallar'],
		[/ recovered/g, ' recuperado'],
		[/Possible damage amounts: /g, 'Daños posibles: '],
		[/1 layer of Spikes/g, '1 capa de Púas'],
		[/(\d) layers of Spikes/g, '$1 capas de Púas'],
		[/sandstorm damage/g, 'daño de arena'],
		[/poison damage/g, 'daño de veneno'],
		[/toxic damage/g, 'daño de tóxico'],
		[/burn damage/g, 'daño de quemadura'],
		[/Leftovers recovery/g, 'recuperación de Restos'],
		[/(\d+)(st|nd|rd|th) Hit:/g, 'Golpe $1:'],
		[/ \((\d+) hits\)/g, ' ($1 golpes)'],
		[/ BP\b/g, ' de potencia'],
		[/\(No Move\)/g, '(Sin movimiento)'],
	];

	function translateResult(text) {
		if (state.lang === 'en' || !text) return text;
		var out = text;
		if (namePattern) {
			out = out.replace(namePattern, function (m, pre, en) { return pre + nameLookup[en]; });
		}
		for (var i = 0; i < PHRASES.length; i++) out = out.replace(PHRASES[i][0], PHRASES[i][1]);
		out = out.replace(/\b(\d+\+?) (SpA|SpD|Atk|Def|Spe|HP)\b/g, function (m) { return translateStats(m); })
			.replace(/\bHP\b/g, 'PS');
		return out;
	}

	// Se traduce cada vez que la interfaz de Smogon reescribe el resultado.
	function watchResults() {
		if (typeof MutationObserver === 'undefined') return;
		var targets = ['#mainResult', '#firstDmgValues', '#restDmgValues', '#resultHeaderL', '#resultHeaderR'];
		for (var i = 1; i <= 4; i++) {
			targets.push('#resultDamageL' + i, '#resultDamageR' + i,
				'label[for="resultMoveL' + i + '"]', 'label[for="resultMoveR' + i + '"]');
		}
		var observer = new MutationObserver(function (mutations) {
			mutations.forEach(function (m) {
				var el = m.target.nodeType === 3 ? m.target.parentElement : m.target;
				if (!el) return;
				el = el.closest(targets.join(', ')) || el;
				var current = el.textContent;
				// Si el texto es el que escribimos nosotros, no es un resultado nuevo.
				if (current === el.getAttribute('data-text-shown')) return;
				el.setAttribute('data-text-en', current);
				showTranslated(el);
			});
		});
		targets.forEach(function (sel) {
			var el = document.querySelector(sel);
			if (!el) return;
			// Lo que ya se calculó antes de empezar a observar.
			el.setAttribute('data-text-en', el.textContent);
			observer.observe(el, {childList: true, characterData: true, subtree: true});
		});
		retranslateResults();
	}
	function headerText(en) {
		if (state.lang === 'en') return en;
		var m = /^(.*)'s Moves \(select one to show detailed results\)$/.exec(en);
		return m ? 'Movimientos de ' + m[1] + ' (elige uno para ver el detalle)' : en;
	}
	function showTranslated(el) {
		var en = el.getAttribute('data-text-en');
		var t = (el.id === 'resultHeaderL' || el.id === 'resultHeaderR') ? headerText(en) : translateResult(en);
		el.setAttribute('data-text-shown', t);
		if (el.textContent !== t) el.textContent = t;
	}
	function retranslateResults() {
		$('[data-text-en]').filter('#mainResult, #firstDmgValues, #restDmgValues, #resultHeaderL, #resultHeaderR, ' +
			'[id^="resultDamage"], label[for^="resultMove"]').each(function () {
			showTranslated(this);
		});
	}

	// ---------- Filtro de Pokédex ----------
	function speciesOf(pokeObj) {
		var forme = pokeObj.find('.forme');
		var name = forme.is(':visible') && forme.val() ? forme.val() : null;
		if (!name) {
			var full = pokeObj.find('input.set-selector').val() || '';
			name = full.indexOf(' (') > -1 ? full.substring(0, full.indexOf(' (')) : full;
		}
		return name;
	}

	/** Learnset de Champions de una forma (o de su especie base). null si no se conoce. */
	function learnsetOf(name) {
		var seen = {};
		var first = name;
		while (name && !seen[name]) {
			seen[name] = true;
			if (CHAMPIONS_LEARNSETS[name]) return CHAMPIONS_LEARNSETS[name];
			var data = pokedex[name];
			name = data && data.baseSpecies;
		}
		// Pokémon recién llegados cuyo learnset de Champions aún no se publica:
		// lo que aprende en la saga, limitado a los movimientos que existen en Champions.
		var saga = sagaLearnsetOf(first);
		if (saga) return saga.filter(function (m) { return LEGAL.moves[m]; });
		return null;
	}

	/** Lo que aprende en toda la saga (Showdown), o null si no se conoce. */
	function sagaLearnsetOf(name) {
		if (typeof CHAMPIONS_DEX === 'undefined') return null;
		var seen = {};
		while (name && !seen[name]) {
			seen[name] = true;
			var idx = CHAMPIONS_DEX.learnsets[name];
			if (idx) return idx.map(function (i) { return CHAMPIONS_DEX.moves[i]; });
			var data = pokedex[name];
			name = data && data.baseSpecies;
		}
		return null;
	}

	var originalGetSetOptions = getSetOptions;
	// eslint-disable-next-line no-global-assign
	getSetOptions = function (sets) {
		if (sets === undefined && state.dex === 'legal') {
			var filtered = {};
			for (var name in pokedex) {
				if (LEGAL.species[name] || (setdex[name] && hasCustomSet(setdex[name]))) filtered[name] = pokedex[name];
			}
			return originalGetSetOptions(filtered);
		}
		return originalGetSetOptions(sets);
	};
	function hasCustomSet(sets) {
		for (var k in sets) if (sets[k] && sets[k].isCustomSet) return true;
		return false;
	}

	function rebuildSelect($select, list, emptyLabel) {
		$select.each(function () {
			var current = $(this).val();
			var opts = list.slice();
			if (current && opts.indexOf(current) === -1) opts.push(current);
			opts.sort();
			$(this).find('option').remove().end()
				.append('<option value="">' + emptyLabel + '</option>' + getSelectOptions(opts));
			$(this).val(current || '');
		});
	}

	function applyDexFilter() {
		var legal = state.dex === 'legal';
		/* eslint-disable no-global-assign */
		items = legal ? ALL_ITEMS.filter(function (i) { return LEGAL.items[i]; }) : ALL_ITEMS.slice();
		abilities = legal ? ALL_ABILITIES.filter(function (a) { return LEGAL.abilities[a]; }) : ALL_ABILITIES.slice();
		/* eslint-enable no-global-assign */
		rebuildSelect($('select.item'), items, '(none)');
		rebuildSelect($('select.ability'), abilities, '(other)');
		translateOptions();
	}

	// En «Solo legales», el buscador de movimientos muestra el learnset del Pokémon.
	function moveMatcher(term, text, option) {
		var value = option && option.val ? option.val() : text;
		var t = (term || '').toUpperCase();
		var english = (value || '').toUpperCase();
		var shown = (text || '').toUpperCase();
		var matches = !t || shown.indexOf(t) === 0 || shown.indexOf(' ' + t) >= 0 ||
			english.indexOf(t) === 0 || english.indexOf(' ' + t) >= 0;
		if (!matches) return false;
		if (state.dex !== 'legal' || !value || value === '(No Move)') return true;
		var pokeObj = option && option.closest ? option.closest('.poke-info') : null;
		var learnset = pokeObj && pokeObj.length ? learnsetOf(speciesOf(pokeObj)) : null;
		if (!learnset) return !!LEGAL.moves[value];
		return learnset.indexOf(value) !== -1;
	}

	function setupMoveSelectors() {
		$('.move-selector').each(function () {
			var $s = $(this);
			if (!$s.is('select')) return;
			$s.select2({dropdownAutoWidth: true, matcher: moveMatcher});
		});
	}

	// ---------- Barra superior ----------
	function renderBar() {
		var r = calc.REGULACION || {};
		var es = state.lang !== 'en';
		var ESTADOS = {
			confirmado: es ? 'confirmado' : 'confirmed',
			parcial: es ? 'datamine, con datos por confirmar' : 'datamined, some data pending',
			especulacion: es ? 'especulación' : 'speculation',
		};
		var estado = ESTADOS[r.estado] || ESTADOS.especulacion;
		$('#champ-data-info').text(
			(es ? 'Datos: ' : 'Data: ') + (r.nombre || 'Champions') + ' · ' + (r.fecha || '') + ' · ' + estado
		).attr('title', (r.notas || []).join('\n'));
		$('#champ-lang').val(state.lang);
		$('#champ-dex-legal').prop('checked', state.dex === 'legal');
		$('#champ-dex-full').prop('checked', state.dex === 'full');
		$('label[for="champ-dex-legal"]').text(es ? 'Solo legales' : 'Legal only');
		$('label[for="champ-dex-full"]').text(es ? 'Dex completa (especulación)' : 'Full dex (speculation)');
		$('#champ-lang-label').text(es ? 'Idioma' : 'Language');
		$('#champ-dex-label').text('Pokédex');
	}

	function applyLanguage() {
		buildNamePattern();
		translateStaticText();
		translateOptions();
		retranslateResults();
		renderBar();
	}

	$(document).ready(function () {
		setupMoveSelectors();
		applyDexFilter();
		applyLanguage();
		watchResults();
		// La primera vez, que el Pokémon de ejemplo quede con sus valores bien puestos.
		$('.set-selector').first().change();

		$('#champ-lang').change(function () {
			state.lang = $(this).val();
			save('champLang', state.lang);
			applyLanguage();
		});
		$('input[name="champ-dex"]').change(function () {
			state.dex = $('#champ-dex-full').prop('checked') ? 'full' : 'legal';
			save('champDex', state.dex);
			applyDexFilter();
		});
		// Smogon vuelve a llenar algunas listas al importar sets o cambiar de modo.
		$(document).on('change', '.set-selector, .forme', function () {
			setTimeout(translateOptions, 0);
		});
	});

	// Para las pruebas automáticas.
	window.ChampionsCalc = {
		state: state, LEGAL: LEGAL, learnsetOf: learnsetOf, sagaLearnsetOf: sagaLearnsetOf,
		translateResult: translateResult, tr: tr, UI_ES: UI_ES,
	};
})();
