// Pro-level Playbook AI exclusively for HAHAHA_HAHAHA's private opponent:
// 노가드 일격기 하이퍼 오펜스 (Garchomp / Excadrill / Kingambit / Dragapult / Gholdengo / Dragonite)
// Implements rules from e245ee5d team_ai_playbook.md

const { getTypeEffectiveness, estimateDamage, chooseAIAction } = require('./ai');

const MOLD_BREAKERS = new Set(['moldbreaker', 'teravolt', 'turboblaze']);
const STATUS_BOUNCEABLE = new Set([
  'stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'toxic', 'thunderwave',
  'willowisp', 'spore', 'sleeppowder', 'leechseed', 'taunt', 'encore', 'roar', 'whirlwind'
]);
const STATUS_THREAT_MOVES = new Set([
  'toxic', 'spore', 'sleeppowder', 'leechseed', 'willowisp', 'thunderwave', 'taunt', 'encore', 'toxicspikes'
]);
const HIGH_RISK_NOGUARD_MOVES = new Set([
  'focusblast', 'fireblast', 'hurricane', 'stoneedge', 'hydropump', 'blizzard', 'thunder', 'dynamicpunch', 'zapcannon'
]);
const PRIORITY_MOVES = new Set(['suckerpunch', 'extremespeed', 'machpunch', 'aquajet', 'jetpunch', 'bulletpunch', 'iceshard', 'shadowsneak', 'thunderclap', 'grassyglide', 'firstimpression']);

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

function effSpe(mon) {
  let s = mon.storedStats?.spe || 100;
  const b = mon.boosts?.spe || 0;
  s *= b >= 0 ? (2 + b) / 2 : 2 / (2 - b);
  if (mon.item === 'choicescarf') s *= 1.5;
  if (mon.status === 'par') s *= 0.5;
  return s;
}

function isStallLike(mon) {
  const id = mon.species?.id || '';
  if (['blissey', 'chansey', 'toxapex', 'dondozo', 'clodsire', 'skarmory', 'corviknight', 'celebi', 'alomomola', 'umbreon', 'quagsire', 'gliscor', 'ferrothorn', 'amoonguss'].includes(id)) return true;
  const ab = mon.ability || '';
  if (['wonderguard', 'regenerator', 'unaware', 'magicbounce', 'poisonheal', 'furcoat', 'icescales'].includes(ab)) return true;
  return false;
}

function oppHasStatusMove(opp) {
  return (opp.moveSlots || []).some(ms => STATUS_THREAT_MOVES.has(ms.id));
}

function oppHasHighRiskMove(opp) {
  return (opp.moveSlots || []).some(ms => HIGH_RISK_NOGUARD_MOVES.has(ms.id));
}

function bestDamage(dex, battle, atk, def) {
  let best = { dmg: 0, pct: 0, eff: 0, moveId: null };
  for (const ms of atk.moveSlots || []) {
    if (ms.pp <= 0) continue;
    const m = dex.moves.get(ms.id);
    if (!m || m.category === 'Status' || m.ohko) continue;
    const r = estimateDamage(dex, battle, atk, def, m);
    if (r.pct > best.pct) best = { ...r, moveId: m.id, moveName: m.name };
  }
  return best;
}

function pickBestOHKO(dex, me, opp) {
  const hasNoGuard = me.ability === 'noguard' || opp.ability === 'noguard';
  if (!hasNoGuard) return null;
  if ((opp.level || 100) > (me.level || 100)) return null;
  if (opp.ability === 'sturdy' && !MOLD_BREAKERS.has(me.ability)) return null;
  const oppTypes = effTypes(opp);
  const grounded = isGrounded(opp);
  const isGhost = oppTypes.includes('Ghost');
  const hasFissure = (me.moveSlots || []).some(ms => ms.id === 'fissure' && ms.pp > 0);
  const hasHornDrill = (me.moveSlots || []).some(ms => ms.id === 'horndrill' && ms.pp > 0);

  // §3-2 Excadrill OHKO Decision Tree
  if (grounded && !isGhost && hasFissure) {
    return { id: 'fissure', reason: '[프로 AI · 몰드류] 노가드 필중 땅가르기(지상·비고스트)' };
  }
  if (!grounded && !isGhost && hasHornDrill) {
    return { id: 'horndrill', reason: '[프로 AI · 몰드류] 상대 지면 면역(비행/부유/풍선) → 노가드 필중 뿔드릴!' };
  }
  if (isGhost && grounded && hasFissure) {
    return { id: 'fissure', reason: '[프로 AI · 몰드류] 고스트 타입(뿔드릴 무효) → 노가드 필중 땅가르기!' };
  }
  return null;
}

