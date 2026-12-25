// Foul Play-inspired real-engine simultaneous-move search for Node.js pokemon-showdown.
// Clones the live Battle via toJSON/fromJSON inside a strict wall-clock budget, simulates
// the top (our_action x predicted_opponent_action) payoff matrix using the REAL engine
// (exact damage, Magic Bounce, Unaware, Huge Power, Air Balloon, Focus Sash, hazards, Tera),
// and evaluates the resulting board state with a pro positional evaluator.

const MOLD_BREAKERS = new Set(['moldbreaker', 'teravolt', 'turboblaze']);
const WIN_SCORE = 10000;

function isPhysOriented(mon) {
  const atk = mon.storedStats?.atk || 100;
  const spa = mon.storedStats?.spa || 100;
  return atk >= spa;
}

function evalSideValue(dex, side, oppSide) {
  let score = 0;
  const sc = side.sideConditions || {};
  const alive = side.pokemon.filter(p => !p.fainted);
  const oppActive = oppSide.active?.[0];

  for (const p of side.pokemon) {
    if (p.fainted) continue;
    const hpPct = Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxhp)));
    // Non-linear alive + HP value (winning numbers matters!)
    score += 135 + 195 * hpPct;

    // Status penalties
    if (p.status === 'slp') score -= 75;
    else if (p.status === 'frz') score -= 85;
    else if (p.status === 'tox') score -= 58;
    else if (p.status === 'brn') score -= isPhysOriented(p) ? 60 : 22;
    else if (p.status === 'par') score -= 45;
    else if (p.status === 'psn') score -= 28;

    // Item preservation value
    if (p.item === 'focussash' && p.hp === p.maxhp) score += 32;
    else if (p.item === 'airballoon') score += 28;
    else if (p.item === 'heavydutyboots') score += 16;
    else if (p.item === 'leftovers') score += 12;

    // Stat boosts on active (discounted if opponent active has Unaware)
    if (p.isActive && p.boosts) {
      const oppUnaware = oppActive && oppActive.ability === 'unaware' && !MOLD_BREAKERS.has(p.ability);
      if (!oppUnaware) {
        score += (p.boosts.atk || 0) * 38;
        score += (p.boosts.spa || 0) * 38;
        score += (p.boosts.spe || 0) * 42;
        score += (p.boosts.def || 0) * 18;
        score += (p.boosts.spd || 0) * 18;
      }
    }

    // Subtle key-role preservation (matches omni playbook)
    if (p.species?.id === 'dragonite' && hpPct > 0.3) score += 18;
    if (p.ability === 'magicbounce' || p.ability === 'goodasgold') score += 14;
    if (p.ability === 'unaware') score += 12;
  }

  // Hazard penalties
  if (sc.stealthrock) {
    const vulnerable = alive.filter(p => p.item !== 'heavydutyboots' && p.ability !== 'magicguard').length;
    score -= 22 + vulnerable * 12;
  }
  if (sc.spikes) {
    score -= sc.spikes * 26;
  }
  if (sc.toxicspikes) {
    const groundedVuln = alive.filter(p => {
      const t = p.terastallized ? [p.terastallized] : (p.getTypes ? p.getTypes() : (p.species?.types || []));
      return !t.includes('Flying') && !t.includes('Poison') && !t.includes('Steel') && p.item !== 'heavydutyboots';
    }).length;
    score -= groundedVuln * 18;
  }
  if (sc.stickyweb) {
    const webVuln = alive.filter(p => {
      const t = p.terastallized ? [p.terastallized] : (p.getTypes ? p.getTypes() : (p.species?.types || []));
      return !t.includes('Flying') && p.item !== 'heavydutyboots';
    }).length;
    score -= webVuln * 20;
  }

  return score;
}

