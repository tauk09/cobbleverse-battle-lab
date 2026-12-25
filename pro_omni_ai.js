// Dedicated Pro-Level Simultaneous-Move Prediction AI for HAHAHA_HAHAHA's Omni Balance team (hahaha-pro-omni)
// Models opponent move AND switch probability distributions (softmax rational opponent),
// evaluates a 2-player simultaneous payoff matrix (EV + worst-case hedge), and applies
// omni_team_playbook.md rules (Magic Bounce Defog discipline, Unaware sweeper halting,
// Dragonite Huge Power Tera Normal #1 priority, No Guard OHKO tree, Recovery, Fire-stacking defense).

const { getTypeEffectiveness, estimateDamage, chooseAIAction } = require('./ai');
const { refineWithEngineSearch } = require('./foulplay_search');

const MOLD_BREAKERS = new Set(['moldbreaker', 'teravolt', 'turboblaze']);
const STATUS_BOUNCEABLE = new Set([
  'stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'toxic', 'thunderwave',
  'willowisp', 'spore', 'sleeppowder', 'leechseed', 'taunt', 'encore', 'roar', 'whirlwind'
]);
const STATUS_THREAT_MOVES = new Set([
  'toxic', 'spore', 'sleeppowder', 'leechseed', 'willowisp', 'thunderwave', 'taunt', 'encore', 'toxicspikes', 'yawn', 'stealthrock', 'spikes', 'stickyweb'
]);
const ANTI_SETUP_MOVES = new Set(['haze', 'whirlwind', 'roar', 'encore', 'taunt', 'clearsmog', 'perishsong']);
const RECOVERY_MOVES = new Set(['recover', 'softboiled', 'roost', 'slackoff', 'morningsun', 'synthesis', 'moonlight', 'shoreup', 'milkdrink']);
const PIVOT_MOVES = new Set(['uturn', 'voltswitch', 'flipturn', 'partingshot']);
const SETUP_MOVES = new Set(['swordsdance', 'dragondance', 'nastyplot', 'calmmind', 'quiverdance', 'bulkup', 'shellsmash']);
const HIGH_RISK_NOGUARD_MOVES = new Set([
  'focusblast', 'fireblast', 'hurricane', 'stoneedge', 'hydropump', 'blizzard', 'thunder', 'dynamicpunch', 'zapcannon'
]);
const PRIORITY_MOVES = {
  extremespeed: 2,
  firstimpression: 2,
  suckerpunch: 1,
  machpunch: 1,
  aquajet: 1,
  jetpunch: 1,
  bulletpunch: 1,
  iceshard: 1,
  shadowsneak: 1,
  thunderclap: 1,
  grassyglide: 1,
  quickattack: 1,
};

function effTypes(mon) {
  if (mon.terastallized) return [mon.terastallized];
  return mon.getTypes ? mon.getTypes() : (mon.species?.types || ['Normal']);
}

function isGrounded(mon) {
  const types = effTypes(mon);
  if (types.includes('Flying')) return false;
  if (mon.ability === 'levitate' || mon.ability === 'eartheater') return false;
  if (mon.item === 'airballoon' && !mon.volatiles?.smackdown) return false;
  return true;
}

function getEffSpe(mon, battle) {
  let s = mon.storedStats?.spe || 100;
  const b = mon.boosts?.spe || 0;
  s *= b >= 0 ? (2 + b) / 2 : 2 / (2 - b);
  if (mon.item === 'choicescarf') s *= 1.5;
  if (mon.status === 'par') s *= 0.5;
  if (battle?.field?.weather === 'raindance' && mon.ability === 'swiftswim') s *= 2;
  if (battle?.field?.weather === 'sunnyday' && mon.ability === 'chlorophyll') s *= 2;
  if (battle?.field?.weather === 'sandstorm' && mon.ability === 'sandrush') s *= 2;
  if (battle?.field?.weather === 'snow' && mon.ability === 'slushrush') s *= 2;
  const tr = Boolean(battle?.field?.pseudoWeather?.trickroom);
  return tr ? -s : s;
}

function isStallLike(mon) {
  const id = mon.species?.id || '';
  if (['blissey', 'chansey', 'toxapex', 'dondozo', 'clodsire', 'skarmory', 'corviknight', 'celebi', 'alomomola', 'umbreon', 'quagsire', 'gliscor', 'ferrothorn', 'amoonguss', 'tinglu', 'skeledirge', 'clefable', 'garganacl', 'hippowdon'].includes(id)) return true;
  if (['wonderguard', 'regenerator', 'unaware', 'magicbounce', 'poisonheal', 'furcoat', 'icescales'].includes(mon.ability || '')) return true;
  return false;
}