function chooseProSwitch(dex, battle, side, opp, reasonTag = '') {
  const oppBest = (c) => bestDamage(dex, battle, opp, c).pct;
  const candidates = [];
  for (let i = 0; i < side.pokemon.length; i++) {
    const p = side.pokemon[i];
    if (p.fainted || p.isActive) continue;
    const spId = p.species?.id || '';
    let score = 0;

    // Hazard entry safety
    const hasBoots = p.item === 'heavydutyboots' || p.ability === 'magicguard';
    const sc = side.sideConditions || {};
    if (sc.stealthrock && !hasBoots) {
      const rockEff = getTypeEffectiveness(dex, 'Rock', p, opp, 'stealthrock');
      score -= 18 * rockEff;
    }

    // §5 Switch rules
    // 1. Immunity / resistance to opponent attacks
    const dmgPct = oppBest(p);
    score -= dmgPct * 120;
    if (dmgPct === 0) score += 90;
    else if (dmgPct < 0.25) score += 50;

    // 2. Status threat -> Gholdengo (Good as Gold)
    if (oppHasStatusMove(opp) && spId === 'gholdengo' && !MOLD_BREAKERS.has(opp.ability)) {
      score += 110;
    }

    // 3. Balloon / Wonder Guard -> Kingambit (Mold Breaker + Knock Off)
    if ((opp.item === 'airballoon' || opp.ability === 'wonderguard') && MOLD_BREAKERS.has(p.ability)) {
      score += 120;
    }

    // 4. Priority finisher needed -> Dragonite (Extreme Speed) / Kingambit (Sucker Punch)
    if (opp.hp / Math.max(1, opp.maxhp) <= 0.4) {
      if (spId === 'dragonite' && (p.moveSlots || []).some(ms => ms.id === 'extremespeed' && ms.pp > 0)) score += 65;
      if (spId === 'kingambit' && (p.moveSlots || []).some(ms => ms.id === 'suckerpunch' && ms.pp > 0)) score += 55;
    }

    // 5. Excadrill preservation rule: avoid high-accuracy dangerous moves due to No Guard
    if (spId === 'excadrill') {
      if (oppHasHighRiskMove(opp)) score -= 95;
      if (!isGrounded(opp) && effTypes(opp).includes('Ghost')) score -= 110;
      const ohko = pickBestOHKO(dex, p, opp);
      if (ohko && !oppHasHighRiskMove(opp)) score += 75;
    }

    // 6. Dragonite multiscale preservation
    if (spId === 'dragonite' && p.hp === p.maxhp) score += 25;

    // 7. Sacrificial low-HP fallback bonus
    score += (p.hp / Math.max(1, p.maxhp)) * 30;

    candidates.push({ slot: i + 1, p, score });
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.score - a.score);
  const pick = candidates[0];
  return {
    choice: `switch ${pick.slot}`,
    score: pick.score,
    reason: `[프로 AI] ${reasonTag ? reasonTag + ' → ' : ''}${pick.p.species.name} 교체`
  };
}

