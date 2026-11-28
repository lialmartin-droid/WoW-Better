(() => {
  'use strict';

  const STORAGE_KEY = 'horde-ledger-wow-forever-v1';
  const STATUS = {
    active: 'Aktivní',
    planning: 'V plánu',
    paused: 'Pozastaveno',
    resting: 'Uloženo',
    planned: 'Plán',
    accepted: 'Přijatý',
    in_progress: 'Rozpracovaný',
    completed: 'Splněný'
  };
  const CLASS_COLORS = {
    Druid: '#ff9a52',
    Paladin: '#f4a8c2',
    Warlock: '#a88de3',
    Shaman: '#4879d4',
    Warrior: '#ca8f60',
    Hunter: '#85bc58',
    Priest: '#e8e5df',
    Mage: '#64b7e4',
    Rogue: '#f0d458',
    DeathKnight: '#c94b5c'
  };
  const DEFAULT_TALENTS = { goal: '', next: '', points: '', note: '' };
  const ui = {
    tab: 'dashboard',
    search: '',
    classFilter: 'all',
    roleFilter: 'all',
    statusFilter: 'all',
    journalCharacter: 'all',
    journalSort: 'newest',
    progressKind: 'quest',
    progressCharacter: 'all',
    progressStatus: 'all',
    planView: 'talents',
    compareOne: 'naerys',
    compareTwo: 'silas'
  };

  const seedData = {
    appVersion: 1,
    characters: [
      character('naerys', 'Naerys Ashpaw', 'Blood Elf', 'Druid', 'Feral DPS', 36, 'active', 'Feral · cesta k 60'),
      character('silas', 'Silas Ashlight', 'Undead', 'Paladin', 'Retribution', 23, 'active', 'Levelování a výbava'),
      character('xythera', 'Xythera Ashhex', 'Undead', 'Warlock', 'Levelování', 5, 'planning', 'Rozvoj postavy'),
      character('raelyth', 'Raelyth Ashstorm', 'Blood Elf', 'Shaman', 'Plán role', 1, 'planning', 'Výběr zaměření'),
      character('shaera', 'Shaera Ashbane', 'Tauren', 'Warrior', 'Plán role', 1, 'planning', 'Výběr zaměření'),
      character('rughar', 'Rughar Ashfang', 'Orc', 'Hunter', 'Levelování', 11, 'active', 'Pohodové expení'),
      character('elyssra', 'Elyssra Ashmourne', 'Undead', 'Priest', 'Discipline · plán', 7, 'planning', 'Budoucí healer/PvP'),
      character('morwen', 'Morwen Ashfrost', 'Undead', 'Mage', 'Levelování', 6, 'planning', 'Rozvoj postavy')
    ],
    logs: [],
    progress: [],
    gear: [],
    places: [],
    legacy: { completed: {}, steps: {}, professionSkills: {}, notes: {}, spent: {} }
  };

  let data = loadData();
  let toastTimer;

  function character(id, name, race, className, role, level, status, focus) {
    return {
      id: id,
      name: name,
      race: race,
      className: className,
      role: role,
      level: level,
      levelGoal: 60,
      status: status,
      profession1: '',
      profession2: '',
      focus: focus,
      note: '',
      talents: { goal: '', next: '', points: '', note: '' }
    };
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalizeData(source) {
    const safe = source && typeof source === 'object' ? source : {};
    return {
      appVersion: 1,
      characters: Array.isArray(safe.characters) ? safe.characters.map(normalizeCharacter) : clone(seedData.characters),
      logs: Array.isArray(safe.logs) ? safe.logs : [],
      progress: Array.isArray(safe.progress) ? safe.progress : [],
      gear: Array.isArray(safe.gear) ? safe.gear : [],
      places: Array.isArray(safe.places) ? safe.places : [],
      legacy: normalizeLegacy(safe.legacy)
    };
  }

  function normalizeLegacy(value) {
    const result = {};
    const source = value && typeof value === 'object' ? value : {};
    ['completed', 'steps', 'professionSkills', 'notes', 'spent'].forEach(function (key) {
      result[key] = source[key] && typeof source[key] === 'object' && !Array.isArray(source[key]) ? source[key] : {};
    });
    return result;
  }

  function normalizeCharacter(value) {
    const fallback = character(uid('char'), '', '', '', '', 1, 'planning', '');
    const result = Object.assign(fallback, value || {});
    result.level = numberOr(result.level, 1);
    result.levelGoal = numberOr(result.levelGoal, 60);
    result.talents = Object.assign({}, DEFAULT_TALENTS, result.talents || {});
    return result;
  }

  function loadData() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? normalizeData(JSON.parse(stored)) : clone(seedData);
    } catch (error) {
      return clone(seedData);
    }
  }

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function uid(prefix) {
    const suffix = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()) + '-' + Math.random().toString(16).slice(2);
    return prefix + '-' + suffix;
  }

  function numberOr(value, fallback) {
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric >= 0 ? numeric : fallback;
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char];
    });
  }

  function findCharacter(id) {
    return data.characters.find(function (item) { return item.id === id; });
  }

  function personName(id) {
    const person = findCharacter(id);
    return person ? person.name : 'Neurčená postava';
  }

  function professions(person) {
    return [person.profession1, person.profession2].filter(Boolean).join(' · ') || 'Nenastaveno';
  }

  function levelPercent(person) {
    const goal = Math.max(1, numberOr(person.levelGoal, 60));
    return Math.min(100, Math.round((numberOr(person.level, 0) / goal) * 100));
  }

  function statusLabel(status) {
    return STATUS[status] || 'Neurčeno';
  }

  function dateLabel(date) {
    if (!date) return 'Bez data';
    const normalized = String(date).slice(0, 10);
    const parsed = new Date(normalized + 'T12:00:00');
    if (Number.isNaN(parsed.getTime())) return normalized;
    return new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'short', year: 'numeric' }).format(parsed);
  }

  function todayValue() {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 10);
  }

  function option(value, label, selected) {
    return '<option value="' + esc(value) + '"' + (String(value) === String(selected) ? ' selected' : '') + '>' + esc(label) + '</option>';
  }

  function characterOptions(selected, includeAll) {
    let html = includeAll ? option('all', 'Všechny postavy', selected) : '';
    html += data.characters.map(function (person) {
      return option(person.id, person.name, selected);
    }).join('');
    return html;
  }

  function classes() {
    return Array.from(new Set(data.characters.map(function (person) { return person.className; }).filter(Boolean))).sort();
  }

  function roles() {
    return Array.from(new Set(data.characters.map(function (person) { return person.role; }).filter(Boolean))).sort();
  }

  function renderAll() {
    renderView();
    renderFilters();
    renderDashboard();
    renderJournal();
    renderProgress();
    renderPlanning();
    renderCompare();
    window.HordeFeatures.renderLegacy();
  }

  function renderView() {
    document.querySelectorAll('.app-view').forEach(function (view) {
      const isActive = view.dataset.view === ui.tab;
      view.hidden = !isActive;
      view.classList.toggle('is-active', isActive);
    });
    document.querySelectorAll('[data-nav]').forEach(function (button) {
      button.classList.toggle('is-active', button.dataset.nav === ui.tab);
    });
  }

  function renderFilters() {
    const classFilter = document.getElementById('classFilter');
    const roleFilter = document.getElementById('roleFilter');
    const statusFilter = document.getElementById('statusFilter');
    if (!classFilter) return;
    classFilter.innerHTML = option('all', 'Všechny classy', ui.classFilter) + classes().map(function (item) {
      return option(item, item, ui.classFilter);
    }).join('');
    roleFilter.innerHTML = option('all', 'Všechny role', ui.roleFilter) + roles().map(function (item) {
      return option(item, item, ui.roleFilter);
    }).join('');
    statusFilter.innerHTML =
      option('all', 'Všechny stavy', ui.statusFilter) +
      ['active', 'planning', 'paused', 'resting'].map(function (item) {
        return option(item, statusLabel(item), ui.statusFilter);
      }).join('');
    document.getElementById('globalSearch').value = ui.search;
    document.getElementById('journalCharacterFilter').innerHTML = characterOptions(ui.journalCharacter, true);
    document.getElementById('journalSort').value = ui.journalSort;
    document.getElementById('progressCharacterFilter').innerHTML = characterOptions(ui.progressCharacter, true);
    document.getElementById('progressStatusFilter').innerHTML =
      option('all', 'Všechny stavy', ui.progressStatus) +
      ['planned', 'accepted', 'in_progress', 'completed'].map(function (item) {
        return option(item, statusLabel(item), ui.progressStatus);
      }).join('');
    document.querySelectorAll('[data-progress-kind]').forEach(function (button) {
      button.classList.toggle('is-selected', button.dataset.progressKind === ui.progressKind);
    });
    document.querySelectorAll('[data-plan-view]').forEach(function (button) {
      button.classList.toggle('is-selected', button.dataset.planView === ui.planView);
    });
  }

  function selectedCharacters() {
    return data.characters.filter(function (person) {
      return (ui.classFilter === 'all' || person.className === ui.classFilter) &&
        (ui.roleFilter === 'all' || person.role === ui.roleFilter) &&
        (ui.statusFilter === 'all' || person.status === ui.statusFilter);
    });
  }

  function renderDashboard() {
    const openProgress = data.progress.filter(function (item) { return item.status !== 'completed'; }).length;
    const active = data.characters.filter(function (person) { return person.status === 'active'; }).length;
    const highest = data.characters.reduce(function (max, person) {
      return Math.max(max, numberOr(person.level, 0));
    }, 0);
    document.getElementById('summaryCards').innerHTML = [
      summaryCard(String(data.characters.length), 'Postav celkem', 'accent-gold'),
      summaryCard(String(active), 'Aktivně hrané', 'accent-red'),
      summaryCard('Lvl ' + highest, 'Nejvyšší level', 'accent-teal'),
      summaryCard(String(openProgress), 'Otevřených věcí', '')
    ].join('');
    const people = selectedCharacters();
    document.getElementById('characterCount').textContent = people.length + ' z ' + data.characters.length + ' postav';
    document.getElementById('characterGrid').innerHTML = people.length
      ? people.map(characterCard).join('')
      : emptyState('Filtr nic nenašel', 'Zkus změnit classu, roli nebo stav postupu.');
    renderSearchResults();
  }

  function summaryCard(value, label, className) {
    return '<article class="summary-card ' + className + '">' +
      '<span class="summary-value">' + esc(value) + '</span>' +
      '<span class="summary-label">' + esc(label) + '</span>' +
      '</article>';
  }

  function characterCard(person) {
    const color = CLASS_COLORS[person.className] || '#e5b15d';
    return '<article class="character-card" style="--class-color:' + esc(color) + '">' +
      '<div class="character-topline">' +
        '<div class="class-medallion" aria-hidden="true">' + esc((person.className || '?').slice(0, 1)) + '</div>' +
        '<div class="character-title"><h3>' + esc(person.name || 'Bezejmenná postava') + '</h3><p>' + esc(person.race || 'Rasa nenastavena') + ' · ' + esc(person.className || 'Classa nenastavena') + '</p></div>' +
      '</div>' +
      '<span class="status-pill status-' + esc(person.status) + '">' + esc(statusLabel(person.status)) + '</span>' +
      '<div class="level-line"><strong>Lvl ' + esc(person.level) + '</strong><span>Cíl ' + esc(person.levelGoal || 60) + '</span></div>' +
      '<div class="progress-track" aria-label="Levelový postup"><span style="width:' + levelPercent(person) + '%"></span></div>' +
      '<div class="character-details">' +
        detailRow('Role', person.role || 'Nenastaveno') +
        detailRow('Profese', professions(person)) +
        detailRow('Zaměření', person.focus || 'Nenastaveno') +
      '</div>' +
      '<div class="card-actions">' +
        '<button class="button button-quiet button-small" type="button" data-action="edit-character" data-id="' + esc(person.id) + '">Upravit</button>' +
        '<button class="button button-primary button-small" type="button" data-action="add-log" data-character="' + esc(person.id) + '">Zapsat</button>' +
      '</div>' +
      '</article>';
  }

  function detailRow(label, value) {
    return '<div class="detail-row"><span>' + esc(label) + '</span><span>' + esc(value) + '</span></div>';
  }

  function searchHaystack(item) {
    return Object.values(item || {}).map(function (value) {
      if (value && typeof value === 'object') return searchHaystack(value);
      return String(value == null ? '' : value);
    }).join(' ').toLocaleLowerCase('cs');
  }

  function renderSearchResults() {
    const target = document.getElementById('searchResults');
    const query = ui.search.trim().toLocaleLowerCase('cs');
    if (!query) {
      target.innerHTML = '';
      return;
    }
    const results = [];
    data.characters.forEach(function (person) {
      if (searchHaystack(person).includes(query)) results.push({ type: 'Postava', title: person.name, info: person.className + ' · Lvl ' + person.level });
    });
    data.logs.forEach(function (item) {
      if (searchHaystack(item).includes(query)) results.push({ type: 'Deník', title: personName(item.characterId), info: item.source || item.note || 'Záznam expení' });
    });
    data.progress.forEach(function (item) {
      if (searchHaystack(item).includes(query)) results.push({ type: item.kind === 'dungeon' ? 'Dungeon' : 'Quest', title: item.title || 'Bez názvu', info: personName(item.characterId) + (item.zone ? ' · ' + item.zone : '') });
    });
    data.gear.forEach(function (item) {
      if (searchHaystack(item).includes(query)) results.push({ type: 'Výbava', title: item.item || 'Bez předmětu', info: personName(item.characterId) + (item.slot ? ' · ' + item.slot : '') });
    });
    data.places.forEach(function (item) {
      if (searchHaystack(item).includes(query)) results.push({ type: 'Místo', title: item.title || 'Bez názvu', info: item.zone || personName(item.characterId) });
    });
    target.innerHTML = results.length
      ? results.slice(0, 8).map(function (item) {
        return '<div class="search-result"><b>' + esc(item.type) + ': ' + esc(item.title) + '</b><small>' + esc(item.info) + '</small></div>';
      }).join('') + (results.length > 8 ? '<div class="search-result"><b>+ dalších ' + (results.length - 8) + ' výsledků</b><small>Upřesni hledaný text pro kratší seznam.</small></div>' : '')
      : '<div class="search-result"><b>Nic nenalezeno</b><small>Zkus jiné slovo nebo zkontroluj zápis.</small></div>';
  }

  function renderJournal() {
    const filtered = data.logs.filter(function (entry) {
      return ui.journalCharacter === 'all' || entry.characterId === ui.journalCharacter;
    }).slice().sort(function (a, b) {
      const difference = String(b.date || '').localeCompare(String(a.date || ''));
      return ui.journalSort === 'newest' ? difference : -difference;
    });
    document.getElementById('journalList').innerHTML = filtered.length
      ? filtered.map(logEntry).join('')
      : emptyState('Deník je zatím prázdný', 'Po každém větším kroku si sem můžeš zapsat level, lokaci, čas nebo krátkou poznámku.', 'add-log', 'Přidat první zápis');
  }

  function logEntry(entry) {
    const change = entry.fromLevel || entry.toLevel
      ? 'Lvl ' + (entry.fromLevel || '?') + ' → ' + (entry.toLevel || '?')
      : 'Záznam postupu';
    const metadata = [dateLabel(entry.date), personName(entry.characterId), change, entry.minutes ? entry.minutes + ' min' : ''].filter(Boolean).join(' · ');
    return '<article class="timeline-entry">' +
      '<div class="timeline-glyph" aria-hidden="true">+</div>' +
      '<div><h3>' + esc(entry.source || 'Expení') + '</h3><div class="entry-meta">' + esc(metadata) + '</div>' +
      (entry.note ? '<p class="timeline-note">' + esc(entry.note) + '</p>' : '') + '</div>' +
      '<div class="entry-actions">' +
        '<button class="button button-quiet button-small" type="button" data-action="edit-log" data-id="' + esc(entry.id) + '">Upravit</button>' +
        '<button class="button button-danger button-small" type="button" data-action="delete-log" data-id="' + esc(entry.id) + '">Smazat</button>' +
      '</div></article>';
  }

  function renderProgress() {
    const isGuide = ui.progressKind === 'guide';
    document.getElementById('progressToolbar').hidden = isGuide;
    document.getElementById('progressList').hidden = isGuide;
    document.getElementById('progressAddButton').hidden = isGuide;
    document.getElementById('dungeonGuide').hidden = !isGuide;
    if (isGuide) {
      window.HordeFeatures.renderDungeons();
      return;
    }
    const items = data.progress.filter(function (item) {
      return item.kind === ui.progressKind &&
        (ui.progressCharacter === 'all' || item.characterId === ui.progressCharacter) &&
        (ui.progressStatus === 'all' || item.status === ui.progressStatus);
    }).sort(function (a, b) {
      return statusOrder(a.status) - statusOrder(b.status) || String(a.title).localeCompare(String(b.title), 'cs');
    });
    const label = ui.progressKind === 'dungeon' ? 'dungeon' : 'quest';
    document.getElementById('progressList').innerHTML = items.length
      ? items.map(progressItem).join('')
      : emptyState('Žádný ' + label + ' v tomto filtru', 'Přidej ho do deníku, ať víš, co má která postava rozpracované.', 'add-progress', 'Přidat položku');
  }

  function statusOrder(status) {
    return ['planned', 'accepted', 'in_progress', 'completed'].indexOf(status);
  }

  function progressItem(item) {
    const metadata = [personName(item.characterId), item.zone || '', item.recommendedLevel ? 'Dop. lvl ' + item.recommendedLevel : '', item.reward || ''].filter(Boolean).join(' · ');
    return '<article class="progress-item">' +
      '<div class="progress-item-header"><div class="progress-item-main"><h3>' + esc(item.title || 'Bez názvu') + '</h3>' +
      '<div class="item-meta">' + esc(metadata) + '</div>' +
      (item.note ? '<p class="item-note">' + esc(item.note) + '</p>' : '') + '</div>' +
      '<div class="item-actions"><button class="button button-quiet button-small" type="button" data-action="edit-progress" data-id="' + esc(item.id) + '">Upravit</button><button class="button button-danger button-small" type="button" data-action="delete-progress" data-id="' + esc(item.id) + '">Smazat</button></div></div>' +
      '<div class="item-footer"><span class="status-pill status-' + esc(item.status) + '">' + esc(statusLabel(item.status)) + '</span>' +
      '<button class="button button-quiet button-small status-cycle" type="button" data-action="cycle-progress" data-id="' + esc(item.id) + '">Posunout stav</button></div>' +
      '</article>';
  }

  function renderPlanning() {
    const toolbar = document.getElementById('planningToolbar');
    const target = document.getElementById('planningContent');
    if (ui.planView === 'talents') {
      toolbar.innerHTML = '<p class="count-label">Každá postava má vlastní volný plán talentů.</p>';
      target.innerHTML = '<div class="planning-grid">' + data.characters.map(talentCard).join('') + '</div>';
      return;
    }
    if (ui.planView === 'gear') {
      toolbar.innerHTML = '<p class="count-label">' + data.gear.length + ' položek výbavy</p><button class="button button-primary" type="button" data-action="add-gear">+ Přidat výbavu</button>';
      target.innerHTML = data.gear.length ? '<div class="planning-grid">' + data.gear.map(gearCard).join('') + '</div>' : emptyState('Výbava zatím není naplánovaná', 'Přidej předmět, slot, zdroj a prioritu — třeba dungeon nebo quest odměnu.', 'add-gear', 'Přidat výbavu');
      return;
    }
    toolbar.innerHTML = '<p class="count-label">' + data.places.length + ' poznámek k místům</p><button class="button button-primary" type="button" data-action="add-place">+ Přidat místo</button>';
    target.innerHTML = data.places.length ? '<div class="planning-grid">' + data.places.map(placeCard).join('') + '</div>' : emptyState('Trenéři a důležitá místa jsou prázdná', 'Ulož si sem lokaci trenéra, cesty, prodejce nebo cokoliv, co nechceš znovu hledat.', 'add-place', 'Přidat místo');
  }

  function talentCard(person) {
    const talents = Object.assign({}, DEFAULT_TALENTS, person.talents || {});
    return '<article class="plan-card"><div class="plan-card-head"><div><h3>' + esc(person.name) + '</h3><div class="item-meta">' + esc(person.className) + ' · ' + esc(person.role || 'Role nenastavena') + '</div></div><span class="status-pill status-' + esc(person.status) + '">' + esc(statusLabel(person.status)) + '</span></div>' +
      '<dl><dt>Cíl buildu</dt><dd>' + esc(talents.goal || 'Nenastaveno') + '</dd><dt>Další talent</dt><dd>' + esc(talents.next || 'Nenastaveno') + '</dd><dt>Body / milník</dt><dd>' + esc(talents.points || 'Nenastaveno') + '</dd></dl>' +
      (talents.note ? '<p class="plan-note">' + esc(talents.note) + '</p>' : '') +
      '<button class="button button-quiet button-small" type="button" data-action="edit-talent" data-id="' + esc(person.id) + '">Upravit plán talentů</button></article>';
  }

  function gearCard(item) {
    return '<article class="plan-card"><div class="plan-card-head"><div><h3>' + esc(item.item || 'Bez názvu předmětu') + '</h3><div class="item-meta">' + esc(personName(item.characterId)) + (item.slot ? ' · ' + esc(item.slot) : '') + '</div></div><span class="status-pill status-' + esc(item.status || 'planned') + '">' + esc(statusLabel(item.status || 'planned')) + '</span></div>' +
      '<dl><dt>Zdroj</dt><dd>' + esc(item.source || 'Nenastaveno') + '</dd><dt>Priorita</dt><dd>' + esc(item.priority || 'Běžná') + '</dd></dl>' +
      (item.note ? '<p class="plan-note">' + esc(item.note) + '</p>' : '') +
      '<button class="button button-quiet button-small" type="button" data-action="edit-gear" data-id="' + esc(item.id) + '">Upravit</button> <button class="button button-danger button-small" type="button" data-action="delete-gear" data-id="' + esc(item.id) + '">Smazat</button></article>';
  }

  function placeCard(item) {
    return '<article class="plan-card"><div class="plan-card-head"><div><h3>' + esc(item.title || 'Bez názvu místa') + '</h3><div class="item-meta">' + esc(item.type === 'trainer' ? 'Trenér' : 'Důležité místo') + (item.zone ? ' · ' + esc(item.zone) : '') + '</div></div></div>' +
      '<dl><dt>Postava</dt><dd>' + esc(personName(item.characterId)) + '</dd><dt>Souřadnice / cesta</dt><dd>' + esc(item.coordinates || 'Nenastaveno') + '</dd></dl>' +
      (item.note ? '<p class="plan-note">' + esc(item.note) + '</p>' : '') +
      '<button class="button button-quiet button-small" type="button" data-action="edit-place" data-id="' + esc(item.id) + '">Upravit</button> <button class="button button-danger button-small" type="button" data-action="delete-place" data-id="' + esc(item.id) + '">Smazat</button></article>';
  }

  function renderCompare() {
    const first = findCharacter(ui.compareOne) || data.characters[0];
    const second = findCharacter(ui.compareTwo) || data.characters[1] || data.characters[0];
    const firstSelect = document.getElementById('compareOne');
    const secondSelect = document.getElementById('compareTwo');
    firstSelect.innerHTML = characterOptions(first ? first.id : '', false);
    secondSelect.innerHTML = characterOptions(second ? second.id : '', false);
    if (!first || !second) {
      document.getElementById('compareGrid').innerHTML = emptyState('Pro porovnání chybí postavy', 'Přidej alespoň dvě postavy do svého seznamu.');
      return;
    }
    ui.compareOne = first.id;
    ui.compareTwo = second.id;
    document.getElementById('compareGrid').innerHTML = compareCard(first) + compareCard(second);
  }

  function compareCard(person) {
    const incomplete = data.progress.filter(function (item) {
      return item.characterId === person.id && item.status !== 'completed';
    }).length;
    return '<article class="compare-card"><p class="eyebrow">' + esc(person.race || 'Rasa') + ' · ' + esc(person.className || 'Classa') + '</p><h3>' + esc(person.name) + '</h3>' +
      '<p class="compare-level">Lvl ' + esc(person.level) + '<span> / ' + esc(person.levelGoal || 60) + '</span></p>' +
      '<div class="progress-track"><span style="width:' + levelPercent(person) + '%"></span></div>' +
      '<dl class="compare-list"><div><dt>Role</dt><dd>' + esc(person.role || 'Nenastaveno') + '</dd></div><div><dt>Stav</dt><dd>' + esc(statusLabel(person.status)) + '</dd></div><div><dt>Profese</dt><dd>' + esc(professions(person)) + '</dd></div><div><dt>Zaměření</dt><dd>' + esc(person.focus || 'Nenastaveno') + '</dd></div><div><dt>Otevřeno</dt><dd>' + incomplete + ' questů / dungeonů</dd></div></dl></article>';
  }

  function emptyState(title, message, action, label) {
    return '<div class="empty-state"><div><strong>' + esc(title) + '</strong><p>' + esc(message) + '</p>' +
      (action ? '<button class="button button-primary button-small" type="button" data-action="' + esc(action) + '">' + esc(label || 'Přidat') + '</button>' : '') +
      '</div></div>';
  }

  function openDialog(html) {
    const dialog = document.getElementById('editorDialog');
    dialog.innerHTML = html;
    if (!dialog.open) dialog.showModal();
  }

  function dialogHeader(eyebrow, title) {
    return '<div class="dialog-title-row"><div><p class="eyebrow">' + esc(eyebrow) + '</p><h2 id="dialogTitle">' + esc(title) + '</h2></div><button class="icon-button" type="button" data-action="close-editor" aria-label="Zavřít okno">×</button></div>';
  }

  function openCharacterEditor(id) {
    const existing = id ? findCharacter(id) : null;
    const person = existing ? clone(existing) : character('', '', '', '', '', 1, 'planning', '');
    openDialog('<form id="characterForm" class="dialog-card" data-id="' + esc(existing ? existing.id : '') + '">' +
      dialogHeader(existing ? 'Úprava postavy' : 'Nová postava', existing ? person.name : 'Přidat postavu') +
      '<div class="form-grid">' +
      formInput('Jméno postavy', 'name', person.name, true) +
      formInput('Rasa', 'race', person.race, true) +
      formInput('Classa', 'className', person.className, true) +
      formInput('Role', 'role', person.role) +
      formNumber('Aktuální level', 'level', person.level, 1, 100) +
      formNumber('Cílový level', 'levelGoal', person.levelGoal || 60, 1, 100) +
      formSelect('Stav postupu', 'status', ['active', 'planning', 'paused', 'resting'].map(function (item) { return [item, statusLabel(item)]; }), person.status) +
      formInput('Zaměření / hlavní cíl', 'focus', person.focus) +
      formInput('Profese 1', 'profession1', person.profession1) +
      formInput('Profese 2', 'profession2', person.profession2) +
      formTextarea('Vlastní poznámka', 'note', person.note, 'Co si k postavě pohlídat…', 'span-two') +
      '</div>' + formActions(existing ? 'delete-character' : '', existing ? existing.id : '', 'Uložit postavu') + '</form>');
  }

  function openLogEditor(id, personId) {
    const existing = id ? data.logs.find(function (item) { return item.id === id; }) : null;
    const item = existing ? clone(existing) : { id: '', characterId: personId || (data.characters[0] && data.characters[0].id) || '', date: todayValue(), fromLevel: '', toLevel: '', minutes: '', source: 'Questing', note: '' };
    openDialog('<form id="logForm" class="dialog-card" data-id="' + esc(existing ? existing.id : '') + '">' +
      dialogHeader(existing ? 'Úprava zápisu' : 'Deník expení', existing ? 'Upravit záznam' : 'Nový zápis') +
      '<div class="form-grid">' +
      formSelectHtml('Postava', 'characterId', characterOptions(item.characterId, false)) +
      formInput('Datum', 'date', item.date, true, 'date') +
      formNumber('Level před', 'fromLevel', item.fromLevel, 1, 100) +
      formNumber('Level po', 'toLevel', item.toLevel, 1, 100) +
      formNumber('Čas v minutách', 'minutes', item.minutes, 0, 9999) +
      formInput('Zdroj / činnost', 'source', item.source, false, 'text', 'Questing, dungeon, grind…') +
      formTextarea('Poznámka', 'note', item.note, 'Co fungovalo, co příště zkusit…', 'span-two') +
      '</div>' + formActions(existing ? 'delete-log' : '', existing ? existing.id : '', 'Uložit zápis') + '</form>');
  }

  function openProgressEditor(id) {
    const existing = id ? data.progress.find(function (item) { return item.id === id; }) : null;
    const item = existing ? clone(existing) : { id: '', kind: ui.progressKind, characterId: (data.characters[0] && data.characters[0].id) || '', title: '', zone: '', recommendedLevel: '', status: 'planned', reward: '', note: '' };
    openDialog('<form id="progressForm" class="dialog-card" data-id="' + esc(existing ? existing.id : '') + '">' +
      dialogHeader(existing ? 'Úprava postupu' : 'Quest nebo dungeon', existing ? item.title : 'Přidat položku') +
      '<div class="form-grid">' +
      formSelect('Typ', 'kind', [['quest', 'Quest'], ['dungeon', 'Dungeon']], item.kind) +
      formSelectHtml('Postava', 'characterId', characterOptions(item.characterId, false)) +
      formInput('Název', 'title', item.title, true, 'text', 'Např. Chain quest nebo název dungeonu') +
      formInput('Zóna / oblast', 'zone', item.zone) +
      formNumber('Doporučený level', 'recommendedLevel', item.recommendedLevel, 1, 100) +
      formSelect('Stav', 'status', ['planned', 'accepted', 'in_progress', 'completed'].map(function (status) { return [status, statusLabel(status)]; }), item.status) +
      formInput('Odměna / cíl', 'reward', item.reward, false, 'text', 'Item, reputace, další krok…') +
      formTextarea('Poznámka', 'note', item.note, 'Kde navázat, co vzít s sebou…', 'span-two') +
      '</div>' + formActions(existing ? 'delete-progress' : '', existing ? existing.id : '', 'Uložit položku') + '</form>');
  }

  function openTalentEditor(id) {
    const person = findCharacter(id);
    if (!person) return;
    const talents = Object.assign({}, DEFAULT_TALENTS, person.talents || {});
    openDialog('<form id="talentForm" class="dialog-card" data-id="' + esc(person.id) + '">' +
      dialogHeader('Plán talentů', person.name) +
      '<p class="dialog-intro">Volný plán pro tvoje rozhodnutí. Konkrétní body nebo build můžeš kdykoli přepsat.</p>' +
      '<div class="form-grid">' +
      formInput('Cíl buildu', 'goal', talents.goal, false, 'text', 'Např. Feral DPS do dungeonů') +
      formInput('Další talent / milník', 'next', talents.next, false, 'text', 'Co chceš vybrat příště') +
      formInput('Body / levelový milník', 'points', talents.points, false, 'text', 'Např. 5 / lvl 20') +
      formTextarea('Poznámka k plánování', 'note', talents.note, 'Důvod volby, co si ověřit…', 'span-two') +
      '</div>' + formActions('', '', 'Uložit plán talentů') + '</form>');
  }

  function openGearEditor(id) {
    const existing = id ? data.gear.find(function (item) { return item.id === id; }) : null;
    const item = existing ? clone(existing) : { id: '', characterId: (data.characters[0] && data.characters[0].id) || '', item: '', slot: '', source: '', priority: 'Běžná', status: 'planned', note: '' };
    openDialog('<form id="gearForm" class="dialog-card" data-id="' + esc(existing ? existing.id : '') + '">' +
      dialogHeader(existing ? 'Úprava výbavy' : 'Plán výbavy', existing ? item.item : 'Přidat výbavu') +
      '<div class="form-grid">' +
      formSelectHtml('Postava', 'characterId', characterOptions(item.characterId, false)) +
      formInput('Předmět', 'item', item.item, true, 'text', 'Název itemu') +
      formInput('Slot', 'slot', item.slot, false, 'text', 'Zbraň, helma, trinket…') +
      formInput('Zdroj', 'source', item.source, false, 'text', 'Quest, dungeon, crafting…') +
      formSelect('Priorita', 'priority', [['Nízká', 'Nízká'], ['Běžná', 'Běžná'], ['Vysoká', 'Vysoká']], item.priority) +
      formSelect('Stav', 'status', ['planned', 'accepted', 'in_progress', 'completed'].map(function (status) { return [status, statusLabel(status)]; }), item.status) +
      formTextarea('Poznámka', 'note', item.note, 'Proč ho chceš, na co si dát pozor…', 'span-two') +
      '</div>' + formActions(existing ? 'delete-gear' : '', existing ? existing.id : '', 'Uložit výbavu') + '</form>');
  }

  function openPlaceEditor(id) {
    const existing = id ? data.places.find(function (item) { return item.id === id; }) : null;
    const item = existing ? clone(existing) : { id: '', type: 'trainer', characterId: (data.characters[0] && data.characters[0].id) || '', title: '', zone: '', coordinates: '', note: '' };
    openDialog('<form id="placeForm" class="dialog-card" data-id="' + esc(existing ? existing.id : '') + '">' +
      dialogHeader(existing ? 'Úprava místa' : 'Trenér nebo důležité místo', existing ? item.title : 'Přidat poznámku') +
      '<div class="form-grid">' +
      formSelect('Typ', 'type', [['trainer', 'Trenér'], ['location', 'Důležité místo']], item.type) +
      formSelectHtml('Postava', 'characterId', characterOptions(item.characterId, false)) +
      formInput('Název', 'title', item.title, true, 'text', 'Např. trenér nebo lokace') +
      formInput('Zóna / město', 'zone', item.zone) +
      formInput('Souřadnice / cesta', 'coordinates', item.coordinates, false, 'text', 'Např. u brány, 45, 61') +
      formTextarea('Poznámka', 'note', item.note, 'Co se zde naučíš, kudy jít…', 'span-two') +
      '</div>' + formActions(existing ? 'delete-place' : '', existing ? existing.id : '', 'Uložit místo') + '</form>');
  }

  function formInput(label, name, value, required, type, placeholder) {
    return '<label class="field"><span>' + esc(label) + '</span><input name="' + esc(name) + '" type="' + esc(type || 'text') + '" value="' + esc(value) + '"' + (required ? ' required' : '') + (placeholder ? ' placeholder="' + esc(placeholder) + '"' : '') + '></label>';
  }

  function formNumber(label, name, value, min, max) {
    return '<label class="field"><span>' + esc(label) + '</span><input name="' + esc(name) + '" type="number" inputmode="numeric" min="' + esc(min) + '" max="' + esc(max) + '" value="' + esc(value) + '"></label>';
  }

  function formTextarea(label, name, value, placeholder, className) {
    return '<label class="field ' + esc(className || '') + '"><span>' + esc(label) + '</span><textarea name="' + esc(name) + '" placeholder="' + esc(placeholder || '') + '">' + esc(value) + '</textarea></label>';
  }

  function formSelect(label, name, entries, selected) {
    return '<label class="field"><span>' + esc(label) + '</span><select name="' + esc(name) + '">' + entries.map(function (entry) {
      return option(entry[0], entry[1], selected);
    }).join('') + '</select></label>';
  }

  function formSelectHtml(label, name, options) {
    return '<label class="field"><span>' + esc(label) + '</span><select name="' + esc(name) + '">' + options + '</select></label>';
  }

  function formActions(deleteAction, deleteId, saveLabel) {
    return '<div class="form-actions">' +
      (deleteAction ? '<button class="button button-danger" type="button" data-action="' + esc(deleteAction) + '" data-id="' + esc(deleteId) + '">Smazat</button>' : '') +
      '<button class="button button-quiet" type="button" data-action="close-editor">Zrušit</button><button class="button button-primary" type="submit">' + esc(saveLabel) + '</button></div>';
  }

  function formValue(form, name) {
    return String(new FormData(form).get(name) || '').trim();
  }

  function submitForm(event) {
    const form = event.target;
    if (!form.id) return;
    event.preventDefault();
    if (form.id === 'characterForm') saveCharacter(form);
    if (form.id === 'logForm') saveLog(form);
    if (form.id === 'progressForm') saveProgress(form);
    if (form.id === 'talentForm') saveTalent(form);
    if (form.id === 'gearForm') saveGear(form);
    if (form.id === 'placeForm') savePlace(form);
  }

  function finishSave(message) {
    persist();
    document.getElementById('editorDialog').close();
    renderAll();
    showToast(message);
  }

  function saveCharacter(form) {
    const id = form.dataset.id || uid('char');
    const value = normalizeCharacter({
      id: id,
      name: formValue(form, 'name'),
      race: formValue(form, 'race'),
      className: formValue(form, 'className'),
      role: formValue(form, 'role'),
      level: numberOr(formValue(form, 'level'), 1),
      levelGoal: numberOr(formValue(form, 'levelGoal'), 60),
      status: formValue(form, 'status'),
      profession1: formValue(form, 'profession1'),
      profession2: formValue(form, 'profession2'),
      focus: formValue(form, 'focus'),
      note: formValue(form, 'note'),
      talents: findCharacter(id) ? findCharacter(id).talents : DEFAULT_TALENTS
    });
    const index = data.characters.findIndex(function (person) { return person.id === id; });
    if (index >= 0) data.characters[index] = value;
    else data.characters.push(value);
    finishSave(index >= 0 ? 'Postava byla upravena.' : 'Postava byla přidána.');
  }

  function saveLog(form) {
    const id = form.dataset.id || uid('log');
    const item = {
      id: id,
      characterId: formValue(form, 'characterId'),
      date: formValue(form, 'date'),
      fromLevel: formValue(form, 'fromLevel'),
      toLevel: formValue(form, 'toLevel'),
      minutes: formValue(form, 'minutes'),
      source: formValue(form, 'source'),
      note: formValue(form, 'note')
    };
    upsert(data.logs, item);
    finishSave('Zápis v deníku je uložený.');
  }

  function saveProgress(form) {
    const id = form.dataset.id || uid('progress');
    const item = {
      id: id,
      kind: formValue(form, 'kind'),
      characterId: formValue(form, 'characterId'),
      title: formValue(form, 'title'),
      zone: formValue(form, 'zone'),
      recommendedLevel: formValue(form, 'recommendedLevel'),
      status: formValue(form, 'status'),
      reward: formValue(form, 'reward'),
      note: formValue(form, 'note')
    };
    upsert(data.progress, item);
    ui.progressKind = item.kind;
    finishSave('Postup byl uložený.');
  }

  function saveTalent(form) {
    const person = findCharacter(form.dataset.id);
    if (!person) return;
    person.talents = {
      goal: formValue(form, 'goal'),
      next: formValue(form, 'next'),
      points: formValue(form, 'points'),
      note: formValue(form, 'note')
    };
    finishSave('Plán talentů je uložený.');
  }

  function saveGear(form) {
    const id = form.dataset.id || uid('gear');
    upsert(data.gear, {
      id: id,
      characterId: formValue(form, 'characterId'),
      item: formValue(form, 'item'),
      slot: formValue(form, 'slot'),
      source: formValue(form, 'source'),
      priority: formValue(form, 'priority'),
      status: formValue(form, 'status'),
      note: formValue(form, 'note')
    });
    finishSave('Položka výbavy je uložená.');
  }

  function savePlace(form) {
    const id = form.dataset.id || uid('place');
    upsert(data.places, {
      id: id,
      type: formValue(form, 'type'),
      characterId: formValue(form, 'characterId'),
      title: formValue(form, 'title'),
      zone: formValue(form, 'zone'),
      coordinates: formValue(form, 'coordinates'),
      note: formValue(form, 'note')
    });
    finishSave('Místo je uložené.');
  }

  function upsert(array, item) {
    const index = array.findIndex(function (existing) { return existing.id === item.id; });
    if (index >= 0) array[index] = item;
    else array.push(item);
  }

  function removeFrom(array, id, label) {
    const index = array.findIndex(function (item) { return item.id === id; });
    if (index < 0) return;
    if (!window.confirm('Opravdu chceš tento záznam smazat?')) return;
    array.splice(index, 1);
    persist();
    if (document.getElementById('editorDialog').open) document.getElementById('editorDialog').close();
    renderAll();
    showToast(label + ' byl smazán.');
  }

  function removeCharacter(id) {
    const person = findCharacter(id);
    if (!person) return;
    const related = data.logs.filter(function (item) { return item.characterId === id; }).length +
      data.progress.filter(function (item) { return item.characterId === id; }).length +
      data.gear.filter(function (item) { return item.characterId === id; }).length +
      data.places.filter(function (item) { return item.characterId === id; }).length;
    if (!window.confirm('Smazat postavu ' + person.name + '? Záznamy zůstanou zachované, ale budou bez přiřazené postavy.')) return;
    data.characters = data.characters.filter(function (item) { return item.id !== id; });
    if (ui.compareOne === id) ui.compareOne = data.characters[0] ? data.characters[0].id : '';
    if (ui.compareTwo === id) ui.compareTwo = data.characters[1] ? data.characters[1].id : ui.compareOne;
    persist();
    document.getElementById('editorDialog').close();
    renderAll();
    showToast('Postava byla smazána' + (related ? '. Navázané záznamy zůstaly v deníku.' : '.'));
  }

  function cycleProgress(id) {
    const item = data.progress.find(function (entry) { return entry.id === id; });
    if (!item) return;
    const order = ['planned', 'accepted', 'in_progress', 'completed'];
    const index = order.indexOf(item.status);
    item.status = order[(index + 1) % order.length];
    persist();
    renderAll();
    showToast('Stav změněn na „' + statusLabel(item.status) + '“.');
  }

  function changeTab(tab) {
    ui.tab = tab;
    renderView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function action(event) {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const name = button.dataset.action;
    const id = button.dataset.id;
    if (name === 'open-data') {
      document.getElementById('dataDialog').showModal();
    } else if (name === 'close-editor') {
      document.getElementById('editorDialog').close();
    } else if (name === 'add-character') {
      openCharacterEditor('');
    } else if (name === 'edit-character') {
      openCharacterEditor(id);
    } else if (name === 'delete-character') {
      removeCharacter(id);
    } else if (name === 'add-log') {
      openLogEditor('', button.dataset.character || '');
    } else if (name === 'edit-log') {
      openLogEditor(id, '');
    } else if (name === 'delete-log') {
      removeFrom(data.logs, id, 'Zápis');
    } else if (name === 'add-progress') {
      openProgressEditor('');
    } else if (name === 'edit-progress') {
      openProgressEditor(id);
    } else if (name === 'delete-progress') {
      removeFrom(data.progress, id, 'Položka');
    } else if (name === 'cycle-progress') {
      cycleProgress(id);
    } else if (name === 'edit-talent') {
      openTalentEditor(id);
    } else if (name === 'add-gear') {
      openGearEditor('');
    } else if (name === 'edit-gear') {
      openGearEditor(id);
    } else if (name === 'delete-gear') {
      removeFrom(data.gear, id, 'Položka výbavy');
    } else if (name === 'add-place') {
      openPlaceEditor('');
    } else if (name === 'edit-place') {
      openPlaceEditor(id);
    } else if (name === 'delete-place') {
      removeFrom(data.places, id, 'Poznámka');
    } else if (name === 'export-json') {
      downloadBackup();
    } else if (name === 'export-csv') {
      downloadCsv();
    }
  }

  function handleChange(event) {
    const target = event.target;
    if (target.id === 'globalSearch') {
      ui.search = target.value;
      renderDashboard();
    } else if (target.id === 'classFilter') {
      ui.classFilter = target.value;
      renderDashboard();
    } else if (target.id === 'roleFilter') {
      ui.roleFilter = target.value;
      renderDashboard();
    } else if (target.id === 'statusFilter') {
      ui.statusFilter = target.value;
      renderDashboard();
    } else if (target.id === 'journalCharacterFilter') {
      ui.journalCharacter = target.value;
      renderJournal();
    } else if (target.id === 'journalSort') {
      ui.journalSort = target.value;
      renderJournal();
    } else if (target.id === 'progressCharacterFilter') {
      ui.progressCharacter = target.value;
      renderProgress();
    } else if (target.id === 'progressStatusFilter') {
      ui.progressStatus = target.value;
      renderProgress();
    } else if (target.id === 'compareOne') {
      ui.compareOne = target.value;
      renderCompare();
    } else if (target.id === 'compareTwo') {
      ui.compareTwo = target.value;
      renderCompare();
    } else if (target.id === 'restoreInput') {
      restoreBackup(target);
    }
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  function backupName(extension) {
    return 'horde-ledger-' + todayValue() + '.' + extension;
  }

  function downloadBackup() {
    const envelope = {
      app: 'Horde Ledger — WoW Forever',
      schema: 1,
      exportedAt: new Date().toISOString(),
      data: data
    };
    downloadFile(backupName('json'), JSON.stringify(envelope, null, 2), 'application/json');
    showToast('JSON záloha se stahuje.');
  }

  function csvCell(value) {
    const text = String(value == null ? '' : value).replace(/"/g, '""');
    return '"' + text + '"';
  }

  function downloadCsv() {
    const rows = [['Sekce', 'Postava', 'Název / položka', 'Stav', 'Detaily', 'Poznámka']];
    data.characters.forEach(function (person) {
      rows.push(['Postava', person.name, person.race + ' · ' + person.className, statusLabel(person.status), 'Lvl ' + person.level + '/' + person.levelGoal + ' · ' + person.role + ' · ' + professions(person), person.note]);
    });
    data.logs.forEach(function (item) {
      rows.push(['Deník', personName(item.characterId), item.source, item.date, 'Lvl ' + (item.fromLevel || '?') + ' → ' + (item.toLevel || '?') + (item.minutes ? ' · ' + item.minutes + ' min' : ''), item.note]);
    });
    data.progress.forEach(function (item) {
      rows.push([item.kind === 'dungeon' ? 'Dungeon' : 'Quest', personName(item.characterId), item.title, statusLabel(item.status), [item.zone, item.recommendedLevel ? 'Lvl ' + item.recommendedLevel : '', item.reward].filter(Boolean).join(' · '), item.note]);
    });
    data.gear.forEach(function (item) {
      rows.push(['Výbava', personName(item.characterId), item.item, statusLabel(item.status), [item.slot, item.source, item.priority].filter(Boolean).join(' · '), item.note]);
    });
    data.places.forEach(function (item) {
      rows.push([item.type === 'trainer' ? 'Trenér' : 'Místo', personName(item.characterId), item.title, '', [item.zone, item.coordinates].filter(Boolean).join(' · '), item.note]);
    });
    window.HordeFeatures.csvRows().forEach(function (row) { rows.push(row); });
    const newline = String.fromCharCode(13, 10);
    downloadFile(backupName('csv'), rows.map(function (row) { return row.map(csvCell).join(';'); }).join(newline), 'text/csv;charset=utf-8');
    showToast('CSV export se stahuje.');
  }

  function restoreBackup(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const restored = parsed && parsed.data ? parsed.data : parsed;
        if (!restored || !Array.isArray(restored.characters)) throw new Error('invalid');
        if (!window.confirm('Obnovit data ze zálohy? Současné záznamy v tomto prohlížeči budou nahrazeny.')) return;
        data = normalizeData(restored);
        persist();
        document.getElementById('dataDialog').close();
        renderAll();
        showToast('Záloha byla obnovena.');
      } catch (error) {
        showToast('Soubor není platná záloha Horde Ledger.');
      } finally {
        input.value = '';
      }
    };
    reader.readAsText(file);
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 3000);
  }

  document.addEventListener('click', function (event) {
    const nav = event.target.closest('[data-nav]');
    if (nav) {
      changeTab(nav.dataset.nav);
      return;
    }
    const progressTab = event.target.closest('[data-progress-kind]');
    if (progressTab) {
      ui.progressKind = progressTab.dataset.progressKind;
      renderFilters();
      renderProgress();
      return;
    }
    const planTab = event.target.closest('[data-plan-view]');
    if (planTab) {
      ui.planView = planTab.dataset.planView;
      renderFilters();
      renderPlanning();
      return;
    }
    action(event);
  });

  document.addEventListener('input', function (event) {
    if (event.target.id === 'globalSearch') handleChange(event);
  });
  document.addEventListener('change', handleChange);
  document.addEventListener('submit', submitForm);

  window.HordeFeatures.init({
    getData: function () { return data; },
    save: function () { persist(); renderAll(); },
    saveQuietly: persist,
    showToast: showToast,
    escape: esc,
    characterOptions: characterOptions
  });
  renderAll();
})();