function isBoostedSweeper(mon) {
  const b = mon.boosts || {};
  return (b.atk || 0) >= 1 || (b.spa || 0) >= 1 || (b.spe || 0) >= 2;
}

function hasMove(mon, moveId) {
  return (mon.moveSlots || []).some(ms => ms.id === moveId && ms.pp > 0);
}

function oppHasStrongType(dex, opp, typesArr) {
  return (opp.moveSlots || []).some(ms => {
    if (ms.pp <= 0) return false;
    const m = dex.moves.get(ms.id);
    if (!m || m.category === 'Status') return false;
    return typesArr.includes(m.type) && (m.basePower || 0) >= 65;
  });
}

function isMoveBlockedByAbility(dex, battle, attacker, defender, moveDef) {
  if (!moveDef) return false;
  const bypass = MOLD_BREAKERS.has(attacker.ability) && defender.item !== 'abilityshield';
  if (moveDef.category === 'Status') {
    if (defender.ability === 'goodasgold' && !bypass) return true;
    if (defender.ability === 'magicbounce' && !bypass && STATUS_BOUNCEABLE.has(moveDef.id)) return true;
    return false;
  }
  const prio = PRIORITY_MOVES[moveDef.id] || 0;
  if (prio > 0 && battle?.field?.terrain === 'psychicterrain' && isGrounded(defender)) {
    return true;
  }
  return getTypeEffectiveness(dex, moveDef.type, defender, attacker, moveDef.id) === 0;
}

function canOHKOHit(me, opp, moveId) {
  const hasNoGuard = me.ability === 'noguard' || opp.ability === 'noguard';
  if (!hasNoGuard) return false;
  if ((opp.level || 100) > (me.level || 100)) return false;
  if (opp.ability === 'sturdy' && !MOLD_BREAKERS.has(me.ability)) return false;
  const ot = effTypes(opp);
  if (moveId === 'sheercold') return !ot.includes('Ice');
  if (moveId === 'horndrill' || moveId === 'guillotine') return !ot.includes('Ghost');
  if (moveId === 'fissure') return isGrounded(opp);
  return false;
}

function evalMoveDmg(dex, battle, atk, def, moveDef, simAtkTera = null, simDefTera = null) {
  if (!moveDef || moveDef.category === 'Status') return { dmg: 0, pct: 0, eff: 0, ohkoGuaranteed: false };
  if (moveDef.ohko) {
    if (canOHKOHit(atk, def, moveDef.id)) {
      return { dmg: def.maxhp, pct: 1.5, eff: 2, ohkoGuaranteed: true };
    }
    return { dmg: 0, pct: 0, eff: 0, ohkoGuaranteed: false };
  }

  const prio = PRIORITY_MOVES[moveDef.id] || 0;
  if (prio > 0 && battle?.field?.terrain === 'psychicterrain' && isGrounded(def)) {
    return { dmg: 0, pct: 0, eff: 0, ohkoGuaranteed: false };
  }

  const overrideAtkTypes = simAtkTera ? [simAtkTera] : null;
  const res = estimateDamage(dex, battle, atk, def, moveDef, null, overrideAtkTypes);
  let dmg = res.dmg;
  let eff = res.eff;

  const isPhys = moveDef.category === 'Physical';
  if (isPhys && (atk.ability === 'hugepower' || atk.ability === 'purepower')) dmg *= 2;
  if (atk.ability === 'adaptability' && (overrideAtkTypes || effTypes(atk)).includes(moveDef.type)) dmg *= 4 / 3;

  const bypass = MOLD_BREAKERS.has(atk.ability) && def.item !== 'abilityshield';
  if (!bypass) {
    if (isPhys && def.ability === 'furcoat') dmg *= 0.5;
    if (!isPhys && def.ability === 'icescales') dmg *= 0.5;
  }
  if (simAtkTera && moveDef.type === simAtkTera) {
    const baseTypes = atk.species?.types || atk.types || [];
    if (baseTypes.includes(simAtkTera)) dmg *= 4 / 3;
  }
  if (simDefTera) {
    const rawEff = dex.getEffectiveness(moveDef.type, [simDefTera]);
    const immune = !dex.getImmunity(moveDef.type, [simDefTera]);
    let newMult = immune ? 0 : Math.pow(2, rawEff);
    if (!bypass && def.ability === 'wonderguard' && newMult <= 1) newMult = 0;
    if (newMult === 0) return { dmg: 0, pct: 0, eff: 0, ohkoGuaranteed: false };
    dmg = Math.floor(dmg * (newMult / Math.max(0.25, eff || 1)));
    eff = newMult;
  }

  dmg = Math.floor(dmg);
  return { dmg, pct: dmg / Math.max(1, def.maxhp), eff, ohkoGuaranteed: false };
}

