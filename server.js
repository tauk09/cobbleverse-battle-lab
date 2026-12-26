const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const LOCAL_SHOWDOWN_DIR = '/Users/HAHAHA00/Library/ServerEngine/servers/server_657863749/showdown';
const SHOWDOWN_DIR = process.env.SHOWDOWN_DIR
  || (fs.existsSync(path.join(__dirname, 'showdown', 'sim')) ? path.join(__dirname, 'showdown') : null)
  || (fs.existsSync(path.join(LOCAL_SHOWDOWN_DIR, 'sim')) ? LOCAL_SHOWDOWN_DIR : null);
const Sim = SHOWDOWN_DIR ? require(path.join(SHOWDOWN_DIR, 'sim')) : require('pokemon-showdown');
const { Dex, Battle, Teams, toID } = Sim;

const { USER_CELEBI_TEAM, ENEMY_PRESETS, EXCLUSIVE_PRO_TEAMS } = require('./presets');
const { chooseAIAction, getTypeEffectiveness } = require('./ai');
const { chooseProOhkoAction } = require('./pro_ohko_ai');
const { chooseProOmniAction } = require('./pro_omni_ai');
const btStore = require('./battle_tower_store');

const EXCLUSIVE_OWNER_UUID = 'eb3b61df-d7ed-41ac-b74a-1fd0544fa915'; // HAHAHA_HAHAHA

const PUBLIC_DIR = path.join(__dirname, 'public');
const KO_DICT = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data', 'ko_dict.json'), 'utf8'));

const PORT = Number(process.env.PORT || 3456);
const SERVER_BOOT_ID = crypto.randomUUID();
const battles = new Map();

function formatSpeciesKo(s) {
  const id = s.id;
  const baseId = toID(s.baseSpecies);
  const direct = KO_DICT.species[id];
  if (direct && !s.forme) return direct;
  const baseKo = KO_DICT.species[baseId] || direct || s.baseSpecies || s.name;
  const f = s.forme || '';
  if (!f) return baseKo;
  if (f === 'Mega') return `메가${baseKo}`;
  if (f === 'Mega-X') return `메가${baseKo} X`;
  if (f === 'Mega-Y') return `메가${baseKo} Y`;
  if (f === 'Primal') return `원시${baseKo}`;
  if (f === 'Shadow') return `${baseKo}(흑마)`;
  if (f === 'Ice') return `${baseKo}(백마)`;
  if (f === 'Crowned') return `${baseKo}(왕)`;
  if (f === 'Gmax') return `거다이맥스 ${baseKo}`;
  if (f === 'Eternamax') return `무한다이맥스 ${baseKo}`;
  if (f === 'Black') return `블랙${baseKo}`;
  if (f === 'White') return `화이트${baseKo}`;
  if (f === 'Dusk-Mane') return `${baseKo}(황혼)`;
  if (f === 'Dawn-Wings') return `${baseKo}(새벽)`;
  if (f === 'Rapid-Strike') return `${baseKo}(연격)`;
  if (f === 'Single-Strike') return `${baseKo}(일격)`;
  if (f === 'Bloodmoon') return `${baseKo}(붉은달)`;
  if (f === 'Origin') return `${baseKo}(오리진)`;
  if (f === 'Therian') return `${baseKo}(영물)`;
  if (f === 'Alola') return `알로라 ${baseKo}`;
  if (f === 'Galar') return `가라르 ${baseKo}`;
  if (f === 'Hisui') return `히스이 ${baseKo}`;
  if (f === 'Paldea') return `팔데아 ${baseKo}`;
  return direct || `${baseKo}(${f})`;
}

function extractMegaInfo(i) {
  if (!i || !i.megaStone) return { megaStone: '', megaEvolves: '' };
  if (typeof i.megaStone === 'string') {
    return { megaStone: i.megaStone, megaEvolves: i.megaEvolves || '' };
  }
  if (typeof i.megaStone === 'object') {
    const entries = Object.entries(i.megaStone);
    if (entries.length) {
      return { megaEvolves: entries[0][0], megaStone: entries[0][1] };
    }
  }
  return { megaStone: '', megaEvolves: '' };
}