function chooseProOhkoAction(dex, battle, sideKey, req, koDict) {
  const sideIdx = sideKey === 'p2' ? 1 : 0;
  const side = battle.sides[sideIdx];
  const oppSide = battle.sides[1 - sideIdx];
  const me = side.active[0];
  const opp = oppSide.active[0];

  if (!req || !me || !opp) return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);

  // Forced switch after faint / pivot
  if (req.forceSwitch) {
    const sw = chooseProSwitch(dex, battle, side, opp, '후속 투입');
    return sw || chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);
  }

  const activeReq = req.active?.[0];
  if (!activeReq) return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);

  const moves = activeReq.moves.map((rm, idx) => ({
    slot: idx + 1,
    id: rm.id,
    name: rm.move,
    pp: rm.pp,
    disabled: !!rm.disabled,
    def: dex.moves.get(rm.id)
  })).filter(m => !m.disabled && m.pp > 0);

  if (!moves.length) return chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);

  const spId = me.species?.id || '';
  const oppSpId = opp.species?.id || '';
  const oppTypes = effTypes(opp);
  const myHpPct = me.hp / Math.max(1, me.maxhp);
  const oppHpPct = opp.hp / Math.max(1, opp.maxhp);
  const iMoveFirst = effSpe(me) >= effSpe(opp);
  const aliveCount = side.pokemon.filter(p => !p.fainted).length;
  const canTera = Boolean(activeReq.canTerastallize && !me.terastallized);
  const oppThreat = bestDamage(dex, battle, opp, me);
  const myBest = bestDamage(dex, battle, me, opp);
  const oppIsBouncer = opp.ability === 'magicbounce' && !MOLD_BREAKERS.has(me.ability);
  const oppHasSash = me.item === 'focussash' && me.hp === me.maxhp;
  const canSurvive = (oppThreat.pct < 0.98) || oppHasSash || (me.ability === 'multiscale' && me.hp === me.maxhp && oppThreat.pct < 1.9);

  const findMove = (id) => moves.find(m => m.id === id);

  // §7 Tera helper: preserve until <=4 alive unless immediate lethal threat
  const maybeTera = (mv, reason, urgent = false) => {
    const shouldTera = canTera && (urgent || aliveCount <= 4);
    if (shouldTera) {
      return { choice: `move ${mv.slot} terastallize`, reason: `${reason} (+테라스탈!)` };
    }
    return { choice: `move ${mv.slot}`, reason };
  };

  // === STEP 1: Guaranteed KO with faster move ===
  if (iMoveFirst && myBest.moveId && myBest.pct >= 0.98) {
    const mv = findMove(myBest.moveId);
    if (mv) return { choice: `move ${mv.slot}`, reason: `[프로 AI] 확정 선공 KO (${mv.name})` };
  }

  // === STEP 2: Priority KO (Sucker Punch / Extreme Speed) ===
  const prioMoves = moves.filter(m => PRIORITY_MOVES.has(m.id));
  for (const pm of prioMoves) {
    const est = estimateDamage(dex, battle, me, opp, pm.def);
    if (est.pct >= oppHpPct && !(pm.id === 'suckerpunch' && isStallLike(opp))) {
      return maybeTera(pm, `[프로 AI] 선공기 확정 마무리 (${pm.name})`, true);
    }
  }

  // === STEP 3: Pokémon-Specific Playbook Cards (§3) ===

  // 3-1. Garchomp (Mold Breaker, Focus Sash) — Lead
  if (spId === 'garchomp') {
    const sr = findMove('stealthrock');
    const oppSc = oppSide.sideConditions || {};
    if (sr && !oppSc.stealthrock && !oppIsBouncer && (oppHasSash || isStallLike(opp) || oppThreat.pct < 0.85)) {
      return { choice: `move ${sr.slot}`, reason: '[프로 AI · 한카리아스] 기합의띠 신뢰 → 스텔스록 최우선 설치' };
    }
    // Avoid Outrage vs Fairy/Steel or non-KO
    const eq = findMove('earthquake');
    if (eq && isGrounded(opp)) {
      const eqEst = estimateDamage(dex, battle, me, opp, eq.def);
      if (eqEst.eff > 0 && eqEst.pct >= 0.3) {
        return { choice: `move ${eq.slot}`, reason: '[프로 AI · 한카리아스] 지면 주력 지진 압박' };
      }
    }
    const ff = findMove('firefang');
    if (ff && oppTypes.some(t => ['Steel', 'Grass', 'Bug', 'Ice'].includes(t))) {
      return { choice: `move ${ff.slot}`, reason: '[프로 AI · 한카리아스] 상성 타점 불꽃엄니' };
    }
    const outrage = findMove('outrage');
    if (outrage && !oppTypes.some(t => ['Fairy', 'Steel'].includes(t))) {
      const oEst = estimateDamage(dex, battle, me, opp, outrage.def);
      if (oEst.pct >= oppHpPct * 0.9) {
        return { choice: `move ${outrage.slot}`, reason: '[프로 AI · 한카리아스] 역린 확정 돌파' };
      }
    }
    if (me.item !== 'focussash' && myHpPct < 0.5 && myBest.moveId) {
      const mv = findMove(myBest.moveId);
      if (mv) return { choice: `move ${mv.slot}`, reason: '[프로 AI · 한카리아스] 기합의띠 소모 후 마지막 타격' };
    }
  }

  // 3-2. Excadrill (No Guard, Choice Scarf) — OHKO Specialist
  if (spId === 'excadrill') {
    const ohko = pickBestOHKO(dex, me, opp);
    if (ohko && !activeReq.trapped) {
      const mv = findMove(ohko.id);
      if (mv) {
        // Respect No Guard risk only if opponent is faster & can OHKO
        if (!iMoveFirst && oppHasHighRiskMove(opp) && oppThreat.pct >= myHpPct) {
          const sw = chooseProSwitch(dex, battle, side, opp, '노가드 필중 고화력 회피');
          if (sw) return sw;
        }
        return { choice: `move ${mv.slot}`, reason: ohko.reason };
      }
    }
    // Ghost + Ground-immune -> Switch out!
    if (!isGrounded(opp) && oppTypes.includes('Ghost') && !activeReq.trapped) {
      const sw = chooseProSwitch(dex, battle, side, opp, '고스트+지면면역 → 몰드류 보존');
      if (sw) return sw;
    }
    // Sturdy -> Iron Head (no OHKO)
    if (opp.ability === 'sturdy') {
      const ih = findMove('ironhead');
      if (ih) return { choice: `move ${ih.slot}`, reason: '[프로 AI · 몰드류] 옹골참 확인 → 일격기 금지, 아이언헤드' };
    }
  }

  // 3-3. Kingambit (Mold Breaker, Black Glasses) — Balloon Remover & Finisher
  if (spId === 'kingambit') {
    const ko = findMove('knockoff');
    if (ko && (opp.item === 'airballoon' || (opp.item && isStallLike(opp)))) {
      return { choice: `move ${ko.slot}`, reason: '[프로 AI · 대도각참] 틀깨기 + 탁쳐서떨구기로 풍선/도구 제거!' };
    }
    const sd = findMove('swordsdance');
    if (sd && isStallLike(opp) && (me.boosts?.atk || 0) < 2 && oppThreat.pct < 0.35) {
      return { choice: `move ${sd.slot}`, reason: '[프로 AI · 대도각참] 스톨 상대 안전 칼춤' };
    }
    const ih = findMove('ironhead');
    if (ih && oppTypes.some(t => ['Fairy', 'Ice'].includes(t))) {
      return { choice: `move ${ih.slot}`, reason: '[프로 AI · 대도각참] 페어리/얼음 타점 아이언헤드' };
    }
    const sp = findMove('suckerpunch');
    if (sp && !isStallLike(opp) && oppThreat.pct >= myHpPct * 0.6 && !iMoveFirst) {
      return maybeTera(sp, '[프로 AI · 대도각참] 상대 공격 예측 기습', oppHpPct < 0.5);
    }
  }

  // 3-4. Dragapult (Infiltrator, Choice Specs) — Fast Special Pivot
  if (spId === 'dragapult') {
    // Reset Draco Meteor drop by switching
    if ((me.boosts?.spa || 0) <= -2 && !activeReq.trapped) {
      const sw = chooseProSwitch(dex, battle, side, opp, '용성군 특공 하락 초기화');
      if (sw) return sw;
    }
    const sb = findMove('shadowball');
    if (sb && oppTypes.some(t => ['Ghost', 'Psychic'].includes(t))) {
      return maybeTera(sb, '[프로 AI · 드래펄트] 틈새포착 섀도볼 폭격');
    }
    const ut = findMove('uturn');
    if (ut && myBest.pct < 0.4 && oppThreat.pct < 0.8) {
      return { choice: `move ${ut.slot}`, reason: '[프로 AI · 드래펄트] 불리한 대면 유턴 피벗' };
    }
  }

  // 3-5. Gholdengo (Good as Gold, Air Balloon) — Status Immune
  if (spId === 'gholdengo') {
    const np = findMove('nastyplot');
    if (np && (isStallLike(opp) || oppHasStatusMove(opp)) && (me.boosts?.spa || 0) < 2 && oppThreat.pct < 0.45) {
      return { choice: `move ${np.slot}`, reason: '[프로 AI · 골덴고] 황금몸 변화기 면역 활용 → 나쁜음모' };
    }
    if (me.item !== 'airballoon' && oppTypes.includes('Ground') && !activeReq.trapped) {
      const sw = chooseProSwitch(dex, battle, side, opp, '풍선 파손 → 땅 약점 회피');
      if (sw) return sw;
    }
    const mir = findMove('makeitrain');
    if (mir && (me.boosts?.spa || 0) >= 0) {
      const est = estimateDamage(dex, battle, me, opp, mir.def);
      if (est.eff >= 1 && est.pct >= 0.35) {
        return { choice: `move ${mir.slot}`, reason: '[프로 AI · 골덴고] 골드러시 주력 압박' };
      }
    }
  }

  // 3-6. Dragonite (Multiscale, Heavy-Duty Boots) — Sweeper/Closer
  if (spId === 'dragonite') {
    const dd = findMove('dragondance');
    if (dd && (me.boosts?.spe || 0) < 1 && canSurvive && oppThreat.pct < 0.85) {
      return maybeTera(dd, '[프로 AI · 망나뇽] 멀티스케일 안전 용의춤', false);
    }
    const es = findMove('extremespeed');
    if (es && (me.boosts?.atk || 0) >= 1 && oppHpPct <= 0.55) {
      return maybeTera(es, '[프로 AI · 망나뇽] 랭크업 + 신속 마무리', oppHpPct <= 0.45);
    }
  }

  // === STEP 4: Incoming lethal KO & can't survive -> Switch ===
  if (oppThreat.pct >= 0.9 && !canSurvive && !activeReq.trapped) {
    const sw = chooseProSwitch(dex, battle, side, opp, '선공 KO 위기 회피');
    if (sw && sw.score > -40) return sw;
  }

  // === STEP 5: Magic Bounce safety (no status moves) ===
  const filtered = oppIsBouncer
    ? moves.filter(m => !(m.def?.category === 'Status' && STATUS_BOUNCEABLE.has(m.id)))
    : moves;

  // Fallback to strongest tactical AI move
  const fallback = chooseAIAction(dex, battle, sideKey, req, 'hard', koDict);
  if (fallback && oppIsBouncer && fallback.choice.startsWith('move ')) {
    const idx = Number(fallback.choice.split(' ')[1]) - 1;
    const chosen = activeReq.moves[idx];
    if (chosen && STATUS_BOUNCEABLE.has(chosen.id) && filtered.length) {
      return { choice: `move ${filtered[0].slot}`, reason: '[프로 AI] 매직미러 확인 → 변화기 반사 회피' };
    }
  }
  return {
    ...fallback,
    reason: `[프로 AI] ${fallback.reason}`
  };
}

module.exports = { chooseProOhkoAction };