function survivesHit(mon, rawPct) {
  const hpPct = mon.hp / Math.max(1, mon.maxhp);
  if (rawPct >= 1.49) return false;
  if (rawPct < hpPct) return true;
  if (mon.item === 'focussash' && mon.hp === mon.maxhp) return true;
  if (mon.ability === 'multiscale' && mon.hp === mon.maxhp && rawPct * 0.5 < hpPct) return true;
  if (mon.ability === 'sturdy' && mon.hp === mon.maxhp) return true;
  return false;
}

function hazardEntryPct(dex, candidate, side, opp) {
  const sc = side.sideConditions || {};
  if (candidate.item === 'heavydutyboots' || candidate.ability === 'magicguard') return 0;
  let pct = 0;
  if (sc.stealthrock) {
    pct += 0.125 * getTypeEffectiveness(dex, 'Rock', candidate, opp, 'stealthrock');
  }
  if (sc.spikes && isGrounded(candidate)) {
    pct += sc.spikes === 1 ? 0.125 : (sc.spikes === 2 ? 0.167 : 0.25);
  }
  return pct;
}

function bestDirectDamage(dex, battle, atk, def, simAtkTera = null, simDefTera = null) {
  let best = { pct: 0, move: null, prio: 0, ohko: false };
  for (const ms of atk.moveSlots || []) {
    if (ms.pp <= 0) continue;
    const m = dex.moves.get(ms.id);
    if (!m || m.category === 'Status') continue;
    const r = evalMoveDmg(dex, battle, atk, def, m, simAtkTera, simDefTera);
    const effPct = r.ohkoGuaranteed ? 1.5 : r.pct;
    const prio = PRIORITY_MOVES[m.id] || 0;
    if (effPct + (prio > 0 ? 0.06 : 0) > best.pct) {
      best = { pct: effPct, move: m, prio, ohko: r.ohkoGuaranteed };
    }
  }
  return best;
}

function shouldReserveTeraForDragonite(side, me) {
  if (me.species?.id === 'dragonite') return false;
  return side.pokemon.some(p =>
    !p.fainted && p.species?.id === 'dragonite' && (p.hp / Math.max(1, p.maxhp)) > 0.25
  );
}

