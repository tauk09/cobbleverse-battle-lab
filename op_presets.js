const FULL_IV = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
const EV_MAP = {
  PA: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
  SA: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
  PB: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
  SB: { hp: 252, atk: 0, def: 4, spa: 0, spd: 252, spe: 0 },
  HP_PA: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 },
  HP_SA: { hp: 252, atk: 0, def: 0, spa: 252, spd: 4, spe: 0 },
  HP_SPE: { hp: 252, atk: 0, def: 4, spa: 0, spd: 0, spe: 252 },
};

function mk(species, ability, item, teraType, nature, evKey, moves, gigantamax = false) {
  return {
    species,
    ability,
    item,
    teraType,
    nature,
    level: 100,
    gigantamax: Boolean(gigantamax),
    evs: { ...(EV_MAP[evKey] || EV_MAP.SA) },
    ivs: { ...FULL_IV },
    moves,
  };
}

// 100-team OP generator combining: Mega X/Y, Gigantamax/Dynamax, Terastal,
// Eternatus-Eternamax, Primal Groudon/Kyogre, Mega Rayquaza, Calyrex-Shadow/Ice,
// Zacian-Crowned, and Custom OP Abilities (Wonder Guard, Huge Power, Fur Coat, etc.)
const MEGA_ACES = [
  ['Charizard', 'Charizardite X', 'Tough Claws', 'Fire', 'Jolly', 'PA', ['Flare Blitz', 'Outrage', 'Dragon Dance', 'Earthquake'], '메가리자몽 X'],
  ['Charizard', 'Charizardite Y', 'Drought', 'Fire', 'Timid', 'SA', ['Fire Blast', 'Solar Beam', 'Air Slash', 'Roost'], '메가리자몽 Y'],
  ['Mewtwo', 'Mewtwonite X', 'Huge Power', 'Fighting', 'Jolly', 'PA', ['Drain Punch', 'Zen Headbutt', 'Ice Punch', 'Bulk Up'], '메가뮤츠 X'],
  ['Mewtwo', 'Mewtwonite Y', 'Adaptability', 'Psychic', 'Timid', 'SA', ['Psystrike', 'Aura Sphere', 'Ice Beam', 'Shadow Ball'], '메가뮤츠 Y'],
  ['Gengar', 'Gengarite', 'Shadow Tag', 'Ghost', 'Timid', 'SA', ['Shadow Ball', 'Sludge Wave', 'Focus Blast', 'Nasty Plot'], '메가팬텀'],
  ['Lucario', 'Lucarionite', 'Adaptability', 'Fighting', 'Jolly', 'PA', ['Close Combat', 'Meteor Mash', 'Extreme Speed', 'Swords Dance'], '메가루카리오'],
  ['Blaziken', 'Blazikenite', 'Speed Boost', 'Fire', 'Adamant', 'PA', ['Flare Blitz', 'Close Combat', 'Protect', 'Swords Dance'], '메가번치코'],
  ['Salamence', 'Salamencite', 'Aerilate', 'Flying', 'Jolly', 'PA', ['Double-Edge', 'Earthquake', 'Dragon Dance', 'Roost'], '메가보만다'],
  ['Metagross', 'Metagrossite', 'Tough Claws', 'Steel', 'Jolly', 'PA', ['Meteor Mash', 'Earthquake', 'Ice Punch', 'Bullet Punch'], '메가메타그로스'],
  ['Gardevoir', 'Gardevoirite', 'Pixilate', 'Fairy', 'Timid', 'SA', ['Hyper Voice', 'Psyshock', 'Mystical Fire', 'Calm Mind'], '메가가디안'],
  ['Gyarados', 'Gyaradosite', 'Mold Breaker', 'Dark', 'Jolly', 'PA', ['Dragon Dance', 'Waterfall', 'Crunch', 'Earthquake'], '메가갸라도스'],
  ['Tyranitar', 'Tyranitarite', 'Huge Power', 'Dark', 'Jolly', 'PA', ['Dragon Dance', 'Stone Edge', 'Crunch', 'Earthquake'], '메가마기라스'],
  ['Kangaskhan', 'Kangaskhanite', 'Parental Bond', 'Normal', 'Jolly', 'PA', ['Power-Up Punch', 'Return', 'Sucker Punch', 'Earthquake'], '메가캥카'],
  ['Mawile', 'Mawilite', 'Huge Power', 'Fairy', 'Adamant', 'HP_PA', ['Play Rough', 'Sucker Punch', 'Iron Head', 'Swords Dance'], '메가입치트'],
  ['Scizor', 'Scizorite', 'Technician', 'Steel', 'Adamant', 'HP_PA', ['Bullet Punch', 'U-turn', 'Close Combat', 'Swords Dance'], '메가핫삼'],
  ['Garchomp', 'Garchompite', 'Speed Boost', 'Ground', 'Jolly', 'PA', ['Earthquake', 'Scale Shot', 'Swords Dance', 'Fire Fang'], '메가한카리아스'],
  ['Swampert', 'Swampertite', 'Swift Swim', 'Water', 'Adamant', 'PA', ['Waterfall', 'Earthquake', 'Ice Punch', 'Flip Turn'], '메가대짱이'],
  ['Sceptile', 'Sceptilite', 'Contrary', 'Grass', 'Timid', 'SA', ['Leaf Storm', 'Draco Meteor', 'Focus Blast', 'Giga Drain'], '메가나무킹'],
  ['Venusaur', 'Venusaurite', 'Thick Fat', 'Grass', 'Bold', 'PB', ['Giga Drain', 'Sludge Bomb', 'Leech Seed', 'Synthesis'], '메가이상해꽃'],
  ['Blastoise', 'Blastoisinite', 'Mega Launcher', 'Water', 'Timid', 'SA', ['Shell Smash', 'Water Pulse', 'Dark Pulse', 'Aura Sphere'], '메가거북왕'],
];

