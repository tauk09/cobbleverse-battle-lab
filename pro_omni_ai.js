// Dedicated Pro-Level AI for HAHAHA_HAHAHA's exclusive Omni Balance team (hahaha-pro-omni)
// Implements omni_team_playbook.md + 1-ply minimax lookahead, accurate Huge Power/Tera math,
// Tera preservation budget (Dragonite #1 priority), Magic Bounce/Defog discipline,
// Unaware sweeper halting, Recovery timing, No Guard OHKO decision tree, and Fire-stacking defense.

const { getTypeEffectiveness, estimateDamage, chooseAIAction } = require('./ai');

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
  // Psychic Terrain blocks priority against grounded targets
  const prio = PRIORITY_MOVES[moveDef.id] || 0;
  if (prio > 0 && battle?.field?.terrain === 'psychicterrain' && isGrounded(defender)) {
    return true;
  }
  const eff = getTypeEffectiveness(dex, moveDef.type, defender, attacker, moveDef.id);
  return eff === 0;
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

// Accurate damage evaluation fixing ai.js omissions (Huge Power, Pure Power, Adaptability,
// Fur Coat, Ice Scales, correct overrideAttackerTypes argument, and Tera STAB boost)
function evalMoveDmg(dex, battle, atk, def, moveDef, simAtkTera = null, simDefTera = null) {
  if (!moveDef || moveDef.category === 'Status') return { dmg: 0, pct: 0, eff: 0, ohkoGuaranteed: false };
  if (moveDef.ohko) {
    if (canOHKOHit(atk, def, moveDef.id)) {
      return { dmg: def.maxhp, pct: 1.5, eff: 2, ohkoGuaranteed: true };
    }
    return { dmg: 0, pct: 0, eff: 0, ohkoGuaranteed: false };
  }

  // Psychic Terrain blocks priority against grounded target
  const prio = PRIORITY_MOVES[moveDef.id] || 0;
  if (prio > 0 && battle?.field?.terrain === 'psychicterrain' && isGrounded(def)) {
    return { dmg: 0, pct: 0, eff: 0, ohkoGuaranteed: false };
  }

  // Pass simAtkTera properly as 7th arg (overrideAttackerTypes)
  const overrideAtkTypes = simAtkTera ? [simAtkTera] : null;
  let res = estimateDamage(dex, battle, atk, def, moveDef, null, overrideAtkTypes);
  let dmg = res.dmg;
  let eff = res.eff;

  // Apply missing offensive abilities from ai.js
  const isPhys = moveDef.category === 'Physical';
  if (isPhys && (atk.ability === 'hugepower' || atk.ability === 'purepower')) {
    dmg *= 2;
  }
  if (atk.ability === 'adaptability' && (overrideAtkTypes || effTypes(atk)).includes(moveDef.type)) {
    dmg *= 4 / 3;
  }
  // Apply missing defensive abilities from ai.js (unless Mold Breaker)
  const bypass = MOLD_BREAKERS.has(atk.ability) && def.item !== 'abilityshield';
  if (!bypass) {
    if (isPhys && def.ability === 'furcoat') dmg *= 0.5;
    if (!isPhys && def.ability === 'icescales') dmg *= 0.5;
  }
  // Fix Tera STAB upgrade (1.5x -> 2.0x if same as original type)
  if (simAtkTera && moveDef.type === simAtkTera) {
    const baseTypes = atk.species?.types || atk.types || [];
    if (baseTypes.includes(simAtkTera)) {
      dmg *= 4 / 3;
    }
  }
  // Re-evaluate defending Tera simulation
  if (simDefTera) {
    const rawEff = dex.getEffectiveness(moveDef.type, [simDefTera]);
    const immune = !dex.getImmunity(moveDef.type, [simDefTera]);
    let newMult = immune ? 0 : Math.pow(2, rawEff);
    if (!bypass && def.ability === 'wonderguard' && newMult <= 1) newMult = 0;
    if (newMult === 0) return { dmg: 0, pct: 0, eff: 0, ohkoGuaranteed: false };
    const ratio = newMult / Math.max(0.25, eff || 1);
    dmg = Math.floor(dmg * ratio);
    eff = newMult;
  }

  dmg = Math.floor(dmg);
  return { dmg, pct: dmg / Math.max(1, def.maxhp), eff, ohkoGuaranteed: false };
}

