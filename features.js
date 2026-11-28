/* Personal dungeon guide and Legacy progress. Character records remain local. */
(function () {
  'use strict';

  const world = window.HORDE_WORLD;
  const remoteBase = 'https://gblaku.github.io/wow-forever-kb/api/';
  const classIds = { Warrior: 1, Paladin: 2, Hunter: 3, Rogue: 4, Priest: 5, Shaman: 7, Mage: 8, Warlock: 9, Druid: 11 };
  const state = {
    personId: '',
    focus: 'auto',
    category: 'classes',
    openDetails: new Set(),
    loot: null,
    lootStatus: 'idle',
    lootAttempted: false,
    lootError: ''
  };
  let context;

  function init(next) {
    context = next;
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('toggle', onToggle, true);
  }

  function esc(value) {
    return context.escape(value == null ? '' : value);
  }

  function norm(value) {
    return String(value || '').toLocaleLowerCase('en').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  }

  function option(value, label, current) {
    return '<option value="' + esc(value) + '"' + (value === current ? ' selected' : '') + '>' + esc(label) + '</option>';
  }

  function currentPerson() {
    const people = context.getData().characters;
    return people.find(function (p) { return p.id === state.personId; }) || people[0] || null;
  }

  function canonicalClass(value) {
    return world.classes.find(function (name) { return norm(name) === norm(value); }) || '';
  }

  function legacy() {
    return context.getData().legacy;
  }

  function inferFocus(person) {
    const role = norm((person.role || '') + ' ' + (person.focus || ''));
    const className = canonicalClass(person.className);
    if (/tank|bear|protection/.test(role)) return 'tank';
    if (/heal|resto|holy|discipline/.test(role)) return 'healer';
    if (className === 'Druid' && /feral|cat/.test(role)) return 'feral';
    if (className === 'Hunter') return 'hunter';
    if (className === 'Warrior' || className === 'Paladin') return 'strength';
    if (className === 'Druid') return 'feral';
    if (className === 'Rogue') return 'agility';
    if (className === 'Shaman' && /enhance|melee/.test(role)) return 'agility';
    return 'caster';
  }

  function focusLabel(focus) {
    return {
      feral: 'Feral / obratnost',
      hunter: 'Hunter / střelec',
      agility: 'Obratnost / melee',
      strength: 'Síla / melee',
      caster: 'Kouzla / DPS',
      healer: 'Léčení',
      tank: 'Tank'
    }[focus] || 'Obecné zaměření';
  }

  function relevantItem(item, person, focus, proficiency) {
    const className = canonicalClass(person.className);
    const classId = classIds[className];
    const classRules = proficiency[className];
    if (!classId || !classRules || !item || !item.name || !item.slot) return false;
    const itemClass = norm(item.item_class);
    if (itemClass !== 'weapon' && itemClass !== 'armor') return false;
    const level = Number(person.level) || 1;
    const required = Number(item.required_level) || 0;
    const hint = Number(item.level_hint) || required;
    if (required > level + 2 || (hint && hint < level - 12)) return false;
    const mask = Number(item.class_mask == null ? -1 : item.class_mask);
    if (mask !== -1 && mask !== 0 && (mask & (1 << (classId - 1))) === 0) return false;
    if (itemClass === 'weapon' && !classRules.weapons.includes(item.subclass)) return false;
    if (itemClass === 'armor') {
      const armorLevel = classRules.armor[item.subclass];
      if (armorLevel == null || Number(armorLevel) > level) return false;
    }
    return itemScore(item, focus) > 0 || Boolean(item.effects) || /neck|finger|trinket|relic/i.test(item.slot);
  }

  function itemScore(item, focus) {
    function n(field) { return Math.max(0, Number(item[field]) || 0); }
    const isWeapon = norm(item.item_class) === 'weapon';
    const ranged = /ranged|bow|gun|crossbow/i.test(String(item.slot) + ' ' + String(item.subclass));
    let score = 0;
    if (focus === 'feral') score = n('agility') * 2 + n('strength') + n('attack_power') * .6 + n('crit') * 2 + n('hit') * 2 + n('stamina') * .15;
    if (focus === 'agility') score = n('agility') * 2 + n('strength') + n('attack_power') * .6 + n('crit') * 2 + n('hit') * 2 + n('stamina') * .15 + (isWeapon ? n('dps') : 0);
    if (focus === 'hunter') score = n('agility') * 2 + n('attack_power') * .6 + n('crit') * 2 + n('hit') * 2 + n('stamina') * .15 + (ranged ? n('dps') * 2 : 0);
    if (focus === 'strength') score = n('strength') * 2 + n('agility') * .5 + n('attack_power') * .6 + n('crit') * 2 + n('hit') * 2 + n('stamina') * .3 + (isWeapon ? n('dps') * 1.5 : 0);
    if (focus === 'caster') score = n('intellect') * 1.2 + n('spirit') * .4 + n('spell_power') * 2 + n('spell_damage') * 2 + n('spell_crit') * 2 + n('stamina') * .15;
    if (focus === 'healer') score = n('intellect') + n('spirit') + n('spell_power') * 2 + n('healing_power') * 2 + n('mana_per_5') * 2 + n('stamina') * .15;
    if (focus === 'tank') score = n('stamina') * 2 + n('strength') + n('agility') + n('defense') * 2 + n('armor') * .02;
    return score;
  }

  function buildLootIndex(items, sources, proficiency, meta) {
    if (!Array.isArray(items) || !Array.isArray(sources) || !proficiency || typeof proficiency !== 'object') {
      throw new Error('Databáze nevrátila očekávaná data.');
    }
    const itemIndex = new Map(items.map(function (item) { return [Number(item.id), item]; }));
    const sourceIndex = new Map();
    sources.forEach(function (source) {
      if (source.kind !== 'drop' || !source.zone || !source.name || !Number(source.source_id)) return;
      const key = norm(source.zone);
      if (!sourceIndex.has(key)) sourceIndex.set(key, []);
      sourceIndex.get(key).push(source);
    });
    return { itemIndex: itemIndex, sourceIndex: sourceIndex, proficiency: proficiency, meta: meta || {} };
  }

  function matchingLoot(dungeon, person, focus) {
    if (!state.loot) return [];
    const results = new Map();
    const seenSources = new Set();
    (dungeon.zones || []).forEach(function (zone) {
      const sources = state.loot.sourceIndex.get(norm(zone)) || [];
      sources.forEach(function (source) {
        const sourceKey = String(source.item_id) + ':' + String(source.source_id);
        if (seenSources.has(sourceKey)) return;
        seenSources.add(sourceKey);
        if (dungeon.bosses && !dungeon.bosses.some(function (boss) { return norm(boss) === norm(source.name); })) return;
        const item = state.loot.itemIndex.get(Number(source.item_id));
        if (!relevantItem(item, person, focus, state.loot.proficiency)) return;
        const id = Number(item.id);
        if (!results.has(id)) results.set(id, { item: item, sources: [] });
        const result = results.get(id);
        if (!result.sources.includes(source.name)) result.sources.push(source.name);
      });
    });
    return Array.from(results.values()).sort(function (a, b) {
      return itemScore(b.item, focus) - itemScore(a.item, focus) ||
        (Number(b.item.item_level) || 0) - (Number(a.item.item_level) || 0);
    });
  }

  async function loadLoot() {
    if (state.lootStatus === 'loading') return;
    state.lootAttempted = true;
    state.lootStatus = 'loading';
    state.lootError = '';
    renderDungeons();
    const controller = new AbortController();
    const timeout = setTimeout(function () { controller.abort(); }, 45000);
    try {
      const names = ['meta.json', 'items.json', 'item_sources.json', 'proficiency.json'];
      const loaded = await Promise.all(names.map(async function (name) {
        const response = await fetch(remoteBase + name, { signal: controller.signal, mode: 'cors', credentials: 'omit' });
        if (!response.ok) throw new Error('Databáze odpověděla chybou ' + response.status + '.');
        return response.json();
      }));
      state.loot = buildLootIndex(loaded[1], loaded[2], loaded[3], loaded[0]);
      state.lootStatus = 'ready';
    } catch (error) {
      state.loot = null;
      state.lootStatus = 'error';
      state.lootError = error && error.name === 'AbortError' ? 'Načítání trvalo příliš dlouho.' : 'Online databázi se nepodařilo načíst.';
    } finally {
      clearTimeout(timeout);
      renderDungeons();
    }
  }

  function dungeonLegacyStatus(dungeon) {
    if (!dungeon.legacy) return '';
    const group = Object.keys(world.dungeonSteps).find(function (key) {
      return world.dungeonSteps[key].some(function (step) { return step[0] === dungeon.legacy; });
    });
    if (!group) return '';
    if (legacy().completed['dungeon:' + group]) return 'Legacy bod označený jako získaný';
    if (legacy().steps['dungeon:' + group + ':' + dungeon.legacy]) return 'V Legacy už máš tuto část označenou';
    return 'V Legacy zatím nezaznamenáno';
  }

  function isPlannedGear(person, item) {
    return context.getData().gear.some(function (planned) {
      return planned.characterId === person.id && planned.status !== 'completed' && norm(planned.item) === norm(item.name);
    });
  }

  function statText(item) {
    const labels = [
      ['agility','Agility'],['strength','Strength'],['stamina','Stamina'],['intellect','Intellect'],
      ['spirit','Spirit'],['attack_power','Attack Power'],['spell_power','Spell Power'],
      ['healing_power','Healing'],['crit','Crit'],['hit','Hit']
    ];
    const found = labels.filter(function (pair) { return Number(item[pair[0]]) > 0; }).map(function (pair) {
      return '+' + item[pair[0]] + ' ' + pair[1];
    });
    return found.length ? found.join(' · ') : (item.effects ? 'Má efekt — otevři detail předmětu' : 'Staty nebo efekt ověř v detailu');
  }

  function lootMarkup(dungeon, person, focus) {
    if (state.lootStatus === 'idle' || state.lootStatus === 'loading') return '<p>Načítám komunitní údaje o výbavě…</p>';
    if (state.lootStatus === 'error') return '<p>' + esc(state.lootError) + ' Zkus načíst znovu; dungeon a jeho lokaci můžeš používat dál.</p>';
    const loot = matchingLoot(dungeon, person, focus);
    if (!loot.length) {
      return '<p>Pro tuto kombinaci postavy a dungeonu nejsou v načtené databázi nalezené vhodné předměty. Neznamená to, že nic nepadá.</p>';
    }
    return '<p>Nalezeno ' + loot.length + ' možných předmětů; výběr podle classy, levelu a zaměření. Boss a údaje mohou pocházet z Classic databáze.</p>' +
      '<ul class="loot-list">' + loot.slice(0, 8).map(function (entry) {
        const item = entry.item;
        const id = Number(item.id);
        const title = id > 0 ? '<a href="https://www.wowhead.com/forever/item=' + id + '" target="_blank" rel="noopener noreferrer">' + esc(item.name) + '</a>' : esc(item.name);
        return '<li class="loot-item">' + title + (isPlannedGear(person, item) ? ' <strong>· Máš v plánu</strong>' : '') + '<small>' + esc([item.slot, item.subclass, item.required_level ? 'vyžaduje lvl ' + item.required_level : '', entry.sources.join(', ')].filter(Boolean).join(' · ')) + '</small>' +
          '<small>' + esc(statText(item)) + (item.estimated ? ' · údaje předmětu z Classic' : '') + '</small></li>';
      }).join('') + '</ul>' +
      (loot.length > 8 ? '<p>Další výsledky najdeš v odkazované databázi.</p>' : '');
  }

  function renderDungeons() {
    const target = document.getElementById('dungeonGuide');
    if (!target || !context) return;
    const person = currentPerson();
    if (!person) {
      target.innerHTML = '<div class="empty-state"><div><strong>Nejdřív přidej postavu.</strong><p>Podle jejího levelu pak vybereme dungeony.</p></div></div>';
      return;
    }
    state.personId = person.id;
    const actualFocus = state.focus === 'auto' ? inferFocus(person) : state.focus;
    const level = Number(person.level) || 1;
    let candidates = world.dungeons.filter(function (dungeon) { return level >= dungeon.min && level <= dungeon.max; });
    let nextOnly = false;
    if (!candidates.length && level < 13) {
      candidates = world.dungeons.filter(function (dungeon) { return dungeon.min === 13; });
      nextOnly = true;
    }
    const ranked = candidates.map(function (dungeon) {
      const loot = state.loot ? matchingLoot(dungeon, person, actualFocus) : [];
      const matches = loot.length;
      const planned = loot.filter(function (entry) { return isPlannedGear(person, entry.item); }).length;
      const midpoint = (dungeon.min + dungeon.max) / 2;
      const levelScore = 100 - Math.abs(midpoint - level) * 3;
      return { dungeon: dungeon, lootCount: matches, plannedCount: planned, score: levelScore + Math.min(matches, 10) * 1.5 + Math.min(planned, 3) * 8 };
    }).sort(function (a, b) { return b.score - a.score || a.dungeon.min - b.dungeon.min; });
    const best = ranked[0];
    const options = [
      ['auto','Automaticky podle postavy'],['feral','Feral / obratnost'],['hunter','Hunter / střelec'],
      ['agility','Obratnost / melee'],['strength','Síla / melee'],['caster','Kouzla / DPS'],
      ['healer','Léčení'],['tank','Tank']
    ];
    let statusText = 'Online výbava se načte při otevření této nabídky.';
    if (state.lootStatus === 'loading') statusText = 'Načítám databázi předmětů — může to chvíli trvat.';
    if (state.lootStatus === 'error') statusText = state.lootError + ' Zkontroluj internet a zkus to znovu.';
    if (state.lootStatus === 'ready') {
      const date = state.loot.meta.generated_utc ? String(state.loot.meta.generated_utc).slice(0, 10) : 'datum neuvedeno';
      statusText = 'Načtena komunitní databáze · aktualizace ' + date + ' · build ' + (state.loot.meta.client_build || 'neuveden');
    }
    target.innerHTML = '<div class="panel guide-toolbar">' +
      '<label class="field"><span>Postava</span><select data-feature-person>' + context.characterOptions(person.id, false) + '</select></label>' +
      '<label class="field"><span>Zaměření pro výběr výbavy</span><select data-feature-focus>' + options.map(function (row) { return option(row[0], row[1], state.focus); }).join('') + '</select></label>' +
      '<div class="guide-actions"><button class="button button-quiet button-small" type="button" data-feature-action="load-loot">' + (state.lootStatus === 'loading' ? 'Načítám…' : 'Obnovit údaje o dropech') + '</button><p class="guide-message">' + esc(statusText) + '</p></div></div>' +
      '<p class="feature-intro">Výběr pro <strong>' + esc(person.name) + '</strong> · lvl ' + esc(level) + ' · ' + esc(focusLabel(actualFocus)) + '. Doporučení je orientační: nezná tvoji aktuálně nasazenou výbavu ani složení skupiny.</p>' +
      (best ? '<div class="recommendation"><p class="eyebrow">' + (nextOnly ? 'Nejbližší další dungeon' : 'Tip na výpravu') + '</p><h3>' + esc(best.dungeon.name) + '</h3><p>Lvl ' + best.dungeon.min + '–' + best.dungeon.max + ' · ' + esc(best.dungeon.place) + '</p><p>' +
        (nextOnly ? 'Vhodný po dosažení doporučené úrovně.' : 'Vybráno podle blízkosti levelu' + (state.loot ? ', vhodných zaznamenaných předmětů a případné shody s tvým plánem výbavy' : '') + '.') +
        (state.loot ? ' Evidovaných možných předmětů: ' + best.lootCount + (best.plannedCount ? ', z toho v tvém plánu: ' + best.plannedCount : '') + '.' : '') + '</p></div>' : '') +
      '<div class="section-heading"><h2>' + (nextOnly ? 'Dungeony na další levely' : 'Dungeony pro aktuální level') + '</h2><span class="count-label">' + ranked.length + ' možností</span></div>' +
      '<div class="dungeon-cards">' + (ranked.length ? ranked.map(function (entry) {
        const dungeon = entry.dungeon;
        const marker = dungeonLegacyStatus(dungeon);
        return '<article class="dungeon-card"><div class="dungeon-head"><h3>' + esc(dungeon.name) + '</h3><span class="dungeon-level">' + dungeon.min + '–' + dungeon.max + '</span></div>' +
          '<p>' + esc(dungeon.place) + '</p>' + (marker ? '<p class="location-tag">' + esc(marker) + '</p>' : '') +
          '<details><summary>Co může padnout pro ' + esc(person.name) + '</summary>' + lootMarkup(dungeon, person, actualFocus) + '</details></article>';
      }).join('') : '<div class="empty-state"><div><strong>Pro tento level není v přehledu doporučený dungeon.</strong><p>Uprav aktuální level postavy a seznam se přepočítá.</p></div></div>') + '</div>' +
      '<p class="feature-source">Údaje o dropech jsou komunitní a mohou být neúplné; část zdrojů a statů vychází z Classic, nové Forever dungeony nemusí být pokryté. Skutečný upgrade porovnej s tím, co máš na sobě. Zdroj: ' +
      world.dungeonSources.map(function (source) { return '<a href="' + esc(source.url) + '" target="_blank" rel="noopener noreferrer">' + esc(source.label) + '</a>'; }).join(' · ') + '.</p>';
    if (!state.lootAttempted) {
      state.lootAttempted = true;
      setTimeout(loadLoot, 0);
    }
  }

  function allChallenges() {
    const rows = [];
    world.classes.forEach(function (className) {
      [25, 45, 60].forEach(function (level) {
        rows.push({ id:'class:' + className + ':' + level, category:'classes', title:className + ' · level ' + level, className:className, target:level });
      });
    });
    world.professions.forEach(function (name) {
      [150, 225, 300].forEach(function (level) {
        rows.push({ id:'profession:' + name + ':' + level, category:'professions', title:name + ' · skill ' + level, profession:name, target:level });
      });
    });
    [
      ['novice','Novice Spelunker','Dokonči příslušný seznam úvodních dungeonů.'],
      ['experienced','Experienced Spelunker','Dokonči příslušný seznam středních dungeonů.'],
      ['master','Master Spelunker','Dokonči příslušný seznam vyšších dungeonů.']
    ].forEach(function (row) {
      rows.push({ id:'dungeon:' + row[0], category:'dungeons', title:row[1], description:row[2], steps:world.dungeonSteps[row[0]], stepPrefix:'dungeon:' + row[0] });
    });
    rows.push({id:'raid:onyxia',category:'raids',title:'Conqueror of the Lair',description:'Poraz Onyxii.'});
    rows.push({id:'raid:hyjal',category:'raids',title:'Conqueror of the Wilds',description:'Poraz všechny požadované bossy Hyjal Summit.',steps:world.raidSteps.hyjal.map(function (name,i) { return [String(i),name]; }),stepPrefix:'raid:hyjal'});
    rows.push({id:'raid:barrow',category:'raids',title:'Conqueror of the Deeps',description:'Poraz všechny požadované bossy Barrow Deeps.',steps:world.raidSteps.barrow.map(function (name,i) { return [String(i),name]; }),stepPrefix:'raid:barrow'});
    [3,7,10,13,14].forEach(function (rank) {
      rows.push({id:'pvp:rank:' + rank,category:'pvp',title:'PvP Rank ' + rank,description:'Dosáhni příslušné hodnosti v Honor systému.'});
    });
    [
      ['alterac','Alterac Valley','Frostwolf Clan · Exalted'],
      ['arathi','Arathi Basin','The Defilers · Exalted'],
      ['warsong','Warsong Gulch','Warsong Outriders · Exalted'],
      ['darkspear','Darkspear Islands','Darkspear Raiders · Exalted']
    ].forEach(function (row) {
      rows.push({id:'pvp:reputation:' + row[0],category:'pvp',title:row[1] + ' · reputace',description:'Horda: ' + row[2] + '.'});
    });
    [4,7,10].forEach(function (week) {
      rows.push({id:'pvp:week:' + week,category:'pvp',title:'Field of Honor · týden ' + week,description:'Dokonči příslušný týden sezónní výpravy.'});
    });
    rows.push({id:'adventure:explorer',category:'adventure',title:'Explorer',description:'Prozkoumej celý svět jednou postavou.'});
    rows.push({id:'adventure:valthalak',category:'adventure',title:'Lord Valthalak Laid to Rest',description:'Dokonči navazující questovou linku dungeonové sady.'});
    return rows;
  }

  function bestLevel(className) {
    const relevant = context.getData().characters.filter(function (person) {
      return norm(person.className) === norm(className);
    });
    if (!relevant.length) return null;
    return Math.max.apply(null, relevant.map(function (person) { return Number(person.level) || 0; }));
  }

  function milestoneMarkup(id, label) {
    return '<label class="check-chip"><input type="checkbox" data-legacy-complete="' + esc(id) + '"' + (legacy().completed[id] ? ' checked' : '') + '> ' + esc(label) + '</label>';
  }

  function nearestHints(challenges) {
    const hints = [];
    const classCandidates = challenges.filter(function (c) { return c.category === 'classes' && !legacy().completed[c.id] && bestLevel(c.className) !== null; }).map(function (c) {
      const level = bestLevel(c.className);
      return { diff:Math.max(0,c.target-level), text: c.className + ' → lvl ' + c.target + (level >= c.target ? ': podle deníku dosaženo, ověř a označ' : ': chybí ' + (c.target-level) + ' lvl') };
    }).sort(function (a,b) { return a.diff-b.diff; });
    if (classCandidates[0]) hints.push(classCandidates[0].text);
    const professionCandidates = challenges.filter(function (c) {
      return c.category === 'professions' && !legacy().completed[c.id] && Object.prototype.hasOwnProperty.call(legacy().professionSkills,c.profession);
    }).map(function (c) {
      const skill = Number(legacy().professionSkills[c.profession]) || 0;
      return { diff:Math.max(0,c.target-skill), text:c.profession + ' → ' + c.target + (skill >= c.target ? ': podle záznamu dosaženo, ověř a označ' : ': chybí ' + (c.target-skill) + ' skill') };
    }).sort(function (a,b) { return a.diff-b.diff; });
    if (professionCandidates[0]) hints.push(professionCandidates[0].text);
    const dungeonCandidates = challenges.filter(function (c) { return c.category === 'dungeons' && !legacy().completed[c.id]; }).map(function (c) {
      const remaining = c.steps.filter(function (step) { return !legacy().steps[c.stepPrefix + ':' + step[0]]; }).length;
      return {diff:remaining,text:c.title + ': ' + (remaining ? 'zbývá ' + remaining + ' nezaznamenaných dungeonů' : 'vše zaznamenáno, ověř a označ bod')};
    }).sort(function (a,b) { return a.diff-b.diff; });
    if (dungeonCandidates[0]) hints.push(dungeonCandidates[0].text);
    return hints;
  }

  function renderLegacy() {
    const target = document.getElementById('legacyContent');
    if (!target || !context) return;
    const challenges = allChallenges();
    const completed = challenges.filter(function (c) { return Boolean(legacy().completed[c.id]); }).length;
    const categories = [
      ['classes','Třídy'],['professions','Profese'],['dungeons','Dungeony'],
      ['raids','Raidy'],['pvp','PvP'],['adventure','Dobrodružství'],['spending','Rozdělení']
    ];
    const hints = nearestHints(challenges);
    const buttons = categories.map(function (item) {
      const count = challenges.filter(function (challenge) { return challenge.category === item[0] && legacy().completed[challenge.id]; }).length;
      const total = challenges.filter(function (challenge) { return challenge.category === item[0]; }).length;
      return '<button type="button" class="button button-small ' + (state.category === item[0] ? 'button-primary' : 'button-quiet') + '" data-legacy-category="' + esc(item[0]) + '">' + esc(item[1]) + (total ? ' ' + count + '/' + total : '') + '</button>';
    }).join('');
    let content = '';
    if (state.category === 'classes') content = renderClassChallenges();
    else if (state.category === 'professions') content = renderProfessionChallenges();
    else if (state.category === 'spending') content = renderSpending(completed);
    else content = '<div class="legacy-section">' + challenges.filter(function (c) { return c.category === state.category; }).map(challengeCard).join('') + '</div>';
    target.innerHTML = '<div class="legacy-summary">' +
      '<div class="summary-card accent-gold"><span class="summary-value">' + completed + '/65</span><span class="summary-label">Získané body</span></div>' +
      '<div class="summary-card accent-teal"><span class="summary-value">' + Math.min(completed,16) + '/16</span><span class="summary-label">K využití na postavě</span></div>' +
      '<div class="summary-card accent-red"><span class="summary-value">' + (65-completed) + '</span><span class="summary-label">Neoznačené výzvy</span></div></div>' +
      '<div class="panel"><strong>Další možné kroky</strong><p class="guide-message">' + esc(hints.length ? hints.join(' · ') : 'Označ své získané body a doplň stav profesí.') + '</p></div>' +
      '<p class="feature-intro">Každou výzvu označ podle stavu ve hře. Body se sdílejí napříč účtem, ale rozdělují se pro každou postavu zvlášť; výchozí limit použití je 16 na postavu.</p>' +
      '<div class="legacy-categories" aria-label="Kategorie Legacy bodů">' + buttons + '</div>' + content +
      '<p class="feature-source">Výchozí sada obsahuje 65 bodů. Průběh není automaticky načtený ze hry; dungeony a bossy si označuj podle herního Legacy panelu. Zdroje: ' +
      world.legacySources.map(function (source) { return '<a href="' + esc(source.url) + '" target="_blank" rel="noopener noreferrer">' + esc(source.label) + '</a>'; }).join(' · ') + '.</p>';
  }

  function renderClassChallenges() {
    return '<div class="legacy-section">' + world.classes.map(function (className) {
      const level = bestLevel(className);
      const pending = [25,45,60].find(function (mark) { return !legacy().completed['class:' + className + ':' + mark]; });
      let message = level == null ? 'Postava této classy zatím v deníku není.' : 'Nejvyšší level v deníku: ' + level + '.';
      if (level != null && pending) message += level >= pending ? ' Milník ' + pending + ' je podle deníku dosažen — ověř ve hře.' : ' K milníku ' + pending + ' chybí ' + (pending-level) + ' levelů.';
      return '<article class="legacy-group"><h3>' + esc(className) + '</h3><p>' + esc(message) + '</p><div class="milestones">' +
        [25,45,60].map(function (mark) { return milestoneMarkup('class:' + className + ':' + mark, 'Lvl ' + mark); }).join('') + '</div></article>';
    }).join('') + '</div>';
  }

  function renderProfessionChallenges() {
    return '<p class="feature-intro">Počítá se šest výrobních hlavních profesí. Sběrové profese samostatné body v této sadě nedávají.</p><div class="legacy-section">' + world.professions.map(function (name) {
      const hasSkill = Object.prototype.hasOwnProperty.call(legacy().professionSkills,name);
      const skill = hasSkill ? Number(legacy().professionSkills[name]) || 0 : null;
      const pending = [150,225,300].find(function (mark) { return !legacy().completed['profession:' + name + ':' + mark]; });
      let message = skill == null ? 'Doplň aktuální skill a uvidíš, co zbývá.' : 'Zapsaný skill: ' + skill + '.';
      if (skill != null && pending) message += skill >= pending ? ' Milník ' + pending + ' je podle záznamu dosažen — ověř ve hře.' : ' K milníku ' + pending + ' chybí ' + (pending-skill) + ' bodů skillu.';
      return '<article class="legacy-group"><h3>' + esc(world.professionLabels[name] || name) + '</h3><p>' + esc(message) + '</p><div class="legacy-fields"><label class="field"><span>Aktuální skill (nepovinné)</span><input type="number" min="0" max="300" inputmode="numeric" data-legacy-skill="' + esc(name) + '" value="' + (skill == null ? '' : skill) + '" placeholder="Nevyplněno"></label></div><div class="milestones">' +
        [150,225,300].map(function (mark) { return milestoneMarkup('profession:' + name + ':' + mark, String(mark)); }).join('') + '</div></article>';
    }).join('') + '</div>';
  }

  function challengeCard(challenge) {
    const checked = Boolean(legacy().completed[challenge.id]);
    let stepInfo = '';
    if (challenge.steps) {
      const completed = challenge.steps.filter(function (step) { return legacy().steps[challenge.stepPrefix + ':' + step[0]]; }).length;
      const missing = challenge.steps.filter(function (step) { return !legacy().steps[challenge.stepPrefix + ':' + step[0]]; });
      const open = state.openDetails.has(challenge.id) ? ' open' : '';
      stepInfo = '<p>Zaznamenáno ' + completed + ' / ' + challenge.steps.length + '. ' + (missing.length ? 'Neoznačeno: ' + esc(missing.map(function (step) { return step[1]; }).join(', ')) : 'Vše zaznamenáno — ověř připsání bodu ve hře.') + '</p>' +
        '<details data-legacy-details="' + esc(challenge.id) + '"' + open + '><summary>Označit jednotlivé kroky</summary><ul class="step-list">' +
        challenge.steps.map(function (step) {
          const key = challenge.stepPrefix + ':' + step[0];
          return '<li><label><input type="checkbox" data-legacy-step="' + esc(key) + '"' + (legacy().steps[key] ? ' checked' : '') + '> <span>' + esc(step[1]) + '</span></label></li>';
        }).join('') + '</ul></details>';
    }
    return '<article class="legacy-challenge"><label class="check-row"><input type="checkbox" data-legacy-complete="' + esc(challenge.id) + '"' + (checked ? ' checked' : '') + '><span><strong>' + esc(challenge.title) + '</strong><br><span class="count-label">1 Legacy bod</span></span></label>' +
      '<p>' + esc(challenge.description || '') + '</p>' + stepInfo +
      '<label class="legacy-note"><span>Co mi ještě chybí / moje poznámka</span><input type="text" data-legacy-note="' + esc(challenge.id) + '" value="' + esc(legacy().notes[challenge.id] || '') + '" placeholder="Např. chybí poslední boss"></label></article>';
  }

  function renderSpending(completed) {
    const available = Math.min(completed,16);
    const people = context.getData().characters;
    return '<p class="feature-intro">Ručně zapiš počet bodů už použitých na každé postavě. Stromy a jejich body se mezi postavami nepřenášejí.</p><div class="legacy-section">' + people.map(function (person) {
      const value = Number(legacy().spent[person.id]) || 0;
      const info = value > available ? 'Zadané rozdělení převyšuje počet evidovaných bodů — zkontroluj výzvy.' : 'Z evidovaných bodů můžeš ještě rozdělit: ' + (available-value) + '.';
      return '<article class="legacy-group"><h3>' + esc(person.name) + '</h3><p>' + esc(info) + '</p><div class="legacy-fields"><label class="field"><span>Utracené body (max. 16)</span><input type="number" min="0" max="16" inputmode="numeric" data-legacy-spent="' + esc(person.id) + '" value="' + value + '"></label></div></article>';
    }).join('') + '</div>';
  }

  function onClick(event) {
    const category = event.target.closest('[data-legacy-category]');
    if (category) {
      state.category = category.dataset.legacyCategory;
      renderLegacy();
      return;
    }
    const action = event.target.closest('[data-feature-action]');
    if (action && action.dataset.featureAction === 'load-loot') loadLoot();
  }

  function onToggle(event) {
    const element = event.target;
    if (!element || !element.dataset || !element.dataset.legacyDetails) return;
    if (element.open) state.openDetails.add(element.dataset.legacyDetails);
    else state.openDetails.delete(element.dataset.legacyDetails);
  }

  function onChange(event) {
    const target = event.target;
    if (target.hasAttribute('data-feature-person')) {
      state.personId = target.value;
      renderDungeons();
    } else if (target.hasAttribute('data-feature-focus')) {
      state.focus = target.value;
      renderDungeons();
    } else if (target.hasAttribute('data-legacy-complete')) {
      legacy().completed[target.dataset.legacyComplete] = target.checked;
      context.save();
    } else if (target.hasAttribute('data-legacy-step')) {
      const details = target.closest('details[data-legacy-details]');
      if (details && details.open) state.openDetails.add(details.dataset.legacyDetails);
      legacy().steps[target.dataset.legacyStep] = target.checked;
      context.save();
    } else if (target.hasAttribute('data-legacy-skill')) {
      if (target.value === '') delete legacy().professionSkills[target.dataset.legacySkill];
      else legacy().professionSkills[target.dataset.legacySkill] = Math.min(300, Math.max(0, Number(target.value) || 0));
      context.save();
    } else if (target.hasAttribute('data-legacy-spent')) {
      legacy().spent[target.dataset.legacySpent] = Math.min(16, Math.max(0, Number(target.value) || 0));
      context.save();
    }
  }

  function onInput(event) {
    const target = event.target;
    if (target.hasAttribute('data-legacy-note')) {
      legacy().notes[target.dataset.legacyNote] = target.value;
      context.saveQuietly();
    }
  }

  function csvRows() {
    const output = allChallenges().map(function (challenge) {
      return ['Legacy bod', '', challenge.title, legacy().completed[challenge.id] ? 'Získaný' : 'Neoznačený', challenge.category, legacy().notes[challenge.id] || ''];
    });
    Object.keys(legacy().steps).forEach(function (key) {
      if (legacy().steps[key]) output.push(['Legacy krok', '', key, 'Označený', '', '']);
    });
    Object.keys(legacy().professionSkills).forEach(function (name) {
      output.push(['Legacy profese', '', name, 'Skill ' + legacy().professionSkills[name], '', '']);
    });
    Object.keys(legacy().spent).forEach(function (id) {
      const person = context.getData().characters.find(function (item) { return item.id === id; });
      output.push(['Legacy rozdělení', person ? person.name : id, 'Utracené body', legacy().spent[id], '', '']);
    });
    return output;
  }

  window.HordeFeatures = { init:init, renderLegacy:renderLegacy, renderDungeons:renderDungeons, csvRows:csvRows };
})();