// Build searchable Dex payload once
function buildDexPayload() {
  const species = [];
  for (const s of Dex.species.all()) {
    if (!s.exists || s.num <= 0 || s.isNonstandard === 'CAP') continue;
    if (s.forme && ![
      'Alola', 'Galar', 'Hisui', 'Paldea', 'Therian', 'Origin', 'Heat', 'Wash', 'Frost', 'Fan', 'Mow',
      'Rapid-Strike', 'Single-Strike', 'Dusk', 'Dawn', 'Mega', 'Primal', 'Ultra', 'Gmax', 'Eternamax',
      'Shadow', 'Ice', 'Crowned', 'Black', 'White', 'Bloodmoon', 'Wellspring', 'Hearthflame', 'Cornerstone',
      'Sky', 'Unbound', 'Zen', 'Hero', 'Terastal', 'Stellar', '10%', 'Complete', 'Resolute', 'Rider', 'Noice', 'Hangry'
    ].some(f => s.forme.includes(f))) {
      // Keep base forms and major competitive formes only
      continue;
    }
    const baseId = toID(s.baseSpecies);
    const id = s.id;
    const gmaxSp = !s.forme ? Dex.species.get(`${s.name}-Gmax`) : null;
    species.push({
      id,
      name: s.name,
      ko: formatSpeciesKo(s),
      num: s.num,
      types: s.types,
      baseStats: s.baseStats,
      defaultAbility: s.abilities['0'] || 'Pressure',
      naturalAbilities: Object.values(s.abilities || {}).filter(Boolean),
      canGmax: Boolean(gmaxSp && gmaxSp.exists),
      isMega: Boolean(s.isMega),
      sprite: toID(s.name.replace(/['’.]/g, ''))
    });
  }
  species.sort((a, b) => a.num - b.num || a.name.localeCompare(b.name));

  const abilityOwners = new Map();
  for (const s of species) {
    for (const abName of s.naturalAbilities || []) {
      const aid = toID(abName);
      if (!abilityOwners.has(aid)) abilityOwners.set(aid, []);
      const arr = abilityOwners.get(aid);
      if (!arr.includes(s.ko)) arr.push(s.ko);
    }
  }

  const abilities = Dex.abilities.all()
    .filter(a => a.exists && a.id !== 'noability')
    .map(a => {
      const owners = abilityOwners.get(a.id) || [];
      return {
        id: a.id,
        name: a.name,
        ko: KO_DICT.abilities[a.id] || a.name,
        desc: KO_DICT.abilityDesc?.[a.id] || a.shortDesc || a.desc || '',
        owners: owners.slice(0, 6),
        ownerCount: owners.length
      };
    })
    .sort((a, b) => a.ko.localeCompare(b.ko, 'ko'));

  const moves = Dex.moves.all()
    .filter(m => m.exists && m.id !== 'struggle' && m.isNonstandard !== 'CAP')
    .map(m => ({
      id: m.id,
      name: m.name,
      ko: KO_DICT.moves[m.id] || m.name,
      type: m.type,
      category: m.category,
      basePower: m.basePower || 0,
      accuracy: m.accuracy === true ? 100 : (m.accuracy || 0),
      pp: m.pp || 5,
      desc: KO_DICT.moveDesc?.[m.id] || m.shortDesc || ''
    }))
    .sort((a, b) => a.ko.localeCompare(b.ko, 'ko'));

function formatItemKo(i) {
    if (KO_DICT.items[i.id]) return KO_DICT.items[i.id];
    if (i.id === 'redorb') return '주홍구슬';
    if (i.id === 'blueorb') return '쪽빛구슬';
    const { megaStone, megaEvolves } = extractMegaInfo(i);
    if (megaStone && megaEvolves) {
      const baseSp = Dex.species.get(megaEvolves);
      const baseKo = baseSp && baseSp.exists ? (KO_DICT.species[baseSp.id] || KO_DICT.species[toID(baseSp.baseSpecies)] || baseSp.name) : megaEvolves;
      if (i.name.endsWith(' X')) return `${baseKo}나이트X`;
      if (i.name.endsWith(' Y')) return `${baseKo}나이트Y`;
      return `${baseKo}나이트`;
    }
    return i.name;
}

  const items = Dex.items.all()
    .filter(i => i.exists && !i.isPokeball && i.isNonstandard !== 'CAP' && i.id !== 'crucibellite')
    .map(i => {
      const { megaStone, megaEvolves } = extractMegaInfo(i);
      const megaKo = megaStone ? formatSpeciesKo(Dex.species.get(megaStone)) : '';
      const rawDesc = KO_DICT.itemDesc?.[i.id] || i.shortDesc || '';
      const desc = megaStone
        ? `${megaKo}(으)로 메가진화할 수 있는 전용 메가스톤.`
        : (i.id === 'redorb'
          ? '그란돈이 지니면 배틀 등장 시 원시그란돈으로 원시회귀한다.'
          : (i.id === 'blueorb'
            ? '가이오가가 지니면 배틀 등장 시 원시가이오가로 원시회귀한다.'
            : rawDesc));
      return {
        id: i.id,
        name: i.name,
        ko: formatItemKo(i),
        desc,
        megaStone,
        megaStoneKo: megaKo,
        megaEvolves
      };
    })
    .sort((a, b) => a.ko.localeCompare(b.ko, 'ko'));

  const natures = Dex.natures.all()
    .filter(n => n.exists)
    .map(n => ({ id: n.id, name: n.name, ko: KO_DICT.natures[n.id] || n.name, plus: n.plus || null, minus: n.minus || null }));

  const types = Dex.types.all()
    .filter(t => t.exists)
    .map(t => ({ id: t.id, name: t.name, ko: KO_DICT.types[t.id] || t.name }));

  return {
    species,
    abilities,
    moves,
    items,
    natures,
    types,
    koDict: KO_DICT,
    userTeam: USER_CELEBI_TEAM,
    enemyPresets: ENEMY_PRESETS
  };
}

const DEX_CACHE = buildDexPayload();

const MEGA_STONE_BY_SPECIES = (() => {
  const map = new Map();
  for (const it of Dex.items.all()) {
    if (!it.exists) continue;
    const { megaStone } = extractMegaInfo(it);
    if (megaStone) map.set(toID(megaStone), it.name);
  }
  return map;
})();

function toShowdownTeam(members) {
  return members.map(m => {
    let speciesName = m.species;
    let itemName = m.item || '';
    const sp = Dex.species.get(speciesName);
    // In mainline Pokémon, Mega/Primal Pokémon NEVER start already transformed:
    // revert to base species and equip the matching Mega Stone / Orb (Rayquaza uses Dragon Ascent).
    if (sp && sp.exists && sp.isMega) {
      speciesName = sp.baseSpecies;
      if (sp.id !== 'rayquazamega') {
        const curItem = itemName ? Dex.items.get(itemName) : null;
        const { megaStone } = extractMegaInfo(curItem);
        if (!curItem || !curItem.exists || toID(megaStone || '') !== sp.id) {
          itemName = MEGA_STONE_BY_SPECIES.get(sp.id) || itemName;
        }
      }
    } else if (sp && sp.exists && sp.forme === 'Primal') {
      speciesName = sp.baseSpecies;
      if (sp.id === 'groudonprimal') itemName = 'Red Orb';
      else if (sp.id === 'kyogreprimal') itemName = 'Blue Orb';
    }
    const validMoves = (m.moves || []).filter(Boolean).filter(mv => Dex.moves.get(mv).exists);
    const movesInfo = validMoves.map(mv => {
      const move = Dex.moves.get(mv);
      const maxPp = move.noPPBoosts || move.isZ ? move.pp : Math.floor((move.pp * 8) / 5);
      return { pp: maxPp, maxPp };
    });
    return {
      uuid: crypto.randomUUID(),
      name: speciesName,
      species: speciesName,
      item: itemName,
      ability: m.ability || '',
      moves: validMoves,
      movesInfo,
      nature: m.nature || 'Serious',
      evs: {
        hp: Number(m.evs?.hp || 0),
        atk: Number(m.evs?.atk || 0),
        def: Number(m.evs?.def || 0),
        spa: Number(m.evs?.spa || 0),
        spd: Number(m.evs?.spd || 0),
        spe: Number(m.evs?.spe || 0),
      },
      ivs: {
        hp: m.ivs?.hp ?? 31,
        atk: m.ivs?.atk ?? 31,
        def: m.ivs?.def ?? 31,
        spa: m.ivs?.spa ?? 31,
        spd: m.ivs?.spd ?? 31,
        spe: m.ivs?.spe ?? 31,
      },
      level: Number(m.level || 100),
      teraType: m.teraType || undefined,
      gigantamax: !!m.gigantamax,
      shiny: !!m.shiny
    };
  });
}

const koSpecies = (name) => {
  const id = toID(name);
  const sp = Dex.species.get(name);
  return KO_DICT.species[id] || (sp.exists ? KO_DICT.species[toID(sp.baseSpecies)] : null) || name;
};
const koMove = (idOrName) => KO_DICT.moves[toID(idOrName)] || idOrName;
const koAbility = (idOrName) => KO_DICT.abilities[toID(idOrName)] || idOrName;
const koItem = (idOrName) => KO_DICT.items[toID(idOrName)] || idOrName;
const koType = (idOrName) => KO_DICT.types[toID(idOrName)] || idOrName;

const STATUS_KO = { brn: '화상', par: '마비', slp: '수면', frz: '얼음', psn: '독', tox: '맹독' };
const WEATHER_KO = { raindance: '비', sunnyday: '쾌청', sandstorm: '모래바람', snow: '눈', hail: '싸라기눈', primordialsea: '강한 비', desolateland: '강한 쾌청' };
const TERRAIN_KO = { electricterrain: '일렉트릭필드', grassyterrain: '그래스필드', psychicterrain: '사이코필드', mistyterrain: '미스트필드' };

function formatLogLines(battle, rawLines) {
  const uuidToMon = new Map();
  for (const side of battle.sides) {
    for (const p of side.pokemon) {
      if (p.uuid) uuidToMon.set(p.uuid, p);
    }
  }
  const out = [];
  let skipNextSplit = false;
  for (const line of rawLines) {
    if (!line || !line.startsWith('|')) continue;
    if (skipNextSplit) { skipNextSplit = false; continue; }
    const parts = line.split('|');
    const cmd = parts[1];
    if (cmd === 'split') { skipNextSplit = true; continue; }
    const cleanActor = (raw) => {
      if (!raw) return '';
      const isP1 = raw.startsWith('p1');
      const isP2 = raw.startsWith('p2');
      const name = raw.replace(/^p[12][ab]?:\s*/, '');
      const prefix = isP1 ? '[나] ' : (isP2 ? '[상대] ' : '');
      const mon = uuidToMon.get(name);
      return prefix + (mon ? koSpecies(mon.species.name) : koSpecies(name));
    };

    switch (cmd) {
      case 'turn':
        out.push({ kind: 'turn', text: `━━━ 제 ${parts[2]} 턴 ━━━` });
        break;
      case 'switch':
      case 'drag': {
        const actorSide = (parts[2] || '').startsWith('p1') ? 'p1' : 'p2';
        const rawUuid = (parts[2] || '').replace(/^p[12][ab]?:\s*/, '');
        const mon = uuidToMon.get(rawUuid);
        const cond = parts[4] || '';
        const hpMatch = cond.match(/(\d+)\/(\d+)/);
        const hpCur = hpMatch ? Number(hpMatch[1]) : (mon ? mon.hp : null);
        const hpMax = hpMatch ? Number(hpMatch[2]) : (mon ? mon.maxhp : null);
        const stMatch = cond.match(/\s(brn|par|slp|frz|psn|tox)\b/);
        const status = stMatch ? stMatch[1] : '';
        out.push({
          kind: 'switch',
          actorSide,
          speciesName: mon ? mon.species.name : (parts[3] || '').split(',')[0].trim(),
          speciesKo: mon ? koSpecies(mon.species.name) : cleanActor(parts[2]).replace(/^\[.*?\]\s*/, ''),
          hpCur,
          hpMax,
          status,
          statusKo: STATUS_KO[status] || '',
          text: `[교체] ${cleanActor(parts[2])} 등장!`
        });
        break;
      }
      case 'move': {
        const actorSide = (parts[2] || '').startsWith('p1') ? 'p1' : 'p2';
        const mvData = Dex.moves.get(parts[3]);
        out.push({
          kind: 'move',
          actorSide,
          moveId: mvData.id || toID(parts[3]),
          moveType: mvData.type || 'Normal',
          moveCategory: mvData.category || 'Status',
          text: `${cleanActor(parts[2])}의 ${koMove(parts[3])}!`
        });
        break;
      }
      case '-supereffective':
        out.push({ kind: 'effective', text: `  » 효과가 굉장했다!` });
        break;
      case '-resisted':
        out.push({ kind: 'resist', text: `  » 효과가 별로인 듯하다...` });
        break;
      case '-immune':
        out.push({ kind: 'immune', text: `  » 효과가 없는 것 같다!${parts[3] ? ` (${parts[3].replace('[from] ability: ', '')})` : ''}` });
        break;
      case '-crit':
        out.push({ kind: 'crit', text: `  » 급소에 맞았다!` });
        break;
      case '-damage': {
        const actorSide = (parts[2] || '').startsWith('p1') ? 'p1' : 'p2';
        const hpStr = parts[3] || '';
        const hpMatch = hpStr.match(/(\d+)\/(\d+)/);
        const hpCur = hpMatch ? Number(hpMatch[1]) : (hpStr.includes('fnt') ? 0 : null);
        const hpMax = hpMatch ? Number(hpMatch[2]) : null;
        const src = (parts[4] || '').replace('[from] ', '');
        const srcKo = src
          ? (src.startsWith('ability:') ? koAbility(src.slice(8))
            : src.startsWith('item:') ? koItem(src.slice(5))
            : src === 'psn' || src === 'tox' ? '독/맹독'
            : src === 'brn' ? '화상'
            : src === 'Stealth Rock' ? '스텔스록'
            : src === 'Leech Seed' ? '씨뿌리기'
            : src === 'Sandstorm' ? '모래바람'
            : src)
          : '';
        out.push({
          kind: 'damage',
          actorSide,
          hpCur,
          hpMax,
          srcKo,
          text: srcKo
            ? `  » ${cleanActor(parts[2])} 피해 (${srcKo}) → ${hpStr}`
            : `  » ${cleanActor(parts[2])} 피해 → ${hpStr}`
        });
        break;
      }
      case '-heal': {
        const actorSide = (parts[2] || '').startsWith('p1') ? 'p1' : 'p2';
        const hpStr = parts[3] || '';
        const hpMatch = hpStr.match(/(\d+)\/(\d+)/);
        const hpCur = hpMatch ? Number(hpMatch[1]) : null;
        const hpMax = hpMatch ? Number(hpMatch[2]) : null;
        out.push({
          kind: 'heal',
          actorSide,
          hpCur,
          hpMax,
          text: `  » ${cleanActor(parts[2])} 체력 회복 → ${hpStr}`
        });
        break;
      }
      case '-status':
        out.push({ kind: 'status', text: `  » ${cleanActor(parts[2])}이(가) ${STATUS_KO[parts[3]] || parts[3]} 상태가 되었다!` });
        break;
      case '-curestatus':
        out.push({ kind: 'heal', text: `  » ${cleanActor(parts[2])}의 ${STATUS_KO[parts[3]] || parts[3]} 상태가 회복되었다!` });
        break;
      case '-cureteam':
        out.push({ kind: 'heal', text: `  » 팀 전체의 상태이상이 치료되었다!` });
        break;
      case '-boost':
        out.push({ kind: 'boost', text: `  » ${cleanActor(parts[2])}의 ${parts[3].toUpperCase()} +${parts[4]}랭크 상승!` });
        break;
      case '-unboost':
        out.push({ kind: 'resist', text: `  » ${cleanActor(parts[2])}의 ${parts[3].toUpperCase()} -${parts[4]}랭크 하락` });
        break;
      case '-sidestart': {
        const who = parts[2].startsWith('p1') ? '내 진영' : '상대 진영';
        const hazard = koMove((parts[3] || '').replace('move: ', ''));
        out.push({ kind: 'hazard', text: `  » ${who}에 ${hazard} 설치!` });
        break;
      }
      case '-sideend': {
        const who = parts[2].startsWith('p1') ? '내 진영' : '상대 진영';
        const hazard = koMove((parts[3] || '').replace('move: ', ''));
        out.push({ kind: 'heal', text: `  » ${who}의 ${hazard} 제거!` });
        break;
      }
      case '-weather': {
        const w = toID(parts[2]);
        if (w === 'none') out.push({ kind: 'info', text: `  » 날씨가 원래대로 돌아왔다.` });
        else if (!parts.includes('[upkeep]')) out.push({ kind: 'info', text: `  » 날씨가 ${WEATHER_KO[w] || parts[2]}(으)로 변했다!` });
        break;
      }
      case '-mega': {
        const actorSide = (parts[2] || '').startsWith('p1') ? 'p1' : 'p2';
        const megaSp = Dex.species.get(parts[3] || '');
        const megaKo = megaSp && megaSp.exists ? formatSpeciesKo(megaSp) : (parts[3] || '');
        out.push({ kind: 'mega', actorSide, speciesName: megaSp?.name || parts[3] || '', speciesKo: megaKo, text: `[메가] ${cleanActor(parts[2])}이(가) ${megaKo}(으)로 메가진화!` });
        break;
      }
      case '-start': {
        const actorSide = (parts[2] || '').startsWith('p1') ? 'p1' : 'p2';
        if ((parts[3] || '').toLowerCase() === 'dynamax') {
          const isG = String(parts[4] || '').toLowerCase().includes('gmax');
          out.push({ kind: 'dynamax', actorSide, isGmax: isG, text: isG ? `[거다이맥스] ${cleanActor(parts[2])} 거다이맥스!` : `[다이맥스] ${cleanActor(parts[2])} 다이맥스!` });
        }
        break;
      }
      case '-end': {
        if ((parts[3] || '').toLowerCase() === 'dynamax') {
          out.push({ kind: 'boost', text: `[해제] ${cleanActor(parts[2])}의 다이맥스가 끝났다.` });
        }
        break;
      }
      case '-terastallize': {
        const actorSide = (parts[2] || '').startsWith('p1') ? 'p1' : 'p2';
        const teraType = parts[3] || '';
        out.push({ kind: 'tera', actorSide, teraType, text: `[테라] ${cleanActor(parts[2])}이(가) ${koType(teraType)} 타입으로 테라스탈!` });
        break;
      }
      case 'detailschange':
      case '-formechange': {
        const actorSide = (parts[2] || '').startsWith('p1') ? 'p1' : 'p2';
        const rawSpec = (parts[3] || '').split(',')[0].trim();
        const fSp = Dex.species.get(rawSpec);
        if (fSp && fSp.exists && !fSp.isMega) {
          const fKo = formatSpeciesKo(fSp);
          out.push({ kind: 'forme', actorSide, speciesName: fSp.name, speciesKo: fKo, text: `[폼체인지] ${cleanActor(parts[2])} → ${fKo}!` });
        }
        break;
      }
      case '-activate': {
        const reason = parts[3] || '';
        if (reason.includes('Magic Bounce')) out.push({ kind: 'tera', text: `  » 매직미러로 기술을 되돌려 보냈다!` });
        else if (reason.includes('Substitute')) out.push({ kind: 'info', text: `  » 대타출동 분신이 대신 맞았다!` });
        else if (reason.includes('Protect')) out.push({ kind: 'info', text: `  » 공격을 방어했다!` });
        break;
      }
      case '-ability':
        out.push({ kind: 'info', text: `  » [${cleanActor(parts[2])}] 특성: ${koAbility(parts[3])}` });
        break;
      case '-miss':
        out.push({ kind: 'resist', text: `  » 공격이 빗나갔다!` });
        break;
      case '-fail':
        out.push({ kind: 'resist', text: `  » 하지만 실패했다!` });
        break;
      case 'faint': {
        const actorSide = (parts[2] || '').startsWith('p1') ? 'p1' : 'p2';
        out.push({ kind: 'faint', actorSide, text: `[기절] ${cleanActor(parts[2])}이(가) 쓰러졌다!` });
        break;
      }
      case 'win':
        out.push({ kind: 'win', text: `[승리] ${parts[2]}!` });
        break;
      case 'tie':
        out.push({ kind: 'win', text: `[무승부]` });
        break;
      default:
        break;
    }
  }
  return out;
}

function serializePokemon(mon, hideDetails = false) {
  if (!mon) return null;
  const sp = mon.species;
  const baseId = toID(sp.baseSpecies);
  return {
    name: sp.name,
    ko: formatSpeciesKo(sp),
    num: sp.num,
    types: mon.getTypes(),
    baseTypes: sp.types,
    hp: mon.hp,
    maxhp: mon.maxhp,
    fainted: mon.fainted,
    active: mon.isActive,
    status: mon.status || '',
    statusKo: STATUS_KO[mon.status] || '',
    boosts: mon.boosts,
    teraType: mon.teraType || '',
    teraTypeKo: KO_DICT.types[toID(mon.teraType || '')] || mon.teraType || '',
    terastallized: mon.terastallized || '',
    isMega: Boolean(sp.isMega),
    isGmax: Boolean(sp.forme === 'Gmax' || (mon.volatiles?.dynamax && mon.canGigantamax)),
    isDynamax: Boolean(mon.volatiles?.dynamax),
    dynamaxTurns: mon.volatiles?.dynamax?.duration || 0,
    substitute: !!mon.volatiles?.substitute,
    leechseed: !!mon.volatiles?.leechseed,
    ability: hideDetails ? '' : mon.ability,
    abilityKo: hideDetails ? '???' : koAbility(mon.ability),
    item: hideDetails ? '' : (mon.item || ''),
    itemKo: hideDetails ? '???' : (mon.item ? koItem(mon.item) : ''),
    stats: mon.storedStats,
    moves: mon.moveSlots.map(ms => {
      const m = Dex.moves.get(ms.id);
      return {
        id: ms.id,
        name: ms.move,
        ko: koMove(ms.id),
        type: m.type,
        typeKo: koType(m.type),
        category: m.category,
        basePower: m.basePower || 0,
        pp: ms.pp,
        maxpp: ms.maxpp
      };
    })
  };
}

function serializeSide(side, hideDetails = false) {
  const sc = side.sideConditions || {};
  return {
    name: side.name,
    active: serializePokemon(side.active[0], hideDetails),
    pokemon: side.pokemon.map((p, idx) => ({ ...serializePokemon(p, hideDetails), slot: idx + 1 })),
    hazards: {
      stealthrock: !!sc.stealthrock,
      spikes: sc.spikes?.layers || 0,
      toxicspikes: sc.toxicspikes?.layers || 0,
      stickyweb: !!sc.stickyweb
    },
    wish: !!side.slotConditions?.[0]?.wish
  };
}

function getMegaTarget(side, mon) {
  if (!side || !mon || side.cvMegaUsed || mon.species?.isMega || mon.volatiles?.dynamax) return null;
  // Special case: Mega Rayquaza requires knowing Dragon Ascent and not holding a Z-Crystal
  if (toID(mon.baseSpecies?.name || mon.species?.name) === 'rayquaza') {
    const item = mon.item ? Dex.items.get(mon.item) : null;
    if (item && item.zMove) return null;
    const knowsAscent = (mon.moveSlots || []).some(ms => ms.id === 'dragonascent');
    if (knowsAscent) {
      const rm = Dex.species.get('Rayquaza-Mega');
      if (rm && rm.exists) return rm;
    }
    return null;
  }
  const item = Dex.items.get(mon.item || '');
  if (!item || !item.exists) return null;
  const { megaStone, megaEvolves } = extractMegaInfo(item);
  if (!megaStone) return null;
  if (megaEvolves && toID(megaEvolves) !== toID(mon.baseSpecies?.name || mon.species?.name)) return null;
  const targetSp = Dex.species.get(megaStone);
  return targetSp && targetSp.exists ? targetSp : null;
}

function applyMegaChoice(battle, sideKey, choice) {
  if (!choice || !choice.includes(' mega')) return choice;
  const cleanChoice = choice.replace(/\s+mega\b/g, '').trim();
  // Only Mega Evolve on a valid move choice (never on switch or disabled move)
  if (!cleanChoice.startsWith('move ')) return cleanChoice;
  const sideIdx = sideKey === 'p2' ? 1 : 0;
  const side = battle.sides[sideIdx];
  const mon = side?.active?.[0];
  const reqMoves = side?.activeRequest?.active?.[0]?.moves || [];
  const slotNum = Number(cleanChoice.split(/\s+/)[1] || '0');
  const reqMove = reqMoves[slotNum - 1];
  if (slotNum > 0 && reqMove && (reqMove.disabled || (reqMove.pp !== undefined && reqMove.pp <= 0))) {
    return cleanChoice;
  }
  const targetSp = getMegaTarget(side, mon);
  if (targetSp) {
    const beforeKo = formatSpeciesKo(mon.species);
    mon.formeChange(targetSp.name, null, true);
    side.cvMegaUsed = true;
    const megaAb = targetSp.abilities?.['0'];
    if (megaAb) {
      mon.setAbility(megaAb, null, true);
      // Fire Mega ability onStart (Drought, Sand Stream, Intimidate, Delta Stream, Snow Warning, etc.)
      try {
        battle.singleEvent('Start', mon.getAbility(), mon.abilityState, mon);
      } catch {}
    }
    battle.log.push(`|-mega|${sideKey}a: ${beforeKo}|${targetSp.name}`);
  }
  return cleanChoice;
}

function buildStateResponse(entry, newRawLines, viewerSide = 'p1', hideOpponentDetails = false) {
  const { battle, aiReason } = entry;
  const myIdx = viewerSide === 'p2' ? 1 : 0;
  const opIdx = 1 - myIdx;
  const p1Req = battle.sides[myIdx].activeRequest || {};
  const activeReq = p1Req.active?.[0] || null;
  const p1Active = battle.sides[myIdx].active[0];
  const p2Active = battle.sides[opIdx].active[0];
  const p1Moves = activeReq ? activeReq.moves.map((rm, idx) => {
    const m = Dex.moves.get(rm.id);
    const eff = (p1Active && p2Active && m.category !== 'Status')
      ? getTypeEffectiveness(Dex, m.type, p2Active, p1Active, m.id)
      : null;
    const isBounced = (m.category === 'Status' && p2Active && p2Active.ability === 'magicbounce' &&
      p1Active && !['moldbreaker', 'teravolt', 'turboblaze'].includes(p1Active.ability) &&
      ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'toxic', 'thunderwave', 'willowisp', 'spore', 'sleeppowder', 'leechseed', 'taunt', 'encore', 'roar', 'whirlwind'].includes(m.id));
    return {
      slot: idx + 1,
      id: rm.id,
      name: rm.move,
      ko: koMove(rm.id),
      type: m.type,
      typeKo: koType(m.type),
      category: m.category,
      basePower: m.basePower || 0,
      accuracy: m.accuracy === true ? 100 : (m.accuracy || 0),
      pp: rm.pp,
      maxpp: rm.maxpp,
      disabled: !!rm.disabled,
      eff: hideOpponentDetails ? null : eff,
      bounced: hideOpponentDetails ? false : !!isBounced,
      wonderBlocked: hideOpponentDetails ? false : !!(eff === 0 && p2Active && p2Active.ability === 'wonderguard')
    };
  }) : [];

  const p1Spe = p1Active?.storedStats?.spe || 0;
  const p2Spe = p2Active?.storedStats?.spe || 0;
  const boostMult = (b) => b >= 0 ? (2 + b) / 2 : 2 / (2 - b);
  const effSpe1 = p1Spe * boostMult(p1Active?.boosts?.spe || 0) * (p1Active?.status === 'par' ? 0.5 : 1);
  const effSpe2 = p2Spe * boostMult(p2Active?.boosts?.spe || 0) * (p2Active?.status === 'par' ? 0.5 : 1);

  const flipSide = (s) => (s === 'p1' ? 'p2' : (s === 'p2' ? 'p1' : s));
  const rawFormatted = formatLogLines(battle, newRawLines);
  const formatted = viewerSide === 'p2'
    ? rawFormatted.map(item => ({
        ...item,
        actorSide: item.actorSide ? flipSide(item.actorSide) : undefined,
        targetSide: item.targetSide ? flipSide(item.targetSide) : undefined,
      }))
    : rawFormatted;

  return {
    id: entry.id,
    enemyTeamName: entry.enemyTeamName || '',
    turn: battle.turn,
    ended: battle.ended,
    winner: battle.winner || null,
    myName: battle.sides[myIdx].name,
    opponentName: battle.sides[opIdx].name,
    weather: battle.field?.weather || '',
    weatherKo: WEATHER_KO[battle.field?.weather] || '',
    terrain: battle.field?.terrain || '',
    terrainKo: TERRAIN_KO[battle.field?.terrain] || '',
    forceSwitch: !!p1Req.forceSwitch,
    wait: !!p1Req.wait,
    trapped: !!(activeReq && activeReq.trapped),
    canTera: !!(activeReq && activeReq.canTerastallize),
    teraOption: activeReq?.canTerastallize || null,
    canMega: Boolean(getMegaTarget(battle.sides[myIdx], p1Active)),
    megaTarget: getMegaTarget(battle.sides[myIdx], p1Active)?.name || null,
    megaTargetKo: getMegaTarget(battle.sides[myIdx], p1Active) ? formatSpeciesKo(getMegaTarget(battle.sides[myIdx], p1Active)) : null,
    canDynamax: Boolean(activeReq && activeReq.canDynamax && !p1Active?.volatiles?.dynamax && !p1Active?.species?.isMega),
    isGmaxOption: Boolean(p1Active?.canGigantamax),
    isDynamaxed: Boolean(p1Active?.volatiles?.dynamax),
    maxMoves: Array.isArray(activeReq?.maxMoves?.maxMoves) ? activeReq.maxMoves.maxMoves.map(mm => ({ id: mm.move, ko: koMove(mm.move) })) : [],
    p1Faster: effSpe1 >= effSpe2,
    p1EffSpe: Math.round(effSpe1),
    p2EffSpe: Math.round(effSpe2),
    availableMoves: p1Moves,
    p1: serializeSide(battle.sides[myIdx], false),
    p2: serializeSide(battle.sides[opIdx], hideOpponentDetails),
    aiReason,
    log: formatted
  };
}

function createRealBattle(p1Members, p2Members, seed, p1Name = '트레이너(나)', p2Name = 'AI 마스터') {
  const battle = new Battle({ formatid: 'gen9customgame', seed });
  battle.setPlayer('p1', { name: p1Name, team: toShowdownTeam(p1Members) });
  battle.setPlayer('p2', { name: p2Name, team: toShowdownTeam(p2Members) });
  // Auto-resolve Team Preview so Turn 1 starts immediately with lead slot 1
  if (battle.requestState === 'teampreview') {
    battle.choose('p1', 'default');
    battle.choose('p2', 'default');
  }
  return battle;
}

function maybeAttachAiGimmick(entry, req, res) {
  if (!res || !res.choice || !res.choice.startsWith('move ')) return res;
  const { battle } = entry;
  const p2Side = battle.sides[1];
  const p2Active = p2Side?.active?.[0];
  const activeReq = req?.active?.[0];
  if (!p2Active || !activeReq) return res;

  // Never stack multiple gimmicks on the same turn
  const hasTera = res.choice.includes(' terastallize');
  const hasMega = res.choice.includes(' mega');
  const hasMax = res.choice.includes(' dynamax');
  if (hasMega || hasMax) return res;

  const slotNum = Number(res.choice.split(/\s+/)[1] || '0');
  const reqMove = activeReq.moves?.[slotNum - 1];
  const moveDef = reqMove ? Dex.moves.get(reqMove.id) : null;
  if (!moveDef || reqMove.disabled || (reqMove.pp !== undefined && reqMove.pp <= 0)) return res;

  // 1) Mega Evolution: strictly a free upgrade when holding a Mega Stone / Rayquaza Dragon Ascent
  const megaTarget = getMegaTarget(p2Side, p2Active);
  if (megaTarget && !hasTera && !p2Active.volatiles?.dynamax && !p2Side.cvMegaUsed) {
    return {
      ...res,
      choice: `${res.choice} mega`,
      reason: `${res.reason} + 메가진화`
    };
  }

  // 2) Dynamax / Gigantamax: use tactically on offensive moves (never waste on Status / Choice lock)
  const canMax = Boolean(
    activeReq.canDynamax &&
    !p2Active.volatiles?.dynamax &&
    !p2Active.species?.isMega &&
    !p2Side.cvMegaUsed &&
    !hasTera
  );
  if (canMax && moveDef.category !== 'Status' && !moveDef.ohko) {
    const aliveMy = p2Side.pokemon.filter(p => !p.fainted).length;
    const hpPct = p2Active.hp / Math.max(1, p2Active.maxhp);
    const hasChoice = ['choiceband', 'choicespecs', 'choicescarf'].includes(p2Active.item || '');
    const isGmax = Boolean(p2Active.canGigantamax);
    const shouldMax =
      (isGmax && hpPct >= 0.35 && !hasChoice) ||
      (aliveMy <= 3 && hpPct >= 0.35 && (!hasChoice || aliveMy <= 2)) ||
      (battle.turn >= 2 && hpPct >= 0.55 && !hasChoice);
    if (shouldMax) {
      return {
        ...res,
        choice: `${res.choice} dynamax`,
        reason: `${res.reason} + ${isGmax ? '거다이맥스' : '다이맥스'}`
      };
    }
  }

  return res;
}

function pickAIAction(entry, req, difficulty) {
  const { battle } = entry;
  let res;
  if (entry.aiProfile === 'pro_omni') {
    res = chooseProOmniAction(Dex, battle, 'p2', req, KO_DICT, { tag: '전천후 AI' });
  } else if (entry.aiProfile === 'pro_ohko') {
    res = chooseProOmniAction(Dex, battle, 'p2', req, KO_DICT, { tag: '프로 AI' });
  } else if (difficulty === 'hard') {
    res = chooseProOmniAction(Dex, battle, 'p2', req, KO_DICT, { tag: '마스터 AI' });
  } else {
    res = chooseAIAction(Dex, battle, 'p2', req, difficulty, KO_DICT);
  }
  return maybeAttachAiGimmick(entry, req, res);
}

function resolveAutoChoices(entry, difficulty) {
  const { battle } = entry;
  let guard = 0;
  while (!battle.ended && guard++ < 8) {
    const p1Req = battle.sides[0].activeRequest;
    const p2Req = battle.sides[1].activeRequest;
    if (p1Req && !p1Req.wait && p2Req && !p2Req.wait) break;
    if (p2Req && !p2Req.wait && p2Req.forceSwitch) {
      const ai = pickAIAction(entry, p2Req, difficulty);
      entry.aiReason = ai.reason;
      battle.choose('p2', ai.choice);
    } else if (p1Req && !p1Req.wait) {
      break;
    } else {
      break;
    }
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 2_000_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

function sendJson(res, status, obj) {
  const data = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(data);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav'
};

const LOCAL_SERVER_DIR = '/Users/HAHAHA00/Library/ServerEngine/servers/server_657863749';
const SERVER_DIR = process.env.SERVER_DIR
  || (fs.existsSync(LOCAL_SERVER_DIR) ? LOCAL_SERVER_DIR : path.join(__dirname, 'data'));
const PROFILES_DIR = process.env.DATA_DIR
  ? path.join(process.env.DATA_DIR, 'profiles')
  : path.join(__dirname, 'data', 'profiles');
fs.mkdirSync(PROFILES_DIR, { recursive: true });

// Optional env-based password seeding so locked profiles stay locked across Render free-tier restarts:
// Example env var: PROFILE_PASSWORDS_JSON={"HAHAHA_HAHAHA":"1234"}
function getEnvPasswordMap() {
  try {
    const raw = process.env.PROFILE_PASSWORDS_JSON;
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const out = {};
    for (const [k, v] of Object.entries(parsed || {})) {
      if (k && typeof v === 'string' && v.length >= 4) out[k.toLowerCase()] = v;
    }
    return out;
  } catch {
    return {};
  }
}

const profileTokens = new Map(); // token -> uuid

function hashPassword(password, saltHex) {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(String(password), salt, 32);
  return { salt: salt.toString('hex'), hash: derived.toString('hex') };
}

function verifyPassword(password, saltHex, hashHex) {
  if (!saltHex || !hashHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), Buffer.from(saltHex, 'hex'), 32);
    const stored = Buffer.from(hashHex, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function readProfileFile(uuid) {
  const file = path.join(PROFILES_DIR, `${uuid}.json`);
  if (!fs.existsSync(file)) return { samples: [], customEnemies: [], draft: null };
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return { samples: [], customEnemies: [], draft: null };
  }
}

function writeProfileFile(uuid, data) {
  const file = path.join(PROFILES_DIR, `${uuid}.json`);
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

function sanitizeProfileResponse(uuid, data) {
  return {
    uuid,
    samples: Array.isArray(data.samples) ? data.samples : [],
    customEnemies: Array.isArray(data.customEnemies) ? data.customEnemies : [],
    draft: data.draft || null,
    hasPassword: Boolean(data.passwordHash),
    updatedAt: data.updatedAt || null
  };
}

function isValidProfileToken(req, uuid) {
  const token = req.headers['x-profile-token'];
  return Boolean(token && profileTokens.get(String(token)) === uuid);
}

const SERVER_PARTIES_PATH = path.join(__dirname, 'data', 'server_parties.json');
let liveServerParties = null;
function loadServerParties() {
  if (liveServerParties) return liveServerParties;
  try {
    if (fs.existsSync(SERVER_PARTIES_PATH)) {
      liveServerParties = JSON.parse(fs.readFileSync(SERVER_PARTIES_PATH, 'utf8'));
      return liveServerParties;
    }
  } catch {}
  return {};
}
function saveLiveServerParties(mapObj) {
  liveServerParties = mapObj;
  try {
    fs.writeFileSync(SERVER_PARTIES_PATH, JSON.stringify(mapObj, null, 2), 'utf8');
  } catch {}
}

function convertSingleServerMon(m) {
  if (!m || !m.speciesId) return null;
  const sp = Dex.species.get(m.speciesId);
  if (!sp || !sp.exists) return null;
  const ab = m.abilityId ? Dex.abilities.get(m.abilityId) : null;
  const it = m.itemId ? Dex.items.get(String(m.itemId).replace(/_/g, '')) : null;
  const tera = m.teraId ? Dex.types.get(m.teraId) : null;
  const nat = m.natureId ? Dex.natures.get(m.natureId) : null;
  const moves = (m.moveIds || []).slice(0, 4).map(mid => {
    if (!mid) return '';
    const mv = Dex.moves.get(mid);
    return (mv && mv.exists) ? mv.name : '';
  });
  while (moves.length < 4) moves.push('');
  return {
    species: sp.name,
    speciesKo: formatSpeciesKo(sp),
    ability: (ab && ab.exists) ? ab.name : (sp.abilities?.[0] || 'Pressure'),
    abilityKo: (ab && ab.exists) ? (KO_DICT.abilities?.[ab.id] || ab.name) : '',
    item: (it && it.exists) ? it.name : '',
    itemKo: (it && it.exists) ? (KO_DICT.items?.[it.id] || it.name) : '',
    teraType: (tera && tera.exists) ? tera.name : (sp.types?.[0] || 'Normal'),
    nature: (nat && nat.exists) ? nat.name : 'Serious',
    level: Math.max(1, Math.min(100, Number(m.level || 100))),
    shiny: Boolean(m.shiny),
    nickname: m.nickname || '',
    evs: {
      hp: Number(m.evs?.hp || 0), atk: Number(m.evs?.atk || 0), def: Number(m.evs?.def || 0),
      spa: Number(m.evs?.spa || 0), spd: Number(m.evs?.spd || 0), spe: Number(m.evs?.spe || 0)
    },
    ivs: {
      hp: Number(m.ivs?.hp ?? 31), atk: Number(m.ivs?.atk ?? 31), def: Number(m.ivs?.def ?? 31),
      spa: Number(m.ivs?.spa ?? 31), spd: Number(m.ivs?.spd ?? 31), spe: Number(m.ivs?.spe ?? 31)
    },
    moves
  };
}

function convertServerPartyToTeam(rawParty) {
  const out = [null, null, null, null, null, null];
  if (!Array.isArray(rawParty)) return out;
  for (let i = 0; i < 6 && i < rawParty.length; i++) {
    out[i] = convertSingleServerMon(rawParty[i]);
  }
  return out;
}

function getServerUsers() {
  const wlPath = path.join(SERVER_DIR, 'whitelist.json');
  const ucPath = path.join(SERVER_DIR, 'usercache.json');
  const partyDir = path.join(SERVER_DIR, 'world', 'pokemon', 'playerpartystore');
  let wl = [];
  let ucMap = new Map();
  try {
    if (fs.existsSync(wlPath)) wl = JSON.parse(fs.readFileSync(wlPath, 'utf8'));
  } catch {}
  try {
    if (fs.existsSync(ucPath)) {
      const uc = JSON.parse(fs.readFileSync(ucPath, 'utf8'));
      for (const u of uc) if (u.uuid) ucMap.set(String(u.uuid).toLowerCase(), u);
    }
  } catch {}
  return wl
    .filter(u => u && u.uuid && u.name)
    .map(u => {
      const uuid = String(u.uuid).toLowerCase();
      const prefix = uuid.slice(0, 2);
      const hasPartyData = fs.existsSync(path.join(partyDir, prefix, `${uuid}.dat`));
      const pd = readProfileFile(uuid);
      if (!pd.passwordHash) {
        const envPws = getEnvPasswordMap();
        const seedPw = envPws[uuid] || envPws[String(u.name).toLowerCase()];
        if (seedPw) {
          const { salt, hash } = hashPassword(seedPw);
          pd.passwordSalt = salt;
          pd.passwordHash = hash;
          pd.updatedAt = Date.now();
          writeProfileFile(uuid, pd);
        }
      }
      const sampleCount = Array.isArray(pd.samples) ? pd.samples.length : 0;
      const enemyCount = Array.isArray(pd.customEnemies) ? pd.customEnemies.length : 0;
      return {
        uuid,
        name: u.name,
        avatarUrl: `https://mc-heads.net/avatar/${encodeURIComponent(u.name)}/48`,
        hasPartyData,
        hasPassword: Boolean(pd.passwordHash),
        sampleCount,
        enemyCount,
        lastSeen: ucMap.get(uuid)?.expiresOn || null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}

// === REAL-TIME PvP BATTLE ROOMS ===
const pvpRooms = new Map(); // code -> room
function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return pvpRooms.has(code) ? genRoomCode() : code;
}
function cleanupPvpRooms() {
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;
  for (const [k, r] of pvpRooms.entries()) {
    if (r.updatedAt < cutoff) pvpRooms.delete(k);
  }
}
function pvpRoomSnapshot(room, side, sinceSeq = 0) {
  const isP1 = side === 'p1';
  const myReq = room.battle ? room.battle.sides[isP1 ? 0 : 1].activeRequest : null;
  const opReq = room.battle ? room.battle.sides[isP1 ? 1 : 0].activeRequest : null;
  const needsMyChoice = Boolean(room.status === 'playing' && myReq && !myReq.wait && !room.pending[side]);
  const waitingForOpponent = Boolean(
    room.status === 'playing' &&
    !room.battle?.ended &&
    ((myReq && myReq.wait) || Boolean(room.pending[side]) || (opReq && !opReq.wait && !room.pending[isP1 ? 'p2' : 'p1'] && !needsMyChoice))
  );
  const res = {
    code: room.code,
    status: room.battle?.ended ? 'ended' : room.status,
    side,
    seq: room.seq,
    p1Name: room.p1Name,
    p2Name: room.p2Name,
    p1Avatar: room.p1Avatar || '',
    p2Avatar: room.p2Avatar || '',
    needsMyChoice,
    waitingForOpponent,
    hasSubmitted: Boolean(room.pending[side]),
  };
  if (room.battle && room.seq > sinceSeq) {
    res.state = buildStateResponse(
      {
        id: room.code,
        battle: room.battle,
        enemyTeamName: isP1 ? room.p2Name : room.p1Name,
        aiReason: `유저 대전 방 [${room.code}] · ${room.p1Name} vs ${room.p2Name}`
      },
      room.lastRawLines || [],
      side,
      true
    );
  }
  return res;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

    if (req.method === 'GET' && url.pathname === '/api/pvp/rooms') {
      cleanupPvpRooms();
      const list = [];
      for (const r of pvpRooms.values()) {
        if (r.status === 'waiting') {
          list.push({
            code: r.code,
            p1Name: r.p1Name,
            p1Avatar: r.p1Avatar || '',
            teamCount: (r.p1Team || []).length,
            createdAt: r.createdAt
          });
        }
      }
      return sendJson(res, 200, { rooms: list });
    }

    if (req.method === 'POST' && url.pathname === '/api/pvp/create') {
      cleanupPvpRooms();
      const body = await readJsonBody(req);
      const team = Array.isArray(body.playerTeam) ? body.playerTeam.filter(m => m && m.species) : [];
      if (!team.length) return sendJson(res, 400, { error: '유저 대전을 시작하려면 최소 1마리의 포켓몬이 필요합니다.' });
      const code = genRoomCode();
      const p1Token = crypto.randomBytes(16).toString('hex');
      const room = {
        code,
        status: 'waiting',
        p1Name: String(body.playerName || '트레이너 1').slice(0, 24),
        p1Avatar: String(body.playerAvatar || ''),
        p1Team: team,
        p1Token,
        p2Name: '',
        p2Avatar: '',
        p2Team: null,
        p2Token: '',
        battle: null,
        pending: { p1: null, p2: null },
        seq: 0,
        lastRawLines: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      pvpRooms.set(code, room);
      return sendJson(res, 200, { code, side: 'p1', token: p1Token, ...pvpRoomSnapshot(room, 'p1', -1) });
    }

    if (req.method === 'POST' && url.pathname === '/api/pvp/join') {
      const body = await readJsonBody(req);
      const code = String(body.code || '').trim().toUpperCase();
      const room = pvpRooms.get(code);
      if (!room) return sendJson(res, 404, { error: '존재하지 않는 방 코드입니다.' });
      if (room.status !== 'waiting') return sendJson(res, 409, { error: '이미 대전이 시작되었거나 가득 찬 방입니다.' });
      if (body.hostToken && body.hostToken === room.p1Token) {
        return sendJson(res, 400, { error: '본인이 만든 방에는 참가할 수 없습니다.' });
      }
      const team = Array.isArray(body.playerTeam) ? body.playerTeam.filter(m => m && m.species) : [];
      if (!team.length) return sendJson(res, 400, { error: '참가하려면 최소 1마리의 포켓몬이 필요합니다.' });
      const p2Token = crypto.randomBytes(16).toString('hex');
      room.p2Name = String(body.playerName || '트레이너 2').slice(0, 24);
      room.p2Avatar = String(body.playerAvatar || '');
      room.p2Team = team;
      room.p2Token = p2Token;
      room.battle = createRealBattle(room.p1Team, room.p2Team, undefined, room.p1Name, room.p2Name);
      room.status = 'playing';
      room.pending = { p1: null, p2: null };
      room.lastRawLines = room.battle.log.slice();
      room.seq = 1;
      room.updatedAt = Date.now();
      return sendJson(res, 200, { code, side: 'p2', token: p2Token, ...pvpRoomSnapshot(room, 'p2', 0) });
    }

    if (req.method === 'GET' && url.pathname.startsWith('/api/pvp/room/')) {
      const code = url.pathname.slice('/api/pvp/room/'.length).trim().toUpperCase();
      const room = pvpRooms.get(code);
      if (!room) return sendJson(res, 404, { error: '방을 찾을 수 없습니다.' });
      const token = String(url.searchParams.get('token') || '');
      const since = Number(url.searchParams.get('since') || '0');
      const side = token === room.p1Token ? 'p1' : (token === room.p2Token ? 'p2' : null);
      if (!side) return sendJson(res, 403, { error: '잘못된 방 접근 토큰입니다.' });
      return sendJson(res, 200, pvpRoomSnapshot(room, side, since));
    }

    if (req.method === 'POST' && url.pathname === '/api/pvp/action') {
      const body = await readJsonBody(req);
      const code = String(body.code || '').trim().toUpperCase();
      const room = pvpRooms.get(code);
      if (!room || !room.battle) return sendJson(res, 404, { error: '진행 중인 대전 방이 없습니다.' });
      const side = body.token === room.p1Token ? 'p1' : (body.token === room.p2Token ? 'p2' : null);
      if (!side) return sendJson(res, 403, { error: '잘못된 방 접근 토큰입니다.' });
      if (room.battle.ended) return sendJson(res, 200, pvpRoomSnapshot(room, side, 0));

      const choice = String(body.choice || '');
      room.pending[side] = choice;
      room.updatedAt = Date.now();

      const p1Req = room.battle.sides[0].activeRequest;
      const p2Req = room.battle.sides[1].activeRequest;
      const p1Ready = !p1Req || p1Req.wait || Boolean(room.pending.p1);
      const p2Ready = !p2Req || p2Req.wait || Boolean(room.pending.p2);

      if (p1Ready && p2Ready) {
        const beforeLen = room.battle.log.length;
        try {
          if (p1Req && !p1Req.wait && room.pending.p1) {
            const c1 = applyMegaChoice(room.battle, 'p1', room.pending.p1);
            const ok1 = room.battle.choose('p1', c1);
            if (!ok1) {
              room.pending.p1 = null;
              return sendJson(res, 400, { error: '플레이어 1의 선택을 처리할 수 없습니다. 다시 선택해 주세요.' });
            }
          }
        } catch (err) {
          room.pending.p1 = null;
          return sendJson(res, 400, { error: err.message || '잘못된 선택입니다.' });
        }
        try {
          if (p2Req && !p2Req.wait && room.pending.p2) {
            const c2 = applyMegaChoice(room.battle, 'p2', room.pending.p2);
            const ok2 = room.battle.choose('p2', c2);
            if (!ok2) {
              room.pending.p2 = null;
              return sendJson(res, 400, { error: '플레이어 2의 선택을 처리할 수 없습니다. 다시 선택해 주세요.' });
            }
          }
        } catch (err) {
          room.pending.p2 = null;
          return sendJson(res, 400, { error: err.message || '잘못된 선택입니다.' });
        }
        room.pending = { p1: null, p2: null };
        room.lastRawLines = room.battle.log.slice(beforeLen);
        room.seq += 1;
        if (room.battle.ended) room.status = 'ended';
        room.updatedAt = Date.now();
      }
      return sendJson(res, 200, pvpRoomSnapshot(room, side, Number(body.since || '0')));
    }

    if (req.method === 'POST' && url.pathname === '/api/pvp/forfeit') {
      const body = await readJsonBody(req);
      const code = String(body.code || '').trim().toUpperCase();
      const room = pvpRooms.get(code);
      if (!room) return sendJson(res, 200, { ok: true });
      const side = body.token === room.p1Token ? 'p1' : (body.token === room.p2Token ? 'p2' : null);
      if (!side) return sendJson(res, 403, { error: '권한 없음' });
      if (room.battle && !room.battle.ended) {
        const beforeLen = room.battle.log.length;
        room.battle.lose(side);
        room.lastRawLines = room.battle.log.slice(beforeLen);
        room.status = 'ended';
        room.seq += 1;
      } else {
        pvpRooms.delete(code);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'GET' && url.pathname === '/api/dex') {
      return sendJson(res, 200, DEX_CACHE);
    }

    if (req.method === 'GET' && url.pathname === '/api/admin/sync-status') {
      const expected = process.env.SYNC_SECRET || '';
      const provided = String(req.headers['x-sync-secret'] || '');
      if (!expected || provided !== expected) return sendJson(res, 403, { error: 'Invalid sync secret' });
      return sendJson(res, 200, {
        ok: true,
        bootId: SERVER_BOOT_ID,
        partiesCount: Object.keys(loadServerParties()).length,
        pcsCount: Object.keys(btStore.loadPcs()).length,
        btStatsCount: Object.keys(btStore.loadBtStats()).length
      });
    }

    if (req.method === 'POST' && url.pathname === '/api/admin/sync-parties') {
      const expected = process.env.SYNC_SECRET || '';
      const provided = String(req.headers['x-sync-secret'] || '');
      if (!expected || provided !== expected) {
        return sendJson(res, 403, { error: 'Invalid sync secret' });
      }
      const body = await readJsonBody(req);
      if (!body || typeof body.parties !== 'object' || Array.isArray(body.parties)) {
        return sendJson(res, 400, { error: 'Invalid parties payload' });
      }
      const merged = { ...loadServerParties(), ...body.parties };
      saveLiveServerParties(merged);
      return sendJson(res, 200, { ok: true, count: Object.keys(merged).length, updatedAt: Date.now() });
    }

    if (req.method === 'POST' && url.pathname === '/api/admin/sync-pc') {
      const expected = process.env.SYNC_SECRET || '';
      const provided = String(req.headers['x-sync-secret'] || '');
      if (!expected || provided !== expected) return sendJson(res, 403, { error: 'Invalid sync secret' });
      const body = await readJsonBody(req);
      if (!body || typeof body.pcs !== 'object' || Array.isArray(body.pcs)) return sendJson(res, 400, { error: 'Invalid pcs payload' });
      const count = btStore.mergePcs(body.pcs);
      return sendJson(res, 200, { ok: true, count, updatedAt: Date.now() });
    }

    if (req.method === 'POST' && url.pathname === '/api/admin/sync-battle-tower') {
      const expected = process.env.SYNC_SECRET || '';
      const provided = String(req.headers['x-sync-secret'] || '');
      if (!expected || provided !== expected) return sendJson(res, 403, { error: 'Invalid sync secret' });
      const body = await readJsonBody(req);
      if (!body || typeof body.stats !== 'object' || Array.isArray(body.stats)) return sendJson(res, 400, { error: 'Invalid stats payload' });
      const count = btStore.mergeBtStats(body.stats);
      return sendJson(res, 200, { ok: true, count, updatedAt: Date.now() });
    }

    if (req.method === 'GET' && url.pathname === '/api/admin/bt-pending-rewards') {
      const expected = process.env.SYNC_SECRET || '';
      const provided = String(req.headers['x-sync-secret'] || '');
      if (!expected || provided !== expected) return sendJson(res, 403, { error: 'Invalid sync secret' });
      return sendJson(res, 200, { ok: true, rewards: btStore.getPendingRewards() });
    }

    if (req.method === 'POST' && url.pathname === '/api/admin/bt-ack-reward') {
      const expected = process.env.SYNC_SECRET || '';
      const provided = String(req.headers['x-sync-secret'] || '');
      if (!expected || provided !== expected) return sendJson(res, 403, { error: 'Invalid sync secret' });
      const body = await readJsonBody(req);
      const ok = btStore.ackReward(String(body.id || ''), String(body.result || ''));
      return sendJson(res, ok ? 200 : 404, { ok });
    }

    if (req.method === 'GET' && url.pathname === '/api/battle-tower/meta') {
      const { config, bpPerFloor, shop } = btStore.getBtConfigs();
      const legendaryIds = [];
      for (const s of DEX_CACHE.species || []) {
        const sp = Dex.species.get(s.name || s.id);
        const tags = (sp && Array.isArray(sp.tags)) ? sp.tags : [];
        if (tags.includes('Restricted Legendary') || tags.includes('Sub-Legendary') || tags.includes('Mythical')) {
          legendaryIds.push(sp.id);
        }
      }
      return sendJson(res, 200, {
        config,
        bpTiers: bpPerFloor.bpTiers || [],
        legendaryBPPerFloor: Number(bpPerFloor.legendaryBPPerFloor ?? 1),
        legendaryIds,
        shopItems: (shop.items || []).slice(0, 30),
        leaderboard: btStore.getLeaderboard()
      });
    }

    if (req.method === 'POST' && url.pathname === '/api/battle-tower/start') {
      const body = await readJsonBody(req);
      const uuid = String(body.uuid || '').toLowerCase();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(uuid)) {
        return sendJson(res, 400, { error: 'Invalid UUID' });
      }
      const userObj = getServerUsers().find(u => u.uuid === uuid);
      if (!userObj) return sendJson(res, 404, { error: 'User not in server whitelist' });
      const pd = readProfileFile(uuid);
      if (pd.passwordHash && !isValidProfileToken(req, uuid)) {
        return sendJson(res, 401, { error: '프로필 로그인이 필요합니다.' });
      }

      const teamMode = String(body.teamMode || 'NORMAL').toUpperCase() === 'RANDOM' ? 'RANDOM' : 'NORMAL';
      const levelMode = String(body.levelMode || 'LEVEL_50').toUpperCase() === 'LEVEL_100' ? 'LEVEL_100' : 'LEVEL_50';
      const targetLevel = levelMode === 'LEVEL_50' ? 50 : 100;
      const allowLegendaries = Boolean(body.allowLegendaries);

      const isLegendaryMon = (spName) => {
        const sp = Dex.species.get(spName);
        const tags = (sp && Array.isArray(sp.tags)) ? sp.tags : [];
        return tags.includes('Restricted Legendary') || tags.includes('Sub-Legendary') || tags.includes('Mythical');
      };

      let team = [];
      let usedRefs = [];

      if (teamMode === 'RANDOM') {
        const rPick = ENEMY_PRESETS[Math.floor(Math.random() * ENEMY_PRESETS.length)] || ENEMY_PRESETS[0];
        team = (rPick.members || []).slice(0, 6).map(m => ({ ...m, level: targetLevel }));
      } else {
        const refs = Array.isArray(body.refs) ? body.refs.slice(0, 6) : [];
        if (!refs.length) return sendJson(res, 400, { error: '마크 파티/PC에서 최소 1마리를 선택해 주세요!' });

        const rawParty = loadServerParties()[uuid] || [];
        const rawBoxes = btStore.loadPcs()[uuid] || [];
        const usedKeys = new Set();
        const seenSpecies = new Set();
        const seenItems = new Set();
        for (const ref of refs) {
          if (!ref || typeof ref !== 'object') continue;
          let rawMon = null;
          let key = '';
          if (ref.source === 'party') {
            const s = Number(ref.slot);
            if (Number.isInteger(s) && s >= 0 && s < 6 && rawParty[s]) {
              rawMon = rawParty[s];
              key = `party:${s}`;
            }
          } else if (ref.source === 'pc') {
            const bx = Number(ref.box);
            const sl = Number(ref.slot);
            const boxObj = rawBoxes.find(b => b.index === bx);
            if (boxObj && Array.isArray(boxObj.mons)) {
              const found = boxObj.mons.find(m => m.slot === sl);
              if (found) {
                rawMon = found;
                key = `pc:${bx}:${sl}`;
              }
            }
          }
          if (!rawMon || usedKeys.has(key)) continue;
          const conv = convertSingleServerMon(rawMon);
          if (conv) {
            const spId = toID(conv.species);
            if (seenSpecies.has(spId)) {
              return sendJson(res, 400, { error: `팀에 중복된 종이 있습니다! (${conv.speciesKo || conv.species})` });
            }
            const itemId = conv.item ? toID(conv.item) : '';
            if (itemId && seenItems.has(itemId)) {
              return sendJson(res, 400, { error: `팀에 중복된 지닌 물건이 있습니다! (${conv.itemKo || conv.item})` });
            }
            seenSpecies.add(spId);
            if (itemId) seenItems.add(itemId);
            usedKeys.add(key);
            usedRefs.push(ref);
            team.push({ ...conv, level: targetLevel });
          }
        }
        if (!team.length) {
          return sendJson(res, 400, { error: '유효한 마크 파티/PC 포켓몬이 없습니다. 동기화 상태를 확인해 주세요!' });
        }
        if (!allowLegendaries) {
          const badLeg = team.find(m => isLegendaryMon(m.species));
          if (badLeg) {
            return sendJson(res, 400, { error: `제한 포켓몬(${badLeg.speciesKo || badLeg.species})이 포함되어 있습니다! '전설: 켜짐'으로 바꾸거나 제외해 주세요. (전설 켜짐 시 BP: 1/승리)` });
          }
        }
      }

      const prog = btStore.getUserBtProgress(uuid);
      const floor = Math.max(1, Number(prog.currentFloor || 1));
      if (teamMode === 'NORMAL') prog.selectedRefs = usedRefs.slice(0, 6);
      prog.levelMode = levelMode;
      prog.teamMode = teamMode;
      prog.allowLegendaries = allowLegendaries;
      btStore.saveUserBtProgress(uuid, prog);

      // Pick opponent scaled to Battle Tower floor AND targetLevel (Lv50 / Lv100)
      const poolIdx = floor <= 5
        ? Math.floor(Math.random() * Math.min(40, ENEMY_PRESETS.length))
        : (floor <= 15
          ? Math.floor(Math.random() * Math.min(100, ENEMY_PRESETS.length))
          : Math.floor(Math.random() * ENEMY_PRESETS.length));
      const preset = ENEMY_PRESETS[poolIdx] || ENEMY_PRESETS[0];
      const oppMembers = (preset.members || []).map(m => ({ ...m, level: targetLevel }));
      const hasLegendary = allowLegendaries || team.some(m => isLegendaryMon(m.species));
      const difficulty = floor <= 3 ? 'normal' : 'hard';
      const bpReward = btStore.getBpForFloor(floor, hasLegendary);

      const id = crypto.randomUUID();
      const battle = createRealBattle(team, oppMembers);
      const entry = {
        id,
        battle,
        difficulty,
        aiProfile: null,
        enemyTeamName: `[배틀타워 ${floor}층 · ${levelMode === 'LEVEL_50' ? 'Lv50' : 'Lv100'}] ${preset.name}`,
        btMeta: { uuid, playerName: userObj.name, floor, bpReward, hasLegendary, levelMode, teamMode, settled: false },
        aiReason: `[배틀타워 ${floor}층 · ${levelMode === 'LEVEL_50' ? 'Lv50' : 'Lv100'} · ${hasLegendary ? '전설 켜짐' : '전설 꺼짐'} · 승리 시 +${bpReward} BP]`
      };
      battles.set(id, entry);
      if (battles.size > 30) battles.delete(battles.keys().next().value);
      const resp = buildStateResponse(entry, battle.log.slice());
      resp.btMeta = entry.btMeta;
      return sendJson(res, 200, resp);
    }

    if (req.method === 'POST' && url.pathname === '/api/battle-tower/forfeit') {
      const body = await readJsonBody(req);
      const uuid = String(body.uuid || '').toLowerCase();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(uuid)) {
        return sendJson(res, 400, { error: 'Invalid UUID' });
      }
      const pd = readProfileFile(uuid);
      if (pd.passwordHash && !isValidProfileToken(req, uuid)) {
        return sendJson(res, 401, { error: '프로필 로그인이 필요합니다.' });
      }
      const prog = btStore.getUserBtProgress(uuid);
      prog.currentFloor = 1;
      prog.streak = 0;
      btStore.saveUserBtProgress(uuid, prog);
      return sendJson(res, 200, { ok: true, webProgress: prog });
    }

    if (req.method === 'GET' && url.pathname === '/api/admin/profiles-backup') {
      const expected = process.env.SYNC_SECRET || '';
      const provided = String(req.headers['x-sync-secret'] || '');
      if (!expected || provided !== expected) {
        return sendJson(res, 403, { error: 'Invalid sync secret' });
      }
      const profiles = {};
      try {
        for (const fname of fs.readdirSync(PROFILES_DIR)) {
          if (!fname.endsWith('.json')) continue;
          const uuid = fname.slice(0, -5).toLowerCase();
          if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(uuid)) continue;
          profiles[uuid] = readProfileFile(uuid);
        }
      } catch {}
      return sendJson(res, 200, { ok: true, profiles });
    }

    if (req.method === 'POST' && url.pathname === '/api/admin/profiles-restore') {
      const expected = process.env.SYNC_SECRET || '';
      const provided = String(req.headers['x-sync-secret'] || '');
      if (!expected || provided !== expected) {
        return sendJson(res, 403, { error: 'Invalid sync secret' });
      }
      const body = await readJsonBody(req);
      if (!body || typeof body.profiles !== 'object' || Array.isArray(body.profiles)) {
        return sendJson(res, 400, { error: 'Invalid profiles payload' });
      }
      let restored = 0;
      for (const [rawUuid, incoming] of Object.entries(body.profiles)) {
        const uuid = String(rawUuid || '').toLowerCase();
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(uuid)) continue;
        if (!incoming || typeof incoming !== 'object') continue;
        const current = readProfileFile(uuid);
        const incTs = Number(incoming.updatedAt || 0);
        const curTs = Number(current.updatedAt || 0);
        const incRemovedTs = Number(incoming.passwordRemovedAt || 0);
        const curRemovedTs = Number(current.passwordRemovedAt || 0);

        // NEVER drop an existing passwordHash unless an explicit newer passwordRemovedAt exists
        const preserveCurPw = Boolean(current.passwordHash && !incoming.passwordHash && !(incRemovedTs > curTs));
        const shouldRestorePw = Boolean(incoming.passwordHash && !current.passwordHash && !(curRemovedTs > incTs));
        if (incTs > curTs || shouldRestorePw) {
          const next = { ...incoming };
          if (preserveCurPw) {
            next.passwordHash = current.passwordHash;
            next.passwordSalt = current.passwordSalt;
          } else if (!next.passwordHash && current.passwordHash && curRemovedTs > incRemovedTs) {
            next.passwordHash = current.passwordHash;
            next.passwordSalt = current.passwordSalt;
          }
          if (shouldRestorePw && curTs > incTs) {
            next.samples = current.samples;
            next.customEnemies = current.customEnemies;
            next.draft = current.draft;
            next.updatedAt = current.updatedAt;
          }
          writeProfileFile(uuid, next);
          restored += 1;
        }
      }
      return sendJson(res, 200, { ok: true, restored });
    }

    if (req.method === 'GET' && url.pathname === '/api/profiles') {
      return sendJson(res, 200, { users: getServerUsers() });
    }

    if (url.pathname.startsWith('/api/profile/')) {
      const parts = url.pathname.split('/').filter(Boolean); // ['api','profile','<uuid>',optional]
      const uuid = (parts[2] || '').toLowerCase();
      const sub = parts[3] || '';
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(uuid)) {
        return sendJson(res, 400, { error: 'Invalid profile UUID' });
      }
      const allowed = getServerUsers().some(u => u.uuid === uuid);
      if (!allowed) return sendJson(res, 404, { error: 'User not in server whitelist' });

      if (req.method === 'GET' && sub === 'exclusive-enemies') {
        if (uuid !== EXCLUSIVE_OWNER_UUID) return sendJson(res, 200, { enemies: [] });
        const pd = readProfileFile(uuid);
        if (pd.passwordHash && !isValidProfileToken(req, uuid)) {
          return sendJson(res, 401, { error: '로그인이 필요합니다.' });
        }
        return sendJson(res, 200, { enemies: EXCLUSIVE_PRO_TEAMS });
      }

      if (req.method === 'GET' && sub === 'server-party') {
        const pd = readProfileFile(uuid);
        if (pd.passwordHash && !isValidProfileToken(req, uuid)) {
          return sendJson(res, 401, { error: '로그인이 필요합니다.' });
        }
        const all = loadServerParties();
        const raw = all[uuid];
        if (!raw) return sendJson(res, 404, { error: '저장된 마크 서버 파티 데이터가 없습니다.' });
        return sendJson(res, 200, { uuid, team: convertServerPartyToTeam(raw) });
      }

      if (req.method === 'GET' && sub === 'pc-party') {
        const pd = readProfileFile(uuid);
        if (pd.passwordHash && !isValidProfileToken(req, uuid)) {
          return sendJson(res, 401, { error: '로그인이 필요합니다.' });
        }
        const rawParty = loadServerParties()[uuid] || [];
        const rawBoxes = btStore.loadPcs()[uuid] || [];
        const party = [];
        for (let i = 0; i < 6; i++) {
          const c = convertSingleServerMon(rawParty[i]);
          if (c) party.push({ ...c, source: 'party', slot: i });
        }
        const boxes = rawBoxes.map(b => ({
          index: b.index,
          name: b.name || `Box ${b.index + 1}`,
          mons: (b.mons || []).map(m => {
            const c = convertSingleServerMon(m);
            return c ? { ...c, source: 'pc', box: b.index, slot: m.slot } : null;
          }).filter(Boolean)
        })).filter(b => b.mons.length > 0);
        const serverStats = btStore.loadBtStats()[uuid] || null;
        const webProgress = btStore.getUserBtProgress(uuid);
        const rewards = btStore.getUserRewards(uuid);
        return sendJson(res, 200, { uuid, party, boxes, serverStats, webProgress, rewards });
      }

      if (req.method === 'POST' && sub === 'login') {
        const body = await readJsonBody(req);
        const pd = readProfileFile(uuid);
        if (pd.passwordHash) {
          if (!verifyPassword(body.password || '', pd.passwordSalt, pd.passwordHash)) {
            return sendJson(res, 401, { error: '비밀번호가 일치하지 않습니다.' });
          }
        }
        const token = crypto.randomBytes(24).toString('hex');
        profileTokens.set(token, uuid);
        return sendJson(res, 200, { ok: true, token, ...sanitizeProfileResponse(uuid, pd) });
      }

      if (req.method === 'POST' && sub === 'password') {
        const body = await readJsonBody(req);
        const pd = readProfileFile(uuid);
        if (pd.passwordHash) {
          if (!isValidProfileToken(req, uuid)) {
            return sendJson(res, 401, { error: '로그인이 필요합니다.' });
          }
          if (!verifyPassword(body.currentPassword || '', pd.passwordSalt, pd.passwordHash)) {
            return sendJson(res, 401, { error: '현재 비밀번호가 일치하지 않습니다.' });
          }
        }
        const newPw = String(body.newPassword || '');
        if (!newPw) {
          delete pd.passwordSalt;
          delete pd.passwordHash;
          pd.passwordRemovedAt = Date.now();
        } else {
          if (newPw.length < 4) {
            return sendJson(res, 400, { error: '비밀번호는 4자 이상 입력해 주세요.' });
          }
          const { salt, hash } = hashPassword(newPw);
          pd.passwordSalt = salt;
          pd.passwordHash = hash;
          delete pd.passwordRemovedAt;
        }
        pd.updatedAt = Date.now();
        writeProfileFile(uuid, pd);
        let token = req.headers['x-profile-token'] ? String(req.headers['x-profile-token']) : '';
        if (!token || profileTokens.get(token) !== uuid) {
          token = crypto.randomBytes(24).toString('hex');
          profileTokens.set(token, uuid);
        }
        return sendJson(res, 200, { ok: true, token, hasPassword: Boolean(pd.passwordHash) });
      }

      if (req.method === 'GET' && !sub) {
        const pd = readProfileFile(uuid);
        if (pd.passwordHash && !isValidProfileToken(req, uuid)) {
          return sendJson(res, 401, { error: '비밀번호 로그인이 필요합니다.', hasPassword: true });
        }
        return sendJson(res, 200, sanitizeProfileResponse(uuid, pd));
      }

      if (req.method === 'POST' && !sub) {
        const pd = readProfileFile(uuid);
        if (pd.passwordHash && !isValidProfileToken(req, uuid)) {
          return sendJson(res, 401, { error: '비밀번호 로그인이 필요합니다.', hasPassword: true });
        }
        const body = await readJsonBody(req);
        const incSamples = Array.isArray(body.samples) ? body.samples : [];
        const incEnemies = Array.isArray(body.customEnemies) ? body.customEnemies : [];
        const allowEmpty = Boolean(body.allowEmpty);
        // Protect existing saved samples/enemies from accidental empty auto-save after redeploy
        if (incSamples.length > 0 || allowEmpty || !(pd.samples || []).length) {
          pd.samples = incSamples;
        }
        if (incEnemies.length > 0 || allowEmpty || !(pd.customEnemies || []).length) {
          pd.customEnemies = incEnemies;
        }
        pd.draft = body.draft || null;
        pd.updatedAt = Date.now();
        writeProfileFile(uuid, pd);
        return sendJson(res, 200, { ok: true, uuid, updatedAt: pd.updatedAt });
      }
    }

    if (req.method === 'GET' && url.pathname.startsWith('/api/learnset/')) {
      const spQuery = decodeURIComponent(url.pathname.slice('/api/learnset/'.length));
      let sp = Dex.species.get(spQuery);
      if (!sp || !sp.exists) return sendJson(res, 404, { error: 'Species not found' });
      const learnable = new Set();
      const natSet = new Set(Object.values(sp.abilities || {}).filter(Boolean).map(a => toID(a)));
      let cur = sp;
      let guard = 0;
      while (cur && cur.exists && guard++ < 4) {
        const entry = Dex.data.Learnsets[cur.id]?.learnset;
        if (entry) {
          for (const mvId of Object.keys(entry)) learnable.add(mvId);
        }
        if (!cur.prevo) break;
        cur = Dex.species.get(cur.prevo);
      }
      // Also check baseSpecies learnset for regional/battle formes
      if (sp.baseSpecies && toID(sp.baseSpecies) !== sp.id) {
        const baseEntry = Dex.data.Learnsets[toID(sp.baseSpecies)]?.learnset;
        if (baseEntry) {
          for (const mvId of Object.keys(baseEntry)) learnable.add(mvId);
        }
      }
      return sendJson(res, 200, {
        speciesId: sp.id,
        learnable: Array.from(learnable),
        naturalAbilities: Array.from(natSet)
      });
    }

    if (req.method === 'POST' && url.pathname === '/api/battle/start') {
      const body = await readJsonBody(req);
      const rawP1 = Array.isArray(body.playerTeam) ? body.playerTeam.filter(m => m && m.species) : USER_CELEBI_TEAM.members;
      if (!rawP1.length) {
        return sendJson(res, 400, { error: '배틀을 시작하려면 최소 1마리의 포켓몬을 추가해 주세요!' });
      }
      const p1Members = rawP1;
      let preset = null;
      let aiProfile = null;
      const exclusivePreset = EXCLUSIVE_PRO_TEAMS.find(p => p.id === body.enemyPresetId);
      if (exclusivePreset) {
        if (!isValidProfileToken(req, EXCLUSIVE_OWNER_UUID)) {
          return sendJson(res, 403, { error: '이 상대는 HAHAHA_HAHAHA 프로필 전용입니다.' });
        }
        preset = exclusivePreset;
        aiProfile = exclusivePreset.id === 'hahaha-pro-omni' ? 'pro_omni' : 'pro_ohko';
      } else {
        preset = body.enemyPresetId === 'random'
          ? ENEMY_PRESETS[Math.floor(Math.random() * ENEMY_PRESETS.length)]
          : (ENEMY_PRESETS.find(p => p.id === body.enemyPresetId) || ENEMY_PRESETS[0]);
      }
      const p2Members = body.enemyTeam?.length ? body.enemyTeam : preset.members;
      const enemyName = (body.enemyTeam?.length && body.enemyTeamName) ? String(body.enemyTeamName) : preset.name;
      const difficulty = body.difficulty || 'hard';

      const id = crypto.randomUUID();
      const battle = createRealBattle(p1Members, p2Members);
      const entry = {
        id,
        battle,
        difficulty,
        aiProfile,
        enemyTeamName: enemyName,
        aiReason: aiProfile === 'pro_omni'
          ? '[전천후 AI] omni_team_playbook + 강화 미니맥스 엔진 가동!'
          : (aiProfile === 'pro_ohko'
            ? `[프로 AI] ${enemyName} 전용 플레이북 가동!`
            : `상대 [${enemyName}] 분석 완료!`)
      };
      battles.set(id, entry);
      if (battles.size > 30) {
        const oldestKey = battles.keys().next().value;
        battles.delete(oldestKey);
      }
      const lines = battle.log.slice();
      return sendJson(res, 200, buildStateResponse(entry, lines));
    }

    if (req.method === 'POST' && url.pathname === '/api/battle/action') {
      const body = await readJsonBody(req);
      const entry = battles.get(body.battleId);
      if (!entry) return sendJson(res, 404, { error: 'Battle not found' });
      const { battle } = entry;
      if (body.difficulty) entry.difficulty = body.difficulty;
      if (battle.ended) return sendJson(res, 200, buildStateResponse(entry, []));

      const prevLen = battle.log.length;
      const p1Req = battle.sides[0].activeRequest;
      const p2Req = battle.sides[1].activeRequest;

      if (p1Req && !p1Req.wait) {
        const processedChoice = applyMegaChoice(battle, 'p1', String(body.choice || ''));
        const ok = battle.choose('p1', processedChoice);
        if (!ok) {
          return sendJson(res, 400, { error: 'Invalid choice: ' + body.choice });
        }
      }
      if (!battle.ended && p2Req && !p2Req.wait) {
        const ai = pickAIAction(entry, p2Req, entry.difficulty);
        entry.aiReason = ai.reason;
        const processedAiChoice = applyMegaChoice(battle, 'p2', String(ai.choice || ''));
        if (!battle.choose('p2', processedAiChoice)) {
          battle.choose('p2', 'default');
        }
      }
      resolveAutoChoices(entry, entry.difficulty);

      const newLines = battle.log.slice(prevLen);
      const stateResp = buildStateResponse(entry, newLines);

      // Settle Battle Tower floor reward once when battle ends
      if (battle.ended && entry.btMeta && !entry.btMeta.settled) {
        entry.btMeta.settled = true;
        const { uuid, playerName, floor, bpReward } = entry.btMeta;
        const p1Won = battle.winner === battle.sides[0].name;
        const prog = btStore.getUserBtProgress(uuid);
        if (p1Won) {
          prog.webWins = Number(prog.webWins || 0) + 1;
          prog.streak = Number(prog.streak || 0) + 1;
          prog.bestWebStreak = Math.max(Number(prog.bestWebStreak || 0), prog.streak);
          prog.bestWebFloor = Math.max(Number(prog.bestWebFloor || 0), floor);
          prog.currentFloor = floor + 1;
          prog.webBpEarned = Number(prog.webBpEarned || 0) + bpReward;
          const rw = btStore.queueBpReward({
            uuid, playerName, amount: bpReward, floor, reason: `web_bt_floor_${floor}`
          });
          btStore.saveUserBtProgress(uuid, prog);
          stateResp.btResult = { won: true, floor, nextFloor: prog.currentFloor, bpReward, streak: prog.streak, rewardId: rw.id };
        } else {
          prog.webLosses = Number(prog.webLosses || 0) + 1;
          prog.streak = 0;
          prog.currentFloor = 1;
          btStore.saveUserBtProgress(uuid, prog);
          stateResp.btResult = { won: false, floor, nextFloor: 1, bpReward: 0, streak: 0 };
        }
      }
      if (entry.btMeta) stateResp.btMeta = entry.btMeta;
      return sendJson(res, 200, stateResp);
    }

    if (req.method === 'POST' && url.pathname === '/api/battle/simulate') {
      return sendJson(res, 410, { error: '승률 시뮬레이션 기능은 서버 부하 방지를 위해 비활성화되었습니다.' });
      const body = await readJsonBody(req);
      const rawP1 = Array.isArray(body.playerTeam) ? body.playerTeam.filter(m => m && m.species) : USER_CELEBI_TEAM.members;
      if (!rawP1.length) {
        return sendJson(res, 400, { error: '시뮬레이션을 돌리려면 최소 1마리의 포켓몬을 추가해 주세요!' });
      }
      const p1Members = rawP1;
      const preset = ENEMY_PRESETS.find(p => p.id === body.enemyPresetId) || ENEMY_PRESETS[0];
      const p2Members = body.enemyTeam?.length ? body.enemyTeam : preset.members;
      const games = Math.max(1, Math.min(40, Number(body.games || 12)));
      const difficulty = body.difficulty || 'hard';

      let p1Wins = 0, p2Wins = 0, ties = 0, totalTurns = 0;
      for (let g = 0; g < games; g++) {
        const battle = createRealBattle(p1Members, p2Members);
        let ticks = 0;
        while (!battle.ended && ticks++ < 180) {
          const r1 = battle.sides[0].activeRequest;
          const r2 = battle.sides[1].activeRequest;
          if (r1 && !r1.wait) {
            const c1 = chooseAIAction(Dex, battle, 'p1', r1, difficulty, KO_DICT);
            if (!battle.choose('p1', c1.choice)) battle.choose('p1', 'default');
          }
          if (!battle.ended && r2 && !r2.wait) {
            const c2 = chooseAIAction(Dex, battle, 'p2', r2, difficulty, KO_DICT);
            if (!battle.choose('p2', c2.choice)) battle.choose('p2', 'default');
          }
        }
        totalTurns += battle.turn;
        if (battle.winner === '트레이너(나)') p1Wins++;
        else if (battle.winner === 'AI 마스터') p2Wins++;
        else ties++;
      }
      return sendJson(res, 200, {
        games,
        p1Wins,
        p2Wins,
        ties,
        winRate: Math.round((p1Wins / games) * 1000) / 10,
        avgTurns: Math.round((totalTurns / games) * 10) / 10,
        opponentName: preset.name
      });
    }

    // Static files
    const reqPath = url.pathname === '/' ? '/index.html' : url.pathname;
    const safePath = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '');
    const fullPath = path.join(PUBLIC_DIR, safePath);
    if (fullPath.startsWith(PUBLIC_DIR) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
      const ext = path.extname(fullPath).toLowerCase();
      const cacheHdr = (ext === '.html' || ext === '.js' || ext === '.css')
        ? 'no-store, must-revalidate'
        : 'public, max-age=3600';
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': cacheHdr
      });
      fs.createReadStream(fullPath).pipe(res);
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    console.error('Server error:', err);
    sendJson(res, 500, { error: err.message });
  }
});

const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  console.log(`COBBLEVERSE Battle Lab running at http://127.0.0.1:${PORT} (bind ${HOST})`);
});