function bestReplyDamage(dex, battle, opp, target, simTargetTera = null) {
  let best = { dmg: 0, pct: 0, moveId: null, moveType: null, prio: 0, accRisk: false, isOhko: false };
  for (const ms of opp.moveSlots || []) {
    if (ms.pp <= 0) continue;
    const m = dex.moves.get(ms.id);
    if (!m || m.category === 'Status') continue;
    const r = evalMoveDmg(dex, battle, opp, target, m, null, simTargetTera);
    let effPct = r.ohkoGuaranteed ? 1.5 : r.pct;
    const prio = PRIORITY_MOVES[m.id] || 0;
    const weighted = effPct + (prio > 0 ? 0.08 : 0);
    if (weighted > best.pct) {
      best = {
        dmg: r.dmg,
        pct: effPct,
        moveId: m.id,
        moveType: m.type,
        prio,
        accRisk: HIGH_RISK_NOGUARD_MOVES.has(m.id),
        isOhko: r.ohkoGuaranteed
      };
    }
  }
  return best;
}

function survivesHit(mon, rawPct) {
  const hpPct = mon.hp / Math.max(1, mon.maxhp);
  if (rawPct >= 1.49) return false; // guaranteed OHKO move
  if (rawPct < hpPct) return true;
  if (mon.item === 'focussash' && mon.hp === mon.maxhp) return true;
  if (mon.ability === 'multiscale' && mon.hp === mon.maxhp && rawPct * 0.5 < hpPct) return true;
  if (mon.ability === 'sturdy' && mon.hp === mon.maxhp) return true;
  return false;
}

function shouldReserveTeraForDragonite(side, me) {
  if (me.species?.id === 'dragonite') return false;
  return side.pokemon.some(p =>
    !p.fainted && p.species?.id === 'dragonite' && (p.hp / Math.max(1, p.maxhp)) > 0.25
  );
}