function evaluateBoardState(dex, battle, mySideIdx) {
  if (!battle) return 0;
  const mySide = battle.sides[mySideIdx];
  const oppSide = battle.sides[1 - mySideIdx];
  if (!mySide || !oppSide) return 0;

  if (battle.ended) {
    const winnerName = battle.winner || '';
    if (!winnerName) return 0;
    return winnerName === mySide.name ? WIN_SCORE : -WIN_SCORE;
  }

  let score = evalSideValue(dex, mySide, oppSide) - evalSideValue(dex, oppSide, mySide);

  // Small active tempo bonus (speed advantage / healthy positioning for next turn)
  const me = mySide.active?.[0];
  const opp = oppSide.active?.[0];
  if (me && !me.fainted && opp && !opp.fainted) {
    const mySpe = (me.storedStats?.spe || 100) * (me.item === 'choicescarf' ? 1.5 : 1) * (me.status === 'par' ? 0.5 : 1);
    const oppSpe = (opp.storedStats?.spe || 100) * (opp.item === 'choicescarf' ? 1.5 : 1) * (opp.status === 'par' ? 0.5 : 1);
    const tr = Boolean(battle.field?.pseudoWeather?.trickroom);
    if ((tr ? -mySpe : mySpe) > (tr ? -oppSpe : oppSpe)) score += 16;
    else score -= 10;

    // Slight penalty if active mon is Choice-locked into a non-existent/immune situation handled next turn
    if (me.volatiles?.choicelock) score -= 8;
  } else if ((!me || me.fainted) && opp && !opp.fainted) {
    // We lost our active (forced switch next turn, opponent has momentum)
    score -= 22;
  } else if (me && !me.fainted && (!opp || opp.fainted)) {
    // Opponent lost their active (we have free momentum!)
    score += 22;
  }

  return score;
}

function canCloneBattle(Battle, battle) {
  return Boolean(Battle && typeof Battle.fromJSON === 'function' && battle && typeof battle.toJSON === 'function');
}

function simulatePair(Battle, battle, mySideKey, myChoice, oppChoice) {
  try {
    const oppSideKey = mySideKey === 'p2' ? 'p1' : 'p2';
    const json = battle.toJSON();
    const clone = Battle.fromJSON(json);
    const myReq = clone.sides[mySideKey === 'p2' ? 1 : 0].activeRequest;
    const oppReq = clone.sides[oppSideKey === 'p2' ? 1 : 0].activeRequest;

    if (oppReq && !oppReq.wait && oppChoice) {
      if (!clone.choose(oppSideKey, oppChoice)) return null;
    }
    if (!clone.ended && myReq && !myReq.wait && myChoice) {
      if (!clone.choose(mySideKey, myChoice)) return null;
    }
    return clone;
  } catch {
    return null;
  }
}

/**
 * Refines top candidate actions using real-engine simulations within a strict time budget.
 * Returns { best, simsRun, usedEngine } where best includes updated score, ev, worst.
 */
function refineWithEngineSearch(dex, Battle, battle, sideKey, myTopActions, oppPreds, timeBudgetMs = 320) {
  if (!canCloneBattle(Battle, battle) || !myTopActions.length || !oppPreds.length) {
    return { best: myTopActions[0], simsRun: 0, usedEngine: false };
  }

  const t0 = Date.now();
  const mySideIdx = sideKey === 'p2' ? 1 : 0;
  const baselineScore = evaluateBoardState(dex, battle, mySideIdx);
  let simsRun = 0;

  const refined = [];
  for (const myAct of myTopActions) {
    let ev = 0;
    let worst = Infinity;
    let simulatedWeight = 0;
    let totalWeight = 0;

    for (const oa of oppPreds) {
      if (Date.now() - t0 > timeBudgetMs) break;
      const oppChoice = oa.kind === 'switch'
        ? `switch ${oa.slot}`
        : (oa.move ? `move ${oa.oppMoveSlot || 1}` : null);
      if (!oppChoice) continue;

      const clone = simulatePair(Battle, battle, sideKey, myAct.choice, oppChoice);
      if (!clone) continue;
      simsRun++;

      const delta = evaluateBoardState(dex, clone, mySideIdx) - baselineScore;
      ev += oa.prob * delta;
      if (oa.prob >= 0.12 && delta < worst) worst = delta;
      simulatedWeight += oa.prob;
      totalWeight += oa.prob;
    }

    if (simulatedWeight > 0.25) {
      // Normalize over simulated probability mass and combine with analytical bias
      const normEv = ev / simulatedWeight;
      const normWorst = isFinite(worst) ? worst : normEv;
      const engineScore = 0.74 * normEv + 0.26 * normWorst;
      // Blend real-engine delta with tactical heuristic prior so Tera/playbook discipline stays sharp
      const blended = engineScore + myAct.score * 0.22;
      refined.push({
        ...myAct,
        engineScore,
        score: blended,
        simulated: true
      });
    } else {
      refined.push({ ...myAct, simulated: false });
    }
  }

  refined.sort((a, b) => b.score - a.score);
  return { best: refined[0], simsRun, usedEngine: simsRun > 0 };
}

module.exports = { evaluateBoardState, refineWithEngineSearch, canCloneBattle };
