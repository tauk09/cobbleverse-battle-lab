// Smart meta enhancer for all 200 ENEMY_PRESETS teams.
// Upgrades weak/default abilities (Pressure, Static, Torrent, Natural Cure, Rough Skin, etc.)
// and filler items into synergistic free-ability meta picks while preserving elite/weather/theme identities.

const ELITE_ABILITIES = new Set([
  'huge power', 'pure power', 'wonder guard', 'magic bounce', 'good as gold',
  'unaware', 'regenerator', 'mold breaker', 'teravolt', 'turboblaze',
  'no guard', 'speed boost', 'contrary', 'adaptability', 'sheer force',
  'fur coat', 'ice scales', 'magic guard', 'poison heal', 'shadow tag',
  'arena trap', 'prankster', 'imposter', 'simple', 'parental bond',
  'supreme overlord', 'tough claws', 'sword of ruin', 'beads of ruin',
  'tablets of ruin', 'vessel of ruin', 'intrepid sword', 'dauntless shield',
  'as one (spectrier)', 'as one (glastrier)', 'delta stream', 'desolate land',
  'primordial sea', 'hadron engine', 'orichalcum pulse', 'drizzle', 'drought',
  'sand stream', 'snow warning', 'electric surge', 'psychic surge',
  'grassy surge', 'misty surge', 'multiscale', 'shadow shield', 'corrosion',
  'comatose', 'purifying salt', 'earth eater', 'well-baked body',
  'neutralizing gas', 'technician', 'skill link', 'sharpness', 'tinted lens',
  'compound eyes', 'serene grace', 'libero', 'protean', 'pixilate',
  'aerilate', 'refrigerate', 'galvanize', 'unseen fist', 'gorilla tactics',
  'beast boost', 'soul-heart', 'grim neigh', 'chilling neigh', 'moxie',
  'defiant', 'competitive', 'stamina', 'intimidate', 'guts',
  'swift swim', 'chlorophyll', 'sand rush', 'slush rush', 'protosynthesis',
  'quark drive', 'infiltrator'
]);

const FILLER_ITEMS = new Set([
  'magnet', 'mystic water', 'charcoal', 'miracle seed', 'twisted spoon',
  'never-melt ice', 'spell tag', 'dragon fang', 'hard stone', 'soft sand',
  'poison barb', 'silver powder', 'sharp beak', 'black belt', 'metal coat',
  'sitrus berry', 'lum berry', 'expert belt', 'wise glasses', 'muscle band'
]);

const SPECIFIC_ABILITY_UPGRADES = {
  'Eternatus': 'Magic Guard',
  'Mewtwo': 'Beads of Ruin',
  'Deoxys-Attack': 'Adaptability',
  'Darkrai': 'No Guard',
  'Palkia-Origin': 'Adaptability',
  'Dialga': 'Magic Bounce',
  'Kyurem': 'Sheer Force',
  'Weavile': 'Tough Claws',
  'Rayquaza': 'Adaptability',
  'Giratina': 'Unaware',
  'Giratina-Origin': 'Mold Breaker',
  'Yveltal': 'Beads of Ruin',
  'Solgaleo': 'Tough Claws',
  'Necrozma-Dusk-Mane': 'Magic Bounce',
  'Zapdos': 'Regenerator',
  'Ferrothorn': 'Magic Bounce',
  'Corviknight': 'Magic Bounce',
  'Blissey': 'Ice Scales',
  'Cresselia': 'Magic Bounce',
  'Gastrodon': 'Unaware',
  'Baxcalibur': 'Huge Power',
  'Dracozolt': 'No Guard',
  'Gengar': 'Adaptability',
  'Rotom-Wash': 'Regenerator',
  'Volcarona': 'Magic Guard',
  'Garchomp': 'Huge Power',
  'Ogerpon-Cornerstone': 'Huge Power',
  'Armarouge': 'Sheer Force',
  'Gardevoir': 'Pixilate',
  'Ursaluna-Bloodmoon': 'Beads of Ruin',
  'Arceus': 'Magic Guard',
  'Arceus-Fairy': 'Unaware',
  'Arceus-Ground': 'Mold Breaker',
};

