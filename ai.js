/**
 * Smart Tactical AI tailored for Gen 9 + Custom-Ability (Wonder Guard / Magic Bounce /
 * Corrosion / Mold Breaker / Regenerator) singles battles.
 * Reads the live Showdown Battle object + side request to pick optimal moves,
 * Tera activations, and switches with Korean tactical reasoning.
 */

const MOLD_BREAKERS = new Set(['moldbreaker', 'teravolt', 'turboblaze']);
const IGNORE_ABILITY_MOVES = new Set(['sunsteelstrike', 'moongeistbeam', 'photongeyser']);
const BOUNCED_STATUS_CATEGORIES = new Set(['stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'toxic', 'thunderwave', 'willowisp', 'spore', 'sleeppowder', 'leechseed', 'taunt', 'encore', 'roar', 'whirlwind']);
const RECOVERY_MOVES = new Set(['recover', 'softboiled', 'roost', 'slackoff', 'morningsun', 'synthesis', 'moonlight', 'shoreup', 'milkdrink', 'rest']);
const PIVOT_MOVES = new Set(['uturn', 'voltswitch', 'flipturn', 'partingshot', 'teleport', 'batonpass']);
const SETUP_MOVES = new Set(['swordsdance', 'nastyplot', 'calmmind', 'dragondance', 'quiverdance', 'bulkup', 'irondefense', 'shellsmash']);
const HAZARD_MOVES = new Set(['stealthrock', 'spikes', 'toxicspikes', 'stickyweb']);
const REMOVAL_MOVES = new Set(['defog', 'rapidspin', 'mortalspin', 'tidyup']);
const PROTECT_MOVES = new Set(['protect', 'detect', 'banefulbunker', 'kingsshield', 'spikyshield', 'silktrap']);
const IMMUNE_ABILITIES = {
  Electric: new Set(['voltabsorb', 'lightningrod', 'motordrive']),
  Water: new Set(['waterabsorb', 'stormdrain', 'dryskin']),
  Fire: new Set(['flashfire', 'wellbakedbody']),
  Grass: new Set(['sapsipper']),
  Ground: new Set(['levitate', 'eartheater']),
};

function getEffectiveTypes(pokemon) {
  if (pokemon.terastallized) return [pokemon.terastallized];
  return pokemon.getTypes ? pokemon.getTypes() : pokemon.types;
}

function getTypeEffectiveness(dex, moveType, targetPokemon, attacker, moveId) {
  const ignoreAbility =
    (attacker && MOLD_BREAKERS.has(attacker.ability) && targetPokemon.item !== 'abilityshield') ||
    IGNORE_ABILITY_MOVES.has(moveId);

  const targetAbility = ignoreAbility ? '' : targetPokemon.ability;

  // Air Balloon & Levitate vs Ground
  if (moveType === 'Ground') {
    if (targetPokemon.item === 'airballoon' && !targetPokemon.volatiles?.smackdown) return 0;
    if (targetAbility === 'levitate' || targetAbility === 'eartheater') return 0;
  }
  if (!ignoreAbility && IMMUNE_ABILITIES[moveType]?.has(targetAbility)) {
    return 0;
  }

  const targetTypes = getEffectiveTypes(targetPokemon);
  let mult = 1;
  for (const t of targetTypes) {
    const typeData = dex.types.get(t);
    if (!typeData || !typeData.damageTaken) continue;
    const code = typeData.damageTaken[moveType];
    if (code === 1) mult *= 2;
    else if (code === 2) mult *= 0.5;
    else if (code === 3) {
      // Scrappy / Mind's Eye ignore Ghost immunity for Normal/Fighting
      if (t === 'Ghost' && (moveType === 'Normal' || moveType === 'Fighting') &&
          (attacker?.ability === 'scrappy' || attacker?.ability === 'mindseye')) {
        continue;
      }
      return 0;
    }
  }

  // Wonder Guard blocks anything not super-effective
  if (targetAbility === 'wonderguard' && mult <= 1) {
    return 0;
  }

  return mult;
}

function estimateDamage(dex, battle, attacker, defender, move, overrideMoveType = null, overrideAttackerTypes = null) {
  if (!move || move.category === 'Status') return { dmg: 0, pct: 0, eff: 1 };
  const moveType = overrideMoveType || move.type;
  const eff = getTypeEffectiveness(dex, moveType, defender, attacker, move.id);
  if (eff === 0) return { dmg: 0, pct: 0, eff: 0 };

  // OHKO move evaluation (Fissure / Horn Drill / Sheer Cold / Guillotine) with No Guard synergy
  if (move.ohko) {
    const hasNoGuard = attacker.ability === 'noguard' || defender.ability === 'noguard';
    if ((defender.level || 100) > (attacker.level || 100)) return { dmg: 0, pct: 0, eff: 0 };
    if (defender.ability === 'sturdy' && !MOLD_BREAKERS.has(attacker.ability)) return { dmg: 0, pct: 0, eff: 0 };
    const defTypes = getEffectiveTypes(defender);
    if (move.id === 'sheercold' && defTypes.includes('Ice')) return { dmg: 0, pct: 0, eff: 0 };
    if ((move.id === 'horndrill' || move.id === 'guillotine') && defTypes.includes('Ghost')) return { dmg: 0, pct: 0, eff: 0 };
    if (move.id === 'fissure' && (defTypes.includes('Flying') || defender.ability === 'levitate' || defender.ability === 'eartheater' || defender.item === 'airballoon')) {
      return { dmg: 0, pct: 0, eff: 0 };
    }
    if (hasNoGuard) {
      return { dmg: defender.maxhp, pct: 1.5, eff: 2 };
    }
    // Without No Guard, 30% accuracy expected value
    return { dmg: Math.floor(defender.maxhp * 0.3), pct: 0.3, eff: 1 };
  }

  let basePower = move.basePower || 0;
  if (move.id === 'seismictoss' || move.id === 'nightshade') {
    const dmg = attacker.level || 100;
    return { dmg, pct: dmg / Math.max(1, defender.maxhp), eff: 1 };
  }
  if (move.id === 'ruination' || move.id === 'superfang') {
    const dmg = Math.max(1, Math.floor(defender.hp / 2));
    return { dmg, pct: dmg / Math.max(1, defender.maxhp), eff: 1 };
  }
  if (move.id === 'surgingstrikes') basePower = 75;
  if (move.id === 'knockoff' && defender.item) basePower = 97.5;
  if (move.id === 'hex' && defender.status) basePower = 130;
  if (basePower <= 0) basePower = 60;

  const isPhys = move.category === 'Physical';
  const atkStatKey = isPhys ? 'atk' : 'spa';
  const defStatKey = isPhys ? 'def' : 'spd';

  const atkBoost = attacker.boosts?.[atkStatKey] || 0;
  const defBoost = (defender.ability === 'unaware' && !MOLD_BREAKERS.has(attacker.ability))
    ? 0 : (defender.boosts?.[defStatKey] || 0);
  const boostMult = (b) => b >= 0 ? (2 + b) / 2 : 2 / (2 - b);

  let atk = (attacker.storedStats?.[atkStatKey] || 200) * boostMult(atkBoost);
  let def = (defender.storedStats?.[defStatKey] || 200) * (defender.ability === 'unaware' ? 1 : boostMult(defBoost));
  if (attacker.ability === 'unaware' && isPhys) def = (defender.storedStats?.[defStatKey] || 200);
  if (isPhys && attacker.status === 'brn' && attacker.ability !== 'guts') atk *= 0.5;
  if (defender.item === 'assaultvest' && !isPhys) def *= 1.5;

  const lvl = attacker.level || 100;
  let dmg = Math.floor(Math.floor(Math.floor((2 * lvl) / 5 + 2) * basePower * (atk / Math.max(1, def))) / 50) + 2;

  // STAB
  const attackerTypes = overrideAttackerTypes || getEffectiveTypes(attacker);
  if (attackerTypes.includes(moveType)) {
    dmg *= (attacker.terastallized === moveType && attacker.types?.includes(moveType)) ? 2.0 : 1.5;
  }

  // Weather
  const weather = battle.field?.weather || '';
  if (weather === 'raindance' || weather === 'primordialsea') {
    if (moveType === 'Water') dmg *= 1.5;
    if (moveType === 'Fire') dmg *= 0.5;
  } else if (weather === 'sunnyday' || weather === 'desolateland') {
    if (moveType === 'Fire') dmg *= 1.5;
    if (moveType === 'Water') dmg *= 0.5;
  }

  // Items / abilities
  if (attacker.item === 'lifeorb') dmg *= 1.3;
  if (attacker.item === 'choiceband' && isPhys) dmg *= 1.5;
  if (attacker.item === 'choicespecs' && !isPhys) dmg *= 1.5;
  if (attacker.item === 'blackglasses' && moveType === 'Dark') dmg *= 1.2;
  if (defender.ability === 'multiscale' && defender.hp === defender.maxhp) dmg *= 0.5;
  if (attacker.ability === 'supremeoverlord') {
    const faints = attacker.side.pokemon.filter(p => p.fainted).length;
    dmg *= 1 + 0.1 * Math.min(5, faints);
  }
  if (attacker.ability === 'vesselofruin' && !isPhys) atk *= 0.75;
  if (defender.ability === 'vesselofruin' && !isPhys) dmg *= 0.75;

  dmg = Math.floor(dmg * eff * 0.925);
  return { dmg, pct: dmg / Math.max(1, defender.maxhp), eff };
}

function getBestDamageAgainst(dex, battle, attacker, defender) {
  let best = { pct: 0, eff: 0, moveId: null };
  for (const ms of attacker.moveSlots || []) {
    if (ms.pp <= 0) continue;
    const m = dex.moves.get(ms.id);
    if (!m || m.category === 'Status') continue;
    const res = estimateDamage(dex, battle, attacker, defender, m);
    if (res.pct > best.pct) best = { ...res, moveId: m.id, moveName: m.name };
  }
  return best;
}

function evaluateSwitchCandidate(dex, battle, candidate, opp, ownSide) {
  if (candidate.fainted || candidate.isActive) return -9999;
  let score = 0;

  // Hazard entry penalty
  const hasBoots = candidate.item === 'heavydutyboots' || candidate.ability === 'magicguard';
  if (!hasBoots) {
    if (ownSide.sideConditions?.stealthrock) {
      const rockEff = getTypeEffectiveness(dex, 'Rock', candidate, null, 'stealthrock');
      // Don't count wonder guard for stealth rock
      const rawTypes = getEffectiveTypes(candidate);
      let rawMult = 1;
      for (const t of rawTypes) {
        const c = dex.types.get(t)?.damageTaken?.Rock;
        if (c === 1) rawMult *= 2;
        else if (c === 2) rawMult *= 0.5;
      }
      const srPct = 0.125 * rawMult;
      if (candidate.hp / candidate.maxhp <= srPct + 0.02) return -500;
      score -= srPct * 80;
      void rockEff;
    }
    if (ownSide.sideConditions?.toxicspikes && !candidate.types.includes('Poison') && !candidate.types.includes('Steel') && !candidate.status && candidate.item !== 'airballoon' && candidate.ability !== 'levitate') {
      score -= 22;
    }
  }

  // Offensive capability vs opponent
  const myBest = getBestDamageAgainst(dex, battle, candidate, opp);
  const oppBest = getBestDamageAgainst(dex, battle, opp, candidate);

  score += Math.min(120, myBest.pct * 100);
  score -= Math.min(140, oppBest.pct * 115);

  // Huge bonus for walling opponent (e.g. Wonder Guard that opp can't hit)
  if (oppBest.pct === 0) score += 95;
  // Bonus if we can break Wonder Guard
  if (opp.ability === 'wonderguard') {
    if (MOLD_BREAKERS.has(candidate.ability)) score += 65;
    if (candidate.ability === 'corrosion' && !opp.status && candidate.moveSlots.some(m => m.id === 'toxic')) score += 60;
    if (myBest.eff >= 2) score += 55;
  }

  // HP ratio & status
  score += (candidate.hp / candidate.maxhp) * 25;
  if (candidate.status === 'tox' || candidate.status === 'brn') score -= 18;
  if (candidate.status === 'slp') score -= 28;
  // Prefer faster check
  if ((candidate.storedStats?.spe || 0) > (opp.storedStats?.spe || 0)) score += 12;

  return score;
}

function chooseAIAction(dex, battle, sideId, request, difficulty = 'hard', koDict = null) {
  const side = battle.sides[sideId === 'p1' ? 0 : 1];
  const oppSide = battle.sides[sideId === 'p1' ? 1 : 0];
  const active = side.active[0];
  const opp = oppSide.active[0];

  const getMoveKo = (id, fallback) => koDict?.moves?.[id] || fallback || id;
  const getPokeKo = (mon) => koDict?.species?.[dex.toID(mon.species.name)] || mon.species.name;

  // Handle force switch
  if (request.forceSwitch) {
    const candidates = side.pokemon
      .map((p, idx) => ({ p, idx: idx + 1, score: evaluateSwitchCandidate(dex, battle, p, opp, side) }))
      .filter(c => !c.p.fainted && !c.p.isActive)
      .sort((a, b) => b.score - a.score);
    if (!candidates.length) return { choice: 'pass', reason: '교체 가능한 포켓몬 없음' };
    const pick = difficulty === 'random'
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : candidates[0];
    return {
      choice: `switch ${pick.idx}`,
      reason: `후속 교체: ${getPokeKo(pick.p)} (상성·돌파 점수 ${Math.round(pick.score)})`
    };
  }

  if (!request.active || !request.active[0]) {
    return { choice: 'default', reason: '기본 행동' };
  }

  const reqMoves = request.active[0].moves || [];
  const canTera = !!request.active[0].canTerastallize;
  const trapped = !!request.active[0].trapped;

  if (difficulty === 'random') {
    const usable = reqMoves.map((m, i) => ({ m, i: i + 1 })).filter(x => !x.m.disabled);
    const pick = usable[Math.floor(Math.random() * usable.length)] || { m: { id: 'struggle', move: 'Struggle' }, i: 1 };
    return { choice: `move ${pick.i}`, reason: `무작위 선택: ${getMoveKo(pick.m.id, pick.m.move)}` };
  }

  const oppBest = getBestDamageAgainst(dex, battle, opp, active);
  const myHpPct = active.hp / Math.max(1, active.maxhp);
  const oppHpPct = opp.hp / Math.max(1, opp.maxhp);
  const oppHasMagicBounce = opp.ability === 'magicbounce' && !MOLD_BREAKERS.has(active.ability);
  const oppHasWonderGuard = opp.ability === 'wonderguard';
  const myFaster = (active.storedStats?.spe || 0) >= (opp.storedStats?.spe || 0);
  const hasTeamStatus = side.pokemon.some(p => !p.fainted && (p.status === 'tox' || p.status === 'psn' || p.status === 'brn' || p.status === 'slp' || p.status === 'par'));
  const ownHasHazards = !!(side.sideConditions?.stealthrock || side.sideConditions?.toxicspikes || side.sideConditions?.spikes);
  const oppImmunePoison = !active.ability?.includes('corrosion') && (opp.types.includes('Poison') || opp.types.includes('Steel'));
  const teamRemaining = side.pokemon.filter(p => !p.fainted).length;
  const oppCanStatusBounce = oppHasMagicBounce && opp.item !== 'abilityshield';

  let bestOption = { choice: 'move 1', score: -9999, reason: '기본 공격' };

  // Evaluate moves (with and without Terastallization)
  for (let idx = 0; idx < reqMoves.length; idx++) {
    const rm = reqMoves[idx];
    if (rm.disabled) continue;
    const move = dex.moves.get(rm.id);
    if (!move) continue;

    const teraModes = canTera ? [false, true] : [false];
    for (const useTera of teraModes) {
      let score = 0;
      let reason = '';
      const myTeraType = useTera ? active.teraType : null;
      const myTypesNow = useTera ? [myTeraType] : getEffectiveTypes(active);

      if (move.category === 'Status') {
        if (useTera) score -= 25; // Don't waste Tera on pure status moves unless defensive
        if (BOUNCED_STATUS_CATEGORIES.has(move.id) && oppHasMagicBounce) {
          score -= 180;
          reason = `${getMoveKo(move.id, move.name)} (매직미러 반사 위험 회피)`;
        } else if (move.id === 'toxic') {
          if (opp.status || opp.volatiles?.substitute) score -= 120;
          else if (oppImmunePoison && active.ability !== 'corrosion') score -= 120;
          else {
            score = oppHasWonderGuard ? 115 : (oppHpPct > 0.55 ? 78 : 42);
            if (active.ability === 'corrosion' && (opp.types.includes('Steel') || opp.types.includes('Poison'))) score += 30;
            reason = oppHasWonderGuard ? `맹독으로 불가사의부적 지속 피해 공략` : `상대 내구 붕괴용 맹독`;
          }
        } else if (move.id === 'spore' || move.id === 'sleeppowder') {
          const grassImmune = opp.types.includes('Grass') || opp.item === 'safetygoggles';
          if (opp.status || grassImmune || opp.volatiles?.substitute) score -= 120;
          else {
            score = 105;
            reason = `확정 수면(버섯포자)으로 주도권 확보`;
          }
        } else if (move.id === 'leechseed') {
          if (opp.volatiles?.leechseed || opp.types.includes('Grass') || opp.volatiles?.substitute) score -= 120;
          else {
            score = oppHasWonderGuard ? 105 : 72;
            reason = `씨뿌리기로 지속 피해·회복 확보`;
          }
        } else if (move.id === 'thunderwave') {
          if (opp.status || opp.types.includes('Ground') || opp.types.includes('Electric')) score -= 120;
          else {
            score = (opp.storedStats?.spe || 0) > (active.storedStats?.spe || 0) ? 70 : 35;
            reason = `전기자석파로 스피드 역전`;
          }
        } else if (move.id === 'willowisp') {
          if (opp.status || opp.types.includes('Fire')) score -= 120;
          else {
            score = (opp.storedStats?.atk || 0) >= (opp.storedStats?.spa || 0) ? 72 : 30;
            reason = `도깨비불로 물리 화력 약화`;
          }
        } else if (HAZARD_MOVES.has(move.id)) {
          const layers = side.sideConditions?.[move.id]?.layers || 0;
          const oppHas = oppSide.sideConditions?.[move.id];
          if ((move.id === 'stealthrock' && oppHas) || (move.id === 'toxicspikes' && (oppHas?.layers || 0) >= 2) || (move.id === 'spikes' && (oppHas?.layers || 0) >= 3)) {
            score -= 120;
          } else {
            score = 72 - (battle.turn > 10 ? 20 : 0) - layers * 10;
            if (oppSide.pokemon.some(p => !p.fainted && p.ability === 'wonderguard' && p.item !== 'heavydutyboots')) score += 28;
            reason = `${getMoveKo(move.id, move.name)} 설치로 교체·불가사의부적 압박`;
          }
        } else if (REMOVAL_MOVES.has(move.id)) {
          if (!ownHasHazards && !battle.field?.terrain) score -= 80;
          else {
            score = ownHasHazards ? 82 : 30;
            reason = `설치기/필드 제거`;
          }
        } else if (RECOVERY_MOVES.has(move.id)) {
          if (myHpPct > 0.85) score -= 90;
          else if (myHpPct < 0.50 && oppBest.pct < 0.85) { score = 95; reason = `체력 회복(${Math.round(myHpPct * 100)}%)`; }
          else if (myHpPct < 0.70 && oppBest.pct < 0.55) { score = 68; reason = `안정적 체력 관리`; }
          else score -= 15;
        } else if (move.id === 'wish') {
          if (myHpPct < 0.65 || side.pokemon.some(p => !p.fainted && !p.isActive && p.hp / p.maxhp < 0.55)) {
            score = 78;
            reason = `소원으로 팀 체력 케어`;
          } else score = 20;
        } else if (move.id === 'healbell' || move.id === 'aromatherapy') {
          score = hasTeamStatus ? 92 : -80;
          reason = `치유의방울로 아군 상태이상 해제`;
        } else if (PROTECT_MOVES.has(move.id)) {
          const usedLast = active.volatiles?.protect || active.volatiles?.banefulbunker;
          if (usedLast) score -= 95;
          else if (opp.status === 'tox' || opp.volatiles?.leechseed || side.slotConditions?.[0]?.wish) {
            score = 76;
            reason = `${getMoveKo(move.id, move.name)}으로 턴 벌기/소원 수신`;
          } else if (active.item === 'leftovers' || active.item === 'blacksludge') {
            score = 45;
            reason = `체력 회복 턴 벌기`;
          } else score = 15;
        } else if (move.id === 'substitute') {
          if (active.volatiles?.substitute || myHpPct <= 0.30) score -= 90;
          else if (oppBest.pct < 0.35 || opp.status === 'slp') {
            score = 88;
            reason = `대타출동으로 안전한 기점 확보`;
          } else score = 28;
        } else if (SETUP_MOVES.has(move.id)) {
          const curBoost = (active.boosts?.atk || 0) + (active.boosts?.spa || 0);
          if (curBoost >= 2) score -= 10;
          if (oppBest.pct < 0.40 || opp.status === 'slp') {
            score = 92;
            reason = `${getMoveKo(move.id, move.name)} 랭크업 기점 잡기`;
          } else if (active.item === 'focussash' && myHpPct === 1) {
            score = 76;
            reason = `기합의띠 믿고 랭크업`;
          } else score = 15;
        } else if (move.id === 'raindance') {
          score = (battle.field?.weather === 'raindance') ? -60 : 58;
          reason = `비바라기로 날씨 주도권 확보`;
        } else if (move.id === 'haze') {
          const oppBoostSum = Math.max(0, (opp.boosts?.atk || 0) + (opp.boosts?.spa || 0) + (opp.boosts?.spe || 0));
          score = oppBoostSum >= 2 ? 98 : -50;
          reason = `상대 랭크업 초기화`;
        } else {
          score = 30;
          reason = `${getMoveKo(move.id, move.name)} 사용`;
        }
      } else {
        // Damaging move
        const est = estimateDamage(dex, battle, active, opp, move, null, myTypesNow);
        if (est.eff === 0) {
          score = -150;
          reason = `무효/불가사의부적 차단`;
        } else {
          score = est.pct * 100;
          if (est.pct >= oppHpPct * 0.96) {
            score += myFaster || (move.priority || 0) > 0 ? 75 : 35;
            reason = `${getMoveKo(move.id, move.name)} 확정타(KO) 노림`;
          } else if (move.priority > 0 && oppHpPct < 0.35) {
            score += 48;
            reason = `선공기(${getMoveKo(move.id, move.name)})로 마무리`;
          } else if (est.eff >= 2) {
            score += 20;
            reason = `약점 공략 (${getMoveKo(move.id, move.name)})`;
          } else {
            reason = `${getMoveKo(move.id, move.name)} (예상 ${Math.round(est.pct * 100)}%)`;
          }

          if (PIVOT_MOVES.has(move.id) && teamRemaining > 1) {
            score += 22;
            if (oppBest.pct >= 0.55 && myFaster) score += 25;
            if (active.ability === 'regenerator') score += 20;
            reason = `대면 교체기(${getMoveKo(move.id, move.name)})로 유리한 사이클`;
          }
          if (REMOVAL_MOVES.has(move.id) && ownHasHazards) {
            score += 40;
            reason = `공격과 동시에 설치기 제거`;
          }
          if (move.id === 'knockoff' && opp.item) score += 18;
          if (oppHasWonderGuard && est.eff >= 2) score += 45;
          if (useTera) {
            // Only Tera if it meaningfully secures a KO or fixes a Wonder Guard weakness
            const baseEst = estimateDamage(dex, battle, active, opp, move);
            const rawTypes = getEffectiveTypes(active);
            const oppNowDmg = getBestDamageAgainst(dex, battle, opp, active).pct;
            const savesFromOHKO = oppNowDmg >= myHpPct * 0.9 && active.ability === 'wonderguard';
            if ((est.pct >= oppHpPct && baseEst.pct < oppHpPct) || savesFromOHKO) {
              score += 38;
              reason = `테라스탈(${myTeraType}) + ${getMoveKo(move.id, move.name)} 승부수`;
            } else {
              score -= 32;
            }
          }
        }
      }

      // Hard AI slight noise-free tie-break + incoming danger penalty
      if (difficulty === 'hard' && myHpPct < oppBest.pct && !myFaster && !(move.priority > 0)) {
        score -= 12;
      }
      if (oppCanStatusBounce && move.id === 'thunderwave') score -= 30;

      if (score > bestOption.score) {
        bestOption = {
          choice: `move ${idx + 1}${useTera ? ' terastallize' : ''}`,
          score,
          reason
        };
      }
    }
  }

  // Evaluate switching out (hard/normal AI)
  if (!trapped && teamRemaining > 1) {
    const myBestNow = getBestDamageAgainst(dex, battle, active, opp);
    const shouldConsiderSwitch =
      (myBestNow.pct === 0 && !active.moveSlots.some(ms => ['toxic', 'leechseed', 'spore', 'stealthrock', 'toxicspikes', 'uturn', 'voltswitch'].includes(ms.id))) ||
      (oppBest.pct >= myHpPct * 0.9 && !myFaster && active.item !== 'focussash') ||
      (active.ability === 'regenerator' && myHpPct < 0.65);

    const bestSwitch = side.pokemon
      .map((p, idx) => ({ p, idx: idx + 1, score: evaluateSwitchCandidate(dex, battle, p, opp, side) }))
      .filter(c => !c.p.fainted && !c.p.isActive)
      .sort((a, b) => b.score - a.score)[0];

    if (bestSwitch) {
      let switchBonus = 0;
      if (active.ability === 'regenerator' && myHpPct < 0.6) switchBonus += 25;
      if (myBestNow.pct === 0) switchBonus += 40;
      if (oppBest.pct >= 0.85 && myHpPct > 0.4) switchBonus += 30;
      const adjustedSwitch = bestSwitch.score + switchBonus;
      const threshold = shouldConsiderSwitch ? bestOption.score + 5 : bestOption.score + 42;
      if (adjustedSwitch > threshold && (difficulty === 'hard' || adjustedSwitch > 55)) {
        bestOption = {
          choice: `switch ${bestSwitch.idx}`,
          score: adjustedSwitch,
          reason: `불리한 대면 회피 → ${getPokeKo(bestSwitch.p)} 교체`
        };
      }
    }
  }

  return bestOption;
}

module.exports = { chooseAIAction, estimateDamage, getTypeEffectiveness };