function scoreSwitch(dex, battle, candidate, opp, ownSide, oppSide, currentMe) {
  if (candidate.fainted || candidate.isActive) return -9999;
  const spId = candidate.species?.id || '';
  const oppHpPct = opp.hp / Math.max(1, opp.maxhp);
  const candHpPct = candidate.hp / Math.max(1, candidate.maxhp);
  let score = -22; // base tempo tax

  // Entry hazard damage check
  const sc = ownSide.sideConditions || {};
  const hasBoots = candidate.item === 'heavydutyboots' || candidate.ability === 'magicguard';
  if (!hasBoots) {
    if (sc.stealthrock) {
      const rockMult = getTypeEffectiveness(dex, 'Rock', candidate, opp, 'stealthrock');
      const srPct = 0.125 * rockMult;
      score -= srPct * 240;
      if (candHpPct <= srPct + 0.02) return -850; // faints on entry
    }
    if (sc.spikes && isGrounded(candidate)) {
      const spkPct = sc.spikes === 1 ? 0.125 : (sc.spikes === 2 ? 0.167 : 0.25);
      score -= spkPct * 200;
    }
    if (sc.toxicspikes && isGrounded(candidate)) {
      const ct = effTypes(candidate);
      if (!ct.includes('Poison') && !ct.includes('Steel')) score -= 40;
    }
  }

  // Incoming damage from opponent
  const reply = bestReplyDamage(dex, battle, opp, candidate);
  score -= Math.min(1.6, reply.pct) * 150;
  if (reply.pct === 0) score += 100;
  else if (reply.pct < 0.25) score += 60;
  if (!survivesHit(candidate, reply.pct)) score -= 120;

  // Own offensive pressure back
  let myBestPct = 0;
  let hasValidOHKO = false;
  for (const ms of candidate.moveSlots || []) {
    if (ms.pp <= 0) continue;
    const m = dex.moves.get(ms.id);
    if (!m) continue;
    if (m.ohko && canOHKOHit(candidate, opp, m.id)) hasValidOHKO = true;
    const d = evalMoveDmg(dex, battle, candidate, opp, m);
    if (d.pct > myBestPct) myBestPct = d.pct;
  }
  const faster = getEffSpe(candidate, battle) > getEffSpe(opp, battle);
  score += Math.min(1.3, myBestPct) * (faster ? 125 : 65);

  // ===== OMNI PLAYBOOK ROLE SYNERGIES =====
  const oppHasStatus = (opp.moveSlots || []).some(ms => STATUS_THREAT_MOVES.has(ms.id));
  const oppIsBoosted = isBoostedSweeper(opp);
  const oppHasSaltCure = hasMove(opp, 'saltcure');
  const oppHasFire = oppHasStrongType(dex, opp, ['Fire']);
  const oppHasElec = oppHasStrongType(dex, opp, ['Electric']);
  const oppHasWater = oppHasStrongType(dex, opp, ['Water']);
  const oppHasFight = oppHasStrongType(dex, opp, ['Fighting']);
  const oppHasIce = oppHasStrongType(dex, opp, ['Ice']);
  const oppHasRock = oppHasStrongType(dex, opp, ['Rock']);
  const oppHasSteel = oppHasStrongType(dex, opp, ['Steel']);
  const oppHasPoison = oppHasStrongType(dex, opp, ['Poison']);

  // 1. Garchomp (Mold Breaker + Sash): Wonder Guard / Magic Bounce / Air Balloon / Fire sponge
  if (spId === 'garchomp') {
    if (opp.ability === 'wonderguard' || opp.ability === 'magicbounce') score += 135;
    if (oppHasFire && !oppHasIce) score += 45;
  }

  // 2. Corviknight (Magic Bounce): deflect status/hazards, avoid Electric/Fire/Ice/Rock
  if (spId === 'corviknight') {
    if (oppHasStatus && !MOLD_BREAKERS.has(opp.ability)) score += 115;
    if (oppHasFire || oppHasElec) score -= 95;
    if (oppHasIce || oppHasRock) score -= 45;
    if (oppHasSaltCure) score -= 85;
  }

  // 3. Clefable (Unaware): HARD switch-in vs boosted sweepers! Avoid Steel/Poison
  if (spId === 'clefable') {
    if (oppIsBoosted && !MOLD_BREAKERS.has(opp.ability)) score += 210;
    if (opp.item === 'airballoon' && hasMove(candidate, 'knockoff')) score += 65;
    if (oppHasSteel || oppHasPoison) score -= 85;
  }

  // 4. Dragonite (Huge Power + Boots + Tera Normal): finisher & Fire sponge
  if (spId === 'dragonite') {
    if (oppHpPct <= 0.45 && !effTypes(opp).includes('Ghost')) score += 110;
    if (oppHasFire && !oppHasIce && !oppHasRock) score += 55;
    if (oppHasSaltCure) score += 35; // quick KO answer
  }

  // 5. Excadrill (No Guard + Scarf): strict entry conditions!
  if (spId === 'excadrill') {
    if (!isGrounded(opp) && effTypes(opp).includes('Ghost')) return -600; // NEVER switch in vs ungrounded Ghost
    if (oppHasWater || oppHasFire || oppHasFight) score -= 180; // No Guard guarantees 100% hit on weakness!
    if (hasValidOHKO) {
      const oppRisk = (opp.moveSlots || []).some(ms => HIGH_RISK_NOGUARD_MOVES.has(ms.id));
      score += (faster && !oppRisk) ? 155 : (faster ? 65 : -70);
    }
    if (oppHasSaltCure) score += 55; // fast OHKO answer to slow Garganacl
  }

  // 6. Gholdengo (Good as Gold): status stall counter, avoid Ground/Fire/Dark/Ghost/Salt Cure
  if (spId === 'gholdengo') {
    if (oppHasStatus && !MOLD_BREAKERS.has(opp.ability)) score += 140;
    if (oppHasFire) score -= 75;
    if (oppHasSaltCure) score -= 90;
    if (isStallLike(opp) && !oppHasSaltCure) score += 70;
  }

  // Fire-stacking defense: if current mon is Steel and Fire threat is active, boost non-Steel switches
  if (currentMe) {
    const curTypes = effTypes(currentMe);
    if (curTypes.includes('Steel') && oppHasFire) {
      if (['garchomp', 'dragonite'].includes(spId)) score += 85;
    }
    // Choice-lock / stat drop escape
    if ((currentMe.boosts?.spa || 0) <= -2) score += 90;
    if (currentMe.item === 'choicescarf' && currentMe.volatiles?.choicelock) {
      const locked = currentMe.volatiles.choicelock.move;
      if (locked && isMoveBlockedByAbility(dex, battle, currentMe, opp, dex.moves.get(locked))) {
        score += 260;
      }
    }
  }

  // Preserve healthy pivots slightly
  score += candHpPct * 20;
  return score;
}

