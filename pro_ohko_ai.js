// Upgraded Pro-Level Minimax + Belief/Playbook AI for HAHAHA_HAHAHA's exclusive team
// Evaluates EVERY legal move (normal + Tera) and EVERY legal switch with 1-ply opponent reply lookahead.

const { getTypeEffectiveness, estimateDamage, chooseAIAction } = require('./ai');

const MOLD_BREAKERS = new Set(['moldbreaker', 'teravolt', 'turboblaze']);
const STATUS_BOUNCEABLE = new Set([
  'stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'toxic', 'thunderwave',
  'willowisp', 'spore', 'sleeppowder', 'leechseed', 'taunt', 'encore', 'roar', 'whirlwind'
]);
const STATUS_THREAT_MOVES = new Set([
  'toxic', 'spore', 'sleeppowder', 'leechseed', 'willowisp', 'thunderwave', 'taunt', 'encore', 'toxicspikes', 'yawn'
]);
const ANTI_SETUP_MOVES = new Set(['haze', 'whirlwind', 'roar', 'encore', 'taunt', 'clearsmog', 'perishsong']);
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
  if (mon.item === 'airballoon') return false;
  return true;
}

function getEffSpe(mon, battle) {
  let s = mon.storedStats?.spe || 100;
  const b = mon.boosts?.spe || 0;
  s *= b >= 0 ? (2 + b) / 2 : 2 / (2 - b);
  if (mon.item === 'choicescarf') s *= 1.5;
  if (mon.status === 'par') s *= 0.5;
  const tr = Boolean(battle?.field?.pseudoWeather?.trickroom);
  return tr ? -s : s;
}

function isStallLike(mon) {
  const id = mon.species?.id || '';
  if (['blissey', 'chansey', 'toxapex', 'dondozo', 'clodsire', 'skarmory', 'corviknight', 'celebi', 'alomomola', 'umbreon', 'quagsire', 'gliscor', 'ferrothorn', 'amoonguss', 'tinglu', 'skeledirge'].includes(id)) return true;
  if (['wonderguard', 'regenerator', 'unaware', 'magicbounce', 'poisonheal', 'furcoat', 'icescales'].includes(mon.ability || '')) return true;
  return false;
}