// =====================================================================
// OPPONENT MOVE + SWITCH DISTRIBUTION PREDICTOR (Rational Softmax Model)
// =====================================================================
function predictOpponentActions(dex, battle, opp, me, oppSide, mySide, koDict) {
  const oppHpPct = opp.hp / Math.max(1, opp.maxhp);
  const myHpPct = me.hp / Math.max(1, me.maxhp);
  const oppMovesFirstBase = getEffSpe(opp, battle) > getEffSpe(me, battle);
  const myBestVsOpp = bestDirectDamage(dex, battle, me, opp);
  const myKillsOpp = myBestVsOpp.pct >= oppHpPct;
  const oppInDanger = (myKillsOpp && !oppMovesFirstBase) || myBestVsOpp.ohko || myBestVsOpp.pct >= 0.72;
  const actions = [];

  // 1. Opponent's moves (skip if Choice-locked to a single move)
  const lockedMoveId = opp.volatiles?.choicelock?.move || null;
  for (let mIdx = 0; mIdx < (opp.moveSlots || []).length; mIdx++) {
    const ms = opp.moveSlots[mIdx];
    if (ms.pp <= 0) continue;
    if (lockedMoveId && ms.id !== lockedMoveId) continue;
    const m = dex.moves.get(ms.id);
    if (!m) continue;
    const mvKo = koDict.moves?.[m.id] || m.name;

    let s = 0;
    if (m.category !== 'Status') {
      const d = evalMoveDmg(dex, battle, opp, me, m);
      if (d.ohkoGuaranteed) {
        s = 230;
      } else if (d.eff === 0) {
        s = -160;
      } else {
        const prio = PRIORITY_MOVES[m.id] || 0;
        const gf = prio > 0 ? (prio > myBestVsOpp.prio || (prio === myBestVsOpp.prio && oppMovesFirstBase)) : (myBestVsOpp.prio > 0 ? false : oppMovesFirstBase);
        const killsMe = d.pct >= myHpPct;
        s = Math.min(myHpPct, d.pct) * 185;
        if (killsMe) s += gf ? 165 : 85;
        if (PIVOT_MOVES.has(m.id)) s += oppInDanger ? 65 : 32;
        if (m.id === 'knockoff' && me.item) s += 42;
        if (m.id === 'suckerpunch') s += (myHpPct <= 0.45 ? 45 : -5);
        if (m.id === 'saltcure') s += effTypes(me).includes('Steel') ? 55 : 22;
      }
    } else {
      const blocked = isMoveBlockedByAbility(dex, battle, opp, me, m);
      if (blocked) {
        s = -150;
      } else if (RECOVERY_MOVES.has(m.id)) {
        s = oppHpPct < 0.65 && !myKillsOpp ? (110 + (0.7 - oppHpPct) * 120) : -80;
      } else if (m.id === 'stealthrock') {
        s = (mySide.sideConditions?.stealthrock) ? -140 : (115 + (opp.item === 'focussash' ? 40 : 0));
      } else if (STATUS_THREAT_MOVES.has(m.id)) {
        s = (me.status && ['toxic', 'willowisp', 'thunderwave', 'spore'].includes(m.id)) ? -130 : 88;
      } else if (SETUP_MOVES.has(m.id)) {
        s = (me.ability === 'unaware' || oppInDanger) ? -90 : (92 + (isStallLike(me) ? 35 : 0));
      } else {
        s = 15;
      }
    }

    if (s > -120) {
      actions.push({ kind: 'move', move: m, oppMoveSlot: mIdx + 1, score: s, label: mvKo });
    }
  }

  // 2. Opponent's realistic switches (especially strong when threatened by KO / OHKO / Unaware / Choice-lock!)
  const oppTrapped = Boolean(opp.trapped);
  if (!oppTrapped) {
    const forceFactor = (myBestVsOpp.ohko ? 130 : 0)
      + (oppInDanger ? 95 : 0)
      + ((opp.boosts?.spa || 0) <= -2 ? 75 : 0)
      + (lockedMoveId && isMoveBlockedByAbility(dex, battle, opp, me, dex.moves.get(lockedMoveId)) ? 140 : 0)
      + (me.ability === 'unaware' && isBoostedSweeper(opp) ? 85 : 0);

    for (let i = 0; i < oppSide.pokemon.length; i++) {
      const cand = oppSide.pokemon[i];
      if (cand.fainted || cand.isActive) continue;
      const candHp = cand.hp / Math.max(1, cand.maxhp);
      const entryPct = hazardEntryPct(dex, cand, oppSide, me);
      if (candHp <= entryPct + 0.03) continue; // won't sack to hazards

      const myDmgToCand = bestDirectDamage(dex, battle, me, cand);
      const candDmgToMe = bestDirectDamage(dex, battle, cand, me);

      let sw = -28 + forceFactor - entryPct * 140;
      // Big incentive to switch to an immunity/resistance against our threat!
      if (myDmgToCand.pct === 0) sw += 125;
      else if (myDmgToCand.pct < 0.3) sw += 70;
      else if (myDmgToCand.pct >= candHp) sw -= 120;

      // Extra bonus if candidate resists our OHKO!
      if (myBestVsOpp.ohko && !myDmgToCand.ohko) sw += 110;
      // Offensive threat back
      sw += Math.min(1.0, candDmgToMe.pct) * 75;
      if (isStallLike(cand) && oppInDanger) sw += 20;

      if (sw > 15) {
        actions.push({
          kind: 'switch',
          mon: cand,
          slot: i + 1,
          score: sw,
          label: `${cand.species.name} 교체`
        });
      }
    }
  }

  if (!actions.length) {
    return [{ kind: 'move', move: null, score: 0, prob: 1, label: '대기' }];
  }

  // Softmax over top K=6 rational actions (temperature = 85 gives realistic sharp-but-uncertain reads)
  actions.sort((a, b) => b.score - a.score);
  const top = actions.slice(0, 6);
  const maxS = top[0].score;
  const temp = 85;
  let sumExp = 0;
  for (const a of top) {
    a._w = Math.exp((a.score - maxS) / temp);
    sumExp += a._w;
  }
  for (const a of top) {
    a.prob = a._w / sumExp;
  }
  return top;
}

// =====================================================================
// SIMULTANEOUS 2-PLAYER PAYOFF EVALUATOR: cell(myAction, oppAction)
// =====================================================================
function evalMatchupQuick(dex, battle, myMon, oppMon, mySide, oppSide) {
  const myHp = myMon.hp / Math.max(1, myMon.maxhp);
  const oppHp = oppMon.hp / Math.max(1, oppMon.maxhp);
  const myBest = bestDirectDamage(dex, battle, myMon, oppMon);
  const oppBest = bestDirectDamage(dex, battle, oppMon, myMon);
  const myFast = getEffSpe(myMon, battle) >= getEffSpe(oppMon, battle);
  let s = 0;
  s += Math.min(1.1, myBest.pct) * (myFast ? 95 : 55);
  s -= Math.min(1.1, oppBest.pct) * (myFast ? 50 : 95);
  if (myBest.ohko && myFast) s += 85;
  if (oppBest.ohko && !myFast) s -= 90;
  if (oppBest.pct === 0) s += 60;
  if (myBest.pct === 0) s -= 60;
  s += (myHp - oppHp) * 35;
  return s;
}