function chooseProOmniAction(dex, battle, sideKey, req, koDict) {
  const sideIdx = sideKey === 'p2' ? 1 : 0;
  const side = battle.sides[sideIdx];
  const oppSide = battle.sides[1 - sideIdx];
  const me = side.active[0];
  const opp = oppSide.active[0];

  if (!req || !me || !opp) return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);

  // Forced switch
  if (req.forceSwitch) {
    let bestSw = null;
    for (let i = 0; i < side.pokemon.length; i++) {
      const s = scoreSwitch(dex, battle, side.pokemon[i], opp, side, oppSide, null);
      if (!bestSw || s > bestSw.score) {
        bestSw = { choice: `switch ${i + 1}`, score: s, mon: side.pokemon[i] };
      }
    }
    if (bestSw) {
      return { choice: bestSw.choice, reason: `[전천후 AI] 최적 후속 투입 → ${bestSw.mon.species.name} (${Math.round(bestSw.score)}점)` };
    }
    return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);
  }

  const activeReq = req.active?.[0];
  if (!activeReq) return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);

  const spId = me.species?.id || '';
  const myHpPct = me.hp / Math.max(1, me.maxhp);
  const oppHpPct = opp.hp / Math.max(1, opp.maxhp);
  const aliveMy = side.pokemon.filter(p => !p.fainted).length;
  const aliveOpp = oppSide.pokemon.filter(p => !p.fainted).length;
  const iMoveFirst = getEffSpe(me, battle) >= getEffSpe(opp, battle);
  const canTera = Boolean(activeReq.canTerastallize && !me.terastallized);
  const teraType = activeReq.canTerastallize || me.teraType;
  const reserveTera = shouldReserveTeraForDragonite(side, me);
  const oppTypes = effTypes(opp);
  const oppIsBouncer = opp.ability === 'magicbounce' && !MOLD_BREAKERS.has(me.ability);
  const oppHasAntiSetup = (opp.moveSlots || []).some(ms => ANTI_SETUP_MOVES.has(ms.id));
  const oppHasStatus = (opp.moveSlots || []).some(ms => STATUS_THREAT_MOVES.has(ms.id));
  const oppSc = oppSide.sideConditions || {};
  const mySc = side.sideConditions || {};
  const oppReply = bestReplyDamage(dex, battle, opp, me);
  const oppReplyTera = canTera ? bestReplyDamage(dex, battle, opp, me, teraType) : oppReply;
  const mySurvives = survivesHit(me, oppReply.pct);
  const mySurvivesTera = canTera && survivesHit(me, oppReplyTera.pct);
  const oppStall = isStallLike(opp);
  const oppBoosted = isBoostedSweeper(opp);

  const candidates = [];

  // Check if any normal move already guarantees a faster KO (so Choice Scarf Excadrill avoids unnecessary OHKO lock)
  let hasNonOhkoFastKill = false;
  for (const rm of activeReq.moves) {
    if (rm.disabled || rm.pp <= 0) continue;
    const m = dex.moves.get(rm.id);
    if (!m || m.category === 'Status' || m.ohko) continue;
    if (isMoveBlockedByAbility(dex, battle, me, opp, m)) continue;
    const d = evalMoveDmg(dex, battle, me, opp, m);
    const prio = PRIORITY_MOVES[m.id] || 0;
    const gf = prio > 0 ? (prio > oppReply.prio || (prio === oppReply.prio && iMoveFirst)) : (oppReply.prio > 0 ? false : iMoveFirst);
    if (d.pct >= oppHpPct && gf) hasNonOhkoFastKill = true;
  }

  // Evaluate EVERY legal move (normal + Tera)
  activeReq.moves.forEach((rm, idx) => {
    if (rm.disabled || rm.pp <= 0) return;
    const m = dex.moves.get(rm.id);
    if (!m) return;
    const slot = idx + 1;
    const variants = canTera ? [false, true] : [false];

    for (const useTera of variants) {
      const simAtkTera = useTera ? teraType : null;
      const rep = useTera ? oppReplyTera : oppReply;
      const surv = useTera ? mySurvivesTera : mySurvives;
      const prio = PRIORITY_MOVES[m.id] || 0;
      const goesFirst = prio > 0 ? (prio > rep.prio || (prio === rep.prio && iMoveFirst)) : (rep.prio > 0 ? false : iMoveFirst);
      const mvKo = koDict.moves?.[m.id] || m.name;

      if (isMoveBlockedByAbility(dex, battle, me, opp, m)) {
        candidates.push({ choice: useTera ? `move ${slot} terastallize` : `move ${slot}`, score: -900, reason: `${mvKo} 무효` });
        continue;
      }

      let score = -999;
      let reason = '';

      if (m.category !== 'Status') {
        const d = evalMoveDmg(dex, battle, me, opp, m, simAtkTera, null);

        if (m.ohko) {
          if (d.ohkoGuaranteed) {
            // Exact playbook: Fissure for grounded, Horn Drill for Flying/Levitate/Balloon
            score = goesFirst ? 450 : (surv ? 305 : 110);
            if (oppStall || oppHpPct >= 0.65) score += 65;
            if (hasNonOhkoFastKill) score -= 220; // Don't Scarf-lock into OHKO if normal attack already kills!
            if (m.id === 'fissure' && !isGrounded(opp)) score = -850;
            if (m.id === 'horndrill' && oppTypes.includes('Ghost')) score = -850;
            reason = `[전천후 AI] 노가드 필중 ${mvKo}!`;
          } else {
            score = -550;
            reason = `${mvKo} 무효/옹골참`;
          }
        } else if (d.eff === 0) {
          score = -850;
          reason = `${mvKo} 무효`;
        } else {
          const kills = d.pct >= oppHpPct;
          score = Math.min(oppHpPct, d.pct) * 265;
          if (kills) {
            score += goesFirst ? 315 : (surv ? 195 : 40);
            if (m.id === 'extremespeed') score += (spId === 'dragonite' ? 55 : 35);
          } else if (!goesFirst && !surv) {
            score -= 225;
          } else if (goesFirst && !surv) {
            score -= 35;
          }

          // Playbook-specific move adjustments
          if (m.id === 'knockoff' && opp.item) {
            score += (opp.item === 'airballoon' ? 145 : 75);
            if (opp.ability === 'wonderguard' && opp.item === 'airballoon') score += 130;
          }
          if (m.id === 'uturn') {
            if (!kills && oppReply.pct < 0.72) score += 52;
            if (oppHpPct <= 0.2) score -= 20;
          }
          if (m.id === 'outrage' && (oppTypes.includes('Fairy') || oppTypes.includes('Steel') || !kills)) {
            score -= 105;
          }
          if (m.id === 'earthquake' && !isGrounded(opp)) {
            score = -850;
          }
          if (m.id === 'makeitrain' && (me.boosts?.spa || 0) <= -2 && !kills) {
            score -= 85;
          }
          if (m.id === 'fireblast' && (oppTypes.includes('Steel') || oppTypes.includes('Grass') || oppTypes.includes('Bug'))) {
            score += 30;
          }
          if (m.id === 'bravebird' && !kills && myHpPct < 0.35) {
            score -= 60; // avoid recoil suicide
          }

          score -= Math.min(1.2, rep.pct) * (kills && goesFirst ? 0 : 120);
          reason = `[전천후 AI] ${mvKo} (예상 ${Math.round(d.pct * 100)}%${kills ? ' · KO!' : ''})`;
        }
      } else {
        // ===== STATUS MOVES =====
        if (oppIsBouncer && STATUS_BOUNCEABLE.has(m.id)) {
          score = -900;
          reason = `${mvKo} 매직미러 반사 위험`;
        } else if (m.id === 'stealthrock') {
          if (oppSc.stealthrock) {
            score = -900;
          } else {
            score = 155 + aliveOpp * 24;
            if (me.item === 'focussash' && me.hp === me.maxhp) score += 110;
            if (oppStall) score += 55;
            if (!surv && me.item !== 'focussash') score -= 180;
            reason = `[전천후 AI] 틀깨기 스텔스록 설치 (${aliveOpp}마리 압박)`;
          }
        } else if (m.id === 'defog') {
          // Exact playbook rule: NEVER Defog if our Stealth Rock is on opp side, unless my hazards are critical!
          const myBadHazards = Boolean(mySc.stickyweb || mySc.toxicspikes || (mySc.spikes || 0) >= 2 || mySc.stealthrock);
          const oppHasRock = Boolean(oppSc.stealthrock);
          if (!myBadHazards) {
            score = -400;
            reason = '안개제거 불필요';
          } else if (oppHasRock && !mySc.stickyweb && (mySc.spikes || 0) < 2 && !mySc.toxicspikes) {
            score = -260;
            reason = '내 스텔스록 보존(안개제거 금지)';
          } else {
            score = 175 + (mySc.stickyweb ? 65 : 0) + (mySc.toxicspikes ? 50 : 0);
            if (!surv) score -= 140;
            reason = `[전천후 AI] 장판 제거(안개제거)`;
          }
        } else if (RECOVERY_MOVES.has(m.id)) {
          if (myHpPct >= 0.85) {
            score = -350;
          } else if (oppBoosted && me.ability !== 'unaware') {
            score = -180;
          } else if (!surv && !goesFirst) {
            score = -240; // would die before healing
          } else if (myHpPct < 0.6 && rep.pct < 0.58) {
            score = 185 + (0.65 - myHpPct) * 260;
            // Slight Roost caution vs Ground moves
            if (m.id === 'roost' && oppHasStrongType(dex, opp, ['Ground'])) score -= 55;
            reason = `[전천후 AI] 안정 회복 (${mvKo})`;
          } else if (myHpPct < 0.45 && goesFirst && rep.pct < 0.72) {
            score = 165;
            reason = `[전천후 AI] 선공 회복 (${mvKo})`;
          } else {
            score = 15;
          }
        } else if (['swordsdance', 'dragondance', 'nastyplot'].includes(m.id)) {
          const boostKey = m.id === 'nastyplot' ? 'spa' : 'atk';
          const curBoost = me.boosts?.[boostKey] || 0;
          if (curBoost >= 2 || opp.ability === 'unaware' || oppHasAntiSetup) {
            score = -260;
          } else if (!surv || rep.pct >= 0.68) {
            score = -210;
          } else {
            score = 120 + (1 - rep.pct) * 145;
            if (oppStall) score += 65;
            if (m.id === 'nastyplot' && me.ability === 'goodasgold' && oppHasStatus) score += 115;
            reason = `[전천후 AI] 안전 랭크업 (${mvKo})`;
          }
        } else {
          score = 10;
          reason = `[전천후 AI] ${mvKo}`;
        }
      }

      // ===== TERA BUDGET: DRAGONITE #1 PRIORITY =====
      if (useTera) {
        const isOhko = Boolean(m.ohko);
        const rawNoTera = (m.category !== 'Status' && !isOhko)
          ? evalMoveDmg(dex, battle, me, opp, m, null, null).pct
          : 0;
        const rawWithTera = (m.category !== 'Status' && !isOhko)
          ? evalMoveDmg(dex, battle, me, opp, m, teraType, null).pct
          : 0;
        const savesLife = !mySurvives && mySurvivesTera && !(rawNoTera >= oppHpPct && goesFirst);
        const turnsIntoKill = (m.category !== 'Status' && !isOhko) && (rawNoTera < oppHpPct) && (rawWithTera >= oppHpPct);
        const bigUpgrade = (m.category !== 'Status' && !isOhko) && rawNoTera < oppHpPct && (rawWithTera - rawNoTera >= 0.25);

        if (isOhko) {
          score -= 140; // NEVER waste Tera on OHKO moves
        } else if (rawNoTera >= oppHpPct && goesFirst) {
          score -= 130; // Already guaranteed KO without Tera
        } else if (spId === 'dragonite' && teraType === 'Normal' && (turnsIntoKill || savesLife || (aliveOpp <= 2 && m.id === 'extremespeed'))) {
          score += 135; // Playbook #1 priority: Dragonite Tera Normal Extreme Speed!
        } else if (savesLife && (!reserveTera || aliveMy <= 2)) {
          score += 105;
        } else if (turnsIntoKill && (!reserveTera || aliveOpp <= 2)) {
          score += 85;
        } else if (bigUpgrade && !reserveTera && aliveMy <= 3) {
          score += 35;
        } else {
          score -= reserveTera ? 145 : 95; // Strongly preserve Tera for Dragonite!
        }
        if (score > 0 && !isOhko && !(rawNoTera >= oppHpPct && goesFirst) && (savesLife || turnsIntoKill || (spId === 'dragonite' && aliveOpp <= 2))) {
          reason += ' + 테라스탈';
        }
      }

      candidates.push({
        choice: useTera ? `move ${slot} terastallize` : `move ${slot}`,
        score,
        reason: `${reason} (${Math.round(score)}점)`
      });
    }
  });

  // Evaluate EVERY legal switch
  if (!activeReq.trapped) {
    for (let i = 0; i < side.pokemon.length; i++) {
      const p = side.pokemon[i];
      if (p.fainted || p.isActive) continue;
      const s = scoreSwitch(dex, battle, p, opp, side, oppSide, me);
      candidates.push({
        choice: `switch ${i + 1}`,
        score: s,
        reason: `[전천후 AI] 전략 교체 → ${p.species.name} (${Math.round(s)}점)`
      });
    }
  }

  if (!candidates.length) {
    return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0];
}

module.exports = { chooseProOmniAction };