function isMoveBlockedByAbility(dex, attacker, defender, moveDef) {
  if (!moveDef) return false;
  const bypass = MOLD_BREAKERS.has(attacker.ability);
  if (moveDef.category === 'Status') {
    if (defender.ability === 'goodasgold' && !bypass) return true;
    if (defender.ability === 'magicbounce' && !bypass && STATUS_BOUNCEABLE.has(moveDef.id)) return true;
    return false;
  }
  const eff = getTypeEffectiveness(dex, moveDef.type, defender, attacker, moveDef.id);
  if (eff === 0) return true;
  return false;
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

function evalSingleMoveDmg(dex, battle, atk, def, moveDef, overrideAtkTypes = null, overrideDefTypes = null) {
  if (!moveDef || moveDef.category === 'Status') return { dmg: 0, pct: 0, eff: 0, ohkoGuaranteed: false };
  if (moveDef.ohko) {
    if (canOHKOHit(atk, def, moveDef.id)) {
      return { dmg: def.maxhp, pct: 1.5, eff: 2, ohkoGuaranteed: true };
    }
    return { dmg: 0, pct: 0, eff: 0, ohkoGuaranteed: false };
  }
  // Substitute check (Infiltrator bypasses)
  const res = estimateDamage(dex, battle, atk, def, moveDef, overrideAtkTypes);
  if (overrideDefTypes) {
    // Re-evaluate type multiplier if defending Tera is simulated
    const rawEff = dex.getEffectiveness(moveDef.type, overrideDefTypes);
    const immune = !dex.getImmunity(moveDef.type, overrideDefTypes);
    const oldEff = res.eff || 1;
    const newMult = immune ? 0 : Math.pow(2, rawEff);
    if (newMult === 0) return { dmg: 0, pct: 0, eff: 0, ohkoGuaranteed: false };
    const ratio = newMult / Math.max(0.25, oldEff);
    return { dmg: Math.floor(res.dmg * ratio), pct: res.pct * ratio, eff: newMult, ohkoGuaranteed: false };
  }
  return { ...res, ohkoGuaranteed: false };
}

function bestReplyDamage(dex, battle, opp, target, overrideTargetTypes = null) {
  let best = { dmg: 0, pct: 0, moveId: null, prio: 0, accRisk: false };
  for (const ms of opp.moveSlots || []) {
    if (ms.pp <= 0) continue;
    const m = dex.moves.get(ms.id);
    if (!m || m.category === 'Status') continue;
    const r = evalSingleMoveDmg(dex, battle, opp, target, m, null, overrideTargetTypes);
    // Adjust expected value for Focus Sash / Multiscale
    let effPct = r.pct;
    if (r.ohkoGuaranteed) effPct = 1.5;
    const prio = PRIORITY_MOVES[m.id] || 0;
    const weighted = effPct + (prio > 0 ? 0.08 : 0);
    if (weighted > best.pct) {
      best = {
        dmg: r.dmg,
        pct: effPct,
        rawPct: r.pct,
        moveId: m.id,
        prio,
        accRisk: HIGH_RISK_NOGUARD_MOVES.has(m.id)
      };
    }
  }
  return best;
}

function survivesHit(mon, rawPct) {
  const hpPct = mon.hp / Math.max(1, mon.maxhp);
  if (rawPct < hpPct) return true;
  if (mon.item === 'focussash' && mon.hp === mon.maxhp) return true;
  if (mon.ability === 'multiscale' && mon.hp === mon.maxhp && rawPct * 0.5 < hpPct) return true;
  if (mon.ability === 'sturdy' && mon.hp === mon.maxhp) return true;
  return false;
}

function scoreSwitch(dex, battle, candidate, slotNum, opp, ownSide, currentMe) {
  if (candidate.fainted || candidate.isActive) return -9999;
  const spId = candidate.species?.id || '';
  const oppHpPct = opp.hp / Math.max(1, opp.maxhp);
  const candHpPct = candidate.hp / Math.max(1, candidate.maxhp);
  let score = -20; // slight switching tempo tax

  // Entry hazard damage penalty
  const sc = ownSide.sideConditions || {};
  const hasBoots = candidate.item === 'heavydutyboots' || candidate.ability === 'magicguard';
  if (!hasBoots) {
    if (sc.stealthrock) {
      const rockMult = getTypeEffectiveness(dex, 'Rock', candidate, opp, 'stealthrock');
      const srPct = 0.125 * rockMult;
      score -= srPct * 240;
      if (candHpPct <= srPct + 0.02) return -800; // dies on switch-in!
    }
    if (sc.spikes && isGrounded(candidate)) {
      const spkPct = sc.spikes === 1 ? 0.125 : (sc.spikes === 2 ? 0.167 : 0.25);
      score -= spkPct * 200;
    }
    if (sc.toxicspikes && isGrounded(candidate)) {
      const ct = effTypes(candidate);
      if (!ct.includes('Poison') && !ct.includes('Steel')) score -= 35;
    }
  }

  // Incoming damage from opponent
  const reply = bestReplyDamage(dex, battle, opp, candidate);
  score -= Math.min(1.6, reply.pct) * 145;
  if (reply.pct === 0) score += 95;
  else if (reply.pct < 0.25) score += 55;
  if (!survivesHit(candidate, reply.pct)) score -= 110;

  // Own offensive pressure back
  let myBestPct = 0;
  let hasValidOHKO = false;
  for (const ms of candidate.moveSlots || []) {
    if (ms.pp <= 0) continue;
    const m = dex.moves.get(ms.id);
    if (!m) continue;
    if (m.ohko && canOHKOHit(candidate, opp, m.id)) hasValidOHKO = true;
    const d = evalSingleMoveDmg(dex, battle, candidate, opp, m);
    if (d.pct > myBestPct) myBestPct = d.pct;
  }
  const faster = getEffSpe(candidate, battle) > getEffSpe(opp, battle);
  score += Math.min(1.3, myBestPct) * (faster ? 120 : 65);

  if (hasValidOHKO) {
    const oppRisk = (opp.moveSlots || []).some(ms => HIGH_RISK_NOGUARD_MOVES.has(ms.id));
    score += (faster && !oppRisk) ? 140 : (faster ? 75 : -40);
  }

  // Playbook synergies
  const oppHasStatus = (opp.moveSlots || []).some(ms => STATUS_THREAT_MOVES.has(ms.id));
  if (oppHasStatus && candidate.ability === 'goodasgold' && !MOLD_BREAKERS.has(opp.ability)) score += 115;
  if ((opp.item === 'airballoon' || opp.ability === 'wonderguard') && MOLD_BREAKERS.has(candidate.ability)) score += 135;
  if (spId === 'dragonite' && candidate.hp === candidate.maxhp && oppHpPct <= 0.45) score += 75;
  if (spId === 'kingambit' && oppHpPct <= 0.4 && !isStallLike(opp)) score += 60;
  if (spId === 'excadrill' && !isGrounded(opp) && effTypes(opp).includes('Ghost')) score -= 120;

  // Preserve current low-HP sack if needed
  score += candHpPct * 22;

  // Bonus if currentMon is Choice-locked into useless move or heavily dropped
  if (currentMe && (currentMe.boosts?.spa || 0) <= -2) score += 85;

  return score;
}

function chooseProOhkoAction(dex, battle, sideKey, req, koDict) {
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
      const s = scoreSwitch(dex, battle, side.pokemon[i], i + 1, opp, side, null);
      if (!bestSw || s > bestSw.score) {
        bestSw = { choice: `switch ${i + 1}`, score: s, mon: side.pokemon[i] };
      }
    }
    if (bestSw) {
      return { choice: bestSw.choice, reason: `[프로 AI] 최적 후속 투입 → ${bestSw.mon.species.name} (${Math.round(bestSw.score)}점)` };
    }
    return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);
  }

  const activeReq = req.active?.[0];
  if (!activeReq) return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);

  const myHpPct = me.hp / Math.max(1, me.maxhp);
  const oppHpPct = opp.hp / Math.max(1, opp.maxhp);
  const aliveMy = side.pokemon.filter(p => !p.fainted).length;
  const aliveOpp = oppSide.pokemon.filter(p => !p.fainted).length;
  const iMoveFirst = getEffSpe(me, battle) >= getEffSpe(opp, battle);
  const canTera = Boolean(activeReq.canTerastallize && !me.terastallized);
  const teraType = activeReq.canTerastallize || me.teraType;
  const oppTypes = effTypes(opp);
  const oppIsBouncer = opp.ability === 'magicbounce' && !MOLD_BREAKERS.has(me.ability);
  const oppHasAntiSetup = (opp.moveSlots || []).some(ms => ANTI_SETUP_MOVES.has(ms.id));
  const oppHasStatus = (opp.moveSlots || []).some(ms => STATUS_THREAT_MOVES.has(ms.id));
  const oppSc = oppSide.sideConditions || {};
  const oppReply = bestReplyDamage(dex, battle, opp, me);
  const oppReplyTera = canTera ? bestReplyDamage(dex, battle, opp, me, [teraType]) : oppReply;
  const mySurvives = survivesHit(me, oppReply.pct);
  const mySurvivesTera = canTera && survivesHit(me, oppReplyTera.pct);
  const oppStall = isStallLike(opp);

  const candidates = [];

  // Evaluate EVERY legal move (normal AND Tera)
  activeReq.moves.forEach((rm, idx) => {
    if (rm.disabled || rm.pp <= 0) return;
    const m = dex.moves.get(rm.id);
    if (!m) return;
    const slot = idx + 1;

    const variants = canTera ? [false, true] : [false];
    for (const useTera of variants) {
      const atkTypes = useTera ? [teraType] : null;
      const rep = useTera ? oppReplyTera : oppReply;
      const surv = useTera ? mySurvivesTera : mySurvives;
      const prio = PRIORITY_MOVES[m.id] || 0;
      const goesFirst = prio > 0 ? (prio > rep.prio || (prio === rep.prio && iMoveFirst)) : (rep.prio > 0 ? false : iMoveFirst);

      let score = -999;
      let reason = '';

      if (isMoveBlockedByAbility(dex, me, opp, m)) {
        candidates.push({ choice: useTera ? `move ${slot} terastallize` : `move ${slot}`, score: -900, reason: `${m.name} 무효` });
        continue;
      }

      if (m.category !== 'Status') {
        const d = evalSingleMoveDmg(dex, battle, me, opp, m, atkTypes, null);

        if (m.ohko) {
          if (d.ohkoGuaranteed) {
            score = goesFirst ? 460 : (surv ? 320 : 120);
            if (oppStall || oppHpPct >= 0.7) score += 60;
            reason = `[프로 AI] 노가드 필중 ${koDict.moves?.[m.id] || m.name}!`;
          } else {
            score = -500;
            reason = `${m.name} 무효/비필중`;
          }
        } else if (d.eff === 0) {
          score = -800;
          reason = `${m.name} 무효`;
        } else {
          const kills = d.pct >= oppHpPct;
          // Base damage value
          score = Math.min(oppHpPct, d.pct) * 260;
          if (kills) {
            score += goesFirst ? 310 : (surv ? 190 : 40);
            if (m.id === 'suckerpunch' && oppStall) score -= 180;
            if (m.id === 'suckerpunch' && !oppStall) score += 45;
            if (m.id === 'extremespeed') score += 35;
          } else if (!goesFirst && !surv) {
            // Will die before moving!
            score -= 220;
          } else if (goesFirst && !surv) {
            // Chip damage before fainting
            score -= 40;
          }

          // Specific move tactics
          if (m.id === 'knockoff' && opp.item) {
            score += (opp.item === 'airballoon' ? 140 : 65);
            if (opp.ability === 'wonderguard' && opp.item === 'airballoon') score += 120;
          }
          if (m.id === 'uturn' || m.id === 'voltswitch' || m.id === 'flipturn') {
            if (!kills && oppReply.pct < 0.75) score += 38;
          }
          if (m.id === 'outrage' && (oppTypes.includes('Fairy') || oppTypes.includes('Steel') || !kills)) {
            score -= 95;
          }
          if (m.id === 'dracometeor' && (me.boosts?.spa || 0) <= -2) {
            score -= 130;
          }
          if (m.id === 'suckerpunch' && oppStall) {
            score -= 160;
          }
          if (m.id === 'earthquake' && !isGrounded(opp)) {
            score = -800;
          }
          if (m.id === 'makeitrain' && (me.boosts?.spa || 0) <= -2) {
            score -= 80;
          }

          // Avoid OHKO attack if a regular move already guarantees KO (saves PP + avoids Scarf lock)
          if (kills && m.id === 'suckerpunch' && !oppStall) score += 15;

          // Penalty for letting opponent hit back hard
          score -= Math.min(1.2, rep.pct) * (kills && goesFirst ? 0 : 120);

          reason = `[프로 AI] ${koDict.moves?.[m.id] || m.name} (예상 ${Math.round(d.pct * 100)}%${kills ? ' · KO!' : ''})`;
        }
      } else {
        // Status moves
        if (oppIsBouncer && STATUS_BOUNCEABLE.has(m.id)) {
          score = -900;
          reason = `${m.name} 매직미러 반사 위험`;
        } else if (m.id === 'stealthrock') {
          if (oppSc.stealthrock) {
            score = -900;
          } else {
            score = 135 + aliveOpp * 22;
            if (me.item === 'focussash' && me.hp === me.maxhp) score += 95;
            if (oppStall) score += 60;
            if (!surv && me.item !== 'focussash') score -= 180;
            reason = `[프로 AI] 스텔스록 설치 (${aliveOpp}마리 압박)`;
          }
        } else if (['swordsdance', 'dragondance', 'nastyplot'].includes(m.id)) {
          const boostKey = m.id === 'nastyplot' ? 'spa' : 'atk';
          const curBoost = me.boosts?.[boostKey] || 0;
          if (curBoost >= 2 || opp.ability === 'unaware' || oppHasAntiSetup) {
            score = -250;
          } else if (!surv || rep.pct >= 0.72) {
            score = -200;
          } else {
            score = 115 + (1 - rep.pct) * 140;
            if (oppStall) score += 65;
            if (m.id === 'dragondance' && me.ability === 'multiscale' && me.hp === me.maxhp) score += 90;
            if (m.id === 'nastyplot' && me.ability === 'goodasgold' && oppHasStatus) score += 110;
            reason = `[프로 AI] 안전 랭크업 (${koDict.moves?.[m.id] || m.name})`;
          }
        } else {
          score = 10;
          reason = `[프로 AI] ${koDict.moves?.[m.id] || m.name}`;
        }
      }

      // Tera opportunity cost & tactical bonus (never waste Tera on OHKO or overkill KO!)
      if (useTera) {
        const isOhko = Boolean(m.ohko);
        const rawNoTera = (m.category !== 'Status' && !isOhko)
          ? evalSingleMoveDmg(dex, battle, me, opp, m, null, null).pct
          : 0;
        const rawWithTera = (m.category !== 'Status' && !isOhko)
          ? evalSingleMoveDmg(dex, battle, me, opp, m, [teraType], null).pct
          : 0;
        const savesLife = !mySurvives && mySurvivesTera && !(rawNoTera >= oppHpPct && goesFirst);
        const turnsIntoKill = (m.category !== 'Status' && !isOhko) && (rawNoTera < oppHpPct) && (rawWithTera >= oppHpPct);
        const bigUpgrade = (m.category !== 'Status' && !isOhko) && rawNoTera < oppHpPct && (rawWithTera - rawNoTera >= 0.25);

        if (isOhko) score -= 120; // OHKO damage ignores typing — NEVER waste Tera on Fissure/Horn Drill!
        else if (rawNoTera >= oppHpPct && goesFirst) score -= 110; // Already guaranteed KO without Tera!
        else if (savesLife) score += 105;
        else if (turnsIntoKill) score += 85;
        else if (bigUpgrade && aliveMy <= 4) score += 35;
        else score -= 85; // Preserve Tera!
        if (score > 0 && (savesLife || turnsIntoKill || (bigUpgrade && aliveMy <= 4))) reason += ' + 테라스탈';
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
      const s = scoreSwitch(dex, battle, p, i + 1, opp, side, me);
      candidates.push({
        choice: `switch ${i + 1}`,
        score: s,
        reason: `[프로 AI] 전략 교체 → ${p.species.name} (${Math.round(s)}점)`
      });
    }
  }

  if (!candidates.length) {
    return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0];
}

module.exports = { chooseProOhkoAction };
