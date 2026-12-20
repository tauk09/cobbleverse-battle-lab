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

const CUSTOM_FREE_ABILITY_PRESETS = [
  // 51
  {
    id: 'free-01-hugepower-slaking',
    name: '특성자유 · 천하장사 게을킹 & 폭주단',
    description: '게으름·슬로스타트 페널티를 지우고 천하장사로 치환한 괴물 물리팀',
    members: [
      mk('Slaking', 'Huge Power', 'Choice Scarf', 'Normal', 'Jolly', 'PA', ['Giga Impact', 'Earthquake', 'Knock Off', 'Play Rough']),
      mk('Regigigas', 'Huge Power', 'Silk Scarf', 'Normal', 'Adamant', 'HP_PA', ['Crush Grip', 'Earthquake', 'Knock Off', 'Drain Punch']),
      mk('Archeops', 'Magic Guard', 'Life Orb', 'Rock', 'Jolly', 'PA', ['Head Smash', 'Brave Bird', 'Earthquake', 'Roost']),
      mk('Golisopod', 'Intimidate', 'Assault Vest', 'Water', 'Adamant', 'HP_PA', ['First Impression', 'Liquidation', 'Close Combat', 'Leech Life']),
      mk('Palafin', 'Huge Power', 'Choice Band', 'Water', 'Adamant', 'PA', ['Jet Punch', 'Wave Crash', 'Close Combat', 'Flip Turn']),
      mk('Toedscruel', 'Prankster', 'Focus Sash', 'Grass', 'Timid', 'HP_SPE', ['Spore', 'Earth Power', 'Rapid Spin', 'Stealth Rock']),
    ],
  },
  // 52
  {
    id: 'free-02-furcoat-wall',
    name: '특성자유 · 퍼코트 & 아이스스케일 요새',
    description: '물리·특수 피해를 각각 반감하는 극단적 방어 특성 조합',
    members: [
      mk('Chansey', 'Fur Coat', 'Eviolite', 'Ghost', 'Bold', 'PB', ['Soft-Boiled', 'Seismic Toss', 'Thunder Wave', 'Heal Bell']),
      mk('Blissey', 'Fur Coat', 'Heavy-Duty Boots', 'Dark', 'Bold', 'PB', ['Soft-Boiled', 'Wish', 'Protect', 'Toxic']),
      mk('Dondozo', 'Ice Scales', 'Leftovers', 'Fairy', 'Careful', 'SB', ['Wave Crash', 'Curse', 'Rest', 'Sleep Talk']),
      mk('Avalugg', 'Ice Scales', 'Heavy-Duty Boots', 'Fighting', 'Careful', 'SB', ['Body Press', 'Iron Defense', 'Recover', 'Rapid Spin']),
      mk('Toxapex', 'Ice Scales', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Recover', 'Haze', 'Baneful Bunker']),
      mk('Corviknight', 'Fur Coat', 'Rocky Helmet', 'Dragon', 'Impish', 'PB', ['Brave Bird', 'Roost', 'Defog', 'Body Press']),
    ],
  },
  // 53
  {
    id: 'free-03-prankster-spore',
    name: '특성자유 · 짓궂은마음 수면 & 저주',
    description: '버섯포자·길동무·하품·앵콜을 선공(+1)으로 꽂는 악마 제어팀',
    members: [
      mk('Breloom', 'Prankster', 'Focus Sash', 'Grass', 'Jolly', 'PA', ['Spore', 'Leech Seed', 'Substitute', 'Mach Punch']),
      mk('Amoonguss', 'Prankster', 'Rocky Helmet', 'Water', 'Bold', 'PB', ['Spore', 'Strength Sap', 'Toxic', 'Clear Smog']),
      mk('Gengar', 'Prankster', 'Focus Sash', 'Ghost', 'Timid', 'SA', ['Destiny Bond', 'Encore', 'Shadow Ball', 'Taunt']),
      mk('Darkrai', 'Prankster', 'Leftovers', 'Dark', 'Timid', 'SA', ['Hypnosis', 'Substitute', 'Dark Pulse', 'Nasty Plot']),
      mk('Alakazam', 'Prankster', 'Focus Sash', 'Psychic', 'Timid', 'SA', ['Encore', 'Thunder Wave', 'Psychic', 'Trick']),
      mk('Gholdengo', 'Good as Gold', 'Air Balloon', 'Fairy', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Recover']),
    ],
  },
  // 54
  {
    id: 'free-04-contrary-overload',
    name: '특성자유 · 심술꾸러기(Contrary) 오버히트',
    description: '오버히트·리프스톰·용성군·인파이트를 쓸수록 랭크가 폭등하는 팀',
    members: [
      mk('Chi-Yu', 'Contrary', 'Choice Scarf', 'Fire', 'Timid', 'SA', ['Overheat', 'Dark Pulse', 'Flamethrower', 'Psychic']),
      mk('Latios', 'Contrary', 'Soul Dew', 'Dragon', 'Timid', 'SA', ['Draco Meteor', 'Luster Purge', 'Aura Sphere', 'Recover']),
      mk('Annihilape', 'Contrary', 'Leftovers', 'Fighting', 'Jolly', 'PA', ['Close Combat', 'Rage Fist', 'Drain Punch', 'Bulk Up']),
      mk('Gholdengo', 'Contrary', 'Air Balloon', 'Steel', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Recover', 'Focus Blast']),
      mk('Iron Valiant', 'Contrary', 'Booster Energy', 'Fairy', 'Naive', 'PA', ['Close Combat', 'Moonblast', 'Leaf Blade', 'Knock Off']),
      mk('Rillaboom', 'Contrary', 'Assault Vest', 'Grass', 'Adamant', 'HP_PA', ['Wood Hammer', 'Grassy Glide', 'High Horsepower', 'Superpower']),
    ],
  },
  // 55
  {
    id: 'free-05-noguard-ohko',
    name: '특성자유 · 노가드(No Guard) 필중 화력',
    description: '폭풍·눈보라·기합구슬·최면술을 100% 명중시키는 폭격 팀',
    members: [
      mk('Gengar', 'No Guard', 'Focus Sash', 'Ghost', 'Timid', 'SA', ['Hypnosis', 'Focus Blast', 'Shadow Ball', 'Sludge Bomb']),
      mk('Zapdos', 'No Guard', 'Heavy-Duty Boots', 'Electric', 'Timid', 'SA', ['Zap Cannon', 'Hurricane', 'Heat Wave', 'Roost']),
      mk('Dragapult', 'No Guard', 'Choice Specs', 'Ghost', 'Timid', 'SA', ['Dragon Rush', 'Fire Blast', 'Hydro Pump', 'Shadow Ball']),
      mk('Kyurem', 'No Guard', 'Choice Specs', 'Ice', 'Timid', 'SA', ['Blizzard', 'Focus Blast', 'Draco Meteor', 'Earth Power']),
      mk('Tyranitar', 'No Guard', 'Choice Band', 'Rock', 'Adamant', 'HP_PA', ['Dynamic Punch', 'Stone Edge', 'Knock Off', 'Earthquake']),
      mk('Magnezone', 'No Guard', 'Choice Specs', 'Electric', 'Modest', 'HP_SA', ['Zap Cannon', 'Flash Cannon', 'Tri Attack', 'Volt Switch']),
    ],
  },
  // 56
  {
    id: 'free-06-poisonheal-army',
    name: '특성자유 · 포이즌힐(Poison Heal) 좀비 군단',
    description: '맹독 구슬로 매턴 1/8씩 회복하며 상태이상도 완벽 면역',
    members: [
      mk('Gliscor', 'Poison Heal', 'Toxic Orb', 'Water', 'Impish', 'PB', ['Protect', 'Substitute', 'Earthquake', 'Toxic']),
      mk('Ursaluna', 'Poison Heal', 'Toxic Orb', 'Normal', 'Adamant', 'HP_PA', ['Facade', 'Earthquake', 'Protect', 'Swords Dance']),
      mk('Dragonite', 'Poison Heal', 'Toxic Orb', 'Normal', 'Adamant', 'HP_PA', ['Dragon Dance', 'Facade', 'Earthquake', 'Roost']),
      mk('Skarmory', 'Poison Heal', 'Toxic Orb', 'Steel', 'Impish', 'PB', ['Iron Defense', 'Body Press', 'Roost', 'Stealth Rock']),
      mk('Corviknight', 'Poison Heal', 'Toxic Orb', 'Dragon', 'Impish', 'PB', ['Bulk Up', 'Brave Bird', 'Roost', 'Defog']),
      mk('Heatran', 'Poison Heal', 'Toxic Orb', 'Grass', 'Calm', 'SB', ['Magma Storm', 'Earth Power', 'Protect', 'Taunt']),
    ],
  },
  // 57
  {
    id: 'free-07-serenegrace-flinch',
    name: '특성자유 · 하늘의은총(Serene Grace) 풀죽음 지옥',
    description: '아이언헤드·에어슬래시·성스러운불꽃 부가효과 2배 악몽',
    members: [
      mk('Dragapult', 'Serene Grace', 'Choice Scarf', 'Steel', 'Jolly', 'PA', ['Dragon Darts', 'Phantom Force', 'U-turn', 'Fire Blast']),
      mk('Togekiss', 'Serene Grace', 'Choice Scarf', 'Fairy', 'Timid', 'SA', ['Air Slash', 'Dazzling Gleam', 'Flamethrower', 'Trick']),
      mk('Jirachi', 'Serene Grace', 'Leftovers', 'Steel', 'Jolly', 'PA', ['Iron Head', 'Body Slam', 'U-turn', 'Wish']),
      mk('Scizor', 'Serene Grace', 'Heavy-Duty Boots', 'Steel', 'Adamant', 'HP_PA', ['Bullet Punch', 'Iron Head', 'U-turn', 'Knock Off']),
      mk('Ho-Oh', 'Serene Grace', 'Heavy-Duty Boots', 'Fire', 'Careful', 'SB', ['Sacred Fire', 'Brave Bird', 'Recover', 'Whirlwind']),
      mk('Meloetta', 'Serene Grace', 'Life Orb', 'Normal', 'Timid', 'SA', ['Psychic', 'Shadow Ball', 'Focus Blast', 'Hyper Voice']),
    ],
  },
  // 58
  {
    id: 'free-08-speedboost-sweep',
    name: '특성자유 · 가속(Speed Boost) 스위퍼 부대',
    description: '방어로 1턴만 벌어도 스피드 역전이 불가능한 고속 돌파팀',
    members: [
      mk('Garchomp', 'Speed Boost', 'Life Orb', 'Ground', 'Adamant', 'PA', ['Protect', 'Swords Dance', 'Earthquake', 'Outrage']),
      mk('Tyranitar', 'Speed Boost', 'Weakness Policy', 'Dark', 'Adamant', 'PA', ['Protect', 'Crunch', 'Stone Edge', 'Earthquake']),
      mk('Heatran', 'Speed Boost', 'Leftovers', 'Fire', 'Modest', 'SA', ['Protect', 'Magma Storm', 'Earth Power', 'Flash Cannon']),
      mk('Ursaluna-Bloodmoon', 'Speed Boost', 'Life Orb', 'Normal', 'Modest', 'SA', ['Protect', 'Blood Moon', 'Earth Power', 'Calm Mind']),
      mk('Rampardos', 'Speed Boost', 'Focus Sash', 'Rock', 'Adamant', 'PA', ['Protect', 'Head Smash', 'Earthquake', 'Crunch']),
      mk('Melmetal', 'Speed Boost', 'Life Orb', 'Steel', 'Adamant', 'HP_PA', ['Protect', 'Double Iron Bash', 'Earthquake', 'Thunder Punch']),
    ],
  },
  // 59
  {
    id: 'free-09-adaptability-stab',
    name: '특성자유 · 적응력(Adaptability) 자속 2배 폭격',
    description: '자속 보정을 2배로 펌핑해 상성을 무시하는 극딜 팀',
    members: [
      mk('Dragapult', 'Adaptability', 'Choice Specs', 'Ghost', 'Timid', 'SA', ['Draco Meteor', 'Shadow Ball', 'Flamethrower', 'U-turn']),
      mk('Porygon-Z', 'Adaptability', 'Choice Scarf', 'Normal', 'Timid', 'SA', ['Tri Attack', 'Shadow Ball', 'Ice Beam', 'Trick']),
      mk('Gholdengo', 'Adaptability', 'Choice Specs', 'Steel', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Focus Blast', 'Trick']),
      mk('Chi-Yu', 'Adaptability', 'Choice Specs', 'Fire', 'Timid', 'SA', ['Overheat', 'Dark Pulse', 'Flamethrower', 'Psychic']),
      mk('Urshifu-Rapid-Strike', 'Adaptability', 'Choice Band', 'Water', 'Jolly', 'PA', ['Surging Strikes', 'Close Combat', 'Aqua Jet', 'U-turn']),
      mk('Kingambit', 'Adaptability', 'Black Glasses', 'Dark', 'Adamant', 'HP_PA', ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Swords Dance']),
    ],
  },
  // 60
  {
    id: 'free-10-tintedlens-break',
    name: '특성자유 · 색안경(Tinted Lens) 반감 무시',
    description: '반감으로 받아내는 상대 막이를 정배율 화력으로 찢어버리는 팀',
    members: [
      mk('Dragapult', 'Tinted Lens', 'Choice Specs', 'Dragon', 'Timid', 'SA', ['Draco Meteor', 'Shadow Ball', 'Flamethrower', 'U-turn']),
      mk('Flutter Mane', 'Tinted Lens', 'Choice Specs', 'Fairy', 'Timid', 'SA', ['Moonblast', 'Shadow Ball', 'Psyshock', 'Mystical Fire']),
      mk('Iron Valiant', 'Tinted Lens', 'Life Orb', 'Fairy', 'Naive', 'PA', ['Close Combat', 'Moonblast', 'Knock Off', 'Swords Dance']),
      mk('Dragonite', 'Tinted Lens', 'Choice Band', 'Normal', 'Adamant', 'PA', ['Extreme Speed', 'Outrage', 'Earthquake', 'Fire Punch']),
      mk('Scizor', 'Tinted Lens', 'Choice Band', 'Steel', 'Adamant', 'HP_PA', ['Bullet Punch', 'U-turn', 'Knock Off', 'Close Combat']),
      mk('Gengar', 'Tinted Lens', 'Choice Specs', 'Ghost', 'Timid', 'SA', ['Shadow Ball', 'Sludge Wave', 'Focus Blast', 'Trick']),
    ],
  },
  // 61
  {
    id: 'free-11-eartheater-steel',
    name: '특성자유 · 흙먹기(Earth Eater) 강철 군단',
    description: '지진 약점을 전부 체력 회복으로 뒤집은 강철/불/전기 팀',
    members: [
      mk('Heatran', 'Earth Eater', 'Leftovers', 'Fire', 'Calm', 'SB', ['Magma Storm', 'Earth Power', 'Taunt', 'Stealth Rock']),
      mk('Magnezone', 'Earth Eater', 'Choice Specs', 'Electric', 'Modest', 'HP_SA', ['Thunderbolt', 'Flash Cannon', 'Volt Switch', 'Body Press']),
      mk('Kingambit', 'Earth Eater', 'Leftovers', 'Dark', 'Adamant', 'HP_PA', ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Swords Dance']),
      mk('Regieleki', 'Earth Eater', 'Heavy-Duty Boots', 'Electric', 'Timid', 'SA', ['Thunderbolt', 'Volt Switch', 'Rapid Spin', 'Explosion']),
      mk('Gholdengo', 'Earth Eater', 'Leftovers', 'Steel', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Recover']),
      mk('Tyranitar', 'Earth Eater', 'Assault Vest', 'Dark', 'Adamant', 'HP_PA', ['Stone Edge', 'Knock Off', 'Earthquake', 'Heavy Slam']),
    ],
  },
  // 62
  {
    id: 'free-12-wellbaked-steel',
    name: '특성자유 · 노릇노릇바디 강철·벌레 요새',
    description: '불꽃 기술을 맞으면 방어 +2가 되는 절대 불꽃 면역 팀',
    members: [
      mk('Ferrothorn', 'Well-Baked Body', 'Leftovers', 'Grass', 'Relaxed', 'PB', ['Leech Seed', 'Stealth Rock', 'Power Whip', 'Knock Off']),
      mk('Scizor', 'Well-Baked Body', 'Leftovers', 'Steel', 'Impish', 'PB', ['Bullet Punch', 'U-turn', 'Swords Dance', 'Roost']),
      mk('Corviknight', 'Well-Baked Body', 'Rocky Helmet', 'Steel', 'Impish', 'PB', ['Body Press', 'Iron Defense', 'Roost', 'Defog']),
      mk('Skarmory', 'Well-Baked Body', 'Leftovers', 'Steel', 'Impish', 'PB', ['Spikes', 'Whirlwind', 'Roost', 'Body Press']),
      mk('Forretress', 'Well-Baked Body', 'Leftovers', 'Steel', 'Relaxed', 'PB', ['Stealth Rock', 'Rapid Spin', 'Toxic Spikes', 'Volt Switch']),
      mk('Melmetal', 'Well-Baked Body', 'Assault Vest', 'Steel', 'Adamant', 'HP_PA', ['Double Iron Bash', 'Earthquake', 'Ice Punch', 'Thunder Punch']),
    ],
  },
  // 63
  {
    id: 'free-13-levitate-electric',
    name: '특성자유 · 부유(Levitate) 땅 무효 전격',
    description: '지진 무효로 약점이 사라진 전기·독 중심 팀',
    members: [
      mk('Regieleki', 'Levitate', 'Choice Specs', 'Electric', 'Timid', 'SA', ['Thunderbolt', 'Volt Switch', 'Tera Blast', 'Rapid Spin']),
      mk('Toxapex', 'Levitate', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Recover', 'Haze', 'Baneful Bunker']),
      mk('Zeraora', 'Levitate', 'Life Orb', 'Electric', 'Jolly', 'PA', ['Plasma Fists', 'Close Combat', 'Knock Off', 'Volt Switch']),
      mk('Tapu Koko', 'Levitate', 'Heavy-Duty Boots', 'Electric', 'Timid', 'SA', ['Thunderbolt', 'Dazzling Gleam', 'Volt Switch', 'Roost']),
      mk('Glimmora', 'Levitate', 'Focus Sash', 'Rock', 'Timid', 'SA', ['Stealth Rock', 'Mortal Spin', 'Earth Power', 'Sludge Wave']),
      mk('Miraidon', 'Levitate', 'Choice Specs', 'Electric', 'Timid', 'SA', ['Electro Drift', 'Draco Meteor', 'Volt Switch', 'Dazzling Gleam']),
    ],
  },
  // 64
  {
    id: 'free-14-sheerforce-lo',
    name: '특성자유 · 우격다짐(Sheer Force) 생구 무반동',
    description: '생명의구슬 1.3배×우격다짐 1.3배 = 1.69배 무반동 폭격',
    members: [
      mk('Landorus-Therian', 'Sheer Force', 'Life Orb', 'Ground', 'Naive', 'SA', ['Earth Power', 'Sludge Wave', 'Psychic', 'Rock Slide']),
      mk('Nidoking', 'Sheer Force', 'Life Orb', 'Ground', 'Timid', 'SA', ['Earth Power', 'Sludge Wave', 'Ice Beam', 'Flamethrower']),
      mk('Garchomp', 'Sheer Force', 'Life Orb', 'Ground', 'Jolly', 'PA', ['Rock Slide', 'Iron Head', 'Fire Fang', 'Earthquake']),
      mk('Baxcalibur', 'Sheer Force', 'Life Orb', 'Dragon', 'Jolly', 'PA', ['Icicle Crash', 'Iron Head', 'Crunch', 'Dragon Dance']),
      mk('Zapdos', 'Sheer Force', 'Life Orb', 'Electric', 'Timid', 'SA', ['Thunderbolt', 'Hurricane', 'Heat Wave', 'Roost']),
      mk('Hydreigon', 'Sheer Force', 'Life Orb', 'Dark', 'Timid', 'SA', ['Dark Pulse', 'Flamethrower', 'Earth Power', 'Flash Cannon']),
    ],
  },
  // 65
  {
    id: 'free-15-toughclaws-rush',
    name: '특성자유 · 단단한발톱 접촉기 돌파',
    description: '인파이트·유턴·탁쳐서떨구기·불릿펀치에 1.3배 보정',
    members: [
      mk('Urshifu-Rapid-Strike', 'Tough Claws', 'Choice Band', 'Water', 'Jolly', 'PA', ['Surging Strikes', 'Close Combat', 'Aqua Jet', 'U-turn']),
      mk('Scizor', 'Tough Claws', 'Life Orb', 'Steel', 'Adamant', 'HP_PA', ['Bullet Punch', 'U-turn', 'Close Combat', 'Knock Off']),
      mk('Weavile', 'Tough Claws', 'Heavy-Duty Boots', 'Dark', 'Jolly', 'PA', ['Triple Axel', 'Knock Off', 'Ice Shard', 'Swords Dance']),
      mk('Meowscarada', 'Tough Claws', 'Choice Band', 'Grass', 'Jolly', 'PA', ['Flower Trick', 'Knock Off', 'U-turn', 'Play Rough']),
      mk('Zacian-Crowned', 'Tough Claws', 'Rusted Sword', 'Fairy', 'Jolly', 'PA', ['Behemoth Blade', 'Play Rough', 'Close Combat', 'Wild Charge']),
      mk('Roaring Moon', 'Tough Claws', 'Life Orb', 'Dark', 'Jolly', 'PA', ['Knock Off', 'Outrage', 'Acrobatics', 'U-turn']),
    ],
  },
  // 66
  {
    id: 'free-16-technician-multi',
    name: '특성자유 · 테크니션 다단히트 폭격',
    description: '고드름침·씨기관총·불릿펀치·마하펀치 위력 1.5배 극대화',
    members: [
      mk('Baxcalibur', 'Technician', 'Loaded Dice', 'Ice', 'Jolly', 'PA', ['Icicle Spear', 'Scale Shot', 'Dragon Dance', 'Earthquake']),
      mk('Breloom', 'Technician', 'Focus Sash', 'Grass', 'Jolly', 'PA', ['Bullet Seed', 'Mach Punch', 'Spore', 'Rock Tomb']),
      mk('Maushold', 'Technician', 'Wide Lens', 'Normal', 'Jolly', 'PA', ['Population Bomb', 'Tidy Up', 'Bite', 'Encore']),
      mk('Dragonite', 'Technician', 'Loaded Dice', 'Flying', 'Adamant', 'PA', ['Scale Shot', 'Dual Wingbeat', 'Dragon Dance', 'Extreme Speed']),
      mk('Cloyster', 'Technician', 'Focus Sash', 'Ice', 'Adamant', 'PA', ['Shell Smash', 'Icicle Spear', 'Rock Blast', 'Ice Shard']),
      mk('Scizor', 'Technician', 'Choice Band', 'Steel', 'Adamant', 'HP_PA', ['Bullet Punch', 'Dual Wingbeat', 'U-turn', 'Close Combat']),
    ],
  },
  // 67
  {
    id: 'free-17-purifyingsalt',
    name: '특성자유 · 정화의소금 상태이상 절대면역',
    description: '독·화상·마비·수면·고스트 반감을 전 멤버에 부여한 안정감 끝판왕',
    members: [
      mk('Gholdengo', 'Purifying Salt', 'Leftovers', 'Fairy', 'Timid', 'HP_SPE', ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Recover']),
      mk('Ting-Lu', 'Purifying Salt', 'Leftovers', 'Poison', 'Careful', 'SB', ['Stealth Rock', 'Spikes', 'Earthquake', 'Whirlwind']),
      mk('Blissey', 'Purifying Salt', 'Heavy-Duty Boots', 'Dark', 'Calm', 'SB', ['Soft-Boiled', 'Seismic Toss', 'Calm Mind', 'Shadow Ball']),
      mk('Snorlax', 'Purifying Salt', 'Leftovers', 'Ghost', 'Careful', 'SB', ['Curse', 'Body Slam', 'Rest', 'Earthquake']),
      mk('Dondozo', 'Purifying Salt', 'Leftovers', 'Fairy', 'Impish', 'PB', ['Wave Crash', 'Curse', 'Rest', 'Body Press']),
      mk('Skeledirge', 'Purifying Salt', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Torch Song', 'Slack Off', 'Will-O-Wisp', 'Hex']),
    ],
  },
  // 68
  {
    id: 'free-18-goodasgold-stall',
    name: '특성자유 · 황금몸(Good as Gold) 변화기 면역',
    description: '맹독·씨뿌리기·도발·하품·날려버리기를 전부 씹는 철벽 팀',
    members: [
      mk('Blissey', 'Good as Gold', 'Leftovers', 'Ghost', 'Bold', 'PB', ['Soft-Boiled', 'Seismic Toss', 'Wish', 'Protect']),
      mk('Toxapex', 'Good as Gold', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Recover', 'Haze', 'Chilling Water']),
      mk('Clodsire', 'Good as Gold', 'Heavy-Duty Boots', 'Steel', 'Careful', 'SB', ['Recover', 'Earthquake', 'Toxic', 'Stealth Rock']),
      mk('Corviknight', 'Good as Gold', 'Leftovers', 'Dragon', 'Impish', 'PB', ['Iron Defense', 'Body Press', 'Roost', 'Defog']),
      mk('Gholdengo', 'Good as Gold', 'Air Balloon', 'Fairy', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Recover']),
      mk('Dragonite', 'Good as Gold', 'Heavy-Duty Boots', 'Normal', 'Adamant', 'PA', ['Dragon Dance', 'Extreme Speed', 'Earthquake', 'Roost']),
    ],
  },
  // 69
  {
    id: 'free-19-multiscale-dd',
    name: '특성자유 · 멀티스케일 랭크업 에이스',
    description: '풀피 반감으로 무조건 1번 이상 춤추는 스위퍼 집단',
    members: [
      mk('Volcarona', 'Multiscale', 'Heavy-Duty Boots', 'Grass', 'Timid', 'SA', ['Quiver Dance', 'Fiery Dance', 'Giga Drain', 'Roost']),
      mk('Dragonite', 'Multiscale', 'Heavy-Duty Boots', 'Normal', 'Adamant', 'PA', ['Dragon Dance', 'Extreme Speed', 'Earthquake', 'Roost']),
      mk('Kingambit', 'Multiscale', 'Leftovers', 'Dark', 'Adamant', 'HP_PA', ['Swords Dance', 'Kowtow Cleave', 'Sucker Punch', 'Iron Head']),
      mk('Roaring Moon', 'Multiscale', 'Heavy-Duty Boots', 'Flying', 'Jolly', 'PA', ['Dragon Dance', 'Acrobatics', 'Knock Off', 'Roost']),
      mk('Gholdengo', 'Multiscale', 'Heavy-Duty Boots', 'Fairy', 'Timid', 'SA', ['Nasty Plot', 'Make It Rain', 'Shadow Ball', 'Recover']),
      mk('Baxcalibur', 'Multiscale', 'Heavy-Duty Boots', 'Ground', 'Jolly', 'PA', ['Dragon Dance', 'Icicle Spear', 'Glaive Rush', 'Earthquake']),
    ],
  },
  // 70
  {
    id: 'free-20-stamina-press',
    name: '특성자유 · 지구력(Stamina) 바디프레스',
    description: '다단히트나 약한 공격을 맞을수록 방어가 폭등해 역으로 분쇄',
    members: [
      mk('Archaludon', 'Stamina', 'Assault Vest', 'Fairy', 'Modest', 'HP_SA', ['Body Press', 'Electro Shot', 'Draco Meteor', 'Flash Cannon']),
      mk('Corviknight', 'Stamina', 'Leftovers', 'Fighting', 'Impish', 'PB', ['Body Press', 'Roost', 'Defog', 'Brave Bird']),
      mk('Skarmory', 'Stamina', 'Rocky Helmet', 'Fighting', 'Impish', 'PB', ['Body Press', 'Roost', 'Stealth Rock', 'Whirlwind']),
      mk('Ting-Lu', 'Stamina', 'Leftovers', 'Poison', 'Impish', 'PB', ['Body Press', 'Earthquake', 'Rest', 'Sleep Talk']),
      mk('Goodra-Hisui', 'Stamina', 'Leftovers', 'Fairy', 'Impish', 'PB', ['Body Press', 'Heavy Slam', 'Dragon Tail', 'Rest']),
      mk('Regirock', 'Stamina', 'Leftovers', 'Fighting', 'Impish', 'PB', ['Body Press', 'Iron Defense', 'Rest', 'Stealth Rock']),
    ],
  },
  // 71
  {
    id: 'free-21-flashfire-grass',
    name: '특성자유 · 타오르는불꽃 풀·강철 코어',
    description: '불꽃 약점을 무효화+화염 위력 1.5배로 되돌려주는 팀',
    members: [
      mk('Ferrothorn', 'Flash Fire', 'Leftovers', 'Grass', 'Relaxed', 'PB', ['Leech Seed', 'Stealth Rock', 'Power Whip', 'Knock Off']),
      mk('Scizor', 'Flash Fire', 'Life Orb', 'Steel', 'Adamant', 'HP_PA', ['Bullet Punch', 'U-turn', 'Swords Dance', 'Close Combat']),
      mk('Rillaboom', 'Flash Fire', 'Choice Band', 'Grass', 'Adamant', 'HP_PA', ['Grassy Glide', 'Wood Hammer', 'U-turn', 'High Horsepower']),
      mk('Meowscarada', 'Flash Fire', 'Focus Sash', 'Grass', 'Jolly', 'PA', ['Flower Trick', 'Knock Off', 'U-turn', 'Play Rough']),
      mk('Amoonguss', 'Flash Fire', 'Rocky Helmet', 'Grass', 'Bold', 'PB', ['Spore', 'Giga Drain', 'Sludge Bomb', 'Foul Play']),
      mk('Volcarona', 'Flash Fire', 'Heavy-Duty Boots', 'Fire', 'Timid', 'SA', ['Quiver Dance', 'Fiery Dance', 'Giga Drain', 'Tera Blast']),
    ],
  },
  // 72
  {
    id: 'free-22-waterabsorb-fire',
    name: '특성자유 · 저수(Water Absorb) 불·땅 군단',
    description: '물 기술을 체력 회복으로 바꾸는 역상성 화력 팀',
    members: [
      mk('Volcarona', 'Water Absorb', 'Heavy-Duty Boots', 'Fire', 'Timid', 'SA', ['Quiver Dance', 'Fiery Dance', 'Giga Drain', 'Roost']),
      mk('Heatran', 'Water Absorb', 'Air Balloon', 'Fire', 'Calm', 'SB', ['Magma Storm', 'Earth Power', 'Taunt', 'Stealth Rock']),
      mk('Great Tusk', 'Water Absorb', 'Leftovers', 'Ground', 'Jolly', 'PA', ['Headlong Rush', 'Ice Spinner', 'Rapid Spin', 'Bulk Up']),
      mk('Hippowdon', 'Water Absorb', 'Rocky Helmet', 'Ground', 'Impish', 'PB', ['Earthquake', 'Slack Off', 'Stealth Rock', 'Whirlwind']),
      mk('Cinderace', 'Water Absorb', 'Heavy-Duty Boots', 'Fire', 'Jolly', 'PA', ['Pyro Ball', 'High Jump Kick', 'U-turn', 'Court Change']),
      mk('Chi-Yu', 'Water Absorb', 'Choice Scarf', 'Fire', 'Timid', 'SA', ['Overheat', 'Dark Pulse', 'Flamethrower', 'Psychic']),
    ],
  },
  // 73
  {
    id: 'free-23-sapsipper-water',
    name: '특성자유 · 초식(Sap Sipper) 물·땅 철벽',
    description: '풀 약점과 씨뿌리기·버섯포자를 공격 +1로 흡수',
    members: [
      mk('Swampert', 'Sap Sipper', 'Leftovers', 'Water', 'Impish', 'PB', ['Earthquake', 'Flip Turn', 'Stealth Rock', 'Ice Beam']),
      mk('Gastrodon', 'Sap Sipper', 'Leftovers', 'Water', 'Calm', 'SB', ['Earth Power', 'Ice Beam', 'Recover', 'Clear Smog']),
      mk('Quagsire', 'Sap Sipper', 'Leftovers', 'Ground', 'Impish', 'PB', ['Earthquake', 'Recover', 'Toxic', 'Curse']),
      mk('Dondozo', 'Sap Sipper', 'Leftovers', 'Water', 'Impish', 'PB', ['Wave Crash', 'Curse', 'Rest', 'Sleep Talk']),
      mk('Palafin', 'Sap Sipper', 'Choice Band', 'Water', 'Adamant', 'PA', ['Jet Punch', 'Wave Crash', 'Close Combat', 'Flip Turn']),
      mk('Barraskewda', 'Sap Sipper', 'Choice Band', 'Water', 'Adamant', 'PA', ['Liquidation', 'Close Combat', 'Flip Turn', 'Aqua Jet']),
    ],
  },
  // 74
  {
    id: 'free-24-voltabsorb-fly',
    name: '특성자유 · 축전(Volt Absorb) 비행·물 편대',
    description: '볼트체인지와 10만볼트를 전부 차단·흡수하는 편대',
    members: [
      mk('Corviknight', 'Volt Absorb', 'Leftovers', 'Flying', 'Impish', 'PB', ['Brave Bird', 'Roost', 'Defog', 'Body Press']),
      mk('Gyarados', 'Volt Absorb', 'Heavy-Duty Boots', 'Water', 'Jolly', 'PA', ['Dragon Dance', 'Waterfall', 'Earthquake', 'Taunt']),
      mk('Pelipper', 'Volt Absorb', 'Heavy-Duty Boots', 'Water', 'Bold', 'PB', ['Hurricane', 'Weather Ball', 'U-turn', 'Roost']),
      mk('Toxapex', 'Volt Absorb', 'Black Sludge', 'Water', 'Bold', 'PB', ['Toxic', 'Recover', 'Haze', 'Chilling Water']),
      mk('Tornadus-Therian', 'Volt Absorb', 'Heavy-Duty Boots', 'Flying', 'Timid', 'SA', ['Bleakwind Storm', 'U-turn', 'Knock Off', 'Taunt']),
      mk('Skarmory', 'Volt Absorb', 'Rocky Helmet', 'Flying', 'Impish', 'PB', ['Spikes', 'Roost', 'Brave Bird', 'Whirlwind']),
    ],
  },
  // 75
  {
    id: 'free-25-beastboost-all',
    name: '특성자유 · 비스트부스트 연쇄 폭발',
    description: '1마리만 쓰러뜨려도 가장 높은 능력치가 +1 상승하는 스노우볼 팀',
    members: [
      mk('Flutter Mane', 'Beast Boost', 'Booster Energy', 'Fairy', 'Timid', 'SA', ['Moonblast', 'Shadow Ball', 'Mystical Fire', 'Psyshock']),
      mk('Chien-Pao', 'Beast Boost', 'Heavy-Duty Boots', 'Dark', 'Jolly', 'PA', ['Icicle Crash', 'Crunch', 'Sucker Punch', 'Sacred Sword']),
      mk('Dragapult', 'Beast Boost', 'Choice Scarf', 'Ghost', 'Timid', 'SA', ['Shadow Ball', 'Draco Meteor', 'Flamethrower', 'U-turn']),
      mk('Iron Valiant', 'Beast Boost', 'Life Orb', 'Fairy', 'Naive', 'PA', ['Close Combat', 'Moonblast', 'Knock Off', 'Shadow Sneak']),
      mk('Darkrai', 'Beast Boost', 'Focus Sash', 'Dark', 'Timid', 'SA', ['Dark Pulse', 'Ice Beam', 'Sludge Bomb', 'Nasty Plot']),
      mk('Kingambit', 'Beast Boost', 'Black Glasses', 'Dark', 'Adamant', 'HP_PA', ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Swords Dance']),
    ],
  },
  // 76
  {
    id: 'free-26-moxie-rush',
    name: '특성자유 · 자기과신(Moxie) 물리 연쇄',
    description: '선공기와 고속 물리로 킬을 따낼 때마다 공격이 계속 +1',
    members: [
      mk('Weavile', 'Moxie', 'Heavy-Duty Boots', 'Dark', 'Jolly', 'PA', ['Triple Axel', 'Knock Off', 'Ice Shard', 'Swords Dance']),
      mk('Dragonite', 'Moxie', 'Choice Band', 'Normal', 'Adamant', 'PA', ['Extreme Speed', 'Outrage', 'Earthquake', 'Fire Punch']),
      mk('Scizor', 'Moxie', 'Choice Band', 'Steel', 'Adamant', 'HP_PA', ['Bullet Punch', 'U-turn', 'Close Combat', 'Knock Off']),
      mk('Garchomp', 'Moxie', 'Choice Scarf', 'Ground', 'Jolly', 'PA', ['Earthquake', 'Outrage', 'Stone Edge', 'Iron Head']),
      mk('Meowscarada', 'Moxie', 'Choice Scarf', 'Grass', 'Jolly', 'PA', ['Flower Trick', 'Knock Off', 'U-turn', 'Play Rough']),
      mk('Urshifu-Rapid-Strike', 'Moxie', 'Choice Scarf', 'Water', 'Jolly', 'PA', ['Surging Strikes', 'Close Combat', 'U-turn', 'Aqua Jet']),
    ],
  },
  // 77
  {
    id: 'free-27-soulheart-spec',
    name: '특성자유 · 소울하트 특수 연쇄',
    description: '아무나 쓰러져도 특수공격이 올라가는 공포의 특수 스위퍼 팀',
    members: [
      mk('Gholdengo', 'Soul-Heart', 'Choice Scarf', 'Steel', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Focus Blast', 'Trick']),
      mk('Chi-Yu', 'Soul-Heart', 'Choice Scarf', 'Fire', 'Timid', 'SA', ['Overheat', 'Dark Pulse', 'Flamethrower', 'Psychic']),
      mk('Walking Wake', 'Soul-Heart', 'Choice Specs', 'Water', 'Timid', 'SA', ['Hydro Steam', 'Draco Meteor', 'Flamethrower', 'Flip Turn']),
      mk('Miraidon', 'Soul-Heart', 'Choice Specs', 'Electric', 'Timid', 'SA', ['Electro Drift', 'Draco Meteor', 'Volt Switch', 'Dazzling Gleam']),
      mk('Dragapult', 'Soul-Heart', 'Choice Specs', 'Ghost', 'Timid', 'SA', ['Shadow Ball', 'Draco Meteor', 'Flamethrower', 'U-turn']),
      mk('Raging Bolt', 'Soul-Heart', 'Booster Energy', 'Electric', 'Modest', 'HP_SA', ['Thunderclap', 'Draco Meteor', 'Thunderbolt', 'Calm Mind']),
    ],
  },
  // 78
  {
    id: 'free-28-intimidate-cycle',
    name: '특성자유 · 위협(Intimidate) 6연쇄',
    description: '교체할 때마다 상대 공격력을 깎아 물리 어태커를 완전히 봉쇄',
    members: [
      mk('Landorus-Therian', 'Intimidate', 'Rocky Helmet', 'Water', 'Impish', 'PB', ['Earthquake', 'U-turn', 'Stealth Rock', 'Stone Edge']),
      mk('Incineroar', 'Intimidate', 'Heavy-Duty Boots', 'Ghost', 'Careful', 'SB', ['Flare Blitz', 'Knock Off', 'Parting Shot', 'Will-O-Wisp']),
      mk('Corviknight', 'Intimidate', 'Leftovers', 'Dragon', 'Impish', 'PB', ['Brave Bird', 'Roost', 'Defog', 'U-turn']),
      mk('Alomomola', 'Intimidate', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Flip Turn', 'Wish', 'Protect', 'Scald']),
      mk('Slowking-Galar', 'Intimidate', 'Heavy-Duty Boots', 'Water', 'Sassy', 'SB', ['Chilly Reception', 'Sludge Bomb', 'Future Sight', 'Flamethrower']),
      mk('Toxapex', 'Intimidate', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Recover', 'Haze', 'Baneful Bunker']),
    ],
  },
  // 79
  {
    id: 'free-29-magicbounce-hazard',
    name: '특성자유 · 매직미러 올스타',
    description: '누구를 내밀어도 스텔스록·압정·맹독·도발을 100% 반사',
    members: [
      mk('Skarmory', 'Magic Bounce', 'Rocky Helmet', 'Steel', 'Impish', 'PB', ['Stealth Rock', 'Spikes', 'Roost', 'Whirlwind']),
      mk('Toxapex', 'Magic Bounce', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Toxic Spikes', 'Recover', 'Haze']),
      mk('Blissey', 'Magic Bounce', 'Heavy-Duty Boots', 'Dark', 'Bold', 'PB', ['Soft-Boiled', 'Wish', 'Seismic Toss', 'Heal Bell']),
      mk('Ting-Lu', 'Magic Bounce', 'Leftovers', 'Poison', 'Careful', 'SB', ['Stealth Rock', 'Earthquake', 'Ruination', 'Whirlwind']),
      mk('Gholdengo', 'Magic Bounce', 'Air Balloon', 'Fairy', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Recover']),
      mk('Dragonite', 'Magic Bounce', 'Leftovers', 'Normal', 'Adamant', 'HP_PA', ['Dragon Dance', 'Extreme Speed', 'Earthquake', 'Roost']),
    ],
  },
  // 80
  {
    id: 'free-30-unaware-brick',
    name: '특성자유 · 천진(Unaware) 랭크업 킬러',
    description: '상대가 칼춤·나비춤을 6번 춰도 0랭크로 취급해 박살내는 벽',
    members: [
      mk('Blissey', 'Unaware', 'Heavy-Duty Boots', 'Dark', 'Bold', 'PB', ['Soft-Boiled', 'Seismic Toss', 'Calm Mind', 'Shadow Ball']),
      mk('Corviknight', 'Unaware', 'Leftovers', 'Dragon', 'Impish', 'PB', ['Iron Defense', 'Body Press', 'Roost', 'Defog']),
      mk('Heatran', 'Unaware', 'Leftovers', 'Grass', 'Calm', 'SB', ['Magma Storm', 'Earth Power', 'Taunt', 'Stealth Rock']),
      mk('Dondozo', 'Unaware', 'Leftovers', 'Fairy', 'Impish', 'PB', ['Wave Crash', 'Curse', 'Rest', 'Sleep Talk']),
      mk('Clodsire', 'Unaware', 'Heavy-Duty Boots', 'Steel', 'Careful', 'SB', ['Recover', 'Earthquake', 'Toxic', 'Spikes']),
      mk('Skeledirge', 'Unaware', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Torch Song', 'Slack Off', 'Will-O-Wisp', 'Hex']),
    ],
  },
  // 81
  {
    id: 'free-31-fluffy-tank',
    name: '특성자유 · 복슬복슬(Fluffy) 접촉기 반감',
    description: '물리 접촉기를 전부 절반으로 줄여버리는 불·물 탱커',
    members: [
      mk('Heatran', 'Fluffy', 'Leftovers', 'Fire', 'Calm', 'SB', ['Magma Storm', 'Earth Power', 'Taunt', 'Stealth Rock']),
      mk('Toxapex', 'Fluffy', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Recover', 'Haze', 'Baneful Bunker']),
      mk('Dondozo', 'Fluffy', 'Leftovers', 'Water', 'Impish', 'PB', ['Wave Crash', 'Curse', 'Rest', 'Sleep Talk']),
      mk('Snorlax', 'Fluffy', 'Leftovers', 'Ghost', 'Careful', 'SB', ['Curse', 'Body Slam', 'Rest', 'Earthquake']),
      mk('Ting-Lu', 'Fluffy', 'Leftovers', 'Water', 'Careful', 'SB', ['Stealth Rock', 'Earthquake', 'Ruination', 'Whirlwind']),
      mk('Skeledirge', 'Fluffy', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Torch Song', 'Slack Off', 'Will-O-Wisp', 'Hex']),
    ],
  },
  // 82
  {
    id: 'free-32-bulletproof-ghost',
    name: '특성자유 · 방탄(Bulletproof) 섀도볼 무효',
    description: '섀도볼·기합구슬·에너지볼·진흙폭탄을 전부 씹어버리는 팀',
    members: [
      mk('Gholdengo', 'Bulletproof', 'Air Balloon', 'Steel', 'Timid', 'SA', ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Recover']),
      mk('Dragapult', 'Bulletproof', 'Choice Specs', 'Ghost', 'Timid', 'SA', ['Draco Meteor', 'Shadow Ball', 'Flamethrower', 'U-turn']),
      mk('Flutter Mane', 'Bulletproof', 'Booster Energy', 'Fairy', 'Timid', 'SA', ['Moonblast', 'Shadow Ball', 'Calm Mind', 'Mystical Fire']),
      mk('Tyranitar', 'Bulletproof', 'Assault Vest', 'Dark', 'Adamant', 'HP_PA', ['Stone Edge', 'Knock Off', 'Earthquake', 'Ice Punch']),
      mk('Heatran', 'Bulletproof', 'Leftovers', 'Grass', 'Calm', 'SB', ['Magma Storm', 'Earth Power', 'Taunt', 'Stealth Rock']),
      mk('Kingambit', 'Bulletproof', 'Black Glasses', 'Dark', 'Adamant', 'HP_PA', ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Swords Dance']),
    ],
  },
  // 83
  {
    id: 'free-33-lightningrod',
    name: '특성자유 · 피뢰침(Lightning Rod) 전기 흡수',
    description: '전기 기술을 맞을 때마다 특공 +1로 각성하는 물·비행 팀',
    members: [
      mk('Pelipper', 'Lightning Rod', 'Damp Rock', 'Water', 'Bold', 'PB', ['Hurricane', 'Weather Ball', 'U-turn', 'Roost']),
      mk('Corviknight', 'Lightning Rod', 'Leftovers', 'Flying', 'Impish', 'PB', ['Brave Bird', 'Roost', 'Defog', 'U-turn']),
      mk('Gyarados', 'Lightning Rod', 'Heavy-Duty Boots', 'Water', 'Jolly', 'PA', ['Dragon Dance', 'Waterfall', 'Earthquake', 'Taunt']),
      mk('Primarina', 'Lightning Rod', 'Assault Vest', 'Water', 'Modest', 'HP_SA', ['Sparkling Aria', 'Moonblast', 'Ice Beam', 'Flip Turn']),
      mk('Tornadus-Therian', 'Lightning Rod', 'Heavy-Duty Boots', 'Flying', 'Timid', 'SA', ['Bleakwind Storm', 'U-turn', 'Knock Off', 'Heat Wave']),
      mk('Milotic', 'Lightning Rod', 'Leftovers', 'Water', 'Bold', 'PB', ['Scald', 'Ice Beam', 'Recover', 'Haze']),
    ],
  },
  // 84
  {
    id: 'free-34-stormdrain',
    name: '특성자유 · 마중물(Storm Drain) 물 흡수 특공업',
    description: '물 기술을 전부 차단하며 특공 +1을 쌓는 불·바위 팀',
    members: [
      mk('Chi-Yu', 'Storm Drain', 'Choice Scarf', 'Fire', 'Timid', 'SA', ['Overheat', 'Dark Pulse', 'Flamethrower', 'Psychic']),
      mk('Heatran', 'Storm Drain', 'Leftovers', 'Fire', 'Modest', 'HP_SA', ['Magma Storm', 'Earth Power', 'Flash Cannon', 'Taunt']),
      mk('Tyranitar', 'Storm Drain', 'Assault Vest', 'Rock', 'Adamant', 'HP_PA', ['Stone Edge', 'Knock Off', 'Earthquake', 'Heavy Slam']),
      mk('Volcarona', 'Storm Drain', 'Heavy-Duty Boots', 'Fire', 'Timid', 'SA', ['Quiver Dance', 'Fiery Dance', 'Giga Drain', 'Tera Blast']),
      mk('Glimmora', 'Storm Drain', 'Focus Sash', 'Rock', 'Timid', 'SA', ['Stealth Rock', 'Earth Power', 'Sludge Wave', 'Mortal Spin']),
      mk('Cinderace', 'Storm Drain', 'Heavy-Duty Boots', 'Fire', 'Jolly', 'PA', ['Pyro Ball', 'U-turn', 'High Jump Kick', 'Court Change']),
    ],
  },
  // 85
  {
    id: 'free-35-comatose-guard',
    name: '특성자유 · 절대안깸 상태이상 면역 벽',
    description: '잠듦 취급으로 모든 상태이상에 걸리지 않는 불사 코어',
    members: [
      mk('Blissey', 'Comatose', 'Leftovers', 'Dark', 'Bold', 'PB', ['Soft-Boiled', 'Seismic Toss', 'Wish', 'Protect']),
      mk('Dondozo', 'Comatose', 'Leftovers', 'Fairy', 'Impish', 'PB', ['Wave Crash', 'Curse', 'Body Press', 'Protect']),
      mk('Ting-Lu', 'Comatose', 'Leftovers', 'Poison', 'Careful', 'SB', ['Stealth Rock', 'Earthquake', 'Ruination', 'Whirlwind']),
      mk('Toxapex', 'Comatose', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Recover', 'Haze', 'Chilling Water']),
      mk('Skarmory', 'Comatose', 'Rocky Helmet', 'Steel', 'Impish', 'PB', ['Spikes', 'Roost', 'Brave Bird', 'Whirlwind']),
      mk('Snorlax', 'Comatose', 'Leftovers', 'Ghost', 'Careful', 'SB', ['Curse', 'Body Slam', 'Earthquake', 'Crunch']),
    ],
  },
  // 86
  {
    id: 'free-36-wg-darkghost',
    name: '특성자유 · 불가사의부적 악/고스트 릴레이',
    description: '페어리 단일 약점만 남겨두고 테라로 약점을 지우는 팀',
    members: [
      mk('Sableye', 'Wonder Guard', 'Air Balloon', 'Poison', 'Careful', 'SB', ['Recover', 'Toxic', 'Knock Off', 'Taunt']),
      mk('Spiritomb', 'Wonder Guard', 'Ability Shield', 'Steel', 'Bold', 'PB', ['Calm Mind', 'Dark Pulse', 'Will-O-Wisp', 'Rest']),
      mk('Shedinja', 'Wonder Guard', 'Heavy-Duty Boots', 'Electric', 'Adamant', 'PA', ['Poltergeist', 'Shadow Sneak', 'Will-O-Wisp', 'Protect']),
      mk('Umbreon', 'Magic Bounce', 'Leftovers', 'Poison', 'Careful', 'SB', ['Wish', 'Protect', 'Foul Play', 'Toxic']),
      mk('Toxapex', 'Corrosion', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Baneful Bunker', 'Recover', 'Haze']),
      mk('Excadrill', 'Mold Breaker', 'Choice Scarf', 'Ground', 'Jolly', 'PA', ['Earthquake', 'Iron Head', 'Rapid Spin', 'Rock Slide']),
    ],
  },
  // 87
  {
    id: 'free-37-wg-normal-ghost',
    name: '특성자유 · 불가사의부적 노말·전기·독',
    description: '풍선/능력가드를 두른 약점 1개 불가사의부적 편성',
    members: [
      mk('Blissey', 'Wonder Guard', 'Leftovers', 'Ghost', 'Bold', 'PB', ['Soft-Boiled', 'Seismic Toss', 'Toxic', 'Heal Bell']),
      mk('Snorlax', 'Wonder Guard', 'Leftovers', 'Ghost', 'Careful', 'SB', ['Curse', 'Body Slam', 'Earthquake', 'Rest']),
      mk('Porygon2', 'Wonder Guard', 'Eviolite', 'Ghost', 'Bold', 'PB', ['Recover', 'Toxic', 'Ice Beam', 'Foul Play']),
      mk('Raikou', 'Wonder Guard', 'Air Balloon', 'Electric', 'Timid', 'SA', ['Calm Mind', 'Thunderbolt', 'Scald', 'Aura Sphere']),
      mk('Muk-Alola', 'Wonder Guard', 'Air Balloon', 'Poison', 'Careful', 'SB', ['Knock Off', 'Poison Jab', 'Rest', 'Sleep Talk']),
      mk('Garchomp', 'Mold Breaker', 'Life Orb', 'Ground', 'Jolly', 'PA', ['Swords Dance', 'Earthquake', 'Scale Shot', 'Fire Fang']),
    ],
  },
  // 88
  {
    id: 'free-38-moldbreaker-hazard',
    name: '특성자유 · 틀깨기 설치 & 맹독 관통',
    description: '매직미러와 불가사의부적을 모두 무시하고 압정·맹독을 까는 팀',
    members: [
      mk('Garchomp', 'Mold Breaker', 'Focus Sash', 'Ground', 'Jolly', 'PA', ['Stealth Rock', 'Spikes', 'Earthquake', 'Toxic']),
      mk('Glimmora', 'Mold Breaker', 'Focus Sash', 'Ghost', 'Timid', 'SA', ['Stealth Rock', 'Toxic Spikes', 'Mortal Spin', 'Earth Power']),
      mk('Toxapex', 'Corrosion', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Baneful Bunker', 'Recover', 'Haze']),
      mk('Ting-Lu', 'Mold Breaker', 'Leftovers', 'Poison', 'Careful', 'SB', ['Stealth Rock', 'Spikes', 'Earthquake', 'Whirlwind']),
      mk('Dragapult', 'Mold Breaker', 'Choice Specs', 'Ghost', 'Timid', 'SA', ['Shadow Ball', 'Draco Meteor', 'Flamethrower', 'U-turn']),
      mk('Kingambit', 'Mold Breaker', 'Black Glasses', 'Dark', 'Adamant', 'HP_PA', ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Swords Dance']),
    ],
  },
  // 89
  {
    id: 'free-39-teravolt-boltbeam',
    name: '특성자유 · 테라볼트 냉동빔/10만볼트',
    description: '축전·피뢰침·불가사의부적을 전부 뚫어버리는 전기/얼음 폭격',
    members: [
      mk('Regieleki', 'Teravolt', 'Choice Specs', 'Electric', 'Timid', 'SA', ['Thunderbolt', 'Volt Switch', 'Tera Blast', 'Rapid Spin']),
      mk('Miraidon', 'Teravolt', 'Choice Specs', 'Electric', 'Timid', 'SA', ['Electro Drift', 'Draco Meteor', 'Volt Switch', 'Dazzling Gleam']),
      mk('Kyurem', 'Teravolt', 'Choice Specs', 'Ice', 'Timid', 'SA', ['Freeze-Dry', 'Ice Beam', 'Draco Meteor', 'Earth Power']),
      mk('Iron Bundle', 'Teravolt', 'Booster Energy', 'Ice', 'Timid', 'SA', ['Freeze-Dry', 'Hydro Pump', 'Ice Beam', 'Flip Turn']),
      mk('Zapdos', 'Teravolt', 'Life Orb', 'Electric', 'Timid', 'SA', ['Thunderbolt', 'Hurricane', 'Heat Wave', 'Roost']),
      mk('Weavile', 'Teravolt', 'Heavy-Duty Boots', 'Ice', 'Jolly', 'PA', ['Triple Axel', 'Knock Off', 'Ice Shard', 'Swords Dance']),
    ],
  },
  // 90
  {
    id: 'free-40-turboblaze-fire',
    name: '특성자유 · 터보블레이즈 불꽃 돌파',
    description: '타오르는불꽃·노릇노릇바디·불가사의부적을 전부 녹여버리는 화염팀',
    members: [
      mk('Chi-Yu', 'Turboblaze', 'Choice Specs', 'Fire', 'Timid', 'SA', ['Overheat', 'Dark Pulse', 'Flamethrower', 'Psychic']),
      mk('Volcarona', 'Turboblaze', 'Heavy-Duty Boots', 'Fire', 'Timid', 'SA', ['Quiver Dance', 'Fiery Dance', 'Giga Drain', 'Tera Blast']),
      mk('Heatran', 'Turboblaze', 'Leftovers', 'Fire', 'Modest', 'HP_SA', ['Magma Storm', 'Earth Power', 'Flash Cannon', 'Taunt']),
      mk('Cinderace', 'Turboblaze', 'Heavy-Duty Boots', 'Fire', 'Jolly', 'PA', ['Pyro Ball', 'U-turn', 'High Jump Kick', 'Sucker Punch']),
      mk('Iron Moth', 'Turboblaze', 'Booster Energy', 'Fire', 'Timid', 'SA', ['Fiery Dance', 'Sludge Wave', 'Energy Ball', 'Morning Sun']),
      mk('Koraidon', 'Turboblaze', 'Choice Scarf', 'Fire', 'Jolly', 'PA', ['Flare Blitz', 'Collision Course', 'U-turn', 'Outrage']),
    ],
  },
  // 91
  {
    id: 'free-41-regen-offense',
    name: '특성자유 · 재생력(Regenerator) 초화력 순환',
    description: '생구·인파이트·플레어드라이브 반동을 교체로 싹 지우는 어태커',
    members: [
      mk('Koraidon', 'Regenerator', 'Life Orb', 'Fire', 'Jolly', 'PA', ['Flare Blitz', 'Collision Course', 'U-turn', 'Scale Shot']),
      mk('Cinderace', 'Regenerator', 'Life Orb', 'Fire', 'Jolly', 'PA', ['Pyro Ball', 'U-turn', 'High Jump Kick', 'Sucker Punch']),
      mk('Rillaboom', 'Regenerator', 'Life Orb', 'Grass', 'Adamant', 'HP_PA', ['Wood Hammer', 'Grassy Glide', 'U-turn', 'Knock Off']),
      mk('Urshifu-Rapid-Strike', 'Regenerator', 'Choice Band', 'Water', 'Jolly', 'PA', ['Wave Crash', 'Surging Strikes', 'Close Combat', 'U-turn']),
      mk('Dragapult', 'Regenerator', 'Life Orb', 'Ghost', 'Timid', 'SA', ['Draco Meteor', 'Shadow Ball', 'Flamethrower', 'U-turn']),
      mk('Landorus-Therian', 'Regenerator', 'Assault Vest', 'Ground', 'Jolly', 'PA', ['Earthquake', 'U-turn', 'Stone Edge', 'Knock Off']),
    ],
  },
  // 92
  {
    id: 'free-42-simple-bellydrum',
    name: '특성자유 · 단순(Simple) 방어막 랭크업',
    description: '철벽/명상/코스믹파워 1번으로 +4 랭크를 쌓는 요새 스위퍼',
    members: [
      mk('Clefable', 'Simple', 'Leftovers', 'Steel', 'Bold', 'PB', ['Cosmic Power', 'Stored Power', 'Soft-Boiled', 'Moonblast']),
      mk('Cresselia', 'Simple', 'Leftovers', 'Fairy', 'Bold', 'PB', ['Calm Mind', 'Stored Power', 'Moonlight', 'Moonblast']),
      mk('Suicune', 'Simple', 'Leftovers', 'Water', 'Bold', 'PB', ['Calm Mind', 'Scald', 'Rest', 'Sleep Talk']),
      mk('Corviknight', 'Simple', 'Leftovers', 'Fighting', 'Impish', 'PB', ['Iron Defense', 'Body Press', 'Roost', 'Brave Bird']),
      mk('Skeledirge', 'Simple', 'Heavy-Duty Boots', 'Fairy', 'Bold', 'PB', ['Torch Song', 'Slack Off', 'Shadow Ball', 'Will-O-Wisp']),
      mk('Grimmsnarl', 'Prankster', 'Light Clay', 'Ghost', 'Careful', 'SB', ['Reflect', 'Light Screen', 'Taunt', 'Parting Shot']),
    ],
  },
  // 93
  {
    id: 'free-43-magicguard-recoil',
    name: '특성자유 · 매직가드 무반동 헤드스매시/브버',
    description: '반동 50% 기술을 생명구슬과 함께 노리스크로 난사',
    members: [
      mk('Rampardos', 'Magic Guard', 'Life Orb', 'Rock', 'Jolly', 'PA', ['Head Smash', 'Earthquake', 'Crunch', 'Zen Headbutt']),
      mk('Arcanine-Hisui', 'Magic Guard', 'Life Orb', 'Rock', 'Jolly', 'PA', ['Head Smash', 'Flare Blitz', 'Extreme Speed', 'Close Combat']),
      mk('Staraptor', 'Magic Guard', 'Life Orb', 'Flying', 'Jolly', 'PA', ['Brave Bird', 'Double-Edge', 'Close Combat', 'U-turn']),
      mk('Talonflame', 'Magic Guard', 'Life Orb', 'Fire', 'Jolly', 'PA', ['Brave Bird', 'Flare Blitz', 'U-turn', 'Roost']),
      mk('Cinderace', 'Magic Guard', 'Life Orb', 'Fire', 'Jolly', 'PA', ['Flare Blitz', 'High Jump Kick', 'U-turn', 'Sucker Punch']),
      mk('Ursaluna', 'Magic Guard', 'Life Orb', 'Normal', 'Adamant', 'HP_PA', ['Double-Edge', 'Headlong Rush', 'Close Combat', 'Drain Punch']),
    ],
  },
  // 94
  {
    id: 'free-44-drizzle-free',
    name: '특성자유 · 잔비(Drizzle) 전원 비 소환',
    description: '교체할 때마다 폭우가 갱신되는 무한 비바라기',
    members: [
      mk('Zapdos', 'Drizzle', 'Heavy-Duty Boots', 'Electric', 'Timid', 'SA', ['Thunder', 'Hurricane', 'Volt Switch', 'Roost']),
      mk('Archaludon', 'Drizzle', 'Assault Vest', 'Electric', 'Modest', 'HP_SA', ['Electro Shot', 'Draco Meteor', 'Body Press', 'Flash Cannon']),
      mk('Barraskewda', 'Swift Swim', 'Choice Band', 'Water', 'Adamant', 'PA', ['Liquidation', 'Close Combat', 'Flip Turn', 'Aqua Jet']),
      mk('Kingdra', 'Swift Swim', 'Choice Specs', 'Water', 'Modest', 'SA', ['Hydro Pump', 'Draco Meteor', 'Hurricane', 'Flip Turn']),
      mk('Ferrothorn', 'Drizzle', 'Leftovers', 'Water', 'Relaxed', 'PB', ['Stealth Rock', 'Power Whip', 'Knock Off', 'Leech Seed']),
      mk('Tornadus-Therian', 'Drizzle', 'Heavy-Duty Boots', 'Flying', 'Timid', 'SA', ['Bleakwind Storm', 'Weather Ball', 'U-turn', 'Taunt']),
    ],
  },
  // 95
  {
    id: 'free-45-drought-free',
    name: '특성자유 · 가뭄(Drought) 무한 쾌청',
    description: '고대활성과 웨더볼/솔라빔을 매 턴 최대 화력으로 폭발',
    members: [
      mk('Charizard', 'Drought', 'Heavy-Duty Boots', 'Fire', 'Timid', 'SA', ['Weather Ball', 'Solar Beam', 'Air Slash', 'Roost']),
      mk('Volcarona', 'Drought', 'Heavy-Duty Boots', 'Fire', 'Timid', 'SA', ['Quiver Dance', 'Fiery Dance', 'Solar Beam', 'Roost']),
      mk('Walking Wake', 'Drought', 'Choice Specs', 'Water', 'Timid', 'SA', ['Hydro Steam', 'Draco Meteor', 'Flamethrower', 'Flip Turn']),
      mk('Flutter Mane', 'Protosynthesis', 'Choice Specs', 'Fairy', 'Timid', 'SA', ['Moonblast', 'Shadow Ball', 'Mystical Fire', 'Psyshock']),
      mk('Great Tusk', 'Protosynthesis', 'Heavy-Duty Boots', 'Ground', 'Jolly', 'PA', ['Headlong Rush', 'Ice Spinner', 'Rapid Spin', 'Close Combat']),
      mk('Chi-Yu', 'Drought', 'Choice Specs', 'Fire', 'Timid', 'SA', ['Overheat', 'Dark Pulse', 'Solar Beam', 'Psychic']),
    ],
  },
  // 96
  {
    id: 'free-46-snowwarning-free',
    name: '특성자유 · 눈퍼뜨리기 무한 설경 오로라',
    description: '교체할 때마다 방어 1.5배 설경 + 필중 눈보라',
    members: [
      mk('Kyurem', 'Snow Warning', 'Choice Specs', 'Ice', 'Timid', 'SA', ['Blizzard', 'Freeze-Dry', 'Draco Meteor', 'Earth Power']),
      mk('Baxcalibur', 'Snow Warning', 'Loaded Dice', 'Ice', 'Jolly', 'PA', ['Dragon Dance', 'Icicle Spear', 'Glaive Rush', 'Earthquake']),
      mk('Weavile', 'Snow Warning', 'Heavy-Duty Boots', 'Ice', 'Jolly', 'PA', ['Triple Axel', 'Knock Off', 'Ice Shard', 'Swords Dance']),
      mk('Cetitan', 'Slush Rush', 'Sitrus Berry', 'Ground', 'Adamant', 'PA', ['Belly Drum', 'Ice Shard', 'Icicle Crash', 'Earthquake']),
      mk('Iron Bundle', 'Snow Warning', 'Heavy-Duty Boots', 'Ice', 'Timid', 'SA', ['Blizzard', 'Freeze-Dry', 'Hydro Pump', 'Flip Turn']),
      mk('Ninetales-Alola', 'Snow Warning', 'Light Clay', 'Water', 'Timid', 'HP_SPE', ['Aurora Veil', 'Blizzard', 'Encore', 'Moonblast']),
    ],
  },
  // 97
  {
    id: 'free-47-electric-surge',
    name: '특성자유 · 일렉트릭메이커 무한 전기필드',
    description: '수면 무효 + 전기 위력 1.3배 + 쿼크차지 영구 유지',
    members: [
      mk('Regieleki', 'Electric Surge', 'Choice Specs', 'Electric', 'Timid', 'SA', ['Thunderbolt', 'Volt Switch', 'Tera Blast', 'Rapid Spin']),
      mk('Miraidon', 'Electric Surge', 'Choice Specs', 'Electric', 'Timid', 'SA', ['Electro Drift', 'Draco Meteor', 'Volt Switch', 'Dazzling Gleam']),
      mk('Iron Valiant', 'Quark Drive', 'Choice Specs', 'Fairy', 'Timid', 'SA', ['Moonblast', 'Focus Blast', 'Thunderbolt', 'Shadow Ball']),
      mk('Iron Moth', 'Quark Drive', 'Heavy-Duty Boots', 'Fire', 'Timid', 'SA', ['Fiery Dance', 'Sludge Wave', 'Energy Ball', 'Morning Sun']),
      mk('Iron Hands', 'Quark Drive', 'Assault Vest', 'Fighting', 'Adamant', 'HP_PA', ['Drain Punch', 'Wild Charge', 'Ice Punch', 'Fake Out']),
      mk('Raging Bolt', 'Electric Surge', 'Booster Energy', 'Electric', 'Modest', 'HP_SA', ['Thunderclap', 'Draco Meteor', 'Thunderbolt', 'Calm Mind']),
    ],
  },
  // 98
  {
    id: 'free-48-psychic-surge',
    name: '특성자유 · 사이코메이커 와이드포스',
    description: '모든 선공기를 원천 봉쇄하고 초고화력 에스퍼로 제압',
    members: [
      mk('Alakazam', 'Psychic Surge', 'Life Orb', 'Psychic', 'Timid', 'SA', ['Expanding Force', 'Focus Blast', 'Shadow Ball', 'Nasty Plot']),
      mk('Deoxys-Attack', 'Psychic Surge', 'Life Orb', 'Psychic', 'Timid', 'SA', ['Expanding Force', 'Psycho Boost', 'Ice Beam', 'Superpower']),
      mk('Mewtwo', 'Psychic Surge', 'Choice Specs', 'Psychic', 'Timid', 'SA', ['Psystrike', 'Expanding Force', 'Aura Sphere', 'Ice Beam']),
      mk('Armarouge', 'Psychic Surge', 'Power Herb', 'Psychic', 'Timid', 'SA', ['Expanding Force', 'Armor Cannon', 'Meteor Beam', 'Energy Ball']),
      mk('Hatterene', 'Psychic Surge', 'Leftovers', 'Fairy', 'Bold', 'PB', ['Expanding Force', 'Draining Kiss', 'Calm Mind', 'Mystical Fire']),
      mk('Calyrex-Shadow', 'Psychic Surge', 'Focus Sash', 'Ghost', 'Timid', 'SA', ['Astral Barrage', 'Expanding Force', 'Nasty Plot', 'Draining Kiss']),
    ],
  },
  // 99
  {
    id: 'free-49-shadowtag-perish',
    name: '특성자유 · 그림자밟기 무한 트랩',
    description: '상대 교체를 완전히 묶고 맹독/멸망의노래로 갉아먹는 팀',
    members: [
      mk('Sableye', 'Shadow Tag', 'Leftovers', 'Dark', 'Bold', 'PB', ['Recover', 'Toxic', 'Knock Off', 'Taunt']),
      mk('Toxapex', 'Shadow Tag', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Recover', 'Baneful Bunker', 'Haze']),
      mk('Blissey', 'Shadow Tag', 'Leftovers', 'Dark', 'Bold', 'PB', ['Soft-Boiled', 'Seismic Toss', 'Calm Mind', 'Protect']),
      mk('Gengar', 'Shadow Tag', 'Focus Sash', 'Ghost', 'Timid', 'SA', ['Perish Song', 'Protect', 'Shadow Ball', 'Destiny Bond']),
      mk('Alomomola', 'Shadow Tag', 'Leftovers', 'Water', 'Bold', 'PB', ['Wish', 'Protect', 'Flip Turn', 'Scald']),
      mk('Lapras', 'Shadow Tag', 'Leftovers', 'Water', 'Calm', 'SB', ['Perish Song', 'Protect', 'Freeze-Dry', 'Rest']),
    ],
  },
  // 100
  {
    id: 'free-50-boss-gauntlet',
    name: '특성자유 · 최종보스 올스타 가운틀릿',
    description: '불가사의부적·틀깨기·매직미러·단순·천하장사가 총출동한 100번 팀',
    members: [
      mk('Arceus', 'Wonder Guard', 'Leftovers', 'Ghost', 'Timid', 'SA', ['Calm Mind', 'Judgment', 'Recover', 'Will-O-Wisp']),
      mk('Slaking', 'Huge Power', 'Choice Scarf', 'Normal', 'Jolly', 'PA', ['Giga Impact', 'Earthquake', 'Knock Off', 'Play Rough']),
      mk('Zacian-Crowned', 'Mold Breaker', 'Rusted Sword', 'Fairy', 'Jolly', 'PA', ['Behemoth Blade', 'Play Rough', 'Close Combat', 'Swords Dance']),
      mk('Volcarona', 'Simple', 'Heavy-Duty Boots', 'Grass', 'Timid', 'SA', ['Quiver Dance', 'Fiery Dance', 'Giga Drain', 'Tera Blast']),
      mk('Blissey', 'Magic Bounce', 'Heavy-Duty Boots', 'Dark', 'Bold', 'PB', ['Soft-Boiled', 'Wish', 'Heal Bell', 'Seismic Toss']),
      mk('Toxapex', 'Corrosion', 'Black Sludge', 'Poison', 'Bold', 'PB', ['Toxic', 'Baneful Bunker', 'Recover', 'Haze']),
    ],
  },
];

module.exports = { CUSTOM_FREE_ABILITY_PRESETS };