function evalCell(dex, battle, me, opp, myAct, oppAct, mySide, oppSide) {
  const myHpPct = me.hp / Math.max(1, me.maxhp);
  const oppHpPct = opp.hp / Math.max(1, opp.maxhp);

  // ---- CASE A: WE MOVE, OPPONENT SWITCHES (PUNISH THE SWITCH!) ----
  if (myAct.kind === 'move' && oppAct.kind === 'switch') {
    const incoming = oppAct.mon;
    const inHp = incoming.hp / Math.max(1, incoming.maxhp);
    const m = myAct.move;
    const entryLoss = hazardEntryPct(dex, incoming, oppSide, me);
    const effInHp = Math.max(0.01, inHp - entryLoss);

    if (m.category !== 'Status') {
      const d = evalMoveDmg(dex, battle, me, incoming, m, myAct.simTera, null);
      if (m.ohko) {
        if (d.ohkoGuaranteed) return 440; // Devastating read: OHKO lands on incoming switch!
        return -290; // Predicts immunity: DON'T throw Fissure into Flying switch!
      }
      if (d.eff === 0) return -220; // Wasted turn into immunity
      const kills = d.pct >= effInHp;
      let val = Math.min(effInHp, d.pct) * 260 + entryLoss * 120;
      if (kills) val += 260;
      if (m.id === 'knockoff' && incoming.item) val += 105; // Great on switches!
      if (PIVOT_MOVES.has(m.id)) val += 95; // U-turn momentum into switch is gold!
      if (m.id === 'outrage' && (effTypes(incoming).includes('Fairy') || effTypes(incoming).includes('Steel'))) val -= 120;
      return val;
    }

    // Status moves vs predicted switch
    const incBouncer = incoming.ability === 'magicbounce' && !MOLD_BREAKERS.has(me.ability);
    if (incBouncer && STATUS_BOUNCEABLE.has(m.id)) return -280;
    if (m.id === 'stealthrock') return oppSide.sideConditions?.stealthrock ? -350 : 210;
    if (m.id === 'defog') {
      const myBad = Boolean(mySide.sideConditions?.stickyweb || mySide.sideConditions?.toxicspikes || (mySide.sideConditions?.spikes || 0) >= 2);
      return myBad ? 200 : -240;
    }
    if (SETUP_MOVES.has(m.id)) {
      return incoming.ability === 'unaware' ? -120 : 215; // Free setup on predicted switch!
    }
    if (RECOVERY_MOVES.has(m.id)) {
      return myHpPct < 0.72 ? (185 + (0.75 - myHpPct) * 180) : -120;
    }
    return 15;
  }

  // ---- CASE B: WE SWITCH, OPPONENT MOVES (DEFENSIVE READ!) ----
  if (myAct.kind === 'switch' && oppAct.kind === 'move') {
    const incoming = myAct.mon;
    const inHp = incoming.hp / Math.max(1, incoming.maxhp);
    const entryLoss = hazardEntryPct(dex, incoming, mySide, opp);
    if (inHp <= entryLoss + 0.02) return -650;
    const effInHp = inHp - entryLoss;
    const m = oppAct.move;
    let val = -entryLoss * 190 - 20;

    if (m) {
      if (m.category !== 'Status') {
        const d = evalMoveDmg(dex, battle, opp, incoming, m);
        const dmgPct = d.ohkoGuaranteed ? 1.5 : d.pct;
        val -= Math.min(1.5, dmgPct) * 210;
        if (dmgPct === 0) val += 145; // Immunity read!
        else if (dmgPct < 0.25) val += 80; // Resist read!
        if (!survivesHit({ ...incoming, hp: Math.floor(effInHp * incoming.maxhp) }, dmgPct)) val -= 170;
      } else {
        // Opponent clicks a status move into our switch-in!
        const bypass = MOLD_BREAKERS.has(opp.ability);
        if (incoming.ability === 'magicbounce' && !bypass && STATUS_BOUNCEABLE.has(m.id)) {
          val += 245; // Huge read: Magic Bounce reflects it back!
        } else if (incoming.ability === 'goodasgold' && !bypass) {
          val += 195; // Total status immunity!
        } else if (SETUP_MOVES.has(m.id) && incoming.ability === 'unaware' && !bypass) {
          val += 235; // Unaware shuts down setup!
        } else if (STATUS_THREAT_MOVES.has(m.id)) {
          val -= 70;
        }
      }
    }

    // Also include resulting matchup quality
    val += evalMatchupQuick(dex, battle, incoming, opp, mySide, oppSide) * 0.55;
    return val;
  }

  // ---- CASE C: BOTH SWITCH (DOUBLE-SWITCH MATCHUP!) ----
  if (myAct.kind === 'switch' && oppAct.kind === 'switch') {
    const myIn = myAct.mon;
    const oppIn = oppAct.mon;
    const myEntry = hazardEntryPct(dex, myIn, mySide, oppIn);
    const oppEntry = hazardEntryPct(dex, oppIn, oppSide, myIn);
    return (oppEntry - myEntry) * 160 + evalMatchupQuick(dex, battle, myIn, oppIn, mySide, oppSide);
  }

  // ---- CASE D: BOTH MOVE (SIMULTANEOUS CLASH!) ----
  const myM = myAct.move;
  const oppM = oppAct.move;
  const myPrio = PRIORITY_MOVES[myM.id] || 0;
  const oppPrio = oppM ? (PRIORITY_MOVES[oppM.id] || 0) : 0;
  const mySpe = getEffSpe(me, battle);
  const oppSpe = getEffSpe(opp, battle);
  const iGoFirst = myPrio !== oppPrio ? (myPrio > oppPrio) : (mySpe >= oppSpe);

  // Sucker Punch fails against status moves
  const myDmgObj = (myM.category !== 'Status')
    ? ((myM.id === 'suckerpunch' && oppM?.category === 'Status')
      ? { pct: 0, eff: 0, ohkoGuaranteed: false }
      : evalMoveDmg(dex, battle, me, opp, myM, myAct.simTera, null))
    : { pct: 0, eff: 0, ohkoGuaranteed: false };

  const oppDmgObj = (oppM && oppM.category !== 'Status')
    ? ((oppM.id === 'suckerpunch' && myM.category === 'Status')
      ? { pct: 0, eff: 0, ohkoGuaranteed: false }
      : evalMoveDmg(dex, battle, opp, me, oppM, null, myAct.simTera))
    : { pct: 0, eff: 0, ohkoGuaranteed: false };

  const myPct = myDmgObj.ohkoGuaranteed ? 1.5 : myDmgObj.pct;
  const oppPct = oppDmgObj.ohkoGuaranteed ? 1.5 : oppDmgObj.pct;
  const myKills = myPct >= oppHpPct;
  const oppKills = oppPct >= myHpPct;
  const mySurv = survivesHit(me, oppPct);
  const oppSurv = survivesHit(opp, myPct);

  let val = 0;

  if (myM.category !== 'Status') {
    if (myM.ohko) {
      if (myDmgObj.ohkoGuaranteed) {
        val += iGoFirst ? 430 : (mySurv ? 270 : -150);
      } else {
        val -= 500;
      }
    } else if (myDmgObj.eff === 0) {
      val -= 420;
    } else {
      val += Math.min(oppHpPct, myPct) * 240;
      if (myKills && oppSurv === false) val += iGoFirst ? 280 : (mySurv ? 150 : -120);
      if (myM.id === 'knockoff' && opp.item) val += (opp.item === 'airballoon' ? 140 : 68);
      if (PIVOT_MOVES.has(myM.id) && !myKills && mySurv) val += 42;
      if (myM.id === 'outrage' && (effTypes(opp).includes('Fairy') || effTypes(opp).includes('Steel') || !myKills)) val -= 95;
      if (myM.id === 'makeitrain' && (me.boosts?.spa || 0) <= -2 && !myKills) val -= 80;
    }
  } else {
    // My status move
    if (opp.ability === 'magicbounce' && !MOLD_BREAKERS.has(me.ability) && STATUS_BOUNCEABLE.has(myM.id)) {
      val -= 550;
    } else if (myM.id === 'stealthrock') {
      val += oppSide.sideConditions?.stealthrock ? -500 : (175 + (me.item === 'focussash' && me.hp === me.maxhp ? 95 : 0));
    } else if (myM.id === 'defog') {
      const mySc = mySide.sideConditions || {};
      const myBad = Boolean(mySc.stickyweb || mySc.toxicspikes || (mySc.spikes || 0) >= 2 || mySc.stealthrock);
      const oppHasRock = Boolean(oppSide.sideConditions?.stealthrock);
      if (!myBad) val -= 380;
      else if (oppHasRock && !mySc.stickyweb && (mySc.spikes || 0) < 2 && !mySc.toxicspikes) val -= 260;
      else val += 185 + (mySc.stickyweb ? 65 : 0);
    } else if (RECOVERY_MOVES.has(myM.id)) {
      if (myHpPct >= 0.85) val -= 340;
      else if (!mySurv && !iGoFirst) val -= 260;
      else if (myHpPct < 0.6 && oppPct < 0.58) val += 195 + (0.65 - myHpPct) * 240;
      else if (myHpPct < 0.48 && iGoFirst && oppPct < 0.72) val += 165;
      else val -= 15;
    } else if (SETUP_MOVES.has(myM.id)) {
      const anti = (opp.moveSlots || []).some(ms => ANTI_SETUP_MOVES.has(ms.id));
      if (opp.ability === 'unaware' || anti) val -= 240;
      else if (!mySurv || oppPct >= 0.68) val -= 210;
      else val += 135 + (1 - oppPct) * 120;
    }
  }

  // Subtract opponent's action ONLY if opponent survives to execute it (or moves first)
  if (!iGoFirst || !(myKills && !oppSurv)) {
    if (oppM && oppM.category !== 'Status') {
      val -= Math.min(1.4, oppPct) * 155;
      if (oppKills && !mySurv) val -= 150;
    } else if (oppM && oppM.category === 'Status') {
      if (STATUS_THREAT_MOVES.has(oppM.id)) {
        if (me.ability === 'magicbounce' && !MOLD_BREAKERS.has(opp.ability) && STATUS_BOUNCEABLE.has(oppM.id)) val += 155;
        else if (me.ability === 'goodasgold' && !MOLD_BREAKERS.has(opp.ability)) val += 120;
        else val -= 60;
      } else if (SETUP_MOVES.has(oppM.id)) {
        if (me.ability === 'unaware' && !MOLD_BREAKERS.has(opp.ability)) val += 85;
        else val -= 55;
      }
    }
  }

  return val;
}

