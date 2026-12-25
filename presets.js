const USER_CELEBI_TEAM = {
  id: 'celebi-wonder-core',
  name: '세레비 불가사의 코어 (내 샘플 팀)',
  description: 'e245ee5d 대화에서 완성한 커스텀 특성 샘플 팀 (풍선 전기테라 세레비 + 특성가드 레지에레키 중심)',
  members: [
    {
      species: 'Celebi',
      ability: 'Wonder Guard',
      item: 'Air Balloon',
      teraType: 'Electric',
      nature: 'Timid',
      level: 100,
      evs: { hp: 252, atk: 0, def: 4, spa: 0, spd: 0, spe: 252 },
      ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Leech Seed', 'Toxic', 'U-turn', 'Substitute'],
      role: '중심축 · 씨뿌리기/맹독/유턴'
    },
    {
      species: 'Regieleki',
      ability: 'Wonder Guard',
      item: 'Ability Shield',
      teraType: 'Electric',
      nature: 'Timid',
      level: 100,
      evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
      ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Rain Dance', 'Volt Switch', 'Rapid Spin', 'Thunderbolt'],
      role: '비 설치 · 선공 볼트체인지'
    },
    {
      species: 'Toxapex',
      ability: 'Corrosion',
      item: 'Black Sludge',
      teraType: 'Poison',
      nature: 'Bold',
      level: 100,
      evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
      ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Toxic', 'Toxic Spikes', 'Baneful Bunker', 'Recover'],
      role: '부식 맹독 · 독압정 설치'
    },
    {
      species: 'Blissey',
      ability: 'Regenerator',
      item: 'Leftovers',
      teraType: 'Ghost',
      nature: 'Bold',
      level: 100,
      evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
      ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Soft-Boiled', 'Wish', 'Heal Bell', 'Protect'],
      role: '재생력 · 회복/상태이상 치료'
    },
    {
      species: 'Skarmory',
      ability: 'Magic Bounce',
      item: 'Rocky Helmet',
      teraType: 'Steel',
      nature: 'Impish',
      level: 100,
      evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
      moves: ['Stealth Rock', 'Defog', 'Roost', 'Brave Bird'],
      role: '매직미러 · 스텔스록/안개제거'
    },
    {
      species: 'Breloom',
      ability: 'Mold Breaker',
      item: 'Focus Sash',
      teraType: 'Grass',
      nature: 'Jolly',
      level: 100,
      evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
      moves: ['Spore', 'Swords Dance', 'Mach Punch', 'Seed Bomb'],
      role: '틀깨기 · 버섯포자/무적몬 격파'
    }
  ]
};

const EXCLUSIVE_PRO_OHKO_TEAM = {
  id: 'hahaha-pro-ohko-ho',
  ownerOnly: 'HAHAHA_HAHAHA',
  name: '[전용 · 프로 AI] 노가드 일격기 하이퍼 오펜스',
  description: 'HAHAHA_HAHAHA 전용 · team_ai_playbook.md 전체 운영법 적용 (한카리아스/노가드 몰드류/대도각참/드래펄트/골덴고/망나뇽)',
  members: [
    {
      species: 'Garchomp',
      ability: 'Mold Breaker',
      item: 'Focus Sash',
      teraType: 'Ground',
      nature: 'Jolly',
      level: 100,
      evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Stealth Rock', 'Earthquake', 'Outrage', 'Fire Fang']
    },
    {
      species: 'Excadrill',
      ability: 'No Guard',
      item: 'Choice Scarf',
      teraType: 'Steel',
      nature: 'Jolly',
      level: 100,
      evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Fissure', 'Horn Drill', 'Earthquake', 'Iron Head']
    },
    {
      species: 'Kingambit',
      ability: 'Mold Breaker',
      item: 'Black Glasses',
      teraType: 'Dark',
      nature: 'Adamant',
      level: 100,
      evs: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Knock Off', 'Sucker Punch', 'Swords Dance', 'Iron Head']
    },
    {
      species: 'Dragapult',
      ability: 'Infiltrator',
      item: 'Choice Specs',
      teraType: 'Ghost',
      nature: 'Timid',
      level: 100,
      evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
      ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Shadow Ball', 'Draco Meteor', 'U-turn', 'Flamethrower']
    },
    {
      species: 'Gholdengo',
      ability: 'Good as Gold',
      item: 'Air Balloon',
      teraType: 'Fairy',
      nature: 'Timid',
      level: 100,
      evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
      ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Focus Blast']
    },
    {
      species: 'Dragonite',
      ability: 'Multiscale',
      item: 'Heavy-Duty Boots',
      teraType: 'Normal',
      nature: 'Adamant',
      level: 100,
      evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Dragon Dance', 'Extreme Speed', 'Earthquake', 'Fire Punch']
    }
  ]
};