const UBER_CORES = [
  ['Eternatus-Eternamax', 'Fur Coat', 'Leftovers', 'Poison', 'Bold', 'PB', ['Dynamax Cannon', 'Flamethrower', 'Recover', 'Cosmic Power'], '무한다이맥스'],
  ['Rayquaza-Mega', 'Simple', 'Life Orb', 'Normal', 'Jolly', 'PA', ['Dragon Dance', 'Dragon Ascent', 'V-create', 'Extreme Speed'], '메가레쿠쟈'],
  ['Calyrex-Shadow', 'Beast Boost', 'Focus Sash', 'Ghost', 'Timid', 'SA', ['Astral Barrage', 'Psyshock', 'Nasty Plot', 'Draining Kiss'], '흑마 버드렉스'],
  ['Calyrex-Ice', 'Huge Power', 'Weakness Policy', 'Fire', 'Brave', 'HP_PA', ['Glacial Lance', 'High Horsepower', 'Trick Room', 'Close Combat'], '백마 버드렉스'],
  ['Groudon-Primal', 'Desolate Land', 'Leftovers', 'Fire', 'Jolly', 'PA', ['Precipice Blades', 'Heat Crash', 'Swords Dance', 'Thunder Punch'], '원시그란돈'],
  ['Kyogre-Primal', 'Primordial Sea', 'Leftovers', 'Water', 'Modest', 'SA', ['Water Spout', 'Origin Pulse', 'Ice Beam', 'Thunder'], '원시가이오가'],
  ['Zacian-Crowned', 'Huge Power', 'Rusted Sword', 'Fairy', 'Jolly', 'PA', ['Behemoth Blade', 'Play Rough', 'Wild Charge', 'Swords Dance'], '검왕 자시안'],
  ['Zamazenta-Crowned', 'Fur Coat', 'Rusted Shield', 'Fighting', 'Impish', 'PB', ['Body Press', 'Iron Defense', 'Heavy Slam', 'Protect'], '방패왕 자마젠타'],
  ['Arceus', 'Wonder Guard', 'Leftovers', 'Ghost', 'Timid', 'SA', ['Calm Mind', 'Judgment', 'Recover', 'Will-O-Wisp'], '불가사의 아르세우스'],
  ['Necrozma-Dusk-Mane', 'Simple', 'Weakness Policy', 'Ground', 'Jolly', 'PA', ['Dragon Dance', 'Sunsteel Strike', 'Earthquake', 'Morning Sun'], '황혼 네크로즈마'],
  ['Miraidon', 'Hadron Engine', 'Choice Specs', 'Electric', 'Timid', 'SA', ['Electro Drift', 'Draco Meteor', 'Volt Switch', 'Overheat'], '미라이돈'],
  ['Koraidon', 'Orichalcum Pulse', 'Loaded Dice', 'Fire', 'Jolly', 'PA', ['Scale Shot', 'Collision Course', 'Flare Blitz', 'Swords Dance'], '코라이돈'],
  ['Mewtwo', 'Magic Guard', 'Life Orb', 'Psychic', 'Timid', 'SA', ['Psystrike', 'Ice Beam', 'Fire Blast', 'Aura Sphere'], '매직가드 뮤츠'],
  ['Giratina-Origin', 'Wonder Guard', 'Griseous Core', 'Fairy', 'Bold', 'PB', ['Calm Mind', 'Shadow Ball', 'Draco Meteor', 'Rest'], '불가사의 기라티나'],
  ['Ho-Oh', 'Regenerator', 'Heavy-Duty Boots', 'Fairy', 'Careful', 'SB', ['Sacred Fire', 'Brave Bird', 'Recover', 'Whirlwind'], '재생력 칠색조'],
  ['Lugia', 'Ice Scales', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Aeroblast', 'Calm Mind', 'Recover', 'Whirlwind'], '아이스스케일 루기아'],
  ['Dialga', 'Earth Eater', 'Leftovers', 'Fairy', 'Modest', 'HP_SA', ['Roar of Time', 'Flash Cannon', 'Fire Blast', 'Trick Room'], '흙먹기 디아루가'],
  ['Palkia-Origin', 'Adaptability', 'Lustrous Globe', 'Water', 'Timid', 'SA', ['Spacial Rend', 'Hydro Pump', 'Fire Blast', 'Thunder'], '적응력 펄기아'],
  ['Kyurem-Black', 'Teravolt', 'Loaded Dice', 'Electric', 'Jolly', 'PA', ['Icicle Spear', 'Fusion Bolt', 'Dragon Dance', 'Roost'], '테라볼트 큐레무B'],
  ['Darkrai', 'No Guard', 'Focus Sash', 'Dark', 'Timid', 'SA', ['Hypnosis', 'Dark Pulse', 'Ice Beam', 'Nasty Plot'], '노가드 다크라이'],
];

const GMAX_ACES = [
  ['Charizard', 'Magic Guard', 'Life Orb', 'Fire', 'Timid', 'SA', ['Fire Blast', 'Hurricane', 'Scorching Sands', 'Roost'], '거다이 리자몽'],
  ['Gengar', 'Shadow Tag', 'Focus Sash', 'Ghost', 'Timid', 'SA', ['Shadow Ball', 'Sludge Wave', 'Focus Blast', 'Encore'], '거다이 팬텀'],
  ['Lapras', 'Ice Scales', 'Light Clay', 'Water', 'Bold', 'PB', ['Freeze-Dry', 'Hydro Pump', 'Thunder', 'Perish Song'], '거다이 라프라스'],
  ['Snorlax', 'Fur Coat', 'Leftovers', 'Ghost', 'Careful', 'SB', ['Curse', 'Body Slam', 'Earthquake', 'Rest'], '거다이 잠만보'],
  ['Cinderace', 'Huge Power', 'Heavy-Duty Boots', 'Fire', 'Jolly', 'PA', ['Pyro Ball', 'High Jump Kick', 'U-turn', 'Sucker Punch'], '거다이 에이스번'],
  ['Rillaboom', 'Grassy Surge', 'Choice Band', 'Grass', 'Adamant', 'HP_PA', ['Grassy Glide', 'Wood Hammer', 'High Horsepower', 'Knock Off'], '거다이 고릴타'],
  ['Inteleon', 'Tinted Lens', 'Choice Specs', 'Water', 'Timid', 'SA', ['Hydro Pump', 'Ice Beam', 'Dark Pulse', 'U-turn'], '거다이 인텔리레온'],
  ['Urshifu-Rapid-Strike', 'Tough Claws', 'Punching Glove', 'Water', 'Jolly', 'PA', ['Surging Strikes', 'Close Combat', 'Aqua Jet', 'Swords Dance'], '거다이 연격우라오스'],
  ['Corviknight', 'Well-Baked Body', 'Rocky Helmet', 'Dragon', 'Impish', 'PB', ['Brave Bird', 'Body Press', 'Iron Defense', 'Roost'], '거다이 아머까오'],
  ['Grimmsnarl', 'Prankster', 'Light Clay', 'Ghost', 'Careful', 'SB', ['Reflect', 'Light Screen', 'Taunt', 'Parting Shot'], '거다이 오롱털'],
];

const SUPPORT_WALLS = [
  ['Blissey', 'Magic Bounce', 'Heavy-Duty Boots', 'Dark', 'Bold', 'PB', ['Soft-Boiled', 'Wish', 'Heal Bell', 'Seismic Toss']],
  ['Toxapex', 'Corrosion', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Baneful Bunker', 'Recover', 'Haze']],
  ['Ting-Lu', 'Purifying Salt', 'Leftovers', 'Poison', 'Careful', 'SB', ['Stealth Rock', 'Spikes', 'Ruination', 'Whirlwind']],
  ['Dondozo', 'Unaware', 'Leftovers', 'Fairy', 'Impish', 'PB', ['Wave Crash', 'Curse', 'Rest', 'Sleep Talk']],
  ['Gholdengo', 'Good as Gold', 'Air Balloon', 'Fairy', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Recover']],
  ['Skeledirge', 'Unaware', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Torch Song', 'Slack Off', 'Will-O-Wisp', 'Hex']],
  ['Clodsire', 'Water Absorb', 'Heavy-Duty Boots', 'Steel', 'Careful', 'SB', ['Toxic', 'Recover', 'Earthquake', 'Spikes']],
  ['Corviknight', 'Stamina', 'Leftovers', 'Fighting', 'Impish', 'PB', ['Body Press', 'Iron Defense', 'Roost', 'Defog']],
  ['Skarmory', 'Magic Bounce', 'Rocky Helmet', 'Steel', 'Impish', 'PB', ['Stealth Rock', 'Spikes', 'Roost', 'Whirlwind']],
  ['Gliscor', 'Poison Heal', 'Toxic Orb', 'Water', 'Impish', 'PB', ['Protect', 'Substitute', 'Earthquake', 'Toxic']],
];

const BREAKER_SLOTS = [
  ['Slaking', 'Huge Power', 'Choice Scarf', 'Normal', 'Jolly', 'PA', ['Giga Impact', 'Earthquake', 'Knock Off', 'Play Rough']],
  ['Regigigas', 'Huge Power', 'Silk Scarf', 'Normal', 'Adamant', 'HP_PA', ['Crush Grip', 'Earthquake', 'Knock Off', 'Drain Punch']],
  ['Garchomp', 'Mold Breaker', 'Life Orb', 'Ground', 'Jolly', 'PA', ['Swords Dance', 'Earthquake', 'Scale Shot', 'Fire Fang']],
  ['Dragapult', 'Adaptability', 'Choice Specs', 'Ghost', 'Timid', 'SA', ['Draco Meteor', 'Shadow Ball', 'Flamethrower', 'U-turn']],
  ['Chi-Yu', 'Contrary', 'Choice Scarf', 'Fire', 'Timid', 'SA', ['Overheat', 'Dark Pulse', 'Flamethrower', 'Psychic']],
  ['Flutter Mane', 'Beast Boost', 'Booster Energy', 'Fairy', 'Timid', 'SA', ['Moonblast', 'Shadow Ball', 'Calm Mind', 'Mystical Fire']],
  ['Kingambit', 'Supreme Overlord', 'Black Glasses', 'Dark', 'Adamant', 'HP_PA', ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Swords Dance']],
  ['Volcarona', 'Simple', 'Heavy-Duty Boots', 'Grass', 'Timid', 'SA', ['Quiver Dance', 'Fiery Dance', 'Giga Drain', 'Tera Blast']],
  ['Regieleki', 'Wonder Guard', 'Air Balloon', 'Electric', 'Timid', 'SA', ['Thunderbolt', 'Volt Switch', 'Rapid Spin', 'Rain Dance']],
  ['Sableye', 'Wonder Guard', 'Ability Shield', 'Poison', 'Careful', 'SB', ['Recover', 'Toxic', 'Knock Off', 'Taunt']],
];

const THEMES = [
  '극딜 올스타', '무한 압박', '철벽 요새', '기믹 풀가동', '챔피언 시험',
  '레이드 보스급', '랭크업 폭주', '선공 제압', '상태이상 지옥', '밸런스 끝판왕',
];

const OP_100_PRESETS = [];
for (let i = 0; i < 100; i++) {
  const mega = MEGA_ACES[i % MEGA_ACES.length];
  const uberA = UBER_CORES[(i * 3) % UBER_CORES.length];
  const uberB = UBER_CORES[(i * 7 + 5) % UBER_CORES.length];
  const gmax = GMAX_ACES[(i * 2 + 1) % GMAX_ACES.length];
  const wall = SUPPORT_WALLS[(i * 3 + 2) % SUPPORT_WALLS.length];
  const brk = BREAKER_SLOTS[(i * 5 + 1) % BREAKER_SLOTS.length];
  const theme = THEMES[i % THEMES.length];

  // Rotate lead order for variety
  const rawMembers = [
    mk(uberA[0], uberA[1], uberA[2], uberA[3], uberA[4], uberA[5], uberA[6], false),
    mk(mega[0], mega[2], mega[1], mega[3], mega[4], mega[5], mega[6], false),
    mk(gmax[0], gmax[1], gmax[2], gmax[3], gmax[4], gmax[5], gmax[6], true),
    mk(uberB[0], uberB[1], uberB[2], uberB[3], uberB[4], uberB[5], uberB[6], false),
    mk(wall[0], wall[1], wall[2], wall[3], wall[4], wall[5], wall[6], false),
    mk(brk[0], brk[1], brk[2], brk[3], brk[4], brk[5], brk[6], false),
  ];
  const shift = i % 3;
  const members = [...rawMembers.slice(shift), ...rawMembers.slice(0, shift)];

  const num = String(i + 1).padStart(3, '0');
  OP_100_PRESETS.push({
    id: `op-all-${num}`,
    name: `[사기 ${num}] ${uberA[7]} + ${mega[7]} + ${gmax[7]}`,
    description: `${theme} · 메가진화 · 거다이맥스 · 테라스탈 · 커스텀 특성 풀가동`,
    members,
  });
}

module.exports = { OP_100_PRESETS };