// =====================================================================
// MAIN ENTRY POINT
// =====================================================================
function chooseProOmniAction(dex, battle, sideKey, req, koDict, BattleCtor = null) {
  const sideIdx = sideKey === 'p2' ? 1 : 0;
  const side = battle.sides[sideIdx];
  const oppSide = battle.sides[1 - sideIdx];
  const me = side.active[0];
  const opp = oppSide.active[0];

  if (!req || !me || !opp) return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);

  // Forced switch (uses full matchup & playbook evaluation)
  if (req.forceSwitch) {
    let bestSw = null;
    for (let i = 0; i < side.pokemon.length; i++) {
      const p = side.pokemon[i];
      if (p.fainted || p.isActive) continue;
      const entryLoss = hazardEntryPct(dex, p, side, opp);
      if ((p.hp / Math.max(1, p.maxhp)) <= entryLoss + 0.02) continue;
      let s = evalMatchupQuick(dex, battle, p, opp, side, oppSide) - entryLoss * 190;
      const spId = p.species?.id || '';
      if (spId === 'excadrill' && !isGrounded(opp) && effTypes(opp).includes('Ghost')) s -= 600;
      if (spId === 'excadrill' && oppHasStrongType(dex, opp, ['Water', 'Fire', 'Fighting'])) s -= 180;
      if (spId === 'clefable' && isBoostedSweeper(opp)) s += 190;
      if (spId === 'gholdengo' && (opp.moveSlots || []).some(ms => STATUS_THREAT_MOVES.has(ms.id))) s += 120;
      if (!bestSw || s > bestSw.score) bestSw = { choice: `switch ${i + 1}`, score: s, mon: p };
    }
    if (bestSw) {
      return { choice: bestSw.choice, reason: `[전천후 예측 AI] 후속 투입 → ${bestSw.mon.species.name} (${Math.round(bestSw.score)}점)` };
    }
    return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);
  }

  const activeReq = req.active?.[0];
  if (!activeReq) return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);

  const oppPreds = predictOpponentActions(dex, battle, opp, me, oppSide, side, koDict);
  const topPred = oppPreds[0];
  const predSummary = oppPreds.slice(0, 2).map(p => `${p.label}(${Math.round(p.prob * 100)}%)`).join(' / ');

  const spId = me.species?.id || '';
  const oppHpPct = opp.hp / Math.max(1, opp.maxhp);
  const aliveMy = side.pokemon.filter(p => !p.fainted).length;
  const aliveOpp = oppSide.pokemon.filter(p => !p.fainted).length;
  const canTera = Boolean(activeReq.canTerastallize && !me.terastallized);
  const teraType = activeReq.canTerastallize || me.teraType;
  const reserveTera = shouldReserveTeraForDragonite(side, me);
  const oppHasFire = oppHasStrongType(dex, opp, ['Fire']);
  const oppHasWater = oppHasStrongType(dex, opp, ['Water']);
  const oppHasFight = oppHasStrongType(dex, opp, ['Fighting']);
  const oppHasElec = oppHasStrongType(dex, opp, ['Electric']);
  const oppHasSaltCure = hasMove(opp, 'saltcure');

  // Build our candidate list: every legal move (normal + Tera) + every legal switch
  const myActions = [];
  activeReq.moves.forEach((rm, idx) => {
    if (rm.disabled || rm.pp <= 0) return;
    const m = dex.moves.get(rm.id);
    if (!m) return;
    const mvKo = koDict.moves?.[m.id] || m.name;
    myActions.push({ kind: 'move', move: m, slot: idx + 1, simTera: null, choice: `move ${idx + 1}`, label: mvKo });
    if (canTera) {
      myActions.push({ kind: 'move', move: m, slot: idx + 1, simTera: teraType, choice: `move ${idx + 1} terastallize`, label: `${mvKo}+테라` });
    }
  });

  if (!activeReq.trapped) {
    for (let i = 0; i < side.pokemon.length; i++) {
      const p = side.pokemon[i];
      if (p.fainted || p.isActive) continue;
      myActions.push({ kind: 'switch', mon: p, slot: i + 1, choice: `switch ${i + 1}`, label: `${p.species.name} 교체` });
    }
  }

  // Evaluate 2-player simultaneous payoff matrix: 0.72 * EV + 0.28 * WeightedWorstCase + PlaybookBias
  const scored = myActions.map(act => {
    let ev = 0;
    let worst = Infinity;
    for (const oa of oppPreds) {
      const cell = evalCell(dex, battle, me, opp, act, oa, side, oppSide);
      ev += oa.prob * cell;
      if (oa.prob >= 0.12 && cell < worst) worst = cell;
    }
    if (!isFinite(worst)) worst = ev;
    let total = 0.72 * ev + 0.28 * worst;

    // Playbook strategic biases (fine-tuning)
    if (act.kind === 'switch') {
      const candId = act.mon.species?.id || '';
      if (candId === 'excadrill' && !isGrounded(opp) && effTypes(opp).includes('Ghost')) total -= 600;
      if (candId === 'excadrill' && (oppHasWater || oppHasFire || oppHasFight)) total -= 165;
      if (candId === 'corviknight' && (oppHasFire || oppHasElec || oppHasSaltCure)) total -= 75;
      if (candId === 'gholdengo' && (oppHasFire || oppHasSaltCure)) total -= 75;
      if (candId === 'clefable' && isBoostedSweeper(opp) && !MOLD_BREAKERS.has(opp.ability)) total += 130;
      // Fire-stacking defense
      if (effTypes(me).includes('Steel') && oppHasFire && ['garchomp', 'dragonite'].includes(candId)) total += 75;
    } else if (act.kind === 'move' && act.simTera) {
      const m = act.move;
      if (m.ohko) {
        total -= 145; // NEVER waste Tera on OHKO moves!
      } else {
        const noTera = evalMoveDmg(dex, battle, me, opp, m, null, null).pct;
        const withTera = evalMoveDmg(dex, battle, me, opp, m, teraType, null).pct;
        const turnsKill = noTera < oppHpPct && withTera >= oppHpPct;
        if (noTera >= oppHpPct) {
          total -= 125; // Already guaranteed KO without Tera
        } else if (spId === 'dragonite' && teraType === 'Normal' && (turnsKill || (aliveOpp <= 2 && m.id === 'extremespeed'))) {
          total += 125; // #1 Priority: Dragonite Tera Normal Extreme Speed!
        } else if (!turnsKill && !reserveTera && aliveMy > 2) {
          total -= 65;
        } else if (reserveTera && aliveMy > 2) {
          total -= 130; // Preserve Tera for Dragonite!
        }
      }
    }

    // Small bonus for Choice Scarf Excadrill preferring normal move when normal move already KOs
    if (act.kind === 'move' && act.move.ohko && topPred.kind === 'move') {
      const hasNormalKill = myActions.some(a => a.kind === 'move' && !a.move.ohko && !a.simTera && evalMoveDmg(dex, battle, me, opp, a.move).pct >= oppHpPct);
      if (hasNormalKill) total -= 190;
    }

    return { ...act, score: total, ev, worst };
  });

  scored.sort((a, b) => b.score - a.score);
  const topMy = scored.slice(0, 5);
  const topOpp = oppPreds.slice(0, 4);
  const searchRes = refineWithEngineSearch(dex, BattleCtor, battle, sideKey, topMy, topOpp, 320);
  const best = searchRes.best || scored[0];
  const simTag = searchRes.usedEngine ? ` · 실엔진 시뮬 ${searchRes.simsRun}회` : '';
  return {
    choice: best.choice,
    reason: `[전천후 예측 AI] ${best.label} (${Math.round(best.score)}점${simTag}) · 예상: ${predSummary}`
  };
}

module.exports = { chooseProOmniAction, predictOpponentActions };