const EXCLUSIVE_PRO_OMNI_TEAM = {
  id: 'hahaha-pro-omni',
  ownerOnly: 'HAHAHA_HAHAHA',
  name: '[전용 · 프로 AI] 전천후 커스텀 특성 밸런스',
  description: 'HAHAHA_HAHAHA 전용 · omni_team_playbook.md 전천후 운영법 적용 (틀깨기 한카리아스/매직미러 아머까오/천진 픽시/천하장사 망나뇽/노가드 몰드류/황금몸 골덴고)',
  members: [
    {
      species: 'Garchomp',
      ability: 'Mold Breaker',
      item: 'Focus Sash',
      teraType: 'Steel',
      nature: 'Jolly',
      level: 100,
      evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Stealth Rock', 'Earthquake', 'Outrage', 'Fire Fang']
    },
    {
      species: 'Corviknight',
      ability: 'Magic Bounce',
      item: 'Leftovers',
      teraType: 'Fairy',
      nature: 'Impish',
      level: 100,
      evs: { hp: 252, atk: 0, def: 168, spa: 0, spd: 88, spe: 0 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
      moves: ['Brave Bird', 'U-turn', 'Roost', 'Defog']
    },
    {
      species: 'Clefable',
      ability: 'Unaware',
      item: 'Leftovers',
      teraType: 'Fairy',
      nature: 'Bold',
      level: 100,
      evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Moonblast', 'Soft-Boiled', 'Knock Off', 'Fire Blast']
    },
    {
      species: 'Dragonite',
      ability: 'Huge Power',
      item: 'Heavy-Duty Boots',
      teraType: 'Normal',
      nature: 'Jolly',
      level: 100,
      evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Extreme Speed', 'Dragon Claw', 'Earthquake', 'Fire Punch']
    },
    {
      species: 'Excadrill',
      ability: 'No Guard',
      item: 'Choice Scarf',
      teraType: 'Ground',
      nature: 'Jolly',
      level: 100,
      evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Fissure', 'Horn Drill', 'Earthquake', 'Iron Head']
    },
    {
      species: 'Gholdengo',
      ability: 'Good as Gold',
      item: 'Leftovers',
      teraType: 'Fairy',
      nature: 'Modest',
      level: 100,
      evs: { hp: 252, atk: 0, def: 0, spa: 252, spd: 4, spe: 0 },
      ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
      moves: ['Make It Rain', 'Shadow Ball', 'Nasty Plot', 'Recover']
    }
  ]
};

const EXCLUSIVE_PRO_TEAMS = [EXCLUSIVE_PRO_OMNI_TEAM, EXCLUSIVE_PRO_OHKO_TEAM];

const ENEMY_PRESETS = [
  {
    id: 'enemy-wonder-mirror',
    name: '불가사의 & 매직미러 미러전',
    description: '커스텀 특성 환경의 강력한 상대 (타부자고 불가사의부적 + 마기라스 틀깨기 + 한카리아스 부식)',
    members: [
      {
        species: 'Gholdengo',
        ability: 'Wonder Guard',
        item: 'Air Balloon',
        teraType: 'Fairy',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Shadow Ball', 'Make It Rain', 'Nasty Plot', 'Recover']
      },
      {
        species: 'Tyranitar',
        ability: 'Mold Breaker',
        item: 'Choice Scarf',
        teraType: 'Dark',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Knock Off', 'Stone Edge', 'Earthquake', 'Stealth Rock']
      },
      {
        species: 'Garchomp',
        ability: 'Corrosion',
        item: 'Leftovers',
        teraType: 'Ground',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 252, atk: 4, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Toxic', 'Earthquake', 'Spikes', 'Protect']
      },
      {
        species: 'Corviknight',
        ability: 'Magic Bounce',
        item: 'Rocky Helmet',
        teraType: 'Water',
        nature: 'Impish',
        level: 100,
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Defog', 'Roost', 'U-turn', 'Brave Bird']
      },
      {
        species: 'Blissey',
        ability: 'Magic Guard',
        item: 'Heavy-Duty Boots',
        teraType: 'Fairy',
        nature: 'Bold',
        level: 100,
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Soft-Boiled', 'Seismic Toss', 'Thunder Wave', 'Heal Bell']
      },
      {
        species: 'Dragapult',
        ability: 'Infiltrator',
        item: 'Choice Specs',
        teraType: 'Ghost',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Shadow Ball', 'Draco Meteor', 'Flamethrower', 'U-turn']
      }
    ]
  },
  {
    id: 'enemy-mold-breaker-ho',
    name: '틀깨기 & 초공격 (HO)',
    description: '무적 특성(불가사의부적·매직미러)을 정면 돌파하는 공격 특화 파티',
    members: [
      {
        species: 'Rayquaza',
        ability: 'Mold Breaker',
        item: 'Life Orb',
        teraType: 'Flying',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Dragon Ascent', 'Earthquake', 'Extreme Speed', 'Dragon Dance']
      },
      {
        species: 'Dragapult',
        ability: 'Mold Breaker',
        item: 'Life Orb',
        teraType: 'Fire',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Shadow Ball', 'Flamethrower', 'Draco Meteor', 'U-turn']
      },
      {
        species: 'Kingambit',
        ability: 'Supreme Overlord',
        item: 'Black Glasses',
        teraType: 'Dark',
        nature: 'Adamant',
        level: 100,
        evs: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Swords Dance']
      },
      {
        species: 'Great Tusk',
        ability: 'Mold Breaker',
        item: 'Booster Energy',
        teraType: 'Ground',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Headlong Rush', 'Close Combat', 'Ice Spinner', 'Rapid Spin']
      },
      {
        species: 'Flutter Mane',
        ability: 'Magic Guard',
        item: 'Focus Sash',
        teraType: 'Fairy',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Moonblast', 'Shadow Ball', 'Mystical Fire', 'Calm Mind']
      },
      {
        species: 'Urshifu-Rapid-Strike',
        ability: 'Unseen Fist',
        item: 'Choice Band',
        teraType: 'Water',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Surging Strikes', 'Close Combat', 'Ice Spinner', 'U-turn']
      }
    ]
  },
  {
    id: 'enemy-hazard-stall',
    name: '모래바람 & 압정 스톨',
    description: '날씨/설치기/지속 데미지로 불가사의부적을 말려 죽이는 밸런스 스톨 팀',
    members: [
      {
        species: 'Tyranitar',
        ability: 'Sand Stream',
        item: 'Smooth Rock',
        teraType: 'Ghost',
        nature: 'Careful',
        level: 100,
        evs: { hp: 252, atk: 4, def: 0, spa: 0, spd: 252, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Stealth Rock', 'Knock Off', 'Roar', 'Stone Edge']
      },
      {
        species: 'Excadrill',
        ability: 'Mold Breaker',
        item: 'Air Balloon',
        teraType: 'Steel',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Earthquake', 'Iron Head', 'Rapid Spin', 'Swords Dance']
      },
      {
        species: 'Gliscor',
        ability: 'Poison Heal',
        item: 'Toxic Orb',
        teraType: 'Water',
        nature: 'Impish',
        level: 100,
        evs: { hp: 244, atk: 0, def: 252, spa: 0, spd: 12, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Protect', 'Toxic', 'Earthquake', 'Spikes']
      },
      {
        species: 'Toxapex',
        ability: 'Regenerator',
        item: 'Black Sludge',
        teraType: 'Fairy',
        nature: 'Bold',
        level: 100,
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Recover', 'Haze', 'Toxic', 'Scald']
      },
      {
        species: 'Ferrothorn',
        ability: 'Magic Bounce',
        item: 'Leftovers',
        teraType: 'Water',
        nature: 'Relaxed',
        level: 100,
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 0 },
        moves: ['Leech Seed', 'Power Whip', 'Knock Off', 'Protect']
      },
      {
        species: 'Skeledirge',
        ability: 'Unaware',
        item: 'Heavy-Duty Boots',
        teraType: 'Fairy',
        nature: 'Bold',
        level: 100,
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Torch Song', 'Slack Off', 'Will-O-Wisp', 'Hex']
      }
    ]
  },
  {
    id: 'enemy-cobbleverse-champ',
    name: '코블버스 챔피언 스탠다드',
    description: '서버에서 인기 많은 전설/준전설 밸런스 팀 (기본 특성)',
    members: [
      {
        species: 'Solgaleo',
        ability: 'Full Metal Body',
        item: 'Leftovers',
        teraType: 'Fire',
        nature: 'Careful',
        level: 100,
        evs: { hp: 252, atk: 4, def: 0, spa: 0, spd: 252, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Sunsteel Strike', 'Earthquake', 'Morning Sun', 'Knock Off']
      },
      {
        species: 'Landorus-Therian',
        ability: 'Intimidate',
        item: 'Rocky Helmet',
        teraType: 'Water',
        nature: 'Impish',
        level: 100,
        evs: { hp: 252, atk: 4, def: 252, spa: 0, spd: 0, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Earthquake', 'U-turn', 'Stealth Rock', 'Stone Edge']
      },
      {
        species: 'Gengar',
        ability: 'Levitate',
        item: 'Focus Sash',
        teraType: 'Ghost',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Shadow Ball', 'Sludge Bomb', 'Focus Blast', 'Taunt']
      },
      {
        species: 'Rillaboom',
        ability: 'Grassy Surge',
        item: 'Assault Vest',
        teraType: 'Grass',
        nature: 'Adamant',
        level: 100,
        evs: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Grassy Glide', 'Wood Hammer', 'Knock Off', 'U-turn']
      },
      {
        species: 'Ting-Lu',
        ability: 'Vessel of Ruin',
        item: 'Leftovers',
        teraType: 'Poison',
        nature: 'Careful',
        level: 100,
        evs: { hp: 252, atk: 4, def: 0, spa: 0, spd: 252, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Earthquake', 'Ruination', 'Whirlwind', 'Stealth Rock']
      },
      {
        species: 'Dragonite',
        ability: 'Multiscale',
        item: 'Heavy-Duty Boots',
        teraType: 'Normal',
        nature: 'Adamant',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Extreme Speed', 'Dragon Dance', 'Earthquake', 'Fire Punch']
      }
    ]
  },
  {
    id: 'enemy-uber-miraidon-koraidon',
    name: '초전설 · 미라이돈 & 코라이돈',
    description: '9세대 최강 초전설 듀오 + 버드렉스 흑마탄 + 자시안 검왕 공격 파티',
    members: [
      {
        species: 'Miraidon',
        ability: 'Hadron Engine',
        item: 'Choice Specs',
        teraType: 'Electric',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Electro Drift', 'Draco Meteor', 'Volt Switch', 'Overheat']
      },
      {
        species: 'Koraidon',
        ability: 'Orichalcum Pulse',
        item: 'Life Orb',
        teraType: 'Fire',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Collision Course', 'Flare Blitz', 'Scale Shot', 'Swords Dance']
      },
      {
        species: 'Calyrex-Shadow',
        ability: 'As One (Spectrier)',
        item: 'Focus Sash',
        teraType: 'Ghost',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Astral Barrage', 'Psyshock', 'Draining Kiss', 'Nasty Plot']
      },
      {
        species: 'Zacian-Crowned',
        ability: 'Intrepid Sword',
        item: 'Rusted Sword',
        teraType: 'Fairy',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Behemoth Blade', 'Play Rough', 'Close Combat', 'Wild Charge']
      },
      {
        species: 'Flutter Mane',
        ability: 'Protosynthesis',
        item: 'Booster Energy',
        teraType: 'Fairy',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Moonblast', 'Shadow Ball', 'Mystical Fire', 'Calm Mind']
      },
      {
        species: 'Ting-Lu',
        ability: 'Vessel of Ruin',
        item: 'Leftovers',
        teraType: 'Poison',
        nature: 'Careful',
        level: 100,
        evs: { hp: 252, atk: 4, def: 0, spa: 0, spd: 252, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Earthquake', 'Ruination', 'Whirlwind', 'Stealth Rock']
      }
    ]
  },
  {
    id: 'enemy-uber-rain',
    name: '초전설 · 가이오가 비파티',
    description: '잔비 가이오가의 해수스파우팅 & 브리두라스 일렉트로빔 폭격 파티',
    members: [
      {
        species: 'Kyogre',
        ability: 'Drizzle',
        item: 'Choice Specs',
        teraType: 'Water',
        nature: 'Modest',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Water Spout', 'Origin Pulse', 'Thunder', 'Ice Beam']
      },
      {
        species: 'Archaludon',
        ability: 'Stamina',
        item: 'Assault Vest',
        teraType: 'Flying',
        nature: 'Modest',
        level: 100,
        evs: { hp: 252, atk: 0, def: 0, spa: 252, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Electro Shot', 'Draco Meteor', 'Flash Cannon', 'Body Press']
      },
      {
        species: 'Barraskewda',
        ability: 'Swift Swim',
        item: 'Choice Band',
        teraType: 'Water',
        nature: 'Adamant',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Liquidation', 'Close Combat', 'Aqua Jet', 'Flip Turn']
      },
      {
        species: 'Zapdos',
        ability: 'Static',
        item: 'Heavy-Duty Boots',
        teraType: 'Steel',
        nature: 'Timid',
        level: 100,
        evs: { hp: 248, atk: 0, def: 244, spa: 0, spd: 0, spe: 16 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Hurricane', 'Thunder', 'Volt Switch', 'Roost']
      },
      {
        species: 'Tornadus-Therian',
        ability: 'Regenerator',
        item: 'Heavy-Duty Boots',
        teraType: 'Steel',
        nature: 'Timid',
        level: 100,
        evs: { hp: 252, atk: 0, def: 4, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Bleakwind Storm', 'Knock Off', 'U-turn', 'Defog']
      },
      {
        species: 'Urshifu-Rapid-Strike',
        ability: 'Unseen Fist',
        item: 'Choice Scarf',
        teraType: 'Water',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Surging Strikes', 'Close Combat', 'Ice Spinner', 'U-turn']
      }
    ]
  },
  {
    id: 'enemy-uber-sun',
    name: '초전설 · 그란돈 쾌청파티',
    description: '가뭄 그란돈 + 굽이치는물결 + 위유이 화력 폭발 쾌청 파티',
    members: [
      {
        species: 'Groudon',
        ability: 'Drought',
        item: 'Leftovers',
        teraType: 'Fire',
        nature: 'Adamant',
        level: 100,
        evs: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Precipice Blades', 'Heat Crash', 'Stealth Rock', 'Stone Edge']
      },
      {
        species: 'Walking Wake',
        ability: 'Protosynthesis',
        item: 'Choice Specs',
        teraType: 'Water',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Hydro Steam', 'Draco Meteor', 'Flamethrower', 'Flip Turn']
      },
      {
        species: 'Chi-Yu',
        ability: 'Beads of Ruin',
        item: 'Choice Scarf',
        teraType: 'Fire',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Overheat', 'Dark Pulse', 'Flamethrower', 'Psychic']
      },
      {
        species: 'Raging Bolt',
        ability: 'Protosynthesis',
        item: 'Booster Energy',
        teraType: 'Fairy',
        nature: 'Modest',
        level: 100,
        evs: { hp: 64, atk: 0, def: 0, spa: 252, spd: 0, spe: 192 },
        ivs: { hp: 31, atk: 20, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Thunderclap', 'Draco Meteor', 'Calm Mind', 'Volt Switch']
      },
      {
        species: 'Great Tusk',
        ability: 'Mold Breaker',
        item: 'Heavy-Duty Boots',
        teraType: 'Ground',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Headlong Rush', 'Close Combat', 'Ice Spinner', 'Rapid Spin']
      },
      {
        species: 'Flutter Mane',
        ability: 'Protosynthesis',
        item: 'Focus Sash',
        teraType: 'Fairy',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Moonblast', 'Shadow Ball', 'Mystical Fire', 'Psyshock']
      }
    ]
  },
  {
    id: 'enemy-uber-arceus-wg',
    name: '초전설 · 아르세우스 불가사의벽',
    description: '커스텀 특성(불가사의부적·매직미러·부식)을 두른 초전설 최종 보스 파티',
    members: [
      {
        species: 'Arceus',
        ability: 'Wonder Guard',
        item: 'Ability Shield',
        teraType: 'Ghost',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Extreme Speed', 'Shadow Claw', 'Swords Dance', 'Recover']
      },
      {
        species: 'Giratina-Origin',
        ability: 'Mold Breaker',
        item: 'Griseous Core',
        teraType: 'Steel',
        nature: 'Adamant',
        level: 100,
        evs: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Poltergeist', 'Shadow Sneak', 'Draco Meteor', 'Defog']
      },
      {
        species: 'Necrozma-Dusk-Mane',
        ability: 'Magic Bounce',
        item: 'Leftovers',
        teraType: 'Water',
        nature: 'Impish',
        level: 100,
        evs: { hp: 252, atk: 4, def: 252, spa: 0, spd: 0, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Sunsteel Strike', 'Earthquake', 'Morning Sun', 'Dragon Dance']
      },
      {
        species: 'Eternatus',
        ability: 'Corrosion',
        item: 'Black Sludge',
        teraType: 'Fairy',
        nature: 'Timid',
        level: 100,
        evs: { hp: 252, atk: 0, def: 0, spa: 4, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Toxic', 'Toxic Spikes', 'Flamethrower', 'Recover']
      },
      {
        species: 'Lugia',
        ability: 'Magic Guard',
        item: 'Leftovers',
        teraType: 'Fairy',
        nature: 'Bold',
        level: 100,
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Aeroblast', 'Calm Mind', 'Roost', 'Whirlwind']
      },
      {
        species: 'Ho-Oh',
        ability: 'Regenerator',
        item: 'Heavy-Duty Boots',
        teraType: 'Ground',
        nature: 'Impish',
        level: 100,
        evs: { hp: 248, atk: 0, def: 252, spa: 0, spd: 8, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Sacred Fire', 'Brave Bird', 'Recover', 'Whirlwind']
      }
    ]
  },
  {
    id: 'enemy-uber-zacian-eternatus',
    name: '초전설 · 자시안 & 이벨타르',
    description: '전설의 화력과 기점을 겸비한 정통 초전설 밸런스 팀',
    members: [
      {
        species: 'Zacian-Crowned',
        ability: 'Intrepid Sword',
        item: 'Rusted Sword',
        teraType: 'Ground',
        nature: 'Adamant',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Behemoth Blade', 'Play Rough', 'Close Combat', 'Swords Dance']
      },
      {
        species: 'Eternatus',
        ability: 'Pressure',
        item: 'Heavy-Duty Boots',
        teraType: 'Dragon',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Dynamax Cannon', 'Sludge Bomb', 'Flamethrower', 'Recover']
      },
      {
        species: 'Rayquaza',
        ability: 'Air Lock',
        item: 'Life Orb',
        teraType: 'Normal',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Dragon Ascent', 'Extreme Speed', 'Earthquake', 'Dragon Dance']
      },
      {
        species: 'Yveltal',
        ability: 'Dark Aura',
        item: 'Heavy-Duty Boots',
        teraType: 'Dark',
        nature: 'Rash',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Dark Pulse', 'Oblivion Wing', 'Sucker Punch', 'Knock Off']
      },
      {
        species: 'Lunala',
        ability: 'Shadow Shield',
        item: 'Leftovers',
        teraType: 'Fairy',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Moongeist Beam', 'Moonblast', 'Calm Mind', 'Roost']
      },
      {
        species: 'Kyurem-White',
        ability: 'Turboblaze',
        item: 'Choice Specs',
        teraType: 'Ice',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Freeze-Dry', 'Draco Meteor', 'Fusion Flare', 'Earth Power']
      }
    ]
  },
  {
    id: 'enemy-trickroom',
    name: '트릭룸 & 초화력 중속파',
    description: '백마 버드렉스 · 다투곰 · 대도각참이 트릭룸 아래에서 쓸어버리는 팀',
    members: [
      {
        species: 'Calyrex-Ice',
        ability: 'As One (Glastrier)',
        item: 'Leftovers',
        teraType: 'Fire',
        nature: 'Brave',
        level: 100,
        evs: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 0 },
        moves: ['Glacial Lance', 'High Horsepower', 'Trick Room', 'Swords Dance']
      },
      {
        species: 'Ursaluna',
        ability: 'Guts',
        item: 'Flame Orb',
        teraType: 'Normal',
        nature: 'Brave',
        level: 100,
        evs: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 0 },
        moves: ['Facade', 'Headlong Rush', 'Fire Punch', 'Protect']
      },
      {
        species: 'Hatterene',
        ability: 'Magic Bounce',
        item: 'Leftovers',
        teraType: 'Water',
        nature: 'Quiet',
        level: 100,
        evs: { hp: 252, atk: 0, def: 252, spa: 4, spd: 0, spe: 0 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 0 },
        moves: ['Trick Room', 'Draining Kiss', 'Psyshock', 'Mystical Fire']
      },
      {
        species: 'Torkoal',
        ability: 'Drought',
        item: 'Choice Specs',
        teraType: 'Fire',
        nature: 'Quiet',
        level: 100,
        evs: { hp: 252, atk: 0, def: 0, spa: 252, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 0 },
        moves: ['Eruption', 'Flamethrower', 'Solar Beam', 'Earth Power']
      },
      {
        species: 'Kingambit',
        ability: 'Supreme Overlord',
        item: 'Black Glasses',
        teraType: 'Dark',
        nature: 'Brave',
        level: 100,
        evs: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 0 },
        moves: ['Kowtow Cleave', 'Sucker Punch', 'Iron Head', 'Swords Dance']
      },
      {
        species: 'Cresselia',
        ability: 'Levitate',
        item: 'Rocky Helmet',
        teraType: 'Fairy',
        nature: 'Relaxed',
        level: 100,
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 0 },
        moves: ['Trick Room', 'Lunar Dance', 'Moonblast', 'Moonlight']
      }
    ]
  },
  {
    id: 'enemy-toxic-hell',
    name: '독압정 & 맹독 지옥',
    description: '킬라플로르 · 더시마사리 · 토오 · 라우드본으로 지속 피해를 쌓는 파티',
    members: [
      {
        species: 'Glimmora',
        ability: 'Toxic Debris',
        item: 'Focus Sash',
        teraType: 'Grass',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Stealth Rock', 'Mortal Spin', 'Earth Power', 'Power Gem']
      },
      {
        species: 'Toxapex',
        ability: 'Corrosion',
        item: 'Black Sludge',
        teraType: 'Fairy',
        nature: 'Bold',
        level: 100,
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Toxic', 'Baneful Bunker', 'Recover', 'Haze']
      },
      {
        species: 'Clodsire',
        ability: 'Unaware',
        item: 'Leftovers',
        teraType: 'Dark',
        nature: 'Careful',
        level: 100,
        evs: { hp: 252, atk: 0, def: 4, spa: 0, spd: 252, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Earthquake', 'Toxic', 'Recover', 'Spikes']
      },
      {
        species: 'Gholdengo',
        ability: 'Good as Gold',
        item: 'Air Balloon',
        teraType: 'Fairy',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Shadow Ball', 'Make It Rain', 'Nasty Plot', 'Recover']
      },
      {
        species: 'Skeledirge',
        ability: 'Unaware',
        item: 'Heavy-Duty Boots',
        teraType: 'Fairy',
        nature: 'Bold',
        level: 100,
        evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Torch Song', 'Hex', 'Will-O-Wisp', 'Slack Off']
      },
      {
        species: 'Gliscor',
        ability: 'Poison Heal',
        item: 'Toxic Orb',
        teraType: 'Water',
        nature: 'Impish',
        level: 100,
        evs: { hp: 244, atk: 0, def: 252, spa: 0, spd: 12, spe: 0 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Protect', 'Toxic', 'Earthquake', 'Knock Off']
      }
    ]
  },
  {
    id: 'enemy-hyper-offense',
    name: '스피드 랭크업 하이퍼 오펜스',
    description: '데오키스 · 고동치는달 · 무쇠무인 · 불카모스 속공 돌파 팀',
    members: [
      {
        species: 'Deoxys-Attack',
        ability: 'Pressure',
        item: 'Focus Sash',
        teraType: 'Psychic',
        nature: 'Naive',
        level: 100,
        evs: { hp: 0, atk: 4, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Psycho Boost', 'Superpower', 'Ice Beam', 'Extreme Speed']
      },
      {
        species: 'Roaring Moon',
        ability: 'Protosynthesis',
        item: 'Booster Energy',
        teraType: 'Flying',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Acrobatics', 'Knock Off', 'Earthquake', 'Dragon Dance']
      },
      {
        species: 'Iron Valiant',
        ability: 'Quark Drive',
        item: 'Booster Energy',
        teraType: 'Fairy',
        nature: 'Naive',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Moonblast', 'Close Combat', 'Knock Off', 'Encore']
      },
      {
        species: 'Volcarona',
        ability: 'Flame Body',
        item: 'Heavy-Duty Boots',
        teraType: 'Ground',
        nature: 'Timid',
        level: 100,
        evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
        moves: ['Quiver Dance', 'Fiery Dance', 'Giga Drain', 'Tera Blast']
      },
      {
        species: 'Dragonite',
        ability: 'Multiscale',
        item: 'Heavy-Duty Boots',
        teraType: 'Normal',
        nature: 'Adamant',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Dragon Dance', 'Extreme Speed', 'Earthquake', 'Fire Punch']
      },
      {
        species: 'Garchomp',
        ability: 'Rough Skin',
        item: 'Life Orb',
        teraType: 'Fire',
        nature: 'Jolly',
        level: 100,
        evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 0, spd: 31, spe: 31 },
        moves: ['Swords Dance', 'Earthquake', 'Scale Shot', 'Fire Fang']
      }
    ]
  }
];

const { EXTRA_ENEMY_PRESETS } = require('./extra_presets');
const { CUSTOM_FREE_ABILITY_PRESETS } = require('./custom_presets');
const { OP_100_PRESETS } = require('./op_presets');
const { boostEnemyPresets } = require('./boost_presets');
ENEMY_PRESETS.push(...EXTRA_ENEMY_PRESETS, ...CUSTOM_FREE_ABILITY_PRESETS, ...OP_100_PRESETS);
boostEnemyPresets(ENEMY_PRESETS);

module.exports = { USER_CELEBI_TEAM, ENEMY_PRESETS, EXCLUSIVE_PRO_OHKO_TEAM, EXCLUSIVE_PRO_OMNI_TEAM, EXCLUSIVE_PRO_TEAMS };
