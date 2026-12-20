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

function mk(species, ability, item, teraType, nature, evKey, moves, level = 100) {
  return {
    species,
    ability,
    item,
    teraType,
    nature,
    level,
    evs: { ...(EV_MAP[evKey] || EV_MAP.SA) },
    ivs: { ...FULL_IV },
    moves,
  };
}

const EXTRA_ENEMY_PRESETS = [
  // 13
  {
    id: 'enemy-uber-calyrex-eternatus',
    name: '초전설 · 흑마 칼렉스 & 무한다이노',
    description: '초고속 특수 화력으로 압박하는 우버스 하이퍼 오펜스',
    members: [
      mk('Calyrex-Shadow', 'As One (Spectrier)', 'Focus Sash', 'Ghost', 'Timid', 'SA', ['Astral Barrage', 'Psyshock', 'Nasty Plot', 'Draining Kiss']),
      mk('Eternatus', 'Pressure', 'Black Sludge', 'Fairy', 'Timid', 'HP_SPE', ['Dynamax Cannon', 'Sludge Bomb', 'Recover', 'Toxic']),
      mk('Ting-Lu', 'Vessel of Ruin', 'Leftovers', 'Poison', 'Careful', 'SB', ['Stealth Rock', 'Earthquake', 'Ruination', 'Whirlwind']),
      mk('Zacian-Crowned', 'Intrepid Sword', 'Rusted Sword', 'Fairy', 'Jolly', 'PA', ['Behemoth Blade', 'Play Rough', 'Close Combat', 'Swords Dance']),
      mk('Koraidon', 'Orichalcum Pulse', 'Choice Scarf', 'Fire', 'Jolly', 'PA', ['Collision Course', 'Flare Blitz', 'U-turn', 'Outrage']),
      mk('Flutter Mane', 'Protosynthesis', 'Booster Energy', 'Fairy', 'Timid', 'SA', ['Moonblast', 'Shadow Ball', 'Calm Mind', 'Pain Split']),
    ],
  },
  // 14
  {
    id: 'enemy-uber-lugia-necrozma',
    name: '초전설 · 루기아 & 황혼 네크로즈마 철벽',
    description: '멀티스케일과 프리즘아머로 버티는 우버스 막이 사이클',
    members: [
      mk('Lugia', 'Multiscale', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Aeroblast', 'Recover', 'Calm Mind', 'Whirlwind']),
      mk('Necrozma-Dusk-Mane', 'Prism Armor', 'Leftovers', 'Ground', 'Impish', 'PB', ['Sunsteel Strike', 'Earthquake', 'Morning Sun', 'Stealth Rock']),
      mk('Ho-Oh', 'Regenerator', 'Heavy-Duty Boots', 'Grass', 'Careful', 'SB', ['Sacred Fire', 'Brave Bird', 'Recover', 'Whirlwind']),
      mk('Giratina-Origin', 'Levitate', 'Griseous Core', 'Ghost', 'Adamant', 'HP_PA', ['Poltergeist', 'Shadow Sneak', 'Draco Meteor', 'Will-O-Wisp']),
      mk('Arceus-Fairy', 'Multitype', 'Pixie Plate', 'Fairy', 'Bold', 'PB', ['Judgment', 'Recover', 'Calm Mind', 'Earth Power']),
      mk('Blissey', 'Natural Cure', 'Heavy-Duty Boots', 'Dark', 'Calm', 'SB', ['Soft-Boiled', 'Seismic Toss', 'Thunder Wave', 'Heal Bell']),
    ],
  },
  // 15
  {
    id: 'enemy-uber-rayquaza',
    name: '초전설 · 레쿠쟈 용의춤 & 기라티나',
    description: '레쿠쟈의 화룡점정과 신속으로 스윕하는 전통 초전설',
    members: [
      mk('Rayquaza', 'Air Lock', 'Life Orb', 'Normal', 'Adamant', 'PA', ['Dragon Ascent', 'Extreme Speed', 'Dragon Dance', 'Earthquake']),
      mk('Giratina', 'Pressure', 'Leftovers', 'Fairy', 'Bold', 'PB', ['Will-O-Wisp', 'Hex', 'Rest', 'Sleep Talk']),
      mk('Groudon', 'Drought', 'Leftovers', 'Fire', 'Impish', 'PB', ['Precipice Blades', 'Heat Crash', 'Stealth Rock', 'Thunder Wave']),
      mk('Kyogre', 'Drizzle', 'Choice Specs', 'Water', 'Modest', 'SA', ['Water Spout', 'Origin Pulse', 'Ice Beam', 'Thunder']),
      mk('Zacian-Crowned', 'Intrepid Sword', 'Rusted Sword', 'Steel', 'Jolly', 'PA', ['Behemoth Blade', 'Play Rough', 'Wild Charge', 'Swords Dance']),
      mk('Iron Bundle', 'Quark Drive', 'Booster Energy', 'Ice', 'Timid', 'SA', ['Freeze-Dry', 'Hydro Pump', 'Ice Beam', 'Flip Turn']),
    ],
  },
  // 16
  {
    id: 'enemy-uber-tao',
    name: '초전설 · 제크로무 & 레시라무',
    description: '테라볼트·터보블레이즈로 불가사의부적을 뚫는 쌍룡 조합',
    members: [
      mk('Zekrom', 'Teravolt', 'Life Orb', 'Electric', 'Jolly', 'PA', ['Bolt Strike', 'Outrage', 'Dragon Dance', 'Substitute']),
      mk('Reshiram', 'Turboblaze', 'Heavy-Duty Boots', 'Fire', 'Modest', 'SA', ['Blue Flare', 'Draco Meteor', 'Earth Power', 'Roost']),
      mk('Kyurem-Black', 'Teravolt', 'Heavy-Duty Boots', 'Electric', 'Jolly', 'PA', ['Icicle Spear', 'Fusion Bolt', 'Dragon Dance', 'Roost']),
      mk('Ting-Lu', 'Vessel of Ruin', 'Leftovers', 'Water', 'Careful', 'SB', ['Stealth Rock', 'Spikes', 'Earthquake', 'Whirlwind']),
      mk('Gholdengo', 'Good as Gold', 'Air Balloon', 'Fairy', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Recover']),
      mk('Landorus-Therian', 'Intimidate', 'Choice Scarf', 'Flying', 'Jolly', 'PA', ['Earthquake', 'U-turn', 'Stone Edge', 'Defog']),
    ],
  },
  // 17
  {
    id: 'enemy-uber-dialga-tr',
    name: '초전설 · 디아루가 & 백마 칼렉스 트릭룸',
    description: '공간을 뒤집어 초전설 중속 어태커로 쓸어버리는 구성',
    members: [
      mk('Dialga', 'Pressure', 'Leftovers', 'Fairy', 'Quiet', 'HP_SA', ['Trick Room', 'Draco Meteor', 'Flash Cannon', 'Fire Blast']),
      mk('Calyrex-Ice', 'As One (Glastrier)', 'Weakness Policy', 'Fire', 'Brave', 'HP_PA', ['Glacial Lance', 'High Horsepower', 'Trick Room', 'Close Combat']),
      mk('Ursaluna-Bloodmoon', 'Minds Eye', 'Life Orb', 'Normal', 'Quiet', 'HP_SA', ['Blood Moon', 'Earth Power', 'Hyper Voice', 'Protect']),
      mk('Necrozma-Dusk-Mane', 'Prism Armor', 'Leftovers', 'Dragon', 'Brave', 'HP_PA', ['Sunsteel Strike', 'Earthquake', 'Trick Room', 'Morning Sun']),
      mk('Cresselia', 'Levitate', 'Mental Herb', 'Fairy', 'Relaxed', 'PB', ['Trick Room', 'Lunar Dance', 'Moonblast', 'Moonlight']),
      mk('Kingambit', 'Supreme Overlord', 'Black Glasses', 'Dark', 'Brave', 'HP_PA', ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Swords Dance']),
    ],
  },
  // 18
  {
    id: 'enemy-uber-lunala',
    name: '초전설 · 루나아라 & 페로코체',
    description: '팬텀가드 루나아라와 초고속 격투/벌레 압박',
    members: [
      mk('Lunala', 'Shadow Shield', 'Heavy-Duty Boots', 'Fairy', 'Timid', 'SA', ['Moongeist Beam', 'Moonblast', 'Calm Mind', 'Roost']),
      mk('Pheromosa', 'Beast Boost', 'Choice Band', 'Fighting', 'Jolly', 'PA', ['Close Combat', 'U-turn', 'Triple Axel', 'Poison Jab']),
      mk('Yveltal', 'Dark Aura', 'Heavy-Duty Boots', 'Dark', 'Timid', 'SA', ['Dark Pulse', 'Oblivion Wing', 'Taunt', 'Roost']),
      mk('Arceus-Ground', 'Multitype', 'Earth Plate', 'Ground', 'Jolly', 'PA', ['Earthquake', 'Stone Edge', 'Dragon Dance', 'Recover']),
      mk('Toxapex', 'Regenerator', 'Black Sludge', 'Fairy', 'Bold', 'PB', ['Toxic', 'Recover', 'Haze', 'Chilling Water']),
      mk('Corviknight', 'Mirror Armor', 'Rocky Helmet', 'Water', 'Impish', 'PB', ['Brave Bird', 'Defog', 'Roost', 'U-turn']),
    ],
  },
  // 19
  {
    id: 'enemy-uber-zamazenta',
    name: '초전설 · 자마젠타 방패 & 이벨타르',
    description: '철벽 바디프레스로 물리 전선을 완전히 잠그는 파티',
    members: [
      mk('Zamazenta-Crowned', 'Dauntless Shield', 'Rusted Shield', 'Fighting', 'Impish', 'PB', ['Body Press', 'Iron Defense', 'Heavy Slam', 'Protect']),
      mk('Yveltal', 'Dark Aura', 'Life Orb', 'Dark', 'Rash', 'SA', ['Dark Pulse', 'Oblivion Wing', 'Sucker Punch', 'Heat Wave']),
      mk('Eternatus', 'Pressure', 'Heavy-Duty Boots', 'Dragon', 'Timid', 'SA', ['Dynamax Cannon', 'Flamethrower', 'Sludge Bomb', 'Recover']),
      mk('Clodsire', 'Unaware', 'Heavy-Duty Boots', 'Steel', 'Careful', 'SB', ['Toxic', 'Earthquake', 'Recover', 'Stealth Rock']),
      mk('Dondozo', 'Unaware', 'Leftovers', 'Fairy', 'Impish', 'PB', ['Wave Crash', 'Curse', 'Rest', 'Sleep Talk']),
      mk('Skeledirge', 'Unaware', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Torch Song', 'Slack Off', 'Will-O-Wisp', 'Hex']),
    ],
  },
  // 20
  {
    id: 'enemy-uber-hooh-regen',
    name: '초전설 · 칠색조 쾌청 재생력',
    description: '성스러운불꽃 화상과 재생력 순환으로 상대를 말리는 팀',
    members: [
      mk('Ho-Oh', 'Regenerator', 'Heavy-Duty Boots', 'Fairy', 'Careful', 'SB', ['Sacred Fire', 'Brave Bird', 'Recover', 'Whirlwind']),
      mk('Koraidon', 'Orichalcum Pulse', 'Life Orb', 'Fire', 'Jolly', 'PA', ['Flare Blitz', 'Collision Course', 'Scale Shot', 'Swords Dance']),
      mk('Slowking-Galar', 'Regenerator', 'Heavy-Duty Boots', 'Water', 'Sassy', 'SB', ['Future Sight', 'Sludge Bomb', 'Chilly Reception', 'Flamethrower']),
      mk('Alomomola', 'Regenerator', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Flip Turn', 'Wish', 'Protect', 'Scald']),
      mk('Great Tusk', 'Protosynthesis', 'Leftovers', 'Steel', 'Jolly', 'PA', ['Headlong Rush', 'Rapid Spin', 'Ice Spinner', 'Knock Off']),
      mk('Walking Wake', 'Protosynthesis', 'Choice Specs', 'Water', 'Timid', 'SA', ['Hydro Steam', 'Draco Meteor', 'Flamethrower', 'Flip Turn']),
    ],
  },
  // 21
  {
    id: 'enemy-uber-mewtwo-darkrai',
    name: '초전설 · 뮤츠 & 다크라이',
    description: '다크홀과 초고속 에스퍼/악 폭격',
    members: [
      mk('Mewtwo', 'Pressure', 'Life Orb', 'Fire', 'Timid', 'SA', ['Psystrike', 'Ice Beam', 'Fire Blast', 'Aura Sphere']),
      mk('Darkrai', 'Bad Dreams', 'Focus Sash', 'Dark', 'Timid', 'SA', ['Dark Pulse', 'Ice Beam', 'Nasty Plot', 'Hypnosis']),
      mk('Deoxys-Attack', 'Pressure', 'Life Orb', 'Psychic', 'Naive', 'SA', ['Psycho Boost', 'Superpower', 'Ice Beam', 'Extreme Speed']),
      mk('Chien-Pao', 'Sword of Ruin', 'Heavy-Duty Boots', 'Dark', 'Jolly', 'PA', ['Icicle Crash', 'Crunch', 'Sucker Punch', 'Sacred Sword']),
      mk('Arceus', 'Multitype', 'Silk Scarf', 'Normal', 'Adamant', 'HP_PA', ['Extreme Speed', 'Swords Dance', 'Shadow Claw', 'Earthquake']),
      mk('Chi-Yu', 'Beads of Ruin', 'Choice Scarf', 'Fire', 'Timid', 'SA', ['Overheat', 'Dark Pulse', 'Flamethrower', 'Psychic']),
    ],
  },
  // 22
  {
    id: 'enemy-uber-palkia-draco',
    name: '초전설 · 펄기아 & 쌍부룡 화력전',
    description: '드래곤·물·전기 광범위 타점의 초전설 올스타',
    members: [
      mk('Palkia-Origin', 'Pressure', 'Lustrous Globe', 'Water', 'Timid', 'SA', ['Spacial Rend', 'Hydro Pump', 'Fire Blast', 'Thunder']),
      mk('Miraidon', 'Hadron Engine', 'Choice Specs', 'Electric', 'Timid', 'SA', ['Electro Drift', 'Draco Meteor', 'Volt Switch', 'Dazzling Gleam']),
      mk('Dracozolt', 'Hustle', 'Choice Scarf', 'Electric', 'Jolly', 'PA', ['Bolt Beak', 'Outrage', 'Earthquake', 'Fire Fang']),
      mk('Baxcalibur', 'Thermal Exchange', 'Loaded Dice', 'Dragon', 'Jolly', 'PA', ['Icicle Spear', 'Glaive Rush', 'Earthquake', 'Dragon Dance']),
      mk('Dragapult', 'Infiltrator', 'Choice Specs', 'Ghost', 'Timid', 'SA', ['Draco Meteor', 'Shadow Ball', 'Flamethrower', 'U-turn']),
      mk('Raging Bolt', 'Protosynthesis', 'Booster Energy', 'Fairy', 'Modest', 'HP_SA', ['Thunderclap', 'Draco Meteor', 'Calm Mind', 'Thunderbolt']),
    ],
  },
  // 23 (Custom Ability)
  {
    id: 'enemy-custom-wg-ghost',
    name: '커스텀 · 불가사의부적 고스트 코어',
    description: '약점이 적은 고스트/노말/벌레 타입에 불가사의부적을 부여한 변칙 팀',
    members: [
      mk('Spiritomb', 'Wonder Guard', 'Air Balloon', 'Fairy', 'Bold', 'PB', ['Calm Mind', 'Dark Pulse', 'Will-O-Wisp', 'Rest']),
      mk('Sableye', 'Wonder Guard', 'Ability Shield', 'Poison', 'Careful', 'SB', ['Recover', 'Toxic', 'Knock Off', 'Taunt']),
      mk('Slaking', 'Wonder Guard', 'Leftovers', 'Ghost', 'Adamant', 'HP_PA', ['Slack Off', 'Earthquake', 'Bulk Up', 'Shadow Claw']),
      mk('Snorlax', 'Magic Bounce', 'Leftovers', 'Ghost', 'Careful', 'SB', ['Curse', 'Body Slam', 'Rest', 'Earthquake']),
      mk('Excadrill', 'Mold Breaker', 'Choice Scarf', 'Ground', 'Jolly', 'PA', ['Earthquake', 'Iron Head', 'Rapid Spin', 'Rock Slide']),
      mk('Toxapex', 'Corrosion', 'Black Sludge', 'Steel', 'Bold', 'PB', ['Toxic', 'Recover', 'Baneful Bunker', 'Toxic Spikes']),
    ],
  },
  // 24
  {
    id: 'enemy-custom-mold-sweeper',
    name: '커스텀 · 틀깨기 전방위 격파단',
    description: '모든 멤버가 특성 관통(틀깨기/테라볼트)을 보유한 안티-무적 팀',
    members: [
      mk('Garchomp', 'Mold Breaker', 'Life Orb', 'Fire', 'Jolly', 'PA', ['Swords Dance', 'Earthquake', 'Scale Shot', 'Fire Fang']),
      mk('Dragapult', 'Mold Breaker', 'Choice Specs', 'Ghost', 'Timid', 'SA', ['Shadow Ball', 'Draco Meteor', 'Flamethrower', 'U-turn']),
      mk('Kingambit', 'Mold Breaker', 'Black Glasses', 'Dark', 'Adamant', 'HP_PA', ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Swords Dance']),
      mk('Iron Valiant', 'Mold Breaker', 'Booster Energy', 'Fairy', 'Naive', 'PA', ['Close Combat', 'Moonblast', 'Knock Off', 'Encore']),
      mk('Meowscarada', 'Mold Breaker', 'Choice Band', 'Grass', 'Jolly', 'PA', ['Flower Trick', 'Knock Off', 'U-turn', 'Play Rough']),
      mk('Haxorus', 'Mold Breaker', 'Focus Sash', 'Ground', 'Jolly', 'PA', ['Dragon Dance', 'Outrage', 'Earthquake', 'Iron Head']),
    ],
  },
  // 25
  {
    id: 'enemy-custom-regen-bounce',
    name: '커스텀 · 매직미러 & 재생력 무한 순환',
    description: '변화기를 전부 반사하고 교체할 때마다 체력을 회복하는 피로전',
    members: [
      mk('Gliscor', 'Magic Bounce', 'Toxic Orb', 'Water', 'Impish', 'PB', ['Protect', 'Earthquake', 'Toxic', 'Roost']),
      mk('Blissey', 'Regenerator', 'Heavy-Duty Boots', 'Ghost', 'Bold', 'PB', ['Soft-Boiled', 'Wish', 'Protect', 'Seismic Toss']),
      mk('Ferrothorn', 'Magic Bounce', 'Leftovers', 'Water', 'Relaxed', 'PB', ['Leech Seed', 'Stealth Rock', 'Power Whip', 'Knock Off']),
      mk('Corviknight', 'Regenerator', 'Rocky Helmet', 'Dragon', 'Impish', 'PB', ['Roost', 'Defog', 'Brave Bird', 'U-turn']),
      mk('Slowbro', 'Regenerator', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Slack Off', 'Scald', 'Future Sight', 'Teleport']),
      mk('Skeledirge', 'Unaware', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Torch Song', 'Slack Off', 'Will-O-Wisp', 'Hex']),
    ],
  },
  // 26
  {
    id: 'enemy-custom-corrosion',
    name: '커스텀 · 부식 맹독 강철 분쇄기',
    description: '강철·독 타입에도 맹독을 꽂아넣고 방어로 턴을 버는 전략 팀',
    members: [
      mk('Salazzle', 'Corrosion', 'Focus Sash', 'Fire', 'Timid', 'SA', ['Toxic', 'Protect', 'Flamethrower', 'Substitute']),
      mk('Toxapex', 'Corrosion', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Baneful Bunker', 'Recover', 'Haze']),
      mk('Glimmora', 'Corrosion', 'Focus Sash', 'Ghost', 'Timid', 'SA', ['Toxic', 'Stealth Rock', 'Mortal Spin', 'Earth Power']),
      mk('Umbreon', 'Magic Bounce', 'Leftovers', 'Poison', 'Careful', 'SB', ['Wish', 'Protect', 'Foul Play', 'Toxic']),
      mk('Alomomola', 'Regenerator', 'Heavy-Duty Boots', 'Steel', 'Bold', 'PB', ['Wish', 'Protect', 'Flip Turn', 'Scald']),
      mk('Gholdengo', 'Good as Gold', 'Air Balloon', 'Fairy', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Recover', 'Nasty Plot']),
    ],
  },
  // 27
  {
    id: 'enemy-custom-balloon-relay',
    name: '커스텀 · 풍선 전기테라 릴레이',
    description: '땅 약점을 풍선으로 지우며 불가사의부적으로 몰아붙이는 변칙 팀',
    members: [
      mk('Regieleki', 'Wonder Guard', 'Air Balloon', 'Electric', 'Timid', 'SA', ['Thunderbolt', 'Volt Switch', 'Rapid Spin', 'Rain Dance']),
      mk('Jolteon', 'Wonder Guard', 'Air Balloon', 'Electric', 'Timid', 'SA', ['Thunderbolt', 'Shadow Ball', 'Substitute', 'Baton Pass']),
      mk('Magnezone', 'Wonder Guard', 'Air Balloon', 'Electric', 'Modest', 'HP_SA', ['Flash Cannon', 'Thunderbolt', 'Body Press', 'Iron Defense']),
      mk('Zeraora', 'Wonder Guard', 'Ability Shield', 'Electric', 'Jolly', 'PA', ['Plasma Fists', 'Close Combat', 'Knock Off', 'Volt Switch']),
      mk('Garchomp', 'Mold Breaker', 'Choice Scarf', 'Ground', 'Jolly', 'PA', ['Earthquake', 'Outrage', 'Stone Edge', 'Fire Fang']),
      mk('Cinderace', 'Libero', 'Heavy-Duty Boots', 'Fire', 'Jolly', 'PA', ['Pyro Ball', 'Court Change', 'U-turn', 'High Jump Kick']),
    ],
  },
  // 28
  {
    id: 'enemy-custom-magicguard',
    name: '커스텀 · 천진 & 매직가드 불침 요새',
    description: '독·화상·설치기·생명의구슬 반동을 모두 무시하는 철벽 팀',
    members: [
      mk('Clefable', 'Magic Guard', 'Life Orb', 'Steel', 'Bold', 'PB', ['Moonblast', 'Soft-Boiled', 'Calm Mind', 'Flamethrower']),
      mk('Reuniclus', 'Magic Guard', 'Life Orb', 'Fighting', 'Bold', 'PB', ['Psyshock', 'Focus Blast', 'Calm Mind', 'Recover']),
      mk('Alakazam', 'Magic Guard', 'Life Orb', 'Psychic', 'Timid', 'SA', ['Psychic', 'Shadow Ball', 'Focus Blast', 'Nasty Plot']),
      mk('Dondozo', 'Unaware', 'Leftovers', 'Dragon', 'Impish', 'PB', ['Wave Crash', 'Body Press', 'Curse', 'Rest']),
      mk('Quagsire', 'Unaware', 'Leftovers', 'Poison', 'Impish', 'PB', ['Earthquake', 'Toxic', 'Recover', 'Stealth Rock']),
      mk('Sigilyph', 'Magic Guard', 'Flame Orb', 'Fairy', 'Timid', 'HP_SPE', ['Stored Power', 'Cosmic Power', 'Roost', 'Psycho Shift']),
    ],
  },
  // 29
  {
    id: 'enemy-custom-simple-setup',
    name: '커스텀 · 단순(Simple) 랭크업 폭주',
    description: '한 번 춤추면 공/특공/스피드가 2배씩 튀어오르는 폭주 팀',
    members: [
      mk('Volcarona', 'Simple', 'Heavy-Duty Boots', 'Grass', 'Timid', 'SA', ['Quiver Dance', 'Fiery Dance', 'Giga Drain', 'Tera Blast']),
      mk('Dragonite', 'Simple', 'Heavy-Duty Boots', 'Normal', 'Adamant', 'PA', ['Dragon Dance', 'Extreme Speed', 'Earthquake', 'Roost']),
      mk('Espeon', 'Simple', 'Focus Sash', 'Fairy', 'Timid', 'SA', ['Calm Mind', 'Stored Power', 'Dazzling Gleam', 'Morning Sun']),
      mk('Bibarel', 'Simple', 'Leftovers', 'Water', 'Jolly', 'PA', ['Curse', 'Aqua Jet', 'Quick Attack', 'Waterfall']),
      mk('Lucario', 'Simple', 'Focus Sash', 'Steel', 'Jolly', 'PA', ['Swords Dance', 'Bullet Punch', 'Close Combat', 'Extreme Speed']),
      mk('Grimmsnarl', 'Prankster', 'Light Clay', 'Ghost', 'Careful', 'SB', ['Reflect', 'Light Screen', 'Taunt', 'Spirit Break']),
    ],
  },
  // 30
  {
    id: 'enemy-custom-trap',
    name: '커스텀 · 그림자밟기 & 트랩 컨트롤',
    description: '교체를 봉인하고 맹독·멸망의노래로 1:1 교환을 강제하는 팀',
    members: [
      mk('Gothitelle', 'Shadow Tag', 'Leftovers', 'Steel', 'Bold', 'PB', ['Charm', 'Rest', 'Calm Mind', 'Stored Power']),
      mk('Gengar', 'Shadow Tag', 'Focus Sash', 'Ghost', 'Timid', 'SA', ['Perish Song', 'Protect', 'Shadow Ball', 'Destiny Bond']),
      mk('Wobbuffet', 'Shadow Tag', 'Sitrus Berry', 'Fairy', 'Bold', 'PB', ['Counter', 'Mirror Coat', 'Encore', 'Destiny Bond']),
      mk('Dugtrio', 'Arena Trap', 'Focus Sash', 'Ground', 'Jolly', 'PA', ['Earthquake', 'Sucker Punch', 'Reversal', 'Stealth Rock']),
      mk('Toxapex', 'Regenerator', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Baneful Bunker', 'Recover', 'Haze']),
      mk('Chansey', 'Natural Cure', 'Eviolite', 'Ghost', 'Bold', 'PB', ['Soft-Boiled', 'Seismic Toss', 'Thunder Wave', 'Heal Bell']),
    ],
  },
  // 31 (Weather/Terrain)
  {
    id: 'enemy-weather-rain',
    name: '날씨 · 비바라기 쓱쓱 폭풍',
    description: '펠리퍼 비 설치 후 폭풍·웨더볼·쓱쓱으로 몰아붙이는 정통 비팟',
    members: [
      mk('Pelipper', 'Drizzle', 'Damp Rock', 'Ground', 'Bold', 'PB', ['Hurricane', 'Weather Ball', 'U-turn', 'Roost']),
      mk('Barraskewda', 'Swift Swim', 'Choice Band', 'Water', 'Adamant', 'PA', ['Liquidation', 'Close Combat', 'Flip Turn', 'Aqua Jet']),
      mk('Archaludon', 'Stamina', 'Assault Vest', 'Fairy', 'Modest', 'HP_SA', ['Electro Shot', 'Draco Meteor', 'Body Press', 'Flash Cannon']),
      mk('Basculegion', 'Swift Swim', 'Choice Scarf', 'Water', 'Adamant', 'PA', ['Wave Crash', 'Last Respects', 'Flip Turn', 'Ice Fang']),
      mk('Zapdos', 'Static', 'Heavy-Duty Boots', 'Steel', 'Timid', 'SA', ['Hurricane', 'Thunder', 'Volt Switch', 'Roost']),
      mk('Ferrothorn', 'Iron Barbs', 'Leftovers', 'Water', 'Relaxed', 'PB', ['Stealth Rock', 'Power Whip', 'Knock Off', 'Leech Seed']),
    ],
  },
  // 32
  {
    id: 'enemy-weather-sun',
    name: '날씨 · 쾌청 고대활성 쾌속',
    description: '코터스 쾌청 + 리프가드/고대활성 어태커 조합',
    members: [
      mk('Torkoal', 'Drought', 'Heat Rock', 'Grass', 'Bold', 'PB', ['Lava Plume', 'Stealth Rock', 'Rapid Spin', 'Solar Beam']),
      mk('Venusaur', 'Chlorophyll', 'Life Orb', 'Fire', 'Modest', 'SA', ['Solar Beam', 'Sludge Bomb', 'Weather Ball', 'Growth']),
      mk('Walking Wake', 'Protosynthesis', 'Choice Specs', 'Water', 'Timid', 'SA', ['Hydro Steam', 'Draco Meteor', 'Flamethrower', 'Flip Turn']),
      mk('Roaring Moon', 'Protosynthesis', 'Booster Energy', 'Flying', 'Jolly', 'PA', ['Acrobatics', 'Knock Off', 'Dragon Dance', 'Earthquake']),
      mk('Flutter Mane', 'Protosynthesis', 'Choice Specs', 'Fairy', 'Timid', 'SA', ['Moonblast', 'Shadow Ball', 'Mystical Fire', 'Psyshock']),
      mk('Great Tusk', 'Protosynthesis', 'Heavy-Duty Boots', 'Steel', 'Jolly', 'PA', ['Headlong Rush', 'Ice Spinner', 'Rapid Spin', 'Close Combat']),
    ],
  },
  // 33
  {
    id: 'enemy-weather-snow',
    name: '날씨 · 설경 오로라베일 파티',
    description: '방어 1.5배 설경 + 오로라베일로 랭크업 기회를 버는 얼음 팀',
    members: [
      mk('Ninetales-Alola', 'Snow Warning', 'Light Clay', 'Water', 'Timid', 'HP_SPE', ['Aurora Veil', 'Freeze-Dry', 'Encore', 'Moonblast']),
      mk('Cetitan', 'Slush Rush', 'Sitrus Berry', 'Ground', 'Adamant', 'PA', ['Belly Drum', 'Ice Shard', 'Icicle Crash', 'Earthquake']),
      mk('Baxcalibur', 'Thermal Exchange', 'Loaded Dice', 'Dragon', 'Jolly', 'PA', ['Dragon Dance', 'Icicle Spear', 'Glaive Rush', 'Earthquake']),
      mk('Kyurem', 'Pressure', 'Choice Specs', 'Ice', 'Timid', 'SA', ['Freeze-Dry', 'Draco Meteor', 'Ice Beam', 'Earth Power']),
      mk('Weavile', 'Pressure', 'Heavy-Duty Boots', 'Ice', 'Jolly', 'PA', ['Triple Axel', 'Knock Off', 'Ice Shard', 'Swords Dance']),
      mk('Slowking-Galar', 'Regenerator', 'Heavy-Duty Boots', 'Water', 'Sassy', 'SB', ['Chilly Reception', 'Sludge Bomb', 'Future Sight', 'Flamethrower']),
    ],
  },
  // 34
  {
    id: 'enemy-weather-sand',
    name: '날씨 · 모래바람 모래헤치기',
    description: '히포돈/마기라스 모래 아래 몰드류가 초고속으로 돌파',
    members: [
      mk('Tyranitar', 'Sand Stream', 'Smooth Rock', 'Fairy', 'Careful', 'SB', ['Stealth Rock', 'Knock Off', 'Stone Edge', 'Thunder Wave']),
      mk('Excadrill', 'Sand Rush', 'Life Orb', 'Ground', 'Jolly', 'PA', ['Earthquake', 'Iron Head', 'Rapid Spin', 'Swords Dance']),
      mk('Hippowdon', 'Sand Stream', 'Rocky Helmet', 'Water', 'Impish', 'PB', ['Earthquake', 'Slack Off', 'Whirlwind', 'Stealth Rock']),
      mk('Dracozolt', 'Sand Rush', 'Life Orb', 'Electric', 'Naive', 'PA', ['Bolt Beak', 'Draco Meteor', 'Fire Blast', 'Earthquake']),
      mk('Ogerpon-Cornerstone', 'Sturdy', 'Cornerstone Mask', 'Rock', 'Jolly', 'PA', ['Ivy Cudgel', 'Horn Leech', 'Superpower', 'Spiky Shield']),
      mk('Gastrodon', 'Storm Drain', 'Leftovers', 'Poison', 'Calm', 'SB', ['Earth Power', 'Ice Beam', 'Recover', 'Stealth Rock']),
    ],
  },
  // 35
  {
    id: 'enemy-terrain-electric',
    name: '필드 · 일렉트릭필드 쿼크차지',
    description: '카푸꼬꼬꼭 전기필드로 미래 패러독스 몬스터를 각성',
    members: [
      mk('Tapu Koko', 'Electric Surge', 'Terrain Extender', 'Electric', 'Timid', 'SA', ['Thunderbolt', 'Volt Switch', 'Dazzling Gleam', 'Roost']),
      mk('Iron Valiant', 'Quark Drive', 'Choice Specs', 'Fairy', 'Timid', 'SA', ['Moonblast', 'Focus Blast', 'Thunderbolt', 'Shadow Ball']),
      mk('Iron Moth', 'Quark Drive', 'Booster Energy', 'Grass', 'Timid', 'SA', ['Fiery Dance', 'Sludge Wave', 'Energy Ball', 'Morning Sun']),
      mk('Iron Hands', 'Quark Drive', 'Assault Vest', 'Flying', 'Adamant', 'HP_PA', ['Drain Punch', 'Wild Charge', 'Ice Punch', 'Fake Out']),
      mk('Iron Bundle', 'Quark Drive', 'Heavy-Duty Boots', 'Ice', 'Timid', 'SA', ['Freeze-Dry', 'Hydro Pump', 'Flip Turn', 'Encore']),
      mk('Hawlucha', 'Unburden', 'Electric Seed', 'Flying', 'Adamant', 'PA', ['Acrobatics', 'Close Combat', 'Swords Dance', 'Substitute']),
    ],
  },
  // 36
  {
    id: 'enemy-terrain-psychic',
    name: '필드 · 사이코필드 선공봉쇄',
    description: '신속·기습·마하펀치를 막고 와이드포스를 난사하는 팀',
    members: [
      mk('Indeedee', 'Psychic Surge', 'Terrain Extender', 'Psychic', 'Timid', 'SA', ['Expanding Force', 'Dazzling Gleam', 'Mystical Fire', 'Healing Wish']),
      mk('Armarouge', 'Weak Armor', 'Power Herb', 'Psychic', 'Timid', 'SA', ['Expanding Force', 'Armor Cannon', 'Meteor Beam', 'Energy Ball']),
      mk('Hatterene', 'Magic Bounce', 'Leftovers', 'Water', 'Bold', 'PB', ['Draining Kiss', 'Psyshock', 'Calm Mind', 'Mystical Fire']),
      mk('Alakazam', 'Magic Guard', 'Life Orb', 'Psychic', 'Timid', 'SA', ['Expanding Force', 'Focus Blast', 'Shadow Ball', 'Nasty Plot']),
      mk('Gardevoir', 'Trace', 'Choice Scarf', 'Fairy', 'Timid', 'SA', ['Moonblast', 'Psyshock', 'Mystical Fire', 'Healing Wish']),
      mk('Slowbro', 'Regenerator', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Future Sight', 'Scald', 'Slack Off', 'Teleport']),
    ],
  },
  // 37 (OU Archetypes)
  {
    id: 'enemy-ou-voltturn',
    name: '전략 · 유턴 & 볼트체인지 기동전',
    description: '끊임없는 대면 조작으로 유리한 상성만 고르는 VoltTurn',
    members: [
      mk('Landorus-Therian', 'Intimidate', 'Choice Scarf', 'Flying', 'Jolly', 'PA', ['Earthquake', 'U-turn', 'Stone Edge', 'Knock Off']),
      mk('Rotom-Wash', 'Levitate', 'Leftovers', 'Steel', 'Bold', 'PB', ['Hydro Pump', 'Volt Switch', 'Will-O-Wisp', 'Pain Split']),
      mk('Scizor', 'Technician', 'Heavy-Duty Boots', 'Steel', 'Adamant', 'HP_PA', ['Bullet Punch', 'U-turn', 'Knock Off', 'Swords Dance']),
      mk('Meowscarada', 'Protean', 'Choice Band', 'Grass', 'Jolly', 'PA', ['Flower Trick', 'Knock Off', 'U-turn', 'Triple Axel']),
      mk('Rillaboom', 'Grassy Surge', 'Choice Band', 'Grass', 'Adamant', 'HP_PA', ['Grassy Glide', 'Wood Hammer', 'U-turn', 'Knock Off']),
      mk('Zapdos', 'Static', 'Heavy-Duty Boots', 'Water', 'Bold', 'PB', ['Volt Switch', 'Hurricane', 'Roost', 'Heat Wave']),
    ],
  },
  // 38
  {
    id: 'enemy-ou-screens',
    name: '전략 · 듀얼스크린 랭크업 폭격',
    description: '오롱털 벽 설치 뒤 랭크업 에이스가 차례로 쓸어버리는 HO',
    members: [
      mk('Grimmsnarl', 'Prankster', 'Light Clay', 'Ghost', 'Careful', 'SB', ['Reflect', 'Light Screen', 'Taunt', 'Parting Shot']),
      mk('Roaring Moon', 'Protosynthesis', 'Booster Energy', 'Flying', 'Jolly', 'PA', ['Dragon Dance', 'Acrobatics', 'Knock Off', 'Earthquake']),
      mk('Gholdengo', 'Good as Gold', 'Leftovers', 'Fairy', 'Timid', 'HP_SPE', ['Nasty Plot', 'Make It Rain', 'Shadow Ball', 'Recover']),
      mk('Kingambit', 'Supreme Overlord', 'Leftovers', 'Dark', 'Adamant', 'HP_PA', ['Swords Dance', 'Kowtow Cleave', 'Sucker Punch', 'Iron Head']),
      mk('Volcarona', 'Flame Body', 'Heavy-Duty Boots', 'Water', 'Timid', 'SA', ['Quiver Dance', 'Fiery Dance', 'Giga Drain', 'Tera Blast']),
      mk('Dragapult', 'Infiltrator', 'Life Orb', 'Dragon', 'Jolly', 'PA', ['Dragon Dance', 'Dragon Darts', 'Phantom Force', 'Substitute']),
    ],
  },
  // 39
  {
    id: 'enemy-ou-stall',
    name: '전략 · 철벽 정통 스톨',
    description: '맹독·저주·회복·압정으로 100턴을 버티는 순수 내구 팀',
    members: [
      mk('Blissey', 'Natural Cure', 'Heavy-Duty Boots', 'Dark', 'Calm', 'SB', ['Soft-Boiled', 'Seismic Toss', 'Stealth Rock', 'Heal Bell']),
      mk('Dondozo', 'Unaware', 'Heavy-Duty Boots', 'Dragon', 'Impish', 'PB', ['Wave Crash', 'Curse', 'Rest', 'Sleep Talk']),
      mk('Clodsire', 'Unaware', 'Heavy-Duty Boots', 'Steel', 'Careful', 'SB', ['Toxic', 'Recover', 'Earthquake', 'Spikes']),
      mk('Corviknight', 'Pressure', 'Leftovers', 'Dragon', 'Impish', 'PB', ['Brave Bird', 'Defog', 'Roost', 'Body Press']),
      mk('Gliscor', 'Poison Heal', 'Toxic Orb', 'Water', 'Impish', 'PB', ['Protect', 'Toxic', 'Earthquake', 'Spikes']),
      mk('Toxapex', 'Regenerator', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Recover', 'Haze', 'Toxic', 'Chilling Water']),
    ],
  },
  // 40
  {
    id: 'enemy-ou-sash-ho',
    name: '전략 · 기합의띠 선봉 압박 HO',
    description: '모든 포켓몬이 1:1을 노리며 몰아치는 초공격 팀',
    members: [
      mk('Glimmora', 'Toxic Debris', 'Focus Sash', 'Ghost', 'Timid', 'SA', ['Stealth Rock', 'Mortal Spin', 'Earth Power', 'Sludge Wave']),
      mk('Ogerpon-Wellspring', 'Water Absorb', 'Wellspring Mask', 'Water', 'Jolly', 'PA', ['Ivy Cudgel', 'Horn Leech', 'Swords Dance', 'Play Rough']),
      mk('Iron Valiant', 'Quark Drive', 'Booster Energy', 'Fairy', 'Naive', 'PA', ['Close Combat', 'Moonblast', 'Encore', 'Knock Off']),
      mk('Chien-Pao', 'Sword of Ruin', 'Focus Sash', 'Dark', 'Jolly', 'PA', ['Icicle Crash', 'Sucker Punch', 'Sacred Sword', 'Crunch']),
      mk('Dragonite', 'Multiscale', 'Heavy-Duty Boots', 'Normal', 'Adamant', 'PA', ['Dragon Dance', 'Extreme Speed', 'Earthquake', 'Ice Spinner']),
      mk('Darkrai', 'Bad Dreams', 'Life Orb', 'Poison', 'Timid', 'SA', ['Dark Pulse', 'Ice Beam', 'Sludge Bomb', 'Nasty Plot']),
    ],
  },
  // 41
  {
    id: 'enemy-ou-priority',
    name: '전략 · 선공기(우선도) 올스타',
    description: '신속·기습·불릿펀치·그래스슬라이더로 스피드를 무시하는 팀',
    members: [
      mk('Dragonite', 'Multiscale', 'Choice Band', 'Normal', 'Adamant', 'PA', ['Extreme Speed', 'Outrage', 'Earthquake', 'Fire Punch']),
      mk('Scizor', 'Technician', 'Choice Band', 'Steel', 'Adamant', 'HP_PA', ['Bullet Punch', 'U-turn', 'Close Combat', 'Dual Wingbeat']),
      mk('Rillaboom', 'Grassy Surge', 'Life Orb', 'Grass', 'Adamant', 'HP_PA', ['Grassy Glide', 'Wood Hammer', 'High Horsepower', 'Knock Off']),
      mk('Kingambit', 'Supreme Overlord', 'Black Glasses', 'Dark', 'Adamant', 'HP_PA', ['Sucker Punch', 'Kowtow Cleave', 'Iron Head', 'Swords Dance']),
      mk('Palafin', 'Zero to Hero', 'Choice Band', 'Water', 'Adamant', 'PA', ['Jet Punch', 'Flip Turn', 'Close Combat', 'Wave Crash']),
      mk('Raging Bolt', 'Protosynthesis', 'Booster Energy', 'Electric', 'Modest', 'HP_SA', ['Thunderclap', 'Draco Meteor', 'Calm Mind', 'Thunderbolt']),
    ],
  },
  // 42
  {
    id: 'enemy-ou-trick-control',
    name: '전략 · 트릭 & 구애스카프 봉쇄',
    description: '상대 막이에게 구애스카프/안경을 떠넘겨 기능을 정지시키는 팀',
    members: [
      mk('Rotom-Wash', 'Levitate', 'Choice Scarf', 'Water', 'Timid', 'SA', ['Trick', 'Volt Switch', 'Hydro Pump', 'Will-O-Wisp']),
      mk('Gholdengo', 'Good as Gold', 'Choice Scarf', 'Steel', 'Timid', 'SA', ['Trick', 'Make It Rain', 'Shadow Ball', 'Focus Blast']),
      mk('Hatterene', 'Magic Bounce', 'Assault Vest', 'Steel', 'Modest', 'HP_SA', ['Psyshock', 'Draining Kiss', 'Mystical Fire', 'Nuzzle']),
      mk('Gardevoir', 'Trace', 'Choice Specs', 'Fairy', 'Timid', 'SA', ['Trick', 'Moonblast', 'Psyshock', 'Mystical Fire']),
      mk('Corviknight', 'Mirror Armor', 'Rocky Helmet', 'Water', 'Impish', 'PB', ['Brave Bird', 'Roost', 'Defog', 'U-turn']),
      mk('Great Tusk', 'Protosynthesis', 'Leftovers', 'Ground', 'Jolly', 'PA', ['Headlong Rush', 'Ice Spinner', 'Rapid Spin', 'Stealth Rock']),
    ],
  },
  // 43
  {
    id: 'enemy-ou-dd-triple',
    name: '전략 · 용의춤 3연타 드래곤 러시',
    description: '드래곤 댄스 에이스 셋으로 물리막이를 과부하시키는 팀',
    members: [
      mk('Dragonite', 'Multiscale', 'Heavy-Duty Boots', 'Normal', 'Adamant', 'PA', ['Dragon Dance', 'Extreme Speed', 'Earthquake', 'Ice Spinner']),
      mk('Baxcalibur', 'Thermal Exchange', 'Loaded Dice', 'Ground', 'Jolly', 'PA', ['Dragon Dance', 'Icicle Spear', 'Glaive Rush', 'Earthquake']),
      mk('Salamence', 'Moxie', 'Heavy-Duty Boots', 'Flying', 'Jolly', 'PA', ['Dragon Dance', 'Dual Wingbeat', 'Earthquake', 'Outrage']),
      mk('Gyarados', 'Intimidate', 'Leftovers', 'Ground', 'Jolly', 'PA', ['Dragon Dance', 'Waterfall', 'Earthquake', 'Taunt']),
      mk('Gholdengo', 'Good as Gold', 'Air Balloon', 'Fairy', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Recover']),
      mk('Ting-Lu', 'Vessel of Ruin', 'Leftovers', 'Poison', 'Careful', 'SB', ['Stealth Rock', 'Spikes', 'Earthquake', 'Whirlwind']),
    ],
  },
  // 44 (Monotypes)
  {
    id: 'enemy-mono-fairy',
    name: '모노타입 · 페어리 요정 왕국',
    description: '강력한 드래곤 무효와 내구/화력 균형의 페어리 통일',
    members: [
      mk('Flutter Mane', 'Protosynthesis', 'Booster Energy', 'Fairy', 'Timid', 'SA', ['Moonblast', 'Shadow Ball', 'Mystical Fire', 'Calm Mind']),
      mk('Iron Valiant', 'Quark Drive', 'Life Orb', 'Fairy', 'Naive', 'PA', ['Close Combat', 'Moonblast', 'Knock Off', 'Swords Dance']),
      mk('Clefable', 'Magic Guard', 'Leftovers', 'Steel', 'Bold', 'PB', ['Moonblast', 'Soft-Boiled', 'Stealth Rock', 'Flamethrower']),
      mk('Primarina', 'Torrent', 'Assault Vest', 'Water', 'Modest', 'HP_SA', ['Sparkling Aria', 'Moonblast', 'Ice Beam', 'Flip Turn']),
      mk('Hatterene', 'Magic Bounce', 'Leftovers', 'Water', 'Bold', 'PB', ['Draining Kiss', 'Psyshock', 'Mystical Fire', 'Calm Mind']),
      mk('Azumarill', 'Huge Power', 'Sitrus Berry', 'Water', 'Adamant', 'HP_PA', ['Belly Drum', 'Aqua Jet', 'Play Rough', 'Knock Off']),
    ],
  },
  // 45
  {
    id: 'enemy-mono-dragon',
    name: '모노타입 · 드래곤 제국',
    description: '종족값 깡패들로 밀어붙이는 드래곤 통일',
    members: [
      mk('Dragapult', 'Infiltrator', 'Choice Specs', 'Ghost', 'Timid', 'SA', ['Draco Meteor', 'Shadow Ball', 'Flamethrower', 'U-turn']),
      mk('Dragonite', 'Multiscale', 'Heavy-Duty Boots', 'Normal', 'Adamant', 'PA', ['Dragon Dance', 'Extreme Speed', 'Earthquake', 'Fire Punch']),
      mk('Garchomp', 'Rough Skin', 'Rocky Helmet', 'Ground', 'Jolly', 'PA', ['Stealth Rock', 'Earthquake', 'Dragon Tail', 'Fire Fang']),
      mk('Roaring Moon', 'Protosynthesis', 'Booster Energy', 'Flying', 'Jolly', 'PA', ['Dragon Dance', 'Acrobatics', 'Knock Off', 'Earthquake']),
      mk('Archaludon', 'Stamina', 'Assault Vest', 'Fairy', 'Modest', 'HP_SA', ['Draco Meteor', 'Flash Cannon', 'Body Press', 'Thunderbolt']),
      mk('Kyurem', 'Pressure', 'Heavy-Duty Boots', 'Ice', 'Timid', 'SA', ['Freeze-Dry', 'Draco Meteor', 'Earth Power', 'Substitute']),
    ],
  },
  // 46
  {
    id: 'enemy-mono-ghost',
    name: '모노타입 · 고스트 심야극장',
    description: '노말·격투 무효로 교체를 흔드는 고스트 통일',
    members: [
      mk('Gholdengo', 'Good as Gold', 'Air Balloon', 'Fairy', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Recover']),
      mk('Dragapult', 'Infiltrator', 'Choice Band', 'Ghost', 'Jolly', 'PA', ['Dragon Darts', 'Phantom Force', 'U-turn', 'Sucker Punch']),
      mk('Skeledirge', 'Unaware', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Torch Song', 'Slack Off', 'Will-O-Wisp', 'Hex']),
      mk('Flutter Mane', 'Protosynthesis', 'Choice Specs', 'Ghost', 'Timid', 'SA', ['Shadow Ball', 'Moonblast', 'Mystical Fire', 'Psyshock']),
      mk('Sinistcha', 'Hospitality', 'Leftovers', 'Poison', 'Bold', 'PB', ['Matcha Gotcha', 'Strength Sap', 'Calm Mind', 'Shadow Ball']),
      mk('Annihilape', 'Defiant', 'Leftovers', 'Water', 'Careful', 'SB', ['Rage Fist', 'Drain Punch', 'Bulk Up', 'Taunt']),
    ],
  },
  // 47
  {
    id: 'enemy-mono-steel',
    name: '모노타입 · 강철 철벽 군단',
    description: '독 무효와 압도적인 내성 상성의 강철 통일',
    members: [
      mk('Kingambit', 'Supreme Overlord', 'Black Glasses', 'Dark', 'Adamant', 'HP_PA', ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Swords Dance']),
      mk('Gholdengo', 'Good as Gold', 'Choice Scarf', 'Steel', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Trick', 'Focus Blast']),
      mk('Corviknight', 'Mirror Armor', 'Rocky Helmet', 'Dragon', 'Impish', 'PB', ['Brave Bird', 'Defog', 'Roost', 'U-turn']),
      mk('Heatran', 'Flash Fire', 'Leftovers', 'Grass', 'Calm', 'SB', ['Magma Storm', 'Earth Power', 'Taunt', 'Stealth Rock']),
      mk('Scizor', 'Technician', 'Heavy-Duty Boots', 'Steel', 'Adamant', 'HP_PA', ['Bullet Punch', 'U-turn', 'Close Combat', 'Swords Dance']),
      mk('Excadrill', 'Mold Breaker', 'Focus Sash', 'Ground', 'Jolly', 'PA', ['Earthquake', 'Iron Head', 'Rapid Spin', 'Stealth Rock']),
    ],
  },
  // 48
  {
    id: 'enemy-mono-fighting',
    name: '모노타입 · 격투 열혈 도장',
    description: '강철·악·노말을 분쇄하는 격투 어태커 통일',
    members: [
      mk('Iron Valiant', 'Quark Drive', 'Booster Energy', 'Fairy', 'Naive', 'PA', ['Close Combat', 'Moonblast', 'Knock Off', 'Encore']),
      mk('Great Tusk', 'Protosynthesis', 'Leftovers', 'Ground', 'Jolly', 'PA', ['Headlong Rush', 'Ice Spinner', 'Rapid Spin', 'Stealth Rock']),
      mk('Urshifu-Rapid-Strike', 'Unseen Fist', 'Choice Band', 'Water', 'Jolly', 'PA', ['Surging Strikes', 'Close Combat', 'Aqua Jet', 'U-turn']),
      mk('Sneasler', 'Unburden', 'White Herb', 'Fighting', 'Adamant', 'PA', ['Close Combat', 'Dire Claw', 'Acrobatics', 'Swords Dance']),
      mk('Breloom', 'Technician', 'Focus Sash', 'Grass', 'Jolly', 'PA', ['Spore', 'Mach Punch', 'Bullet Seed', 'Rock Tomb']),
      mk('Zamazenta', 'Dauntless Shield', 'Heavy-Duty Boots', 'Fighting', 'Jolly', 'PA', ['Close Combat', 'Crunch', 'Ice Fang', 'Heavy Slam']),
    ],
  },
  // 49
  {
    id: 'enemy-mono-water',
    name: '모노타입 · 물 대양 함대',
    description: '공수 밸런스와 비 화력이 조화로운 물 통일',
    members: [
      mk('Pelipper', 'Drizzle', 'Damp Rock', 'Ground', 'Bold', 'PB', ['Hurricane', 'Weather Ball', 'U-turn', 'Roost']),
      mk('Urshifu-Rapid-Strike', 'Unseen Fist', 'Punching Glove', 'Water', 'Jolly', 'PA', ['Surging Strikes', 'Close Combat', 'Swords Dance', 'Aqua Jet']),
      mk('Toxapex', 'Regenerator', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Recover', 'Haze', 'Baneful Bunker']),
      mk('Alomomola', 'Regenerator', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Wish', 'Protect', 'Flip Turn', 'Scald']),
      mk('Ogerpon-Wellspring', 'Water Absorb', 'Wellspring Mask', 'Water', 'Jolly', 'PA', ['Ivy Cudgel', 'Horn Leech', 'Swords Dance', 'Play Rough']),
      mk('Swampert', 'Torrent', 'Leftovers', 'Water', 'Relaxed', 'PB', ['Stealth Rock', 'Flip Turn', 'Earthquake', 'Ice Beam']),
    ],
  },
  // 50
  {
    id: 'enemy-mono-fire',
    name: '모노타입 · 불꽃 염열 부대',
    description: '화상 무효와 폭발적인 화력의 불꽃 통일',
    members: [
      mk('Torkoal', 'Drought', 'Heat Rock', 'Fire', 'Bold', 'PB', ['Lava Plume', 'Stealth Rock', 'Rapid Spin', 'Solar Beam']),
      mk('Cinderace', 'Libero', 'Heavy-Duty Boots', 'Fire', 'Jolly', 'PA', ['Pyro Ball', 'U-turn', 'Court Change', 'High Jump Kick']),
      mk('Volcarona', 'Flame Body', 'Heavy-Duty Boots', 'Grass', 'Timid', 'SA', ['Quiver Dance', 'Fiery Dance', 'Giga Drain', 'Tera Blast']),
      mk('Heatran', 'Flash Fire', 'Air Balloon', 'Grass', 'Calm', 'SB', ['Magma Storm', 'Earth Power', 'Taunt', 'Flash Cannon']),
      mk('Chi-Yu', 'Beads of Ruin', 'Choice Scarf', 'Fire', 'Timid', 'SA', ['Overheat', 'Dark Pulse', 'Flamethrower', 'Psychic']),
      mk('Iron Moth', 'Quark Drive', 'Booster Energy', 'Ground', 'Timid', 'SA', ['Fiery Dance', 'Sludge Wave', 'Energy Ball', 'Morning Sun']),
    ],
  },
];

module.exports = { EXTRA_ENEMY_PRESETS };
