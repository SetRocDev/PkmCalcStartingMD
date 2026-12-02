/*
 * Calculadora Champions: buscador de Pokémon al estilo del teambuilder de Showdown.
 *
 * Se escribe un nombre o se filtra por tipo, movimiento que aprende o habilidad
 * (en español o inglés). La tabla se ordena por cualquier columna y al elegir un
 * Pokémon se carga en el panel desde el que se abrió (su primer set, o en blanco).
 *
 * Respeta el modo de Pokédex: «Solo legales» lista lo legal y usa los learnsets
 * de Champions; «Dex completa» lista todo y usa los learnsets de toda la saga.
 *
 * Se carga después de champions_extra.js.
 */
/* global $, calc, pokedex, setdex, getSetOptions, CHAMPIONS_DEX */
(function () {
	'use strict';

	var C = window.ChampionsCalc;
	if (!C) return;

	var TYPE_COLORS = {
		Normal: '#9a9a78', Fire: '#e0702f', Water: '#5c86e0', Electric: '#d8b21a', Grass: '#5fa83b',
		Ice: '#6cc2c2', Fighting: '#b2312a', Poison: '#9241a0', Ground: '#c9a24f', Flying: '#8c7ad8',
		Psychic: '#e5507a', Bug: '#97a520', Rock: '#a98f33', Ghost: '#6b5594', Dragon: '#6439e8',
		Dark: '#6b5547', Steel: '#9a9ab8', Fairy: '#d97fa0',
	};
	var STATS = [['hp', 'HP', 'PS'], ['at', 'Atk', 'Atq'], ['df', 'Def', 'Def'],
		['sa', 'SpA', 'AtEsp'], ['sd', 'SpD', 'DefEsp'], ['sp', 'Spe', 'Vel']];

	var ui = {
		target: null, // .poke-info del panel que abrió el buscador
		filters: [], // {kind: 'type' | 'move' | 'ability', value: 'Fire'}
		sort: {key: 'name', dir: 1},
	};

	function es() { return C.state.lang !== 'en'; }
	function t(enText, esText) { return es() ? esText : enText; }
	function norm(s) {
		return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
			.replace(/[^a-z0-9]+/g, ' ').trim();
	}
	function escapeHtml(s) {
		return String(s).replace(/[&<>"']/g, function (c) {
			return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c];
		});
	}

	// ---------- Datos ----------
	function speciesList() {
		if (C.state.dex === 'legal') {
			return (calc.CHAMPIONS_LEGAL_SPECIES || []).filter(function (n) { return pokedex[n]; });
		}
		return Object.keys(pokedex);
	}
	function abilitiesOf(name) {
		var fromIndex = typeof CHAMPIONS_DEX !== 'undefined' && CHAMPIONS_DEX.abilities[name];
		if (fromIndex && fromIndex.length) return fromIndex;
		var a = pokedex[name] && pokedex[name].abilities;
		return a ? Object.keys(a).map(function (k) { return a[k]; }) : [];
	}
	var learnCache = {};
	function learns(name, move) {
		var key = C.state.dex + '|' + name;
		if (!learnCache[key]) {
			var list = C.state.dex === 'legal' ? C.learnsetOf(name) :
				(C.sagaLearnsetOf(name) || []).concat(C.learnsetOf(name) || []);
			var set = {};
			(list || []).forEach(function (m) { set[m] = true; });
			learnCache[key] = set;
		}
		return !!learnCache[key][move];
	}
	function bst(bs) { return bs.hp + bs.at + bs.df + bs.sa + bs.sd + bs.sp; }

	function matchesFilters(name) {
		var data = pokedex[name];
		for (var i = 0; i < ui.filters.length; i++) {
			var f = ui.filters[i];
			if (f.kind === 'type' && data.types.indexOf(f.value) === -1) return false;
			if (f.kind === 'ability' && abilitiesOf(name).indexOf(f.value) === -1) return false;
			if (f.kind === 'move' && !learns(name, f.value)) return false;
		}
		return true;
	}

	// ---------- Sugerencias de filtros ----------
	function candidates(kind) {
		if (kind === 'type') return Object.keys(TYPE_COLORS);
		var legal = C.state.dex === 'legal';
		if (kind === 'ability') {
			var all = {};
			Object.keys(pokedex).forEach(function (n) {
				abilitiesOf(n).forEach(function (a) { all[a] = true; });
			});
			return Object.keys(all).filter(function (a) { return !legal || C.LEGAL.abilities[a]; });
		}
		return Object.keys(calc.MOVES[0]).filter(function (m) {
			return m !== '(No Move)' && (!legal || C.LEGAL.moves[m]);
		});
	}
	var candidateCache = {};
	function suggestionsFor(term) {
		var q = norm(term);
		if (q.length < 2) return [];
		var out = [];
		[['type', 'types', 3], ['ability', 'abilities', 4], ['move', 'moves', 6]].forEach(function (k) {
			var key = k[0] + '|' + C.state.dex;
			candidateCache[key] = candidateCache[key] || candidates(k[0]);
			var found = [];
			candidateCache[key].forEach(function (en) {
				var shown = C.tr(k[1], en);
				var words = (norm(shown) + ' ' + norm(en)).split(' ');
				var hit = norm(shown).indexOf(q) === 0 || norm(en).indexOf(q) === 0 ||
					(q.length >= 3 && words.some(function (w) { return w.indexOf(q) === 0; }));
				if (hit && !ui.filters.some(function (f) { return f.kind === k[0] && f.value === en; })) {
					found.push({kind: k[0], value: en, label: shown, exact: norm(shown) === q || norm(en) === q});
				}
			});
			found.sort(function (a, b) { return (b.exact - a.exact) || a.label.localeCompare(b.label); });
			out = out.concat(found.slice(0, k[2]));
		});
		// Lo que coincide exacto va primero: es lo que elige Enter.
		return out.filter(function (s) { return s.exact; }).concat(out.filter(function (s) { return !s.exact; }));
	}
	function kindLabel(kind) {
		return {type: t('Type', 'Tipo'), ability: t('Ability', 'Habilidad'), move: t('Move', 'Movimiento')}[kind];
	}
	function filterLabel(f) {
		var cat = {type: 'types', ability: 'abilities', move: 'moves'}[f.kind];
		return kindLabel(f.kind) + ': ' + C.tr(cat, f.value);
	}

	// ---------- Interfaz ----------
	function build() {
		if (document.getElementById('champ-search')) return;
		var html =
			'<div id="champ-search" class="champ-search" hidden>' +
			'<div class="champ-search-box" role="dialog" aria-modal="true" aria-labelledby="champ-search-title">' +
			'<div class="champ-search-head">' +
			'<span id="champ-search-title"></span>' +
			'<button type="button" class="champ-search-close" aria-label="Cerrar">×</button>' +
			'</div>' +
			'<input type="search" id="champ-search-input" autocomplete="off" />' +
			'<div class="champ-search-filters" aria-live="polite"></div>' +
			'<div class="champ-search-suggest"></div>' +
			'<div class="champ-search-count"></div>' +
			'<div class="champ-search-table-wrap"><table class="champ-search-table">' +
			'<thead></thead><tbody></tbody></table></div>' +
			'</div></div>';
		$('body').append(html);
		var $root = $('#champ-search');
		$root.on('click', function (e) { if (e.target === this) close(); });
		$root.find('.champ-search-close').on('click', close);
		$('#champ-search-input').on('input', render).on('keydown', function (e) {
			if (e.key === 'Escape') { close(); return; }
			if (e.key === 'Enter') {
				e.preventDefault();
				var first = $root.find('.champ-suggestion').first();
				if (first.length) first.click();
				else $root.find('tbody tr').first().click();
			}
			if (e.key === 'Backspace' && !this.value && ui.filters.length) {
				ui.filters.pop();
				render();
			}
		});
		$root.on('click', '.champ-suggestion', function () {
			ui.filters.push({kind: $(this).attr('data-kind'), value: $(this).attr('data-value')});
			$('#champ-search-input').val('').focus();
			render();
		});
		$root.on('click', '.champ-filter', function () {
			ui.filters.splice(+$(this).attr('data-i'), 1);
			render();
			$('#champ-search-input').focus();
		});
		$root.on('click', 'th[data-sort]', function () {
			var key = $(this).attr('data-sort');
			ui.sort = {key: key, dir: ui.sort.key === key ? -ui.sort.dir : (key === 'name' || key === 'types' ? 1 : -1)};
			render();
		});
		$root.on('click', 'tbody tr', function () { choose($(this).attr('data-name')); });
		$root.on('keydown', 'tbody tr', function (e) {
			if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose($(this).attr('data-name')); }
		});
	}

	function open(pokeObj) {
		build();
		ui.target = pokeObj;
		learnCache = {};
		candidateCache = {};
		var which = pokeObj.attr('id') === 'p1' ? 1 : 2;
		$('#champ-search-title').text(t('Pokémon search', 'Buscador de Pokémon') + ' — Pokémon ' + which);
		$('#champ-search-input').attr('placeholder', t(
			'Search a Pokémon, or filter by type, move or ability',
			'Busca un Pokémon o filtra por tipo, movimiento o habilidad'
		)).val('');
		$('#champ-search').prop('hidden', false);
		$('body').addClass('champ-search-open');
		render();
		setTimeout(function () { $('#champ-search-input').focus(); }, 0);
	}
	function close() {
		$('#champ-search').prop('hidden', true);
		$('body').removeClass('champ-search-open');
		if (ui.target) ui.target.find('.champ-search-btn').focus();
	}

	function typeBadge(type) {
		return '<span class="champ-type" style="background:' + (TYPE_COLORS[type] || '#888') + '">' +
			escapeHtml(C.tr('types', type)) + '</span>';
	}

	function render() {
		var term = $('#champ-search-input').val();
		var $root = $('#champ-search');

		$root.find('.champ-search-filters').html(ui.filters.map(function (f, i) {
			return '<button type="button" class="champ-filter" data-i="' + i + '" title="' +
				t('Remove filter', 'Quitar filtro') + '">' + escapeHtml(filterLabel(f)) + ' ×</button>';
		}).join(''));

		var suggestions = suggestionsFor(term);
		$root.find('.champ-search-suggest').html(suggestions.map(function (s) {
			return '<button type="button" class="champ-suggestion" data-kind="' + s.kind + '" data-value="' +
				escapeHtml(s.value) + '"><span class="champ-suggestion-kind">' + escapeHtml(kindLabel(s.kind)) +
				'</span> ' + escapeHtml(s.label) + '</button>';
		}).join(''));

		var q = norm(term);
		var filtered = speciesList().filter(matchesFilters);
		var rows = filtered.filter(function (name) { return !q || norm(name).indexOf(q) > -1; });
		// Si el texto no es el nombre de ningún Pokémon pero sí un tipo, movimiento o
		// habilidad, la tabla no se vacía: sigue con los filtros y Enter agrega la sugerencia.
		var pending = q && !rows.length && suggestions.length;
		if (pending) rows = filtered;
		var k = ui.sort.key;
		rows.sort(function (a, b) {
			var A = pokedex[a];
			var B = pokedex[b];
			var va;
			var vb;
			if (k === 'name') { va = a; vb = b; } else if (k === 'types') {
				va = A.types.join(' '); vb = B.types.join(' ');
			} else if (k === 'bst') { va = bst(A.bs); vb = bst(B.bs); } else { va = A.bs[k]; vb = B.bs[k]; }
			if (va < vb) return -ui.sort.dir;
			if (va > vb) return ui.sort.dir;
			return a < b ? -1 : 1;
		});

		var arrow = function (key) { return ui.sort.key === key ? (ui.sort.dir > 0 ? ' ▲' : ' ▼') : ''; };
		var head = '<tr><th data-sort="name">' + t('Name', 'Nombre') + arrow('name') + '</th>' +
			'<th data-sort="types">' + t('Types', 'Tipos') + arrow('types') + '</th>' +
			'<th class="champ-col-abilities">' + t('Abilities', 'Habilidades') + '</th>';
		STATS.forEach(function (s) {
			head += '<th data-sort="' + s[0] + '" class="champ-num">' + (es() ? s[2] : s[1]) + arrow(s[0]) + '</th>';
		});
		head += '<th data-sort="bst" class="champ-num">' + t('BST', 'Total') + arrow('bst') + '</th></tr>';
		$root.find('thead').html(head);

		var legalSet = C.LEGAL.species;
		var LIMIT = 400;
		var body = rows.slice(0, LIMIT).map(function (name) {
			var d = pokedex[name];
			var nameHtml = escapeHtml(name).replace(/-(Mega.*)$/, '<small>-$1</small>');
			if (C.state.dex === 'full' && legalSet[name]) {
				nameHtml += ' <span class="champ-legal" title="' + t('Legal in Champions', 'Legal en Champions') + '">✓</span>';
			}
			var tds = '<td class="champ-name">' + nameHtml + '</td><td>' + d.types.map(typeBadge).join(' ') + '</td>' +
				'<td class="champ-col-abilities">' + abilitiesOf(name).map(function (a) {
				return escapeHtml(C.tr('abilities', a));
			}).join('<br>') + '</td>';
			STATS.forEach(function (s) { tds += '<td class="champ-num">' + d.bs[s[0]] + '</td>'; });
			tds += '<td class="champ-num champ-bst">' + bst(d.bs) + '</td>';
			return '<tr tabindex="0" data-name="' + escapeHtml(name) + '">' + tds + '</tr>';
		}).join('');
		$root.find('tbody').html(body || '<tr class="champ-empty"><td colspan="10">' +
			t('No Pokémon match.', 'Ningún Pokémon coincide.') + '</td></tr>');

		var count = rows.length + ' Pokémon';
		if (rows.length > LIMIT) count += t(' (showing ' + LIMIT + ', refine the search)', ' (se muestran ' + LIMIT + ', afina la búsqueda)');
		if (pending) {
			count += ' · ' + t('Enter adds “' + suggestions[0].label + '” as a filter',
				'Enter agrega «' + suggestions[0].label + '» como filtro');
		}
		if (ui.filters.some(function (f) { return f.kind === 'move'; })) {
			count += ' · ' + (C.state.dex === 'legal' ?
				t('Champions learnsets', 'learnsets de Champions') :
				t('learnsets from the whole series', 'learnsets de toda la saga'));
		}
		$root.find('.champ-search-count').text(count);
	}

	/** Carga el Pokémon en el panel: su primer set guardado o, si no tiene, en blanco. */
	function choose(name) {
		if (!name || !ui.target) return;
		var options = getSetOptions();
		var pick = null;
		for (var i = 0; i < options.length; i++) {
			var o = options[i];
			if (o.pokemon !== name || !o.id) continue;
			if (!pick || (pick.set === 'Blank Set' && o.set !== 'Blank Set')) pick = o;
			if (o.set !== 'Blank Set') break;
		}
		if (!pick) {
			pick = {pokemon: name, set: 'Blank Set', text: name + ' (Blank Set)', id: name + ' (Blank Set)'};
		}
		var $input = ui.target.find('input.set-selector');
		// Con triggerChange = true, select2 marca el cambio como propio; un .change()
		// suelto le hace volver a correr initSelection y mostrar el primer set.
		$input.select2('data', pick, true);
		close();
	}

	$(document).ready(function () {
		$('.poke-info').each(function () {
			var $info = $(this);
			var $btn = $('<button type="button" class="btn champ-search-btn"></button>');
			$btn.on('click', function () { open($info); });
			$info.find('input.set-selector').after($btn);
		});
		var label = function () {
			$('.champ-search-btn').text('🔎 ' + t('Search Pokémon', 'Buscar Pokémon'))
				.attr('title', t('Search by name, type, move or ability', 'Buscar por nombre, tipo, movimiento o habilidad'));
		};
		label();
		$('#champ-lang').on('change', label);
		$('input[name="champ-dex"]').on('change', function () { learnCache = {}; candidateCache = {}; });
	});

	window.ChampionsSearch = {open: open, close: close, ui: ui};
})();