const RECOVERY_MOVES = new Set([
  'recover', 'roost', 'soft-boiled', 'slack off', 'moonlight', 'synthesis',
  'morning sun', 'shore up', 'milk drink', 'rest', 'wish'
]);

function isWallish(m) {
  const evs = m.evs || {};
  const bulkEv = (evs.hp || 0) + (evs.def || 0) + (evs.spd || 0);
  const hasRec = (m.moves || []).some(mv => RECOVERY_MOVES.has(String(mv).toLowerCase()));
  return bulkEv >= 380 || (bulkEv >= 252 && hasRec);
}

function isPhysical(m) {
  const evs = m.evs || {};
  return (evs.atk || 0) >= (evs.spa || 0) && (evs.atk || 0) >= 150;
}

function isSpecial(m) {
  const evs = m.evs || {};
  return (evs.spa || 0) > (evs.atk || 0) && (evs.spa || 0) >= 150;
}

function pickUpgradedAbility(m, team) {
  if (SPECIFIC_ABILITY_UPGRADES[m.species]) {
    return SPECIFIC_ABILITY_UPGRADES[m.species];
  }
  const evs = m.evs || {};
  const movesLower = (m.moves || []).map(x => String(x).toLowerCase());
  const teamAbils = new Set((team.members || []).map(x => String(x.ability || '').toLowerCase()));

  // OHKO move synergy -> No Guard
  if (movesLower.some(mv => ['fissure', 'horn drill', 'sheer cold', 'guillotine'].includes(mv))) {
    return 'No Guard';
  }
  // Low-accuracy sleep synergy -> No Guard
  if (movesLower.some(mv => ['dark void', 'hypnosis', 'sing', 'grass whistle'].includes(mv))) {
    return 'No Guard';
  }
  if (isWallish(m)) {
    if ((evs.def || 0) > (evs.spd || 0)) {
      if (!teamAbils.has('fur coat')) return 'Fur Coat';
      if (!teamAbils.has('magic bounce')) return 'Magic Bounce';
      return 'Unaware';
    }
    if (!teamAbils.has('ice scales')) return 'Ice Scales';
    if (!teamAbils.has('regenerator')) return 'Regenerator';
    return 'Good as Gold';
  }
  if (isPhysical(m)) {
    if (movesLower.some(mv => ['flare blitz', 'brave bird', 'wave crash', 'head smash', 'double-edge', 'wild charge', 'volt tackle'].includes(mv))) {
      return 'Magic Guard';
    }
    if (!teamAbils.has('huge power')) return 'Huge Power';
    return 'Tough Claws';
  }
  if (isSpecial(m)) {
    if (!teamAbils.has('beads of ruin')) return 'Beads of Ruin';
    if (!teamAbils.has('adaptability')) return 'Adaptability';
    return 'Sheer Force';
  }
  return 'Magic Guard';
}

function boostEnemyPresets(presets) {
  let upgradedAbilities = 0;
  let upgradedItems = 0;

  for (const team of presets) {
    if (team.ownerOnly) continue; // never alter exclusive teams
    for (const m of team.members || []) {
      const ab = String(m.ability || '').toLowerCase();
      if (!ELITE_ABILITIES.has(ab)) {
        m.ability = pickUpgradedAbility(m, team);
        upgradedAbilities++;
      }

      const it = String(m.item || '').toLowerCase();
      if (FILLER_ITEMS.has(it)) {
        if (isWallish(m)) {
          m.item = 'Leftovers';
        } else if (m.ability === 'Magic Guard' || isPhysical(m) || isSpecial(m)) {
          m.item = 'Life Orb';
        } else {
          m.item = 'Heavy-Duty Boots';
        }
        upgradedItems++;
      }
    }
  }

  return { upgradedAbilities, upgradedItems };
}

module.exports = { boostEnemyPresets };
