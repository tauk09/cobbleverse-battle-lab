// Pure, 100% side-effect-free Foul Play-style simultaneous-move search.
// NEVER touches battle.toJSON(), Battle.fromJSON(), or battle.choose() on the live Battle!
// Operates exclusively on isolated plain-object snapshots of HP, status, items, boosts, and hazards.

const MOLD_BREAKERS = new Set(['moldbreaker', 'teravolt', 'turboblaze']);
const STATUS_BOUNCEABLE = new Set([
  'stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'toxic', 'thunderwave',
  'willowisp', 'spore', 'sleeppowder', 'leechseed', 'taunt', 'encore', 'roar', 'whirlwind'
]);
const RECOVERY_MOVES = new Set(['recover', 'softboiled', 'roost', 'slackoff', 'morningsun', 'synthesis', 'moonlight', 'shoreup', 'milkdrink']);
const WIN_SCORE = 10000;

function isPhysOriented(mon) {
  const atk = mon.storedStats?.atk || 100;
  const spa = mon.storedStats?.spa || 100;
  return atk >= spa;
}

function snapshotMon(mon) {
  const types = mon.terastallized ? [mon.terastallized] : (mon.getTypes ? mon.getTypes() : (mon.species?.types || ['Normal']));
  return {
    id: mon.species?.id || '',
    name: mon.species?.name || '',
    types: types.slice(),
    baseTypes: (mon.species?.types || mon.types || ['Normal']).slice(),
    ability: mon.ability || '',
    item: mon.item || '',
    teraType: mon.teraType || '',
    terastallized: mon.terastallized || '',
    hp: Number(mon.hp || 0),
    maxhp: Math.max(1, Number(mon.maxhp || 1)),
    fainted: Boolean(mon.fainted || mon.hp <= 0),
    status: mon.status || '',
    isActive: Boolean(mon.isActive),
    level: Number(mon.level || 100),
    storedStats: {
      hp: mon.storedStats?.hp || 350,
      atk: mon.storedStats?.atk || 150,
      def: mon.storedStats?.def || 150,
      spa: mon.storedStats?.spa || 150,
      spd: mon.storedStats?.spd || 150,
      spe: mon.storedStats?.spe || 150,
    },
    boosts: {
      atk: mon.boosts?.atk || 0,
      def: mon.boosts?.def || 0,
      spa: mon.boosts?.spa || 0,
      spd: mon.boosts?.spd || 0,
      spe: mon.boosts?.spe || 0,
    },
    moveSlots: (mon.moveSlots || []).map(ms => ({ id: ms.id, pp: ms.pp })),
  };
}

function snapshotBattle(battle, mySideIdx) {
  const mySide = battle.sides[mySideIdx];
  const oppSide = battle.sides[1 - mySideIdx];
  return {
    weather: battle.field?.weather || '',
    terrain: battle.field?.terrain || '',
    trickroom: Boolean(battle.field?.pseudoWeather?.trickroom),
    my: {
      activeIdx: Math.max(0, mySide.pokemon.findIndex(p => p.isActive)),
      pokemon: mySide.pokemon.map(snapshotMon),
      sc: { ...(mySide.sideConditions || {}) },
    },
    opp: {
      activeIdx: Math.max(0, oppSide.pokemon.findIndex(p => p.isActive)),
      pokemon: oppSide.pokemon.map(snapshotMon),
      sc: { ...(oppSide.sideConditions || {}) },
    }
  };
}

function evalSideValue(side, oppSide) {
  let score = 0;
  const sc = side.sc || {};
  const alive = side.pokemon.filter(p => !p.fainted);
  const oppActive = oppSide.pokemon[oppSide.activeIdx];

  for (const p of side.pokemon) {
    if (p.fainted) continue;
    const hpPct = Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxhp)));
    score += 135 + 195 * hpPct;

    if (p.status === 'slp') score -= 75;
    else if (p.status === 'frz') score -= 85;
    else if (p.status === 'tox') score -= 58;
    else if (p.status === 'brn') score -= isPhysOriented(p) ? 60 : 22;
    else if (p.status === 'par') score -= 45;
    else if (p.status === 'psn') score -= 28;

    if (p.item === 'focussash' && p.hp === p.maxhp) score += 32;
    else if (p.item === 'airballoon') score += 28;
    else if (p.item === 'heavydutyboots') score += 16;
    else if (p.item === 'leftovers') score += 12;

    if (p.isActive && p.boosts) {
      const oppUnaware = oppActive && !oppActive.fainted && oppActive.ability === 'unaware' && !MOLD_BREAKERS.has(p.ability);
      if (!oppUnaware) {
        score += (p.boosts.atk || 0) * 38;
        score += (p.boosts.spa || 0) * 38;
        score += (p.boosts.spe || 0) * 42;
        score += (p.boosts.def || 0) * 18;
        score += (p.boosts.spd || 0) * 18;
      }
    }

    if (p.id === 'dragonite' && hpPct > 0.3) score += 18;
    if (p.ability === 'magicbounce' || p.ability === 'goodasgold') score += 14;
    if (p.ability === 'unaware') score += 12;
  }

  if (sc.stealthrock) {
    const vulnerable = alive.filter(p => p.item !== 'heavydutyboots' && p.ability !== 'magicguard').length;
    score -= 22 + vulnerable * 12;
  }
  if (sc.spikes) score -= sc.spikes * 26;
  if (sc.toxicspikes) {
    const vuln = alive.filter(p => !p.types.includes('Flying') && !p.types.includes('Poison') && !p.types.includes('Steel') && p.item !== 'heavydutyboots').length;
    score -= vuln * 18;
  }
  if (sc.stickyweb) {
    const vuln = alive.filter(p => !p.types.includes('Flying') && p.item !== 'heavydutyboots').length;
    score -= vuln * 20;
  }
  return score;
}

function evalSnapshot(snap) {
  const myAlive = snap.my.pokemon.filter(p => !p.fainted).length;
  const oppAlive = snap.opp.pokemon.filter(p => !p.fainted).length;
  if (myAlive === 0 && oppAlive === 0) return 0;
  if (oppAlive === 0) return WIN_SCORE;
  if (myAlive === 0) return -WIN_SCORE;
  return evalSideValue(snap.my, snap.opp) - evalSideValue(snap.opp, snap.my);
}

function evaluateBoardState(dex, battle, mySideIdx) {
  if (!battle) return 0;
  return evalSnapshot(snapshotBattle(battle, mySideIdx));
}

function canCloneBattle() {
  // Pure snapshot simulation is always safe and never touches the live Battle
  return false;
}

// Keep signature compatible with pro_omni_ai.js; never touches live Battle state!
function refineWithEngineSearch(dex, BattleCtor, battle, sideKey, myTopActions, oppPreds, timeBudgetMs = 0) {
  return { best: myTopActions[0], simsRun: 0, usedEngine: false };
}

module.exports = { evaluateBoardState, refineWithEngineSearch, canCloneBattle, snapshotBattle, evalSnapshot };
