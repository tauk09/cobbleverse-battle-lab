const TYPE_COLORS = {
  Normal: '#9aa0a6', Fire: '#ee8130', Water: '#4b9cf5', Electric: '#e6b800',
  Grass: '#56b54b', Ice: '#5ec9d6', Fighting: '#c22e28', Poison: '#a040a0',
  Ground: '#c9a64c', Flying: '#8f9be8', Psychic: '#ec5888', Bug: '#94ab1a',
  Rock: '#a89336', Ghost: '#6b5390', Dragon: '#6b38f5', Dark: '#5e4c40',
  Steel: '#9295ad', Fairy: '#e08ab5', Stellar: '#4ecdc4'
};

const EV_PRESETS = {
  physwall: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
  specwall: { hp: 252, atk: 0, def: 4, spa: 0, spd: 252, spe: 0 },
  physatk:  { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
  specatk:  { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
  fastsup:  { hp: 252, atk: 0, def: 4, spa: 0, spd: 0, spe: 252 },
};

const state = {
  dex: null,
  soundManifest: null,
  itemIcons: {},
  learnsetCache: new Map(),
  audioBuffers: new Map(),
  samples: [],
  customEnemies: [],
  exclusiveEnemies: [],
  profiles: [],
  activeProfile: null,
  profileToken: null,
  activeSampleId: null,
  selectedEnemyId: 'random',
  team: [],
  selectedSlot: 0,
  battle: null,
  pvp: null,
  teraArmed: false,
  megaArmed: false,
  dynamaxArmed: false,
  sfxOn: true,
  volume: Math.max(0, Math.min(1, Number(localStorage.getItem('cv_battle_vol') ?? '75') / 100)),
  animating: false,
  audioCtx: null,
  speciesByLabel: new Map(),
  abilityByLabel: new Map(),
  itemByLabel: new Map(),
  moveByLabel: new Map(),
};

const $ = (id) => document.getElementById(id);

function getSpeciesNum(name) {
  const sp = state.dex ? resolveSpecies(name) : null;
  return sp ? sp.num : 0;
}

function toShowdownSpriteSlug(name) {
  const raw = String(name || 'pikachu').toLowerCase().trim();
  const parts = raw.split('-').map(p => p.replace(/[^a-z0-9]/g, '')).filter(Boolean);
  if (parts.length <= 1) return parts[0] || 'pikachu';
  // Keep only the first hyphen (Showdown convention: charizard-megax, necrozma-duskmane, urshifu-rapidstrike)
  const base = parts[0];
  const forme = parts.slice(1).join('');
  return `${base}-${forme}`;
}

function spriteUrl(name, back = false) {
  const slug = toShowdownSpriteSlug(name);
  const isForme = slug.includes('-');
  if (back) {
    if (isForme) return `https://play.pokemonshowdown.com/sprites/ani-back/${slug}.gif`;
    return `https://play.pokemonshowdown.com/sprites/gen5-back/${slug}.png`;
  }
  // Showdown /gen5/ has crisp pixel-art sprites INCLUDING zacian-crowned, calyrex-shadow, calyrex-ice, Megas!
  return `https://play.pokemonshowdown.com/sprites/gen5/${slug}.png`;
}

function handleSpriteError(img, name) {
  const step = Number(img.dataset.fbStep || '0');
  const slug = toShowdownSpriteSlug(name);
  const clean = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const baseSlug = slug.split('-')[0];
  const num = getSpeciesNum(name);
  const candidates = [
    `https://play.pokemonshowdown.com/sprites/dex/${slug}.png`,
    `https://play.pokemonshowdown.com/sprites/ani/${slug}.gif`,
    `https://play.pokemonshowdown.com/sprites/gen5/${clean}.png`,
    `https://play.pokemonshowdown.com/sprites/dex/${clean}.png`,
    num > 0 ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${num}.png` : '',
    `https://play.pokemonshowdown.com/sprites/gen5/${baseSlug}.png`,
    `https://play.pokemonshowdown.com/sprites/dex/${baseSlug}.png`,
  ].filter(Boolean);
  if (step < candidates.length) {
    img.dataset.fbStep = String(step + 1);
    img.src = candidates[step];
  }
}

function ensureAudioCtx() {
  if (!state.audioCtx) {
    state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (state.audioCtx.state === 'suspended') {
    state.audioCtx.resume().catch(() => {});
  }
  return state.audioCtx;
}

// Unlock Web Audio on first user interaction (fixes Safari/Chrome autoplay block in setTimeout)
window.addEventListener('pointerdown', () => { ensureAudioCtx(); }, { once: true });
window.addEventListener('keydown', () => { ensureAudioCtx(); }, { once: true });

async function loadAudioBuffer(url) {
  if (state.audioBuffers.has(url)) return state.audioBuffers.get(url);
  const ctx = ensureAudioCtx();
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const arr = await res.arrayBuffer();
  const buf = await ctx.decodeAudioData(arr);
  state.audioBuffers.set(url, buf);
  return buf;
}

function playOgg(url, relVolume = 1.0) {
  if (!state.sfxOn || !url || state.volume <= 0) return false;
  const vol = Math.max(0, Math.min(1, relVolume * state.volume));
  try {
    const ctx = ensureAudioCtx();
    loadAudioBuffer(url).then(buf => {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buf;
      gain.gain.value = vol;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
    }).catch(() => {
      const a = new Audio(url);
      a.volume = vol;
      a.play().catch(() => {});
    });
    return true;
  } catch { return false; }
}

const MOVE_SOUND_ALIAS = {
  // Fire
  flareblitz: 'fireblast', sacredfire: 'fireblast', overheat: 'fireblast', blueflare: 'fireblast', armorcannon: 'fireblast',
  torchsong: 'flamethrower', fierydance: 'flamethrower', heatwave: 'flamethrower', mysticalfire: 'flamethrower', pyroball: 'flamethrower',
  // Water
  waterspout: 'hydropump', originpulse: 'hydropump', wavecrash: 'hydropump', liquidation: 'hydropump', surgingstrikes: 'hydropump', hydrosteam: 'hydropump',
  scald: 'waterpulse', flipturn: 'waterpulse', aquajet: 'waterpulse', jetpunch: 'waterpulse', waterfall: 'waterpulse', chillingwater: 'waterpulse', sparklingaria: 'waterpulse',
  raindance: 'waterpulse',
  // Electric
  voltswitch: 'thunderbolt', electrodrift: 'thunderbolt', boltstrike: 'thunderbolt', boltbeak: 'thunderbolt', plasmafists: 'thunderbolt',
  thunderclap: 'thunderbolt', wildcharge: 'thunderbolt', zapcannon: 'thunder', electroshot: 'thunder', nuzzle: 'thunderwave',
  // Grass
  flowertrick: 'razorleaf', woodyhammer: 'seedbomb', woodhammer: 'seedbomb', grassyglide: 'razorleaf', hornleech: 'gigadrain',
  matchagotcha: 'gigadrain', bulletseed: 'seedbomb', energyball: 'magicalleaf', solarbeam: 'leafstorm', strengthgap: 'gigadrain',
  // Ice
  freezedry: 'icebeam', glaciallance: 'blizzard', iciclecrash: 'iceshard', iciclespear: 'iceshard', tripleaxel: 'iceshard',
  snowscape: 'powdersnow', hail: 'powdersnow',
  // Fighting
  bodypress: 'closecombat', collisioncourse: 'closecombat', highjumpkick: 'closecombat', superpower: 'closecombat',
  sacredsword: 'closecombat', drainpunch: 'closecombat', aurasphere: 'closecombat', focusblast: 'closecombat', machpunch: 'closecombat',
  dynamicpunch: 'closecombat', seismictoss: 'seismictoss',
  // Poison
  toxic: 'poisongas', toxicspikes: 'poisongas', mortalspin: 'acidspray', sludgewave: 'sludgebomb', gunkshot: 'sludgebomb', direclaw: 'acid',
  // Ground
  earthquake: 'bulldoze', earthpower: 'bulldoze', headlongrush: 'bulldoze', highhorsepower: 'bulldoze', precipiceblades: 'bulldoze',
  sandstorm: 'sandattack',
  // Flying
  bravebird: 'aerialace', dualwingbeat: 'aerialace', hurricane: 'gust', bleakwindstorm: 'gust', dragonascent: 'aerialace',
  oblivionwing: 'aerialace', acrobatics: 'aerialace', airslash: 'gust', aeroblast: 'gust', defog: 'gust', tailwind: 'gust', whirlwind: 'gust',
  // Psychic
  psychic: 'confusion', psyshock: 'confusion', psystrike: 'confusion', expandingforce: 'confusion', storedpower: 'confusion',
  futuresight: 'confusion', lusterpurge: 'confusion', psychoboost: 'confusion', zenheadbutt: 'confusion',
  trickroom: 'lightscreen', reflect: 'lightscreen', auroraveil: 'lightscreen', substitute: 'protect',
  // Bug
  uturn: 'leechlife', firstimpression: 'leechlife', bugbuzz: 'infestation',
  // Rock
  stealthrock: 'rockthrow', spikes: 'rockthrow', stoneedge: 'rockthrow', rockslide: 'rockthrow', headsmash: 'rockthrow',
  rockblast: 'rockthrow', meteorbeam: 'rockthrow', rocktomb: 'rockthrow', ivycudgel: 'rockthrow',
  // Ghost
  astralbarrage: 'shadowball', moongeistbeam: 'shadowball', phantomforce: 'shadowball', poltergeist: 'shadowball',
  hex: 'shadowball', ragefist: 'shadowball', shadowsneak: 'lick', shadowclaw: 'dragonclaw', destinybond: 'lick',
  // Dragon
  spacialrend: 'dracometeor', dynamaxcannon: 'dracometeor', dragondarts: 'dragonclaw', glaiverush: 'dragonclaw',
  outrage: 'dragonclaw', scaleshot: 'dragonclaw', dragontail: 'dragonclaw',
  // Dark
  kowtowcleave: 'crunch', knockoff: 'crunch', suckerpunch: 'pursuit', darkpulse: 'shadowball', foulplay: 'crunch',
  partingshot: 'pursuit', taunt: 'pursuit', encore: 'sing',
  // Steel
  makeitrain: 'bulletpunch', behemothblade: 'bulletpunch', sunsteelstrike: 'bulletpunch', ironhead: 'bulletpunch',
  flashcannon: 'bulletpunch', doubleironbash: 'bulletpunch', heavyslam: 'bodyslam',
  // Fairy
  moonblast: 'magicalleaf', dazzlinggleam: 'magicalleaf', playrough: 'bite', drainingkiss: 'absorb', spiritbreak: 'crunch',
  // Normal / Setup / Healing
  extremespeed: 'quickattack', populationbomb: 'hyperfang', doubleedge: 'bodyslam', gigaimpact: 'bodyslam',
  bloodmoon: 'impact_generic', hypervoice: 'sing', crushgrip: 'bodyslam', facade: 'bodyslam', rapidspin: 'quickattack',
  dragondance: 'swordsdance', quiverdance: 'swordsdance', calmmind: 'nastyplot', bulkup: 'swordsdance',
  curse: 'withdraw', irondefense: 'withdraw', cosmicpower: 'lightscreen', shellsmash: 'swordsdance',
  growth: 'swordsdance', bellydrum: 'swordsdance', tidyup: 'swordsdance',
  recover: 'megadrain', roost: 'megadrain', softboiled: 'megadrain', slackoff: 'megadrain',
  moonlight: 'megadrain', morningsun: 'megadrain', synthesis: 'megadrain', wish: 'magicalleaf',
  strengthsap: 'gigadrain', healbell: 'sing',
  banefulbunker: 'protect', spikyshield: 'protect', sunnyday: 'ember',
};

const TYPE_SOUND_FALLBACK = {
  Fire: 'flamethrower',
  Water: 'waterpulse',
  Electric: 'thunderbolt',
  Grass: 'gigadrain',
  Ice: 'icebeam',
  Fighting: 'closecombat',
  Poison: 'sludgebomb',
  Ground: 'bulldoze',
  Flying: 'aerialace',
  Psychic: 'confusion',
  Bug: 'leechlife',
  Rock: 'rockthrow',
  Ghost: 'shadowball',
  Dragon: 'dragonclaw',
  Dark: 'crunch',
  Steel: 'bulletpunch',
  Fairy: 'magicalleaf',
  Normal: 'impact_generic',
};

function playMoveSound(moveId, moveType, moveCategory) {
  if (!state.sfxOn || !state.soundManifest?.moves) return false;
  const moves = state.soundManifest.moves;
  const id = String(moveId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const key = moves[id]
    ? id
    : (MOVE_SOUND_ALIAS[id] && moves[MOVE_SOUND_ALIAS[id]]
      ? MOVE_SOUND_ALIAS[id]
      : (moveCategory === 'Status'
        ? (moves.protect ? 'protect' : 'impact_generic')
        : (TYPE_SOUND_FALLBACK[moveType] || 'impact_generic')));
  const list = moves[key];
  if (list && list.length) {
    const actor = list.find(u => u.includes('_actor'));
    const target = list.find(u => u.includes('_target'));
    if (actor && target && actor !== target) {
      playOgg(actor, 0.85);
      setTimeout(() => playOgg(target, 0.95), 170);
      return true;
    }
    return playOgg(target || actor || list[0], 0.95);
  }
  return false;
}

function playSoftChord(freqs, type = 'triangle', volScale = 0.09) {
  try {
    const ctx = ensureAudioCtx();
    const now = ctx.currentTime;
    freqs.forEach(([freq, delay, dur]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(Math.max(0.001, volScale * state.volume), now + delay);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    });
  } catch {}
}

function playSfx(kind) {
  if (!state.sfxOn || state.volume <= 0) return;
  const sm = state.soundManifest;
  if (sm) {
    if (kind === 'click' && sm.gui?.click) return playOgg(sm.gui.click, 0.8);
    if (kind === 'win' && sm.gui?.levelup) return playOgg(sm.gui.levelup, 0.95);
    if (kind === 'heal' && sm.moves?.megadrain?.length) return playOgg(sm.moves.megadrain[0], 0.85);
    if (kind === 'boost' && sm.stat?.find?.(u => u.includes('stat_up'))) return playOgg(sm.stat.find(u => u.includes('stat_up')), 0.9);
    if (kind === 'unboost' && sm.stat?.find?.(u => u.includes('stat_down'))) return playOgg(sm.stat.find(u => u.includes('stat_down')), 0.9);
    if (kind === 'poison' && sm.status?.status_poison_actor) return playOgg(sm.status.status_poison_actor, 0.9);
    if (kind === 'burn' && sm.status?.status_burn_actor) return playOgg(sm.status.status_burn_actor, 0.9);
    if (kind === 'par' && sm.status?.status_paralysis_actor) return playOgg(sm.status.status_paralysis_actor, 0.9);
    if (kind === 'switch' && sm.pokeball?.length) return playOgg(sm.pokeball[0], 0.9);
    if (kind === 'hit' && sm.moves?.impact_generic?.length) return playOgg(sm.moves.impact_generic[0], 0.9);
  }
  // Smooth mainline-style fallback chimes (NO harsh square waves)
  if (kind === 'effective') return playSoftChord([[587, 0, 0.08], [880, 0.055, 0.14]], 'triangle', 0.11);
  if (kind === 'faint') return playSoftChord([[330, 0, 0.11], [247, 0.1, 0.14], [165, 0.21, 0.24]], 'triangle', 0.12);
  if (kind === 'tera') return playSoftChord([[523, 0, 0.18], [659, 0.05, 0.2], [784, 0.1, 0.24], [1047, 0.15, 0.34]], 'sine', 0.09);
  if (kind === 'heal') return playSoftChord([[523, 0, 0.1], [659, 0.06, 0.1], [784, 0.12, 0.18]], 'sine', 0.09);
  if (kind === 'click') return playSoftChord([[620, 0, 0.035]], 'triangle', 0.06);
  if (kind === 'hit') return playSoftChord([[160, 0, 0.09], [110, 0.04, 0.08]], 'triangle', 0.1);
}

function typeLogo(typeEn, cls = 'type-logo') {
  const key = String(typeEn || 'normal').toLowerCase();
  if (key === 'stellar') return '';
  return `<img src="/assets/types/${key}.png" class="${cls}" alt="${key}" />`;
}

function typeBadge(typeEn) {
  const ko = state.dex?.koDict?.types?.[typeEn.toLowerCase()] || typeEn;
  const col = TYPE_COLORS[typeEn] || '#666';
  return `<span class="type-badge" style="background:${col}">${typeLogo(typeEn)}${ko}</span>`;
}

function resolveSpecies(val) {
  if (!val) return null;
  return state.speciesByLabel.get(val) ||
    state.dex.species.find(s => s.name.toLowerCase() === val.toLowerCase() || s.ko === val || s.id === val.toLowerCase()) || null;
}
function resolveAbility(val) {
  if (!val) return null;
  return state.abilityByLabel.get(val) ||
    state.dex.abilities.find(a => a.name.toLowerCase() === val.toLowerCase() || a.ko === val || a.id === val.toLowerCase()) || null;
}
function resolveItem(val) {
  if (!val) return null;
  return state.itemByLabel.get(val) ||
    state.dex.items.find(i => i.name.toLowerCase() === val.toLowerCase() || i.ko === val || i.id === val.toLowerCase()) || null;
}
function resolveMove(val) {
  if (!val) return null;
  return state.moveByLabel.get(val) ||
    state.dex.moves.find(m => m.name.toLowerCase() === val.toLowerCase() || m.ko === val || m.id === val.toLowerCase()) || null;
}

function calcStat(base, iv, ev, level, isHp, natureMult = 1) {
  if (isHp) return base === 1 ? 1 : Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
  return Math.floor((Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5) * natureMult);
}

function itemIconUrl(itemNameOrId) {
  if (!itemNameOrId) return '';
  const key = String(itemNameOrId).toLowerCase().replace(/[^a-z0-9]/g, '');
  return state.itemIcons[key] || '';
}

function itemIconImg(itemNameOrId, cls = 'item-ico sm') {
  const url = itemIconUrl(itemNameOrId);
  return url ? `<img src="${url}" class="${cls}" alt="" />` : '';
}

async function fetchProfiles() {
  try {
    const res = await fetch('/api/profiles');
    if (!res.ok) return;
    const data = await res.json();
    state.profiles = Array.isArray(data.users) ? data.users : [];
  } catch {
    state.profiles = [];
  }
}

function renderProfileButton() {
  const nameEl = $('profile-name');
  const avatarEl = $('profile-avatar');
  const pwBtn = $('btn-header-pw');
  const pwLabel = $('header-pw-label');
  if (!nameEl || !avatarEl) return;
  if (state.activeProfile) {
    nameEl.textContent = state.activeProfile.name;
    avatarEl.src = state.activeProfile.avatarUrl;
    avatarEl.classList.remove('hidden');
    if (pwBtn && pwLabel) {
      pwBtn.classList.remove('hidden');
      pwLabel.textContent = state.activeProfile.hasPassword ? '비밀번호 관리' : '비밀번호 설정';
    }
  } else {
    nameEl.textContent = '프로필 선택';
    avatarEl.classList.add('hidden');
    if (pwBtn) pwBtn.classList.add('hidden');
  }
}

function openCurrentProfilePasswordModal() {
  const cur = state.activeProfile;
  if (!cur) return;
  openPwModal({
    title: cur.hasPassword ? `${cur.name} 비밀번호 변경 / 해제` : `${cur.name} 비밀번호 설정`,
    desc: cur.hasPassword
      ? '현재 비밀번호와 새 비밀번호(4자 이상)를 입력하세요.'
      : '이 프로필을 보호할 비밀번호(4자 이상)를 설정하세요.',
    label: cur.hasPassword ? '새 비밀번호' : '비밀번호',
    showCurrent: cur.hasPassword,
    showRemove: cur.hasPassword,
    onSubmit: async (curPw, newPw) => {
      const res = await fetch(`/api/profile/${cur.uuid}/password`, {
        method: 'POST',
        headers: profileHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ currentPassword: curPw, newPassword: newPw })
      });
      const data = await res.json();
      if (!res.ok) { $('pw-error').textContent = data.error || '설정 실패'; return; }
      state.profileToken = data.token;
      state.activeProfile.hasPassword = Boolean(data.hasPassword);
      renderProfileButton();
      await fetchProfiles();
      if (!$('picker-modal').classList.contains('hidden') && activePickerKind === 'profile') {
        renderPickerList($('picker-search').value || '');
      }
      closePwModal();
      showSaveToast(data.hasPassword ? '비밀번호가 설정되었습니다!' : '비밀번호가 해제되었습니다.');
    },
    onRemove: async (curPw) => {
      const res = await fetch(`/api/profile/${cur.uuid}/password`, {
        method: 'POST',
        headers: profileHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ currentPassword: curPw, newPassword: '' })
      });
      const data = await res.json();
      if (!res.ok) { $('pw-error').textContent = data.error || '해제 실패'; return; }
      state.profileToken = data.token;
      state.activeProfile.hasPassword = false;
      renderProfileButton();
      await fetchProfiles();
      if (!$('picker-modal').classList.contains('hidden') && activePickerKind === 'profile') {
        renderPickerList($('picker-search').value || '');
      }
      closePwModal();
      showSaveToast('비밀번호가 해제되었습니다.');
    }
  });
}

let profileSyncTimer = null;
function scheduleProfileSync() {
  if (!state.activeProfile) return;
  clearTimeout(profileSyncTimer);
  profileSyncTimer = setTimeout(() => { syncProfileToServer(); }, 450);
}

const SVG_LOCK = '<svg class="px-ico" style="width:11px;height:11px;margin-right:2px;vertical-align:-1px;" viewBox="0 0 16 16"><path fill="#facc15" d="M5 2h6v4H9V4H7v2H5z"/><path fill="#eab308" d="M3 6h10v8H3z"/><path fill="#1e1b2e" d="M7 9h2v3H7z"/></svg>';
const SVG_SIM_BTN = '<svg class="px-ico" viewBox="0 0 16 16"><path fill="#f8fafc" d="M7 2h2v2h2v7H9v2H7v-2H5V4h2z"/><path fill="#f87171" d="M7 1h2v2H7zM3 9h2v3H3zm8 0h2v3h-2z"/><path fill="#facc15" d="M7 13h2v2H7z"/></svg>';
const SVG_WAIT = '<svg class="px-ico" viewBox="0 0 16 16"><path fill="#f5c954" d="M3 2h10v2H3zm0 10h10v2H3z"/><path fill="#bae6fd" d="M4 4h8v2L9 8l3 2v2H4v-2l3-2-3-2z"/></svg>';

function profileHeaders(extra = {}) {
  const h = { ...extra };
  if (state.profileToken) h['x-profile-token'] = state.profileToken;
  return h;
}

function setHomeVisible(showHome) {
  document.body.classList.toggle('is-logged-out', showHome);
}

function renderHomeProfiles(filter = '') {
  const grid = $('home-profile-grid');
  if (!grid) return;
  const countEl = $('home-user-count');
  if (countEl) countEl.textContent = String(state.profiles.length || 0);
  const q = String(filter || '').trim().toLowerCase();
  const users = state.profiles.filter(u => !q || u.name.toLowerCase().includes(q));
  grid.innerHTML = '';
  if (!users.length) {
    grid.innerHTML = '<div class="empty-box">일치하는 서버 유저가 없습니다.</div>';
    return;
  }
  for (const u of users) {
    const card = document.createElement('button');
    card.className = 'pick-card';
    card.innerHTML = `
      <img class="pick-avatar" src="${u.avatarUrl}" onerror="this.style.visibility='hidden'" alt="" />
      <div class="pick-body">
        <div class="pick-name">${u.name} ${u.hasPassword ? `<span class="lock-badge">${SVG_LOCK}잠김</span>` : '<span class="muted" style="font-size:9px;margin-left:4px;">미잠금</span>'}</div>
        <div class="pick-sub">저장 샘플 ${u.sampleCount || 0}개 · 상대 ${u.enemyCount || 0}개</div>
        <div class="pick-sub">${u.hasPartyData ? '서버 유저' : '신규 유저'}</div>
      </div>`;
    card.addEventListener('click', async () => {
      await selectProfile(u, false);
    });
    grid.appendChild(card);
  }
}

function logoutProfile() {
  state.activeProfile = null;
  state.profileToken = null;
  state.samples = [];
  state.customEnemies = [];
  state.exclusiveEnemies = [];
  state.activeSampleId = null;
  state.team = makeBlankTeam();
  state.selectedSlot = 0;
  if ($('sample-name')) $('sample-name').value = '';
  renderProfileButton();
  renderSampleBar();
  renderEnemyButton();
  renderParty();
  renderEditor();
  fetchProfiles().then(() => renderHomeProfiles($('home-profile-search')?.value || ''));
  setHomeVisible(true);
}

let pwModalAction = null;
function openPwModal({ title, desc, label, showCurrent, showRemove, onSubmit, onRemove }) {
  $('pw-title').textContent = title;
  $('pw-desc').textContent = desc || '';
  $('pw-input-label').textContent = label || '비밀번호';
  $('pw-cur-wrap').classList.toggle('hidden', !showCurrent);
  $('pw-remove-btn').classList.toggle('hidden', !showRemove);
  $('pw-cur-input').value = '';
  $('pw-input').value = '';
  $('pw-error').textContent = '';
  pwModalAction = { onSubmit, onRemove };
  $('pw-modal').classList.remove('hidden');
  setTimeout(() => (showCurrent ? $('pw-cur-input') : $('pw-input')).focus(), 30);
}
function closePwModal() {
  $('pw-modal').classList.add('hidden');
  pwModalAction = null;
}

async function syncProfileToServer() {
  if (!state.activeProfile) return;
  try {
    const name = ($('sample-name')?.value || '').trim();
    await fetch(`/api/profile/${state.activeProfile.uuid}`, {
      method: 'POST',
      headers: profileHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        samples: state.samples,
        customEnemies: state.customEnemies,
        draft: { name, members: state.team, updatedAt: Date.now() }
      })
    });
  } catch {}
}

async function loginProfileWithPassword(user, password = '') {
  const res = await fetch(`/api/profile/${user.uuid}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  });
  const data = await res.json();
  if (!res.ok) return { ok: false, error: data.error || '로그인 실패' };
  state.activeProfile = { ...user, hasPassword: Boolean(data.hasPassword) };
  state.profileToken = data.token;
  state.samples = Array.isArray(data.samples) ? data.samples : [];
  state.customEnemies = Array.isArray(data.customEnemies) ? data.customEnemies : [];
  state.activeSampleId = state.samples[0]?.id || null;
  if (state.samples.length) {
    state.team = normalizeTeam(state.samples[0].members);
  } else if (data.draft?.members) {
    state.team = normalizeTeam(data.draft.members);
    if ($('sample-name')) $('sample-name').value = data.draft.name || '';
  } else {
    state.team = makeBlankTeam();
    if ($('sample-name')) $('sample-name').value = '';
  }
  state.selectedSlot = 0;
  // Fetch profile-exclusive opponents (e.g., HAHAHA_HAHAHA pro AI team)
  state.exclusiveEnemies = [];
  try {
    const exRes = await fetch(`/api/profile/${user.uuid}/exclusive-enemies`, { headers: profileHeaders() });
    if (exRes.ok) {
      const exData = await exRes.json();
      state.exclusiveEnemies = Array.isArray(exData.enemies) ? exData.enemies : [];
    }
  } catch {}
  renderProfileButton();
  renderSampleBar();
  renderEnemyButton();
  renderParty();
  renderEditor();
  setHomeVisible(false);
  return { ok: true };
}

async function selectProfile(user, savePrevious = true) {
  if (!user) return;
  if (savePrevious && state.activeProfile && state.activeProfile.uuid !== user.uuid) {
    await syncProfileToServer();
  }
  if (user.hasPassword) {
    openPwModal({
      title: `${user.name} 로그인`,
      desc: '비밀번호가 설정된 프로필입니다. 비밀번호를 입력해 주세요.',
      label: '비밀번호',
      showCurrent: false,
      showRemove: false,
      onSubmit: async (_cur, pw) => {
        const r = await loginProfileWithPassword(user, pw);
        if (!r.ok) { $('pw-error').textContent = r.error; return; }
        closePwModal();
        closePicker();
        showSaveToast(`${user.name} 프로필로 로그인되었습니다!`);
        playSfx('click');
      }
    });
    return;
  }
  const r = await loginProfileWithPassword(user, '');
  if (!r.ok) { alert(r.error); return; }
  closePicker();
  showSaveToast(`${user.name} 프로필로 로그인되었습니다!`);
  playSfx('click');
}

async function init() {
  const [res, sres, ires] = await Promise.all([
    fetch('/api/dex'),
    fetch('/assets/sounds/manifest.json').catch(() => null),
    fetch('/assets/items/manifest.json').catch(() => null)
  ]);
  state.dex = await res.json();
  if (sres && sres.ok) state.soundManifest = await sres.json();
  if (ires && ires.ok) state.itemIcons = await ires.json();

  // Fill lookup maps (used by picker modal & HUD)
  for (const s of state.dex.species) {
    const label = `${s.ko} (${s.name})`;
    state.speciesByLabel.set(label, s);
    state.speciesByLabel.set(s.ko, s);
    state.speciesByLabel.set(s.name, s);
  }
  for (const a of state.dex.abilities) {
    const label = `${a.ko} (${a.name})`;
    state.abilityByLabel.set(label, a);
    state.abilityByLabel.set(a.ko, a);
    state.abilityByLabel.set(a.name, a);
  }
  for (const i of state.dex.items) {
    const label = `${i.ko} (${i.name})`;
    state.itemByLabel.set(label, i);
    state.itemByLabel.set(i.ko, i);
    state.itemByLabel.set(i.name, i);
  }
  for (const m of state.dex.moves) {
    const label = `${m.ko} (${m.name})`;
    state.moveByLabel.set(label, m);
    state.moveByLabel.set(m.ko, m);
    state.moveByLabel.set(m.name, m);
  }

  // Always start logged out with a clean blank party (never preload saved samples on home screen)
  await fetchProfiles();
  state.activeProfile = null;
  state.profileToken = null;
  state.samples = [];
  state.customEnemies = [];
  state.activeSampleId = null;
  state.team = makeBlankTeam();
  renderProfileButton();
  renderHomeProfiles('');
  setHomeVisible(true);

  bindEvents();
  renderSampleBar();
  renderEnemyButton();
  renderParty();
  renderEditor();
  renderDiag();
  startAutoSave();
}

const AUTO_SAVE_INTERVAL_MS = 15000;

function performAutoSave() {
  try {
    const name = ($('sample-name')?.value || '').trim();
    const hasAnyMon = state.team.some(m => m && m.species);
    localStorage.setItem('cv_battle_lab_draft', JSON.stringify({ name, members: state.team, updatedAt: Date.now() }));
    if (state.activeSampleId && hasAnyMon) {
      const idx = state.samples.findIndex(s => s.id === state.activeSampleId);
      if (idx >= 0) {
        if (name) state.samples[idx].name = name;
        state.samples[idx].members = JSON.parse(JSON.stringify(state.team));
        persistSamples();
      }
    }
    const el = $('autosave-status');
    if (el) {
      const t = new Date();
      const hh = String(t.getHours()).padStart(2, '0');
      const mm = String(t.getMinutes()).padStart(2, '0');
      const ss = String(t.getSeconds()).padStart(2, '0');
      el.textContent = `자동 저장됨 · ${hh}:${mm}:${ss} (15초 주기)`;
    }
    syncProfileToServer();
  } catch {}
}

function startAutoSave() {
  if (startAutoSave._timer) clearInterval(startAutoSave._timer);
  startAutoSave._timer = setInterval(performAutoSave, AUTO_SAVE_INTERVAL_MS);
  window.addEventListener('beforeunload', performAutoSave);
}

function makeBlankTeam() {
  return [null, null, null, null, null, null];
}

function normalizeTeam(arr) {
  const out = makeBlankTeam();
  if (Array.isArray(arr)) {
    for (let i = 0; i < 6 && i < arr.length; i++) {
      out[i] = arr[i] && arr[i].species ? JSON.parse(JSON.stringify(arr[i])) : null;
    }
  }
  return out;
}

function makeFreshMember(sp) {
  return {
    species: sp.name,
    ability: sp.defaultAbility || 'Pressure',
    item: '',
    teraType: sp.types?.[0] || 'Normal',
    nature: 'Serious',
    level: 100,
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    moves: ['', '', '', '']
  };
}

async function fetchLearnset(speciesNameOrId) {
  const key = String(speciesNameOrId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!key) return { learnable: new Set(), naturalAbilities: new Set() };
  if (state.learnsetCache.has(key)) return state.learnsetCache.get(key);
  try {
    const res = await fetch(`/api/learnset/${encodeURIComponent(key)}`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const entry = {
      learnable: new Set(data.learnable || []),
      naturalAbilities: new Set(data.naturalAbilities || [])
    };
    state.learnsetCache.set(key, entry);
    return entry;
  } catch {
    return { learnable: null, naturalAbilities: new Set() };
  }
}

function persistSamples() {
  localStorage.setItem('cv_battle_lab_samples', JSON.stringify(state.samples));
  scheduleProfileSync();
}

function loadCustomEnemies() {
  try {
    const raw = localStorage.getItem('cv_battle_lab_custom_enemies');
    const arr = raw ? JSON.parse(raw) : [];
    state.customEnemies = Array.isArray(arr) ? arr : [];
  } catch {
    state.customEnemies = [];
  }
}

function persistCustomEnemies() {
  localStorage.setItem('cv_battle_lab_custom_enemies', JSON.stringify(state.customEnemies));
  scheduleProfileSync();
}

function getAllEnemies() {
  return [...(state.exclusiveEnemies || []), ...state.customEnemies, ...(state.dex?.enemyPresets || [])];
}

function addSampleToEnemies(sample) {
  if (!sample) return;
  const members = (sample.members || []).filter(m => m && m.species);
  if (!members.length) {
    alert('상대 샘플에 추가하려면 최소 1마리의 포켓몬이 있어야 합니다.');
    return;
  }
  const enemyId = 'custom-' + sample.id;
  const existingIdx = state.customEnemies.findIndex(e => e.id === enemyId);
  const entry = {
    id: enemyId,
    sourceSampleId: sample.id,
    isCustom: true,
    name: `[내 샘플] ${sample.name}`,
    description: '보관함에서 추가한 내 커스텀 상대 샘플',
    members: JSON.parse(JSON.stringify(members))
  };
  if (existingIdx >= 0) state.customEnemies[existingIdx] = entry;
  else state.customEnemies.unshift(entry);
  persistCustomEnemies();
  renderEnemyButton();
  showSaveToast('상대 샘플에 추가되었습니다!');
}

function removeCustomEnemy(enemyId) {
  state.customEnemies = state.customEnemies.filter(e => e.id !== enemyId);
  if (state.selectedEnemyId === enemyId) state.selectedEnemyId = 'random';
  persistCustomEnemies();
  renderEnemyButton();
  showSaveToast('상대 샘플에서 삭제되었습니다.');
}

loadCustomEnemies();

function renderSampleBar() {
  const active = state.samples.find(s => s.id === state.activeSampleId);
  if ($('sample-name')) $('sample-name').value = active ? active.name : '';
  const openBtn = $('btn-open-samples');
  if (openBtn) openBtn.textContent = `보관함 (${state.samples.length})`;
}

function renderEnemyButton() {
  const btn = $('btn-pick-enemy');
  if (!btn) return;
  const all = getAllEnemies();
  if (state.selectedEnemyId === 'random') {
    btn.textContent = `랜덤 상대 (${all.length}팀 중 무작위)`;
  } else {
    const p = all.find(x => x.id === state.selectedEnemyId);
    btn.textContent = p ? p.name : '상대 선택';
  }
}

const SVG_VOL_ON = '<svg class="px-ico" viewBox="0 0 16 16"><path fill="#f1eef8" d="M2 6h3l4-3v10l-4-3H2z"/><path fill="#f5c954" d="M11 5h1v6h-1zm2-2h1v10h-1z"/></svg>';
const SVG_VOL_OFF = '<svg class="px-ico" viewBox="0 0 16 16"><path fill="#94a3b8" d="M2 6h3l4-3v10l-4-3H2z"/><path fill="#f87171" d="M11 5h1v2h-1zm2 0h1v2h-1zm-1 2h1v2h-1zm-1 2h1v2h-1zm2 0h1v2h-1z"/></svg>';

function showSaveToast(text) {
  const el = $('save-toast');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(showSaveToast._t);
  showSaveToast._t = setTimeout(() => el.classList.add('hidden'), 1800);
}

// === SEARCHABLE KOREAN PICKER MODAL ===
let activePickerKind = null;
let moveFilterCat = '';
let moveFilterType = '';

function initMoveFilterBar() {
  const typeRow = $('mf-type-row');
  if (!typeRow || typeRow.dataset.ready) return;
  typeRow.dataset.ready = '1';
  typeRow.innerHTML = '';
  for (const t of state.dex.types) {
    if (t.id === 'stellar') continue;
    const btn = document.createElement('button');
    btn.className = 'mf-type-btn';
    btn.type = 'button';
    btn.title = t.ko;
    btn.dataset.type = t.name;
    btn.innerHTML = `<img src="/assets/types/${t.id}.png" alt="${t.ko}" />`;
    btn.addEventListener('click', () => {
      moveFilterType = (moveFilterType === t.name) ? '' : t.name;
      typeRow.querySelectorAll('.mf-type-btn').forEach(b => b.classList.toggle('active', b.dataset.type === moveFilterType));
      renderPickerList($('picker-search').value);
      playSfx('click');
    });
    typeRow.appendChild(btn);
  }
  $('mf-cat-row').querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      moveFilterCat = btn.dataset.cat;
      $('mf-cat-row').querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
      renderPickerList($('picker-search').value);
      playSfx('click');
    });
  });
}

async function openPicker(kind) {
  activePickerKind = kind;
  const titles = {
    species: '포켓몬 선택 (한글/영문 검색)',
    ability: '특성 선택 (본래 특성 상단 표시 · 자유 선택)',
    item: '지닌 도구 선택 (한글/설명 검색)',
    tera: '테라스탈 타입 선택',
    nature: '성격 선택',
    level: '레벨 선택',
    enemy: '상대 팀 선택',
    sample: '저장된 샘플 보관함',
    profile: '서버 유저 프로필 선택',
  };
  const isMove = kind.startsWith('move-');
  const curMon = state.team[state.selectedSlot];
  if ((isMove || kind === 'ability') && curMon?.species) {
    await fetchLearnset(curMon.species);
  }
  if (isMove) {
    initMoveFilterBar();
    moveFilterCat = '';
    moveFilterType = '';
    $('mf-cat-row').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.cat === ''));
    $('mf-type-row').querySelectorAll('.mf-type-btn').forEach(b => b.classList.remove('active'));
  }
  $('picker-title').textContent = isMove
    ? `기술 ${Number(kind.split('-')[1]) + 1} 선택 (배울 수 있는 기술만 표시)`
    : (titles[kind] || '선택');
  $('picker-clear').classList.toggle('hidden', kind !== 'item');
  $('picker-allmoves-wrap').classList.toggle('hidden', !isMove);
  $('picker-move-filters').classList.toggle('hidden', !isMove);
  if (isMove) $('picker-allmoves').checked = false;
  $('picker-search').value = '';
  $('picker-search').parentElement.classList.toggle('hidden', kind === 'level' || kind === 'sample');
  $('picker-modal').classList.remove('hidden');
  renderPickerList('');
  if (kind !== 'level' && kind !== 'sample') setTimeout(() => $('picker-search').focus(), 20);
  playSfx('click');
}

function closePicker() {
  activePickerKind = null;
  $('picker-modal').classList.add('hidden');
}

function renderPickerList(query) {
  const q = query.trim().toLowerCase();
  const listEl = $('picker-list');
  listEl.innerHTML = '';
  const kind = activePickerKind;
  if (!kind) return;

  if (kind === 'species') {
    // Hide pre-Mega forms in the Sample Maker picker; players pick base form + Mega Stone
    const items = state.dex.species.filter(s => !s.isMega && (
      !q || s.ko.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
    )).slice(0, 80);
    for (const s of items) {
      const btn = document.createElement('button');
      btn.className = 'pick-card';
      btn.innerHTML = `
        <img class="pick-sprite" src="${spriteUrl(s.name)}" onerror="handleSpriteError(this,'${s.name}')" alt="" />
        <div class="pick-body">
          <div class="pick-name">${s.ko} <span class="muted">(${s.name})</span></div>
          <div class="pick-tags">${s.types.map(typeBadge).join('')}</div>
          <div class="pick-sub">H${s.baseStats.hp} A${s.baseStats.atk} B${s.baseStats.def} C${s.baseStats.spa} D${s.baseStats.spd} S${s.baseStats.spe}</div>
        </div>`;
      btn.addEventListener('click', () => {
        if (!state.team[state.selectedSlot]) {
          state.team[state.selectedSlot] = makeFreshMember(s);
        } else {
          state.team[state.selectedSlot].species = s.name;
          state.team[state.selectedSlot].ability = s.defaultAbility || state.team[state.selectedSlot].ability;
          state.team[state.selectedSlot].teraType = s.types?.[0] || state.team[state.selectedSlot].teraType;
        }
        fetchLearnset(s.name);
        closePicker(); renderParty(); renderEditor(); renderDiag(); playSfx('click');
      });
      listEl.appendChild(btn);
    }
  } else if (kind === 'ability') {
    const curMon = state.team[state.selectedSlot];
    const spObj = curMon ? resolveSpecies(curMon.species) : null;
    const natIds = new Set((spObj?.naturalAbilities || []).map(x => String(x).toLowerCase().replace(/[^a-z0-9]/g, '')));
    const items = state.dex.abilities
      .filter(a => !q || a.ko.toLowerCase().includes(q) || a.name.toLowerCase().includes(q) || (a.desc || '').toLowerCase().includes(q))
      .sort((a, b) => (natIds.has(b.id) ? 1 : 0) - (natIds.has(a.id) ? 1 : 0))
      .slice(0, 100);
    for (const a of items) {
      const isNat = natIds.has(a.id);
      const ownerStr = (a.owners && a.owners.length)
        ? `보유: ${a.owners.join(', ')}${a.ownerCount > a.owners.length ? ` 외 ${a.ownerCount - a.owners.length}종` : ''}`
        : '';
      const btn = document.createElement('button');
      btn.className = 'pick-card';
      btn.innerHTML = `
        <div class="pick-body">
          <div class="pick-name">${a.ko} <span class="muted">(${a.name})</span>${isNat ? '<span class="nat-badge">본래 특성</span>' : ''}</div>
          <div class="pick-sub">${a.desc || '설명 없음'}</div>
          ${ownerStr ? `<div class="pick-owners">${ownerStr}</div>` : ''}
        </div>`;
      btn.addEventListener('click', () => {
        if (state.team[state.selectedSlot]) {
          state.team[state.selectedSlot].ability = a.name;
        }
        closePicker(); renderParty(); renderEditor(); renderDiag(); playSfx('click');
      });
      listEl.appendChild(btn);
    }
  } else if (kind === 'item') {
    const curMon = state.team[state.selectedSlot];
    const curSp = curMon?.species ? resolveSpecies(curMon.species) : null;
    const curBaseName = (curSp?.name || curMon?.species || '').toLowerCase();
    const isMatchStone = (i) => Boolean(i.megaEvolves && curBaseName && i.megaEvolves.toLowerCase() === curBaseName);
    const items = state.dex.items
      .filter(i => !q || i.ko.toLowerCase().includes(q) || i.name.toLowerCase().includes(q) || (i.desc || '').toLowerCase().includes(q) || (i.megaStoneKo || '').toLowerCase().includes(q))
      .sort((a, b) => (isMatchStone(b) ? 1 : 0) - (isMatchStone(a) ? 1 : 0))
      .slice(0, 90);
    for (const i of items) {
      const iu = itemIconUrl(i.id || i.name);
      const matched = isMatchStone(i);
      const btn = document.createElement('button');
      btn.className = 'pick-card';
      btn.innerHTML = `
        ${iu ? `<img class="pick-item" src="${iu}" alt="" />` : ''}
        <div class="pick-body">
          <div class="pick-name">${i.ko} <span class="muted">(${i.name})</span>${matched ? '<span class="nat-badge">전용 메가스톤</span>' : ''}</div>
          <div class="pick-sub">${i.megaStoneKo ? `→ ${i.megaStoneKo} · ` : ''}${i.desc || '설명 없음'}</div>
        </div>`;
      btn.addEventListener('click', () => {
        state.team[state.selectedSlot].item = i.name;
        closePicker(); renderParty(); renderEditor(); renderDiag(); playSfx('click');
      });
      listEl.appendChild(btn);
    }
  } else if (kind.startsWith('move-')) {
    const moveIdx = Number(kind.split('-')[1]);
    const curMon = state.team[state.selectedSlot];
    const showAll = $('picker-allmoves')?.checked;
    const spKey = curMon ? String(curMon.species).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    const lsEntry = spKey ? state.learnsetCache.get(spKey) : null;
    const allowed = (!showAll && lsEntry && lsEntry.learnable) ? lsEntry.learnable : null;
    const items = state.dex.moves.filter(m => {
      if (allowed && !allowed.has(m.id)) return false;
      if (moveFilterCat && m.category !== moveFilterCat) return false;
      if (moveFilterType && m.type !== moveFilterType) return false;
      if (!q) return true;
      const tko = state.dex.koDict?.types?.[m.type.toLowerCase()] || '';
      return m.ko.toLowerCase().includes(q) || m.name.toLowerCase().includes(q) ||
        tko.toLowerCase().includes(q) || m.type.toLowerCase().includes(q) || (m.desc || '').toLowerCase().includes(q);
    }).slice(0, 120);
    if (!items.length) {
      listEl.innerHTML = '<div class="empty-box">이 포켓몬이 배울 수 있는 기술 중 검색 결과가 없습니다.</div>';
      return;
    }
    for (const m of items) {
      const catKo = m.category === 'Physical' ? '물리' : (m.category === 'Special' ? '특수' : '변화');
      const btn = document.createElement('button');
      btn.className = 'pick-card';
      btn.innerHTML = `
        ${typeLogo(m.type, 'pick-type')}
        <div class="pick-body">
          <div class="pick-name">${m.ko} <span class="muted">· ${catKo} ${m.basePower || '-'}</span></div>
          <div class="pick-sub">${m.desc || '설명 없음'}</div>
        </div>`;
      btn.addEventListener('click', () => {
        state.team[state.selectedSlot].moves[moveIdx] = m.name;
        closePicker(); renderEditor(); renderDiag(); playSfx('click');
      });
      listEl.appendChild(btn);
    }
  } else if (kind === 'tera') {
    const items = state.dex.types.filter(t => !q || t.ko.toLowerCase().includes(q) || t.name.toLowerCase().includes(q));
    for (const t of items) {
      const btn = document.createElement('button');
      btn.className = 'pick-card';
      btn.innerHTML = `${typeLogo(t.name, 'pick-type')}<div class="pick-body"><div class="pick-name">${t.ko} <span class="muted">(${t.name})</span></div></div>`;
      btn.addEventListener('click', () => {
        state.team[state.selectedSlot].teraType = t.name;
        closePicker(); renderEditor(); playSfx('click');
      });
      listEl.appendChild(btn);
    }
  } else if (kind === 'nature') {
    const items = state.dex.natures.filter(n => !q || n.ko.toLowerCase().includes(q) || n.name.toLowerCase().includes(q));
    for (const n of items) {
      const mod = n.plus ? `+${n.plus.toUpperCase()} / -${n.minus.toUpperCase()}` : '능력치 보정 없음';
      const btn = document.createElement('button');
      btn.className = 'pick-card';
      btn.innerHTML = `<div class="pick-body"><div class="pick-name">${n.ko} <span class="muted">(${n.name})</span></div><div class="pick-sub">${mod}</div></div>`;
      btn.addEventListener('click', () => {
        state.team[state.selectedSlot].nature = n.name;
        closePicker(); renderEditor(); playSfx('click');
      });
      listEl.appendChild(btn);
    }
  } else if (kind === 'level') {
    for (const lv of [100, 50]) {
      const btn = document.createElement('button');
      btn.className = 'pick-card';
      btn.innerHTML = `<div class="pick-body"><div class="pick-name">Lv. ${lv}</div><div class="pick-sub">${lv === 50 ? '공식 랭크배틀 기준 레벨' : '최대 레벨 (배틀랩 기본)'}</div></div>`;
      btn.addEventListener('click', () => {
        state.team[state.selectedSlot].level = lv;
        closePicker(); renderEditor(); playSfx('click');
      });
      listEl.appendChild(btn);
    }
  } else if (kind === 'enemy') {
    const allEnemies = getAllEnemies();
    const rndBtn = document.createElement('button');
    rndBtn.className = 'pick-card sample-card';
    rndBtn.innerHTML = `<div class="pick-name">랜덤 상대 (${allEnemies.length}팀 중 무작위)</div><div class="pick-sub">초전설 · 특성자유 · 전략 · 모노타입 · 내 추가 샘플(${state.customEnemies.length}팀) 포함 무작위 대결</div>`;
    rndBtn.addEventListener('click', () => {
      state.selectedEnemyId = 'random';
      closePicker(); renderEnemyButton(); playSfx('click');
    });
    listEl.appendChild(rndBtn);
    const items = allEnemies.filter(p => !q || p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
    for (const p of items) {
      const card = document.createElement('div');
      card.className = 'pick-card sample-card';
      card.style.cursor = 'pointer';
      card.innerHTML = `
        <div class="pick-name">${p.name}</div>
        <div class="pick-sub">${p.description || ''}</div>
        <div class="team-mini-sprites">${(p.members || []).filter(Boolean).map(m => `<img src="${spriteUrl(m.species)}" onerror="handleSpriteError(this,'${m.species}')" alt="" />`).join('')}</div>
        ${p.isCustom ? `<div class="sample-card-actions"><button class="mc-btn xs primary" data-pick-enemy="${p.id}">상대로 선택</button><button class="mc-btn xs danger" data-del-enemy="${p.id}">상대에서 삭제</button></div>` : ''}`;
      card.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-del-enemy]')) return;
        state.selectedEnemyId = p.id;
        closePicker(); renderEnemyButton(); playSfx('click');
      });
      const delBtn = card.querySelector('[data-del-enemy]');
      if (delBtn) {
        delBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          removeCustomEnemy(p.id);
          renderPickerList($('picker-search').value || '');
          playSfx('click');
        });
      }
      listEl.appendChild(card);
    }
  } else if (kind === 'sample') {
    if (!state.samples.length) {
      listEl.innerHTML = '<div class="empty-box">저장된 샘플이 없습니다. 좌측에서 이름을 적고 [현재 팀 저장] 또는 [새 샘플]을 눌러 추가해 보세요.</div>';
      return;
    }
    for (const s of state.samples) {
      const inEnemy = state.customEnemies.some(e => e.id === 'custom-' + s.id);
      const card = document.createElement('div');
      card.className = 'pick-card sample-card';
      card.innerHTML = `
        <div class="pick-name">${s.name} ${inEnemy ? '<span class="nat-badge">상대 등록됨</span>' : ''}</div>
        <div class="team-mini-sprites">${(s.members || []).filter(Boolean).map(m => `<img src="${spriteUrl(m.species)}" onerror="handleSpriteError(this,'${m.species}')" alt="" />`).join('')}</div>
        <div class="sample-card-actions">
          <button class="mc-btn xs primary" data-load="${s.id}">불러오기</button>
          <button class="mc-btn xs" data-toggle-enemy="${s.id}">${inEnemy ? '상대에서 삭제' : '상대에 추가'}</button>
          <button class="mc-btn xs danger" data-del="${s.id}">삭제</button>
        </div>`;
      card.querySelector('[data-load]').addEventListener('click', () => {
        state.activeSampleId = s.id;
        state.team = normalizeTeam(s.members);
        state.selectedSlot = 0;
        closePicker(); renderSampleBar(); renderParty(); renderEditor(); renderDiag(); playSfx('click');
      });
      card.querySelector('[data-toggle-enemy]').addEventListener('click', () => {
        const eid = 'custom-' + s.id;
        if (state.customEnemies.some(e => e.id === eid)) removeCustomEnemy(eid);
        else addSampleToEnemies(s);
        renderPickerList($('picker-search').value || '');
        playSfx('click');
      });
      card.querySelector('[data-del]').addEventListener('click', () => {
        state.samples = state.samples.filter(x => x.id !== s.id);
        removeCustomEnemy('custom-' + s.id);
        if (state.activeSampleId === s.id) state.activeSampleId = state.samples[0]?.id || null;
        persistSamples(); renderSampleBar(); renderPickerList(''); playSfx('click');
      });
      listEl.appendChild(card);
    }
  } else if (kind === 'profile') {
    if (state.activeProfile) {
      const cur = state.activeProfile;
      const bar = document.createElement('div');
      bar.className = 'profile-toolbar';
      bar.innerHTML = `
        <span>로그인 중: <strong style="color:var(--gold);">${cur.name}</strong> ${cur.hasPassword ? `<span class="lock-badge">${SVG_LOCK}잠김</span>` : '<span class="muted">(비밀번호 미설정)</span>'}</span>
        <div class="row-gap">
          <button class="mc-btn xs" id="pf-pw-btn">${cur.hasPassword ? '비밀번호 변경/해제' : '비밀번호 설정'}</button>
          <button class="mc-btn xs danger" id="pf-logout-btn">로그아웃</button>
        </div>`;
      bar.querySelector('#pf-pw-btn').addEventListener('click', () => {
        openPwModal({
          title: cur.hasPassword ? '비밀번호 변경 / 해제' : '비밀번호 설정',
          desc: cur.hasPassword
            ? '현재 비밀번호와 새 비밀번호(4자 이상)를 입력하세요.'
            : '이 프로필을 보호할 비밀번호(4자 이상)를 설정하세요.',
          label: cur.hasPassword ? '새 비밀번호' : '비밀번호',
          showCurrent: cur.hasPassword,
          showRemove: cur.hasPassword,
          onSubmit: async (curPw, newPw) => {
            const res = await fetch(`/api/profile/${cur.uuid}/password`, {
              method: 'POST',
              headers: profileHeaders({ 'Content-Type': 'application/json' }),
              body: JSON.stringify({ currentPassword: curPw, newPassword: newPw })
            });
            const data = await res.json();
            if (!res.ok) { $('pw-error').textContent = data.error || '설정 실패'; return; }
            state.profileToken = data.token;
            state.activeProfile.hasPassword = Boolean(data.hasPassword);
            await fetchProfiles();
            closePwModal();
            renderPickerList($('picker-search').value || '');
            showSaveToast(data.hasPassword ? '비밀번호가 설정되었습니다.' : '비밀번호가 해제되었습니다.');
          },
          onRemove: async (curPw) => {
            const res = await fetch(`/api/profile/${cur.uuid}/password`, {
              method: 'POST',
              headers: profileHeaders({ 'Content-Type': 'application/json' }),
              body: JSON.stringify({ currentPassword: curPw, newPassword: '' })
            });
            const data = await res.json();
            if (!res.ok) { $('pw-error').textContent = data.error || '해제 실패'; return; }
            state.profileToken = data.token;
            state.activeProfile.hasPassword = false;
            await fetchProfiles();
            closePwModal();
            renderPickerList($('picker-search').value || '');
            showSaveToast('비밀번호가 해제되었습니다.');
          }
        });
      });
      bar.querySelector('#pf-logout-btn').addEventListener('click', () => {
        logoutProfile();
        closePicker();
        showSaveToast('로그아웃되었습니다.');
        playSfx('click');
      });
      listEl.appendChild(bar);
    }
    const users = state.profiles.filter(u => !q || u.name.toLowerCase().includes(q));
    if (!users.length) {
      listEl.innerHTML += '<div class="empty-box">일치하는 서버 유저가 없습니다.</div>';
      return;
    }
    for (const u of users) {
      const isActive = state.activeProfile && state.activeProfile.uuid === u.uuid;
      const card = document.createElement('button');
      card.className = 'pick-card' + (isActive ? ' active-profile' : '');
      card.innerHTML = `
        <img class="pick-avatar" src="${u.avatarUrl}" onerror="this.style.visibility='hidden'" alt="" />
        <div class="pick-body">
          <div class="pick-name">${u.name} ${u.hasPassword ? `<span class="lock-badge">${SVG_LOCK}잠김</span>` : ''} ${isActive ? '<span class="nat-badge">사용 중</span>' : ''}</div>
          <div class="pick-sub">저장 샘플 ${u.sampleCount || 0}개 · 상대 추가 ${u.enemyCount || 0}개</div>
          <div class="pick-sub">${u.hasPartyData ? '서버 파티 데이터 있음' : '신규 유저'}</div>
        </div>`;
      card.addEventListener('click', async () => {
        await selectProfile(u, true);
      });
      listEl.appendChild(card);
    }
  }
}

function bindEvents() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      playSfx('click');
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      $('tab-' + btn.dataset.tab).classList.add('active');
    });
  });

  $('btn-sfx').addEventListener('click', () => {
    state.sfxOn = !state.sfxOn;
    $('btn-sfx').innerHTML = state.sfxOn && state.volume > 0 ? SVG_VOL_ON : SVG_VOL_OFF;
    if (state.sfxOn) playSfx('click');
  });

  const volSlider = $('vol-slider');
  const volLabel = $('vol-label');
  const initPct = Math.round(state.volume * 100);
  volSlider.value = String(initPct);
  volLabel.textContent = initPct + '%';
  volSlider.addEventListener('input', (e) => {
    const pct = Number(e.target.value);
    state.volume = pct / 100;
    state.sfxOn = pct > 0;
    localStorage.setItem('cv_battle_vol', String(pct));
    volLabel.textContent = pct + '%';
    $('btn-sfx').innerHTML = pct > 0 ? SVG_VOL_ON : SVG_VOL_OFF;
  });
  volSlider.addEventListener('change', () => { if (state.volume > 0) playSfx('click'); });

  $('btn-open-samples').addEventListener('click', () => openPicker('sample'));
  $('btn-pick-enemy').addEventListener('click', () => openPicker('enemy'));
  if ($('btn-open-profile')) $('btn-open-profile').addEventListener('click', async () => {
    await fetchProfiles();
    openPicker('profile');
  });
  bindPvpEvents();
  if ($('btn-header-pw')) $('btn-header-pw').addEventListener('click', () => {
    openCurrentProfilePasswordModal();
    playSfx('click');
  });
  if ($('home-profile-search')) $('home-profile-search').addEventListener('input', (e) => {
    renderHomeProfiles(e.target.value);
  });
  if ($('btn-home-guest')) $('btn-home-guest').addEventListener('click', () => {
    setHomeVisible(false);
    showSaveToast('게스트 모드로 입장했습니다.');
    playSfx('click');
  });
  if ($('pw-close')) $('pw-close').addEventListener('click', closePwModal);
  if ($('pw-cancel-btn')) $('pw-cancel-btn').addEventListener('click', closePwModal);
  if ($('pw-backdrop')) $('pw-backdrop').addEventListener('click', closePwModal);
  if ($('pw-submit-btn')) $('pw-submit-btn').addEventListener('click', () => {
    if (pwModalAction?.onSubmit) pwModalAction.onSubmit($('pw-cur-input').value, $('pw-input').value);
  });
  if ($('pw-remove-btn')) $('pw-remove-btn').addEventListener('click', () => {
    if (pwModalAction?.onRemove) pwModalAction.onRemove($('pw-cur-input').value);
  });
  if ($('pw-input')) $('pw-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && pwModalAction?.onSubmit) pwModalAction.onSubmit($('pw-cur-input').value, $('pw-input').value);
  });

  $('btn-save-team').addEventListener('click', () => {
    const name = ($('sample-name').value || '').trim() || `내 샘플 ${state.samples.length + 1}`;
    const idx = state.samples.findIndex(s => s.id === state.activeSampleId);
    if (idx >= 0) {
      state.samples[idx].name = name;
      state.samples[idx].members = JSON.parse(JSON.stringify(state.team));
    } else {
      const id = 'sample-' + Date.now();
      state.samples.push({ id, name, members: JSON.parse(JSON.stringify(state.team)) });
      state.activeSampleId = id;
    }
    persistSamples();
    renderSampleBar();
    showSaveToast(`"${name}" 저장 완료!`);
    playSfx('heal');
  });

  $('btn-new-sample').addEventListener('click', () => {
    state.activeSampleId = null;
    state.team = makeBlankTeam();
    state.selectedSlot = 0;
    $('sample-name').value = '';
    $('sample-name').focus();
    renderSampleBar();
    renderParty();
    renderEditor();
    renderDiag();
    showSaveToast('빈 새 샘플이 준비되었습니다! 슬롯을 눌러 포켓몬을 추가하세요.');
    playSfx('click');
  });

  $('btn-clear-slot').addEventListener('click', () => {
    state.team[state.selectedSlot] = null;
    renderParty();
    renderEditor();
    renderDiag();
    playSfx('click');
  });

  $('picker-allmoves').addEventListener('change', () => {
    renderPickerList($('picker-search').value);
  });

  // AI Text Paste Importer Modal
  $('btn-open-import').addEventListener('click', openImportModal);
  $('btn-import-server-party')?.addEventListener('click', async () => {
    if (!state.activeProfile) {
      alert('먼저 상단에서 내 마인크래프트 프로필로 로그인해 주세요.');
      return;
    }
    try {
      const res = await fetch(`/api/profile/${state.activeProfile.uuid}/server-party`, {
        headers: profileHeaders()
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || '서버 파티를 불러오지 못했습니다.');
        return;
      }
      state.team = normalizeTeam(data.team);
      state.selectedSlot = 0;
      if ($('sample-name') && !$('sample-name').value.trim()) {
        $('sample-name').value = `${state.activeProfile.name} 서버 파티`;
      }
      renderParty();
      renderEditor();
      scheduleProfileSync();
      showSaveToast(`${state.activeProfile.name}의 마크 서버 파티를 가져왔습니다!`);
      playSfx('click');
    } catch {
      alert('서버 파티 가져오기 중 오류가 발생했습니다.');
    }
  });
  $('import-close').addEventListener('click', closeImportModal);
  $('import-backdrop').addEventListener('click', closeImportModal);
  $('import-parse-btn').addEventListener('click', runImportParse);
  $('import-textarea').addEventListener('input', () => { $('import-apply-btn').disabled = true; });
  $('import-apply-btn').addEventListener('click', () => {
    if (!lastParsedTeam.length) return;
    state.team = normalizeTeam(lastParsedTeam);
    state.activeSampleId = null;
    state.selectedSlot = 0;
    closeImportModal();
    renderParty(); renderEditor(); renderDiag();
    showSaveToast('AI 샘플 적용 완료! 저장 버튼을 눌러 보관하세요.');
    playSfx('heal');
  });

  $('btn-export-team').addEventListener('click', async () => {
    const valid = state.team.filter(m => m && m.species);
    if (!valid.length) { showSaveToast('복사할 포켓몬이 없습니다.'); return; }
    const text = valid.map(m =>
      `${m.species} @ ${m.item}\nAbility: ${m.ability}\nLevel: ${m.level || 100}\nTera Type: ${m.teraType}\nEVs: ${m.evs.hp} HP / ${m.evs.atk} Atk / ${m.evs.def} Def / ${m.evs.spa} SpA / ${m.evs.spd} SpD / ${m.evs.spe} Spe\n${m.nature} Nature\n` +
      (m.moves || []).filter(Boolean).map(mv => `- ${mv}`).join('\n')
    ).join('\n\n');
    await navigator.clipboard?.writeText(text);
    showSaveToast('Showdown 텍스트 복사 완료!');
  });

  $('btn-go-battle').addEventListener('click', () => {
    document.querySelector('[data-tab="battle"]').click();
    startBattle();
  });

  // Picker modal bindings
  document.querySelectorAll('[data-pick]').forEach(btn => {
    btn.addEventListener('click', () => openPicker(btn.dataset.pick));
  });
  $('f-species').addEventListener('click', () => openPicker('species'));
  $('f-ability').addEventListener('click', () => openPicker('ability'));
  $('f-item').addEventListener('click', () => openPicker('item'));
  $('f-tera').addEventListener('click', () => openPicker('tera'));
  $('f-nature').addEventListener('click', () => openPicker('nature'));
  $('f-level').addEventListener('click', () => openPicker('level'));
  for (let i = 0; i < 4; i++) {
    $('f-move-' + i).addEventListener('click', () => openPicker(`move-${i}`));
  }
  $('picker-close').addEventListener('click', closePicker);
  $('picker-backdrop').addEventListener('click', closePicker);
  $('picker-search').addEventListener('input', (e) => renderPickerList(e.target.value));
  $('picker-clear').addEventListener('click', () => {
    state.team[state.selectedSlot].item = '';
    closePicker(); renderParty(); renderEditor(); renderDiag(); playSfx('click');
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (activePickerKind) closePicker();
      if (!$('import-modal').classList.contains('hidden')) closeImportModal();
    }
  });

  ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].forEach(k => {
    $('ev-' + k).addEventListener('input', (e) => {
      const v = Math.max(0, Math.min(252, Number(e.target.value) || 0));
      state.team[state.selectedSlot].evs[k] = v;
      renderEditorStatsOnly();
    });
  });

  document.querySelectorAll('[data-ev]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.team[state.selectedSlot].evs = { ...EV_PRESETS[btn.dataset.ev] };
      renderEditor();
    });
  });

  // Battle buttons
  $('btn-start-battle').addEventListener('click', startBattle);
  $('btn-rematch').addEventListener('click', startBattle);
  $('btn-tera').addEventListener('click', () => {
    state.teraArmed = !state.teraArmed;
    if (state.teraArmed) { state.megaArmed = false; state.dynamaxArmed = false; $('btn-mega')?.classList.remove('active'); $('btn-dynamax')?.classList.remove('active'); }
    $('btn-tera').classList.toggle('active', state.teraArmed);
    playSfx('tera');
  });
  $('btn-mega')?.addEventListener('click', () => {
    state.megaArmed = !state.megaArmed;
    if (state.megaArmed) { state.teraArmed = false; state.dynamaxArmed = false; $('btn-tera')?.classList.remove('active'); $('btn-dynamax')?.classList.remove('active'); }
    $('btn-mega').classList.toggle('active', state.megaArmed);
    playSfx('tera');
  });
  $('btn-dynamax')?.addEventListener('click', () => {
    state.dynamaxArmed = !state.dynamaxArmed;
    if (state.dynamaxArmed) { state.teraArmed = false; state.megaArmed = false; $('btn-tera')?.classList.remove('active'); $('btn-mega')?.classList.remove('active'); }
    $('btn-dynamax').classList.toggle('active', state.dynamaxArmed);
    playSfx('tera');
  });
  $('edit-gmax-toggle')?.addEventListener('change', (e) => {
    const m = state.team[state.selectedSlot];
    if (!m) return;
    m.gigantamax = Boolean(e.target.checked);
    scheduleProfileSync();
    playSfx('click');
  });

  // Simulator
  $('btn-run-sim')?.addEventListener('click', runFullSimulation);

  // Keyboard shortcuts during battle (1-4 moves, T tera, R new battle)
  window.addEventListener('keydown', (e) => {
    if (!$('tab-battle').classList.contains('active')) return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) return;
    if (['1', '2', '3', '4'].includes(e.key) && state.battle && !state.battle.forceSwitch && !state.battle.ended) {
      const m = state.battle.availableMoves[Number(e.key) - 1];
      if (m && !m.disabled) sendAction(`move ${m.slot}`);
    } else if (e.key.toLowerCase() === 't' && state.battle?.canTera) {
      $('btn-tera').click();
    } else if (e.key.toLowerCase() === 'r') {
      startBattle();
    }
  });
}

let draggingSlotIdx = null;
function attachPartyDropTarget(el, targetIdx) {
  el.addEventListener('dragover', (e) => {
    if (draggingSlotIdx === null || draggingSlotIdx === targetIdx) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    el.classList.add('drag-over');
  });
  el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
  el.addEventListener('drop', (e) => {
    e.preventDefault();
    el.classList.remove('drag-over');
    if (draggingSlotIdx === null || draggingSlotIdx === targetIdx) return;
    const fromIdx = draggingSlotIdx;
    draggingSlotIdx = null;
    [state.team[fromIdx], state.team[targetIdx]] = [state.team[targetIdx], state.team[fromIdx]];
    state.selectedSlot = targetIdx;
    scheduleProfileSync();
    renderParty();
    renderEditor();
    playSfx('click');
  });
}

function renderParty() {
  const wrap = $('party-slots');
  wrap.innerHTML = '';
  for (let idx = 0; idx < 6; idx++) {
    const m = state.team[idx];
    const div = document.createElement('div');
    attachPartyDropTarget(div, idx);
    if (!m || !m.species) {
      div.className = 'party-card empty-slot' + (idx === state.selectedSlot ? ' selected' : '');
      div.textContent = `+ 슬롯 ${idx + 1} · 클릭해서 포켓몬 추가`;
      div.addEventListener('click', () => {
        state.selectedSlot = idx;
        renderParty();
        openPicker('species');
      });
      wrap.appendChild(div);
      continue;
    }
    const sp = resolveSpecies(m.species);
    const ab = resolveAbility(m.ability);
    const it = resolveItem(m.item);
    div.className = 'party-card' + (idx === state.selectedSlot ? ' selected' : '');
    div.draggable = true;
    div.addEventListener('dragstart', (e) => {
      draggingSlotIdx = idx;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(idx));
      div.classList.add('dragging');
    });
    div.addEventListener('dragend', () => {
      draggingSlotIdx = null;
      div.classList.remove('dragging');
      wrap.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    });
    div.innerHTML = `
      <img src="${spriteUrl(m.species)}" onerror="handleSpriteError(this,'${m.species}')" alt="${m.species}" />
      <div class="party-card-info">
        <div class="party-card-name">${idx === 0 ? '<span class="gold" title="선봉">선봉</span> ' : ''}${sp ? sp.ko : m.species}</div>
        <div class="party-card-sub" title="${ab?.desc || ''}">${itemIconImg(m.item)}${ab ? ab.ko : m.ability} · ${it ? it.ko : (m.item || '없음')}</div>
      </div>
      <div class="party-card-btns">
        <button class="slot-move-btn" data-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="위로 이동">▲</button>
        <button class="slot-move-btn" data-down="${idx}" ${idx === 5 ? 'disabled' : ''} title="아래로 이동">▼</button>
      </div>`;
    div.addEventListener('click', (e) => {
      if (e.target.closest('.slot-move-btn')) return;
      playSfx('click');
      state.selectedSlot = idx;
      renderParty();
      renderEditor();
    });
    const up = div.querySelector('[data-up]');
    const down = div.querySelector('[data-down]');
    if (up) up.addEventListener('click', (e) => {
      e.stopPropagation();
      if (idx > 0) {
        [state.team[idx - 1], state.team[idx]] = [state.team[idx], state.team[idx - 1]];
        state.selectedSlot = idx - 1;
        renderParty(); renderEditor(); playSfx('click');
      }
    });
    if (down) down.addEventListener('click', (e) => {
      e.stopPropagation();
      if (idx < 5) {
        [state.team[idx + 1], state.team[idx]] = [state.team[idx], state.team[idx + 1]];
        state.selectedSlot = idx + 1;
        renderParty(); renderEditor(); playSfx('click');
      }
    });
    wrap.appendChild(div);
  }
}

const DEFENSIVE_CHART = {
  Normal: { Fighting: 2, Ghost: 0 },
  Fire: { Water: 2, Ground: 2, Rock: 2, Fire: 0.5, Grass: 0.5, Ice: 0.5, Bug: 0.5, Steel: 0.5, Fairy: 0.5 },
  Water: { Electric: 2, Grass: 2, Fire: 0.5, Water: 0.5, Ice: 0.5, Steel: 0.5 },
  Electric: { Ground: 2, Electric: 0.5, Flying: 0.5, Steel: 0.5 },
  Grass: { Fire: 2, Ice: 2, Poison: 2, Flying: 2, Bug: 2, Water: 0.5, Electric: 0.5, Grass: 0.5, Ground: 0.5 },
  Ice: { Fire: 2, Fighting: 2, Rock: 2, Steel: 2, Ice: 0.5 },
  Fighting: { Flying: 2, Psychic: 2, Fairy: 2, Bug: 0.5, Rock: 0.5, Dark: 0.5 },
  Poison: { Ground: 2, Psychic: 2, Grass: 0.5, Fighting: 0.5, Poison: 0.5, Bug: 0.5, Fairy: 0.5 },
  Ground: { Water: 2, Grass: 2, Ice: 2, Poison: 0.5, Rock: 0.5, Electric: 0 },
  Flying: { Electric: 2, Ice: 2, Rock: 2, Grass: 0.5, Fighting: 0.5, Bug: 0.5, Ground: 0 },
  Psychic: { Bug: 2, Ghost: 2, Dark: 2, Fighting: 0.5, Psychic: 0.5 },
  Bug: { Fire: 2, Flying: 2, Rock: 2, Grass: 0.5, Fighting: 0.5, Ground: 0.5 },
  Rock: { Water: 2, Grass: 2, Fighting: 2, Ground: 2, Steel: 2, Normal: 0.5, Fire: 0.5, Poison: 0.5, Flying: 0.5 },
  Ghost: { Ghost: 2, Dark: 2, Poison: 0.5, Bug: 0.5, Normal: 0, Fighting: 0 },
  Dragon: { Ice: 2, Dragon: 2, Fairy: 2, Fire: 0.5, Water: 0.5, Electric: 0.5, Grass: 0.5 },
  Dark: { Fighting: 2, Bug: 2, Fairy: 2, Ghost: 0.5, Dark: 0.5, Psychic: 0 },
  Steel: { Fire: 2, Fighting: 2, Ground: 2, Normal: 0.5, Grass: 0.5, Ice: 0.5, Flying: 0.5, Psychic: 0.5, Bug: 0.5, Rock: 0.5, Dragon: 0.5, Steel: 0.5, Fairy: 0.5, Poison: 0 },
  Fairy: { Poison: 2, Steel: 2, Fighting: 0.5, Bug: 0.5, Dark: 0.5, Dragon: 0 }
};

function renderWeaknesses() {
  const el = $('edit-weakness');
  const m = state.team[state.selectedSlot];
  if (!el || !m || !m.species) { if (el) el.innerHTML = ''; return; }
  const sp = resolveSpecies(m.species);
  if (!sp) return;
  const itemNorm = (m.item || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const abNorm = (m.ability || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const weak = [];
  for (const atk of Object.keys(DEFENSIVE_CHART)) {
    let mult = 1;
    for (const def of sp.types) {
      const c = DEFENSIVE_CHART[def]?.[atk];
      if (c !== undefined) mult *= c;
    }
    if (atk === 'Ground' && (itemNorm === 'airballoon' || abNorm === 'levitate' || abNorm === 'eartheater')) mult = 0;
    if (mult >= 2) weak.push({ atk, mult });
  }
  if (!weak.length) {
    el.innerHTML = '<span class="weak-label">약점:</span><span class="diag-chip good">없음 (완벽 방어!)</span>';
    return;
  }
  el.innerHTML = '<span class="weak-label">약점:</span>' +
    weak.sort((a, b) => b.mult - a.mult).map(w =>
      `<span class="type-badge" style="background:${TYPE_COLORS[w.atk]}">${typeLogo(w.atk)}×${w.mult}</span>`
    ).join('');
}

function renderMoveMeta(i, moveObj) {
  const el = $('mmeta-' + i);
  if (!moveObj) { el.innerHTML = ''; return; }
  const catKo = moveObj.category === 'Physical' ? '물리' : (moveObj.category === 'Special' ? '특수' : '변화');
  el.innerHTML = `${typeBadge(moveObj.type)} ${catKo} · 위력 ${moveObj.basePower || '-'} · 명중 ${moveObj.accuracy || '-'}`;
}

function renderEditorStatsOnly() {
  const m = state.team[state.selectedSlot];
  if (!m || !m.species) return;
  const sp = resolveSpecies(m.species);
  const evSum = Object.values(m.evs).reduce((a, b) => a + b, 0);
  $('ev-total').textContent = evSum;
  $('ev-total').style.color = evSum > 508 ? '#f87171' : '#4ade80';
  if (!sp) return;
  const nat = state.dex.natures.find(n => n.name === m.nature) || {};
  const mult = (k) => nat.plus === k ? 1.1 : (nat.minus === k ? 0.9 : 1);
  const lvl = m.level || 100;
  const s = {
    hp: calcStat(sp.baseStats.hp, m.ivs?.hp ?? 31, m.evs.hp, lvl, true),
    atk: calcStat(sp.baseStats.atk, m.ivs?.atk ?? 31, m.evs.atk, lvl, false, mult('atk')),
    def: calcStat(sp.baseStats.def, m.ivs?.def ?? 31, m.evs.def, lvl, false, mult('def')),
    spa: calcStat(sp.baseStats.spa, m.ivs?.spa ?? 31, m.evs.spa, lvl, false, mult('spa')),
    spd: calcStat(sp.baseStats.spd, m.ivs?.spd ?? 31, m.evs.spd, lvl, false, mult('spd')),
    spe: calcStat(sp.baseStats.spe, m.ivs?.spe ?? 31, m.evs.spe, lvl, false, mult('spe')),
  };
  $('edit-stats-preview').textContent = `HP ${s.hp} · ATK ${s.atk} · DEF ${s.def} · SPA ${s.spa} · SPD ${s.spd} · SPE ${s.spe}`;
}

function renderEditor() {
  const m = state.team[state.selectedSlot];
  $('edit-slot-badge').textContent = `SLOT ${state.selectedSlot + 1}`;
  if (!m || !m.species) {
    $('edit-name-ko').textContent = '빈 슬롯';
    $('edit-types').innerHTML = '';
    $('edit-stats-preview').textContent = '좌측 슬롯이나 아래 [포켓몬 찾기] 버튼을 눌러 추가하세요.';
    $('edit-weakness').innerHTML = '';
    $('edit-sprite').removeAttribute('src');
    $('f-species').value = '';
    $('f-ability').value = '';
    $('f-ability-desc').textContent = '';
    $('f-item').value = '';
    $('f-item-icon').classList.add('hidden');
    $('f-item-desc').textContent = '';
    $('f-tera').value = '';
    $('f-tera-icon').classList.add('hidden');
    $('f-nature').value = '';
    $('f-level').value = '';
    for (let i = 0; i < 4; i++) {
      $('f-move-' + i).value = '';
      $('mmeta-' + i).innerHTML = '';
    }
    ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].forEach(k => { $('ev-' + k).value = 0; });
    $('ev-total').textContent = '0';
    return;
  }
  const sp = resolveSpecies(m.species);
  const ab = resolveAbility(m.ability);
  const it = resolveItem(m.item);

  $('edit-slot-badge').textContent = `SLOT ${state.selectedSlot + 1}`;
  $('edit-name-ko').textContent = sp ? sp.ko : m.species;
  $('edit-types').innerHTML = sp ? sp.types.map(typeBadge).join('') : '';
  const gmaxWrap = $('edit-gmax-wrap');
  const gmaxToggle = $('edit-gmax-toggle');
  if (gmaxWrap && gmaxToggle) {
    gmaxWrap.classList.toggle('hidden', !sp?.canGmax);
    gmaxToggle.checked = Boolean(m.gigantamax && sp?.canGmax);
  }
  const img = $('edit-sprite');
  delete img.dataset.fbStep;
  img.src = spriteUrl(m.species);
  img.onerror = () => handleSpriteError(img, m.species);

  $('f-species').value = sp ? `${sp.ko} (${sp.name})` : m.species;
  $('f-ability').value = ab ? `${ab.ko} (${ab.name})` : m.ability;
  $('f-ability-desc').textContent = ab?.desc || '';
  $('f-ability-desc').title = ab?.desc || '';
  $('f-item').value = it ? `${it.ko} (${it.name})` : (m.item || '');
  const iu = itemIconUrl(it?.id || m.item);
  $('f-item-icon').src = iu;
  $('f-item-icon').classList.toggle('hidden', !iu);
  $('f-item-desc').textContent = it?.desc || '';
  $('f-item-desc').title = it?.desc || '';
  const tObj = state.dex.types.find(t => t.name === (m.teraType || 'Normal'));
  $('f-tera').value = tObj ? `${tObj.ko} (${tObj.name})` : (m.teraType || 'Normal');
  const ti = $('f-tera-icon');
  if (ti) {
    const tkey = (m.teraType || 'Normal').toLowerCase();
    ti.src = `/assets/types/${tkey}.png`;
    ti.classList.toggle('hidden', tkey === 'stellar');
  }
  const nObj = state.dex.natures.find(n => n.name === (m.nature || 'Serious'));
  $('f-nature').value = nObj ? nObj.ko : (m.nature || 'Serious');
  $('f-level').value = `Lv. ${m.level || 100}`;

  for (let i = 0; i < 4; i++) {
    const mv = resolveMove(m.moves[i]);
    $('f-move-' + i).value = mv ? `${mv.ko} (${mv.name})` : (m.moves[i] || '');
    renderMoveMeta(i, mv);
  }
  ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].forEach(k => { $('ev-' + k).value = m.evs[k] || 0; });
  renderEditorStatsOnly();
  renderWeaknesses();
}

function renderDiag() {
  // Removed per user request (파티 역할 진단)
}

// === LIVE BATTLE ===
async function startBattle() {
  state.teraArmed = false;
  state.megaArmed = false;
  state.dynamaxArmed = false;
  $('btn-tera')?.classList.remove('active');
  $('btn-mega')?.classList.remove('active');
  $('btn-dynamax')?.classList.remove('active');
  $('battle-log').innerHTML = '';
  $('winner-banner').classList.add('hidden');
  playSfx('click');

  const allEnemies = getAllEnemies();
  const chosenEnemy = (state.selectedEnemyId === 'random' || !state.selectedEnemyId)
    ? allEnemies[Math.floor(Math.random() * allEnemies.length)]
    : allEnemies.find(e => e.id === state.selectedEnemyId);

  const payload = {
    playerTeam: state.team,
    enemyPresetId: chosenEnemy && !chosenEnemy.isCustom ? chosenEnemy.id : 'random',
    difficulty: $('b-difficulty').value
  };
  if (chosenEnemy && chosenEnemy.isCustom) {
    payload.enemyTeam = chosenEnemy.members;
    payload.enemyTeamName = chosenEnemy.name;
  }

  const res = await fetch('/api/battle/start', {
    method: 'POST',
    headers: profileHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (data.error) { alert(data.error); return; }
  state.battle = data;
  renderBattle(data, true);
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function setControlsLocked(locked) {
  document.querySelectorAll('#move-buttons button, #switch-buttons button, #btn-tera, #btn-mega, #btn-dynamax').forEach(b => {
    b.disabled = Boolean(locked);
  });
}

function showMoveBanner(text) {
  const el = $('move-banner');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('hidden');
}

function hideMoveBanner() {
  const el = $('move-banner');
  if (el) el.classList.add('hidden');
}

function appendLogLine(l) {
  const logEl = $('battle-log');
  const div = document.createElement('div');
  div.className = 'log-' + l.kind;
  div.textContent = l.text;
  logEl.appendChild(div);
  logEl.scrollTop = logEl.scrollHeight;
}

function updateHpBarDirect(prefix, cur, max) {
  if (cur === null || max === null || max <= 0) return;
  const pct = Math.max(0, Math.min(100, (cur / max) * 100));
  const bar = $(prefix + '-hp-bar');
  bar.style.width = pct + '%';
  bar.style.background = hpColor(pct);
  $(prefix + '-hp-text').textContent = `${cur} / ${max} (${Math.round(pct)}%)`;
}

async function sendAction(choice) {
  if (!state.battle || state.battle.ended || state.animating) return;
  let fullChoice = choice;
  if (choice.startsWith('move ')) {
    if (state.megaArmed && state.battle.canMega) fullChoice = `${choice} mega`;
    else if (state.dynamaxArmed && state.battle.canDynamax) fullChoice = `${choice} dynamax`;
    else if (state.teraArmed && state.battle.canTera) fullChoice = `${choice} terastallize`;
  }
  state.teraArmed = false;
  state.megaArmed = false;
  state.dynamaxArmed = false;
  $('btn-tera')?.classList.remove('active');
  $('btn-mega')?.classList.remove('active');
  $('btn-dynamax')?.classList.remove('active');
  state.animating = true;
  setControlsLocked(true);

  try {
    if (state.pvp) {
      const res = await fetch('/api/pvp/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: state.pvp.code,
          token: state.pvp.token,
          choice: fullChoice,
          since: state.pvp.seq
        })
      });
      const snap = await res.json();
      if (snap.error) { alert(snap.error); renderBattle(state.battle, false, true); return; }
      state.animating = false;
      await handlePvpSnapshot(snap);
      return;
    }
    const res = await fetch('/api/battle/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        battleId: state.battle.id,
        choice: fullChoice,
        difficulty: $('b-difficulty').value
      })
    });
    const data = await res.json();
    if (data.error) { alert(data.error); return; }
    await playTurnBeats(data);
    if (data.btResult) {
      if (data.btResult.won) {
        showSaveToast(`배틀 타워 ${data.btResult.floor}층 클리어! +${data.btResult.bpReward} BP 적립 (다음: ${data.btResult.nextFloor}층)`);
      } else {
        showSaveToast(`배틀 타워 ${data.btResult.floor}층 패배 · 1층부터 재도전`);
      }
      if (typeof loadBtAll === 'function') loadBtAll();
    }
  } finally {
    state.animating = false;
  }
}

async function playTurnBeats(data) {
  const prevHp = {
    p1: state.battle?.p1?.active?.hp ?? 0,
    p2: state.battle?.p2?.active?.hp ?? 0,
  };

  // Play turn step-by-step with readable pauses between player move, enemy move, damage, and residual effects
  for (const l of (data.log || [])) {
    try {
      appendLogLine(l);

      if (l.kind === 'turn') {
        hideMoveBanner();
        await sleep(260);
      } else if (l.kind === 'move') {
        showMoveBanner(l.text);
        playMoveVfx(l);
        if (!playMoveSound(l.moveId, l.moveType, l.moveCategory)) {
          playSfx('hit');
        }
        await sleep(620);
      } else if (l.kind === 'damage') {
        const prefix = l.actorSide === 'p1' ? 'p' : 'e';
        const diff = (l.hpCur !== null && prevHp[l.actorSide] > l.hpCur)
          ? prevHp[l.actorSide] - l.hpCur : 0;
        if (l.hpCur !== null) prevHp[l.actorSide] = l.hpCur;
        triggerShake(`${prefix}-sprite`, `${prefix}-fx`, diff > 0 ? `-${diff}` : '피해!');
        updateHpBarDirect(prefix, l.hpCur, l.hpMax);
        await sleep(460);
      } else if (l.kind === 'heal') {
        const prefix = l.actorSide === 'p1' ? 'p' : 'e';
        if (l.hpCur !== null) prevHp[l.actorSide] = l.hpCur;
        playSfx('heal');
        updateHpBarDirect(prefix, l.hpCur, l.hpMax);
        await sleep(360);
      } else if (l.kind === 'effective') {
        playSfx('effective');
        await sleep(280);
      } else if (l.kind === 'status') {
        if (l.text.includes('독')) playSfx('poison');
        else if (l.text.includes('화상')) playSfx('burn');
        else if (l.text.includes('마비')) playSfx('par');
        await sleep(360);
      } else if (l.kind === 'boost') {
        playSfx('boost');
        await sleep(320);
      } else if (l.kind === 'mega') {
        const prefix = l.actorSide === 'p1' ? 'p' : 'e';
        const isBack = l.actorSide === 'p1';
        playSfx('tera');
        spawnFlash('rgba(250, 204, 21, 0.42)');
        if (l.speciesName) {
          const img = $(`${prefix}-sprite`);
          delete img.dataset.fbStep;
          img.src = spriteUrl(l.speciesName, isBack);
          img.onerror = () => handleSpriteError(img, l.speciesName);
        }
        if (l.speciesKo) $(`${prefix}-name`).textContent = l.speciesKo;
        $(`${prefix}-stage`)?.classList.add('mega-glow');
        showMoveBanner(l.text);
        await sleep(740);
      } else if (l.kind === 'dynamax') {
        const prefix = l.actorSide === 'p1' ? 'p' : 'e';
        playSfx('tera');
        spawnFlash('rgba(244, 63, 94, 0.42)');
        $(`${prefix}-stage`)?.classList.add('dynamax-active');
        showMoveBanner(l.text);
        await sleep(740);
      } else if (l.kind === 'tera') {
        const prefix = l.actorSide === 'p1' ? 'p' : 'e';
        const teraCol = TYPE_COLORS[l.teraType] || '#e879f9';
        playSfx('tera');
        spawnFlash(teraCol + '66');
        const stage = $(`${prefix}-stage`);
        if (stage) {
          stage.style.setProperty('--tera-col', teraCol);
          stage.classList.add('tera-glow');
        }
        const halo = $(`${prefix}-tera-halo`);
        if (halo) {
          halo.style.setProperty('--tera-col', teraCol);
          halo.classList.remove('hidden');
        }
        showMoveBanner(l.text);
        await sleep(740);
      } else if (l.kind === 'forme') {
        const prefix = l.actorSide === 'p1' ? 'p' : 'e';
        const isBack = l.actorSide === 'p1';
        playSfx('switch');
        spawnFlash('rgba(125, 211, 252, 0.3)');
        if (l.speciesName) {
          const img = $(`${prefix}-sprite`);
          delete img.dataset.fbStep;
          img.src = spriteUrl(l.speciesName, isBack);
          img.onerror = () => handleSpriteError(img, l.speciesName);
        }
        if (l.speciesKo) $(`${prefix}-name`).textContent = l.speciesKo;
        showMoveBanner(l.text);
        await sleep(580);
      } else if (l.kind === 'switch') {
        const prefix = l.actorSide === 'p1' ? 'p' : 'e';
        const isBack = l.actorSide === 'p1';
        playSfx('switch');
        // Immediately swap the sprite, name, HP bar, and clear old volatiles BEFORE the next move/damage beat!
        if (l.speciesName) {
          const img = $(`${prefix}-sprite`);
          delete img.dataset.fbStep;
          img.dataset.monName = l.speciesName;
          img.style.opacity = '1';
          img.src = spriteUrl(l.speciesName, isBack);
          img.onerror = () => handleSpriteError(img, l.speciesName);
        }
        if (l.speciesKo) $(`${prefix}-name`).textContent = l.speciesKo;
        if (l.hpCur !== null && l.hpMax !== null) {
          prevHp[l.actorSide] = l.hpCur;
          updateHpBarDirect(prefix, l.hpCur, l.hpMax);
        }
        const st = $(`${prefix}-status`);
        st.textContent = l.statusKo || '';
        st.className = 'status-pill ' + (l.status || '');
        const stage = $(`${prefix}-stage`);
        stage.classList.remove('sub-active', 'tera-glow', 'mega-glow', 'dynamax-active');
        $(`${prefix}-sub-sprite`).classList.add('hidden');
        $(`${prefix}-tera-halo`).classList.add('hidden');
        $(`${prefix}-boosts`).innerHTML = '';
        $(`${prefix}-stage-badges`).innerHTML = '';
        showMoveBanner(`${l.actorSide === 'p1' ? '[나] ' : '[상대] '}${l.speciesKo} 등장!`);
        await sleep(420);
      } else if (l.kind === 'faint') {
        const prefix = l.actorSide === 'p1' ? 'p' : 'e';
        playSfx('faint');
        const img = $(`${prefix}-sprite`);
        if (img) img.style.opacity = '0.18';
        updateHpBarDirect(prefix, 0, 1);
        await sleep(520);
      } else if (l.kind === 'win') {
        playSfx('win');
        await sleep(450);
      } else {
        await sleep(180);
      }
    } catch (err) {
      console.warn('playTurnBeats step error:', l, err);
    }
  }

  hideMoveBanner();
  state.battle = data;
  renderBattle(data, false, true); // skip re-appending log
}

// Spawn official Cobblemon pixel particle VFX inside the arena
function spawnVfxImg(src, xPct, yPct, size, animClass, duration = 600) {
  const layer = $('vfx-layer');
  if (!layer) return;
  const img = document.createElement('img');
  img.src = src;
  img.className = `vfx-sprite ${animClass}`;
  img.style.left = xPct + '%';
  img.style.top = yPct + '%';
  img.style.width = size + 'px';
  img.style.height = size + 'px';
  layer.appendChild(img);
  setTimeout(() => img.remove(), duration + 80);
}

function spawnFlash(color) {
  const layer = $('vfx-layer');
  if (!layer) return;
  const d = document.createElement('div');
  d.className = 'vfx-flash';
  d.style.background = color;
  layer.appendChild(d);
  setTimeout(() => d.remove(), 380);
}

const SR_ROCK_DATA_URI = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">'
  + '<path fill="#27272a" d="M7 1h2v2h2v2h2v2h1v4h-1v2h-2v2H5v-2H3v-2H2V7h1V5h2V3h2z"/>'
  + '<path fill="#71717a" d="M7 2h2v2h2v2h2v5h-2v2H5v-2H3V7h2V4h2z"/>'
  + '<path fill="#a1a1aa" d="M7 2h2v3H6v3H4V6h1V4h2z"/>'
  + '<path fill="#d4d4d8" d="M7 3h1v2H6v1H5V5h1V4h1z"/>'
  + '<path fill="#52525b" d="M9 5h2v2h1v4h-2v2H6v-2h3V8h1V6H9z"/>'
  + '</svg>'
);

function spawnStealthRockCast(ax, ay, tx, ty) {
  const offsets = [[-44, 16], [-22, -16], [0, 26], [22, -14], [44, 16]];
  offsets.forEach(([ox, oy], i) => {
    setTimeout(() => {
      spawnProjectile(SR_ROCK_DATA_URI, ax, ay - 10, tx + ox, ty + oy, 26, 1);
    }, i * 55);
  });
  setTimeout(() => spawnVfxImg(SR_ROCK_DATA_URI, tx, ty + 14, 34, 'vfx-burst', 420), 340);
}

function spawnProjectile(src, fromX, fromY, toX, toY, size = 34, count = 3) {
  const layer = $('vfx-layer');
  if (!layer) return;
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const img = document.createElement('img');
      img.src = src;
      img.className = 'vfx-sprite';
      img.style.left = fromX + '%';
      img.style.top = fromY + '%';
      img.style.width = size + 'px';
      img.style.height = size + 'px';
      img.style.transition = 'left 0.36s ease-in-out, top 0.36s ease-in-out, opacity 0.4s';
      layer.appendChild(img);
      requestAnimationFrame(() => {
        img.style.left = (toX + (Math.random() * 6 - 3)) + '%';
        img.style.top = (toY + (Math.random() * 6 - 3)) + '%';
      });
      setTimeout(() => { img.style.opacity = '0'; setTimeout(() => img.remove(), 220); }, 360);
    }, i * 75);
  }
}

function playMoveVfx(evt) {
  const isP1 = evt.actorSide === 'p1';
  const ax = isP1 ? 20 : 80, ay = isP1 ? 66 : 28;
  const tx = isP1 ? 80 : 20, ty = isP1 ? 28 : 66;
  const id = evt.moveId || '';

  if (id === 'leechseed') {
    spawnProjectile('/assets/fx/moves/gigadrain_orb.png', ax, ay, tx, ty, 30, 3);
    setTimeout(() => spawnProjectile('/assets/fx/moves/gigadrain_orb.png', tx, ty, ax, ay, 24, 2), 420);
  } else if (id === 'raindance') {
    spawnFlash('rgba(56, 189, 248, 0.35)');
    const layer = $('vfx-layer');
    for (let i = 0; i < 18; i++) {
      const drop = document.createElement('div');
      drop.className = 'vfx-rain-drop';
      drop.style.left = (Math.random() * 100) + '%';
      drop.style.top = (Math.random() * 20) + '%';
      drop.style.animationDelay = (Math.random() * 0.25) + 's';
      layer.appendChild(drop);
      setTimeout(() => drop.remove(), 750);
    }
  } else if (id === 'thunderbolt' || id === 'voltswitch' || id === 'thunder') {
    spawnFlash('rgba(250, 204, 21, 0.45)');
    spawnVfxImg('/assets/fx/moves/thunder_bigbolt.png', tx, ty - 6, 92, 'vfx-burst', 550);
    spawnVfxImg('/assets/fx/moves/thunder_smallbolt.png', tx + 6, ty + 4, 52, 'vfx-burst', 550);
  } else if (id === 'toxic' || id === 'toxicspikes' || id === 'sludgebomb') {
    spawnProjectile('/assets/fx/moves/sludgebomb.png', ax, ay, tx, ty, 30, 2);
    for (let i = 0; i < 4; i++) {
      setTimeout(() => spawnVfxImg('/assets/fx/generic/bubble/poisonbubble.png', tx + (Math.random() * 10 - 5), ty + 4, 28, 'vfx-rise', 650), i * 80 + 220);
    }
  } else if (id === 'swordsdance') {
    spawnVfxImg('/assets/fx/moves/swordsdance_swords.png', ax, ay, 82, 'vfx-spin', 680);
  } else if (id === 'protect' || id === 'banefulbunker') {
    spawnVfxImg('/assets/fx/moves/protect_grid.png', ax, ay, 96, 'vfx-burst', 600);
  } else if (id === 'softboiled' || id === 'recover' || id === 'roost') {
    spawnFlash('rgba(134, 239, 172, 0.28)');
    spawnVfxImg('/assets/fx/moves/softboiled_egg.png', ax, ay, 56, 'vfx-rise', 650);
  } else if (id === 'wish' || id === 'healbell') {
    spawnFlash('rgba(253, 224, 71, 0.28)');
    spawnVfxImg('/assets/fx/moves/wish_star.png', ax, ay, 72, 'vfx-spin', 700);
  } else if (id === 'shadowball') {
    spawnProjectile('/assets/fx/moves/shadowball_impact.png', ax, ay, tx, ty, 38, 1);
    setTimeout(() => spawnVfxImg('/assets/fx/moves/shadowball_impact.png', tx, ty, 82, 'vfx-burst', 500), 320);
  } else if (id === 'dracometeor' || id === 'stoneedge') {
    spawnProjectile('/assets/fx/moves/meteor.png', ax, ay - 22, tx, ty, 44, 2);
  } else if (id === 'stealthrock') {
    spawnStealthRockCast(ax, ay, tx, ty);
  } else if (id === 'machpunch' || id === 'closecombat') {
    spawnVfxImg('/assets/fx/generic/bigfist.png', tx, ty, 78, 'vfx-burst', 500);
  } else if (id === 'uturn' || id === 'bravebird' || id === 'rapidspin') {
    spawnVfxImg('/assets/fx/generic/dashburst.png', tx, ty, 82, 'vfx-burst', 520);
  } else if (id === 'seedbomb' || id === 'spore') {
    spawnProjectile('/assets/fx/moves/gigadrain_orb.png', ax, ay, tx, ty, 34, 2);
  } else if (id === 'defog') {
    spawnFlash('rgba(226, 232, 240, 0.35)');
  } else if (evt.moveType === 'Fire') {
    spawnVfxImg('/assets/fx/generic/burning_rock.png', tx, ty, 66, 'vfx-burst', 520);
  } else if (evt.moveType === 'Psychic' || evt.moveType === 'Fairy') {
    spawnVfxImg('/assets/fx/moves/psychichit.png', tx, ty, 76, 'vfx-burst', 520);
  } else if (evt.moveType === 'Water') {
    spawnProjectile('/assets/fx/moves/watershuriken.png', ax, ay, tx, ty, 34, 2);
  } else if (evt.moveType === 'Dark') {
    spawnVfxImg('/assets/fx/generic/bite.png', tx, ty, 72, 'vfx-burst', 500);
  } else {
    spawnVfxImg('/assets/fx/generic/cut.png', tx, ty, 74, 'vfx-burst', 480);
  }
}

function triggerShake(spriteId, fxId, text) {
  const s = $(spriteId);
  const f = $(fxId);
  s.classList.remove('hit-shake');
  void s.offsetWidth;
  s.classList.add('hit-shake');
  f.textContent = text;
  f.classList.add('show');
  setTimeout(() => f.classList.remove('show'), 750);
}

function hpColor(pct) {
  if (pct > 50) return 'var(--hp-green)';
  if (pct > 20) return 'var(--hp-yellow)';
  return 'var(--hp-red)';
}

function renderHazards(elId, side) {
  const h = side.hazards;
  const tags = [];
  if (h.stealthrock) tags.push('<span class="mini-tag hazard">스텔스록</span>');
  if (h.spikes) tags.push(`<span class="mini-tag hazard">압정 ×${h.spikes}</span>`);
  if (h.toxicspikes) tags.push(`<span class="mini-tag hazard">독압정 ×${h.toxicspikes}</span>`);
  if (side.wish) tags.push('<span class="mini-tag">소원 대기</span>');
  $(elId).innerHTML = tags.join('');
}

function renderSideHud(prefix, side, isBack) {
  const mon = side.active;
  if (!mon) return;
  $(prefix + '-name').textContent = mon.ko;
  const pct = Math.max(0, Math.min(100, (mon.hp / Math.max(1, mon.maxhp)) * 100));
  const bar = $(prefix + '-hp-bar');
  bar.style.width = pct + '%';
  bar.style.background = hpColor(pct);
  $(prefix + '-hp-text').textContent = `${mon.hp} / ${mon.maxhp} (${Math.round(pct)}%)`;

  const st = $(prefix + '-status');
  st.textContent = mon.statusKo || '';
  st.className = 'status-pill ' + (mon.status || '');

  const isHiddenOpp = Boolean(state.pvp && !isPlayer);
  const abObj = isHiddenOpp ? null : resolveAbility(mon.ability);
  const itObj = isHiddenOpp ? null : resolveItem(mon.item);
  const tags = isHiddenOpp
    ? ['<span class="mini-tag" title="유저 대전에서는 상대의 특성이 숨겨집니다">특성 ???</span>', '<span class="mini-tag" title="유저 대전에서는 상대의 도구가 숨겨집니다">도구 ???</span>']
    : [`<span class="mini-tag" title="${abObj?.desc || ''}">${mon.abilityKo}</span>`];
  if (!isHiddenOpp && mon.itemKo) tags.push(`<span class="mini-tag item-badge" title="${itObj?.desc || ''}">${itemIconImg(mon.item)}${mon.itemKo}</span>`);
  if (mon.terastallized) tags.push(`<span class="stage-chip tera-chip" style="padding:1px 5px;font-size:9px;">테라:${mon.teraTypeKo}</span>`);
  if (mon.substitute) tags.push('<span class="mini-tag">대타</span>');
  $(prefix + '-meta').innerHTML = tags.join('');
  renderHazards(prefix + '-hazards', side);

  // 6 Pokéball team indicators
  $(prefix + '-balls').innerHTML = side.pokemon.map(p => {
    const cls = p.fainted ? 'fainted' : (p.status ? 'status' : '');
    return `<span class="pball-dot ${cls}" title="${p.ko} (${p.hp}/${p.maxhp})"></span>`;
  }).join('');

  // Stat boost badges
  const boostLabels = { atk: 'ATK', def: 'DEF', spa: 'SPA', spd: 'SPD', spe: 'SPE', accuracy: '명중', evasion: '회피' };
  const bTags = [];
  for (const [k, v] of Object.entries(mon.boosts || {})) {
    if (!v) continue;
    bTags.push(`<span class="boost-tag ${v > 0 ? 'up' : 'down'}">${boostLabels[k] || k} ${v > 0 ? '+' : ''}${v}</span>`);
  }
  $(prefix + '-boosts').innerHTML = bTags.join('');

  const img = $(prefix + '-sprite');
  img.style.opacity = mon.fainted ? '0.18' : '1';
  if (img.dataset.monName !== mon.name) {
    delete img.dataset.fbStep;
    img.dataset.monName = mon.name;
    img.src = spriteUrl(mon.name, isBack);
    img.onerror = () => handleSpriteError(img, mon.name);
  }

  // Visual stage effects: Tera halo, Substitute doll, hazards, Air Balloon, Leech Seed, Status
  const stage = $(prefix + '-stage');
  const teraHalo = $(prefix + '-tera-halo');
  const subSprite = $(prefix + '-sub-sprite');
  const teraCol = TYPE_COLORS[mon.terastallized] || '#e879f9';

  stage.classList.toggle('tera-glow', !!mon.terastallized);
  stage.classList.toggle('sub-active', !!mon.substitute);
  stage.style.setProperty('--tera-col', teraCol);
  teraHalo.classList.toggle('hidden', !mon.terastallized);
  subSprite.classList.toggle('hidden', !mon.substitute);

  stage.classList.toggle('mega-glow', Boolean(mon.isMega));
  stage.classList.toggle('dynamax-active', Boolean(mon.isDynamax));
  const stageChips = [];
  if (mon.isMega) {
    stageChips.push('<span class="stage-chip mega-chip"><img src="/assets/battle_gimmick_mega.png" class="pixel-icon" style="width:12px;height:12px;" alt="" />메가진화</span>');
  }
  if (mon.isDynamax) {
    stageChips.push(`<span class="stage-chip dmax-chip"><img src="/assets/battle_gimmick_max.png" class="pixel-icon" style="width:12px;height:12px;" alt="" />${mon.isGmax ? '거다이맥스' : '다이맥스'}${mon.dynamaxTurns ? ` (${mon.dynamaxTurns})` : ''}</span>`);
  }
  if (mon.terastallized) {
    stageChips.push(`<span class="stage-chip tera-chip" style="--tera-col:${teraCol}">${typeLogo(mon.terastallized)}테라:${mon.teraTypeKo}</span>`);
  }
  if (mon.item === 'airballoon') stageChips.push('<span class="stage-chip item-chip">풍선</span>');
  if (mon.substitute) stageChips.push('<span class="stage-chip sub-chip">대타출동</span>');
  if (mon.leechseed) stageChips.push('<span class="stage-chip seed-chip">씨뿌리기</span>');
  if (mon.statusKo) stageChips.push(`<span class="stage-chip">${mon.statusKo}</span>`);
  $(prefix + '-stage-badges').innerHTML = stageChips.join('');

  const h = side.hazards;
  const padIcons = [];
  if (h.stealthrock) {
    padIcons.push(`<img src="${SR_ROCK_DATA_URI}" class="hazard-ico sr-rock" title="스텔스록" alt="SR" />`);
    padIcons.push(`<img src="${SR_ROCK_DATA_URI}" class="hazard-ico sr-rock sr-mid" title="스텔스록" alt="SR" />`);
    padIcons.push(`<img src="${SR_ROCK_DATA_URI}" class="hazard-ico sr-rock" title="스텔스록" alt="SR" />`);
  }
  if (h.spikes) {
    for (let i = 0; i < h.spikes; i++) padIcons.push('<img src="/assets/fx/generic/caltrop.png" class="hazard-ico" title="압정" alt="SP" />');
  }
  if (h.toxicspikes) {
    for (let i = 0; i < h.toxicspikes; i++) padIcons.push('<img src="/assets/fx/generic/bubble/poisonbubble.png" class="hazard-ico" title="독압정" alt="TSP" />');
  }
  $(prefix + '-pad-hazards').innerHTML = padIcons.join('');
}

function renderBattle(data, resetLog, skipLogAppend = false) {
  $('b-turn').textContent = data.ended ? '배틀 종료' : `제 ${data.turn} 턴${data.enemyTeamName ? ` · vs ${data.enemyTeamName}` : ''}`;
  const spEl = $('b-speed');
  if (data.ended || !data.p1.active || !data.p2.active) {
    spEl.textContent = '';
    spEl.className = 'speed-pill';
  } else {
    spEl.textContent = data.p1Faster
      ? `[선공] ${data.p1EffSpe} vs ${data.p2EffSpe}`
      : `[후공] ${data.p1EffSpe} vs ${data.p2EffSpe}`;
    spEl.className = 'speed-pill ' + (data.p1Faster ? 'fast' : 'slow');
  }
  const env = [
    data.weatherKo ? `[날씨] ${data.weatherKo}` : '',
    data.terrainKo ? `[필드] ${data.terrainKo}` : ''
  ].filter(Boolean).join(' · ');
  $('b-env').textContent = env;
  $('weather-fx').className = 'weather-fx ' + (data.weather || '');
  $('terrain-fx').className = 'terrain-fx ' + (data.terrain || '');

  renderSideHud('e', data.p2, false);
  renderSideHud('p', data.p1, true);

  // AI Brain box
  $('ai-brain-box').classList.toggle('hidden', !$('b-show-ai').checked);
  $('ai-reason').textContent = data.aiReason || '—';

  // Log
  const logEl = $('battle-log');
  if (resetLog) logEl.innerHTML = '';
  if (!skipLogAppend) {
    for (const l of data.log) {
      appendLogLine(l);
    }
  }

  // Winner banner
  if (data.ended) {
    $('winner-banner').classList.remove('hidden');
    if (state.pvp) {
      const myName = data.myName || myPvpDisplayName();
      $('winner-text').textContent = !data.winner ? '무승부' : (data.winner === myName ? '승리했습니다!' : '패배했습니다...');
    } else {
      $('winner-text').textContent = data.winner === '트레이너(나)' ? '승리했습니다!' : (data.winner ? '패배했습니다...' : '무승부');
    }
  }

  // Gimmick buttons (Mega Evolution / Dynamax & Gigantamax / Terastal)
  const megaBtn = $('btn-mega');
  if (megaBtn) {
    megaBtn.disabled = false;
    megaBtn.classList.toggle('hidden', !data.canMega || data.ended || data.forceSwitch);
    if (data.canMega && $('mega-label')) {
      $('mega-label').textContent = `메가진화 (${data.megaTargetKo || '메가'})`;
    }
  }
  const dmaxBtn = $('btn-dynamax');
  if (dmaxBtn) {
    dmaxBtn.disabled = false;
    dmaxBtn.classList.toggle('hidden', !data.canDynamax || data.ended || data.forceSwitch);
    if (data.canDynamax && $('dynamax-label')) {
      $('dynamax-label').textContent = data.isGmaxOption ? '거다이맥스' : '다이맥스';
    }
  }
  const teraBtn = $('btn-tera');
  teraBtn.disabled = false;
  teraBtn.classList.toggle('hidden', !data.canTera || data.ended || data.forceSwitch);
  if (data.canTera && data.p1.active) {
    $('tera-label').textContent = `테라스탈 (${data.p1.active.teraTypeKo})`;
  }

  if (state.pvp && data.wait && !data.ended) {
    setControlsLocked(true);
    $('action-prompt').textContent = '상대의 교체를 기다리는 중...';
    return;
  }
  $('action-prompt').textContent = data.ended
    ? '배틀이 종료되었습니다. [R] 새 배틀'
    : (data.forceSwitch ? '포켓몬이 쓰러졌습니다! 교체할 포켓몬을 선택하세요.' : '기술 [1~4] 선택 · [T] 테라스탈 · [R] 새 배틀');

  const mb = $('move-buttons');
  mb.innerHTML = '';
  if (!data.forceSwitch && !data.ended) {
    for (const m of data.availableMoves) {
      const col = TYPE_COLORS[m.type] || '#4b4666';
      const btn = document.createElement('button');
      btn.className = 'mc-btn move-btn';
      btn.style.background = `linear-gradient(180deg, ${col} 0%, ${col}bb 100%)`;
      btn.disabled = m.disabled;
      const catKo = m.category === 'Physical' ? '물리' : (m.category === 'Special' ? '특수' : '변화');
      let effChip = '';
      if (m.bounced) effChip = '<span class="eff-chip bounce">매직미러!</span>';
      else if (m.eff === 0) effChip = `<span class="eff-chip immune">${m.wonderBlocked ? '부적 무효' : '효과없음'}</span>`;
      else if (m.eff >= 4) effChip = '<span class="eff-chip super">×4 굉장!</span>';
      else if (m.eff >= 2) effChip = '<span class="eff-chip super">×2 굉장!</span>';
      else if (m.eff !== null && m.eff < 1) effChip = `<span class="eff-chip resist">×${m.eff} 별로</span>`;

      btn.innerHTML = `
        <div class="move-btn-top">
          <span class="move-name-wrap">
            <span class="move-hotkey">${m.slot}</span>
            ${typeLogo(m.type, 'type-logo lg')}
            <strong>${m.ko}</strong>
          </span>
          ${effChip}
        </div>
        <div class="move-btn-sub"><span>${catKo} · 위력 ${m.basePower || '-'} · 명중 ${m.accuracy || '-'}</span><span>PP ${m.pp}/${m.maxpp}</span></div>`;
      btn.addEventListener('click', () => sendAction(`move ${m.slot}`));
      mb.appendChild(btn);
    }
  }

  // Switch buttons
  const sb = $('switch-buttons');
  sb.innerHTML = '';
  for (const mon of data.p1.pokemon) {
    const pct = Math.max(0, Math.min(100, (mon.hp / Math.max(1, mon.maxhp)) * 100));
    const btn = document.createElement('button');
    btn.className = 'mc-btn switch-btn';
    btn.disabled = data.ended || mon.fainted || mon.active || (data.trapped && !data.forceSwitch);
    btn.innerHTML = `
      <img src="${spriteUrl(mon.name)}" onerror="handleSpriteError(this,'${mon.name}')" alt="" />
      <div class="sw-info">
        <div>${mon.ko} ${mon.statusKo ? `<small>[${mon.statusKo}]</small>` : ''}</div>
        <div class="sw-hp"><div style="width:${pct}%;background:${hpColor(pct)}"></div></div>
      </div>`;
    btn.addEventListener('click', () => sendAction(`switch ${mon.slot}`));
    sb.appendChild(btn);
  }
}

// === SIMULATOR ===
async function runFullSimulation() {
  const btn = $('btn-run-sim');
  btn.disabled = true;
  btn.innerHTML = `${SVG_WAIT}시뮬레이션 실행 중...`;
  const wrap = $('sim-results');
  wrap.innerHTML = '';
  const games = Number($('sim-games').value || 12);

  for (const preset of state.dex.enemyPresets) {
    const res = await fetch('/api/battle/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerTeam: state.team,
        enemyPresetId: preset.id,
        games,
        difficulty: 'hard'
      })
    });
    const r = await res.json();
    const card = document.createElement('div');
    card.className = 'sim-card';
    card.innerHTML = `
      <h3>vs ${r.opponentName}</h3>
      <div class="muted">${preset.description}</div>
      <div class="sim-bar-bg"><div class="sim-bar-fill" style="width:${r.winRate}%"></div></div>
      <div><strong>승률 ${r.winRate}%</strong> · ${r.p1Wins}승 ${r.p2Wins}패 ${r.ties}무 · 평균 ${r.avgTurns}턴</div>`;
    wrap.appendChild(card);
  }
  btn.disabled = false;
  btn.innerHTML = `${SVG_SIM_BTN}전체 매치업 시뮬레이션`;
  playSfx('win');
}

// === SMART AI TEXT PASTE IMPORTER ===
let lastParsedTeam = [];

function openImportModal() {
  lastParsedTeam = [];
  $('import-textarea').value = '';
  $('import-preview').innerHTML = '';
  $('import-status').textContent = '인식 대기 중';
  $('import-apply-btn').disabled = true;
  $('import-modal').classList.remove('hidden');
  setTimeout(() => $('import-textarea').focus(), 20);
  playSfx('click');
}

function closeImportModal() {
  $('import-modal').classList.add('hidden');
}

function findFuzzy(list, raw, extraKey) {
  const q = String(raw || '').trim().toLowerCase();
  if (!q) return null;
  const clean = q.replace(/\([^)]*\)/g, '').replace(/\s+/g, '');
  return list.find(x =>
    x.ko.replace(/\s+/g, '').toLowerCase() === clean ||
    x.name.replace(/\s+/g, '').toLowerCase() === clean ||
    x.id === clean.replace(/[^a-z0-9]/g, '')
  ) || list.find(x =>
    (clean.length >= 2 && (x.ko.replace(/\s+/g, '').toLowerCase().includes(clean) || x.name.toLowerCase().includes(clean))) ||
    (extraKey && String(x[extraKey] || '').toLowerCase() === clean)
  ) || null;
}

function extractTeraFromText(text) {
  const m = String(text || '').match(/([가-힣a-zA-Z]+)\s*(?:테라스탈|테라|tera)/i);
  if (!m) return null;
  const t = findFuzzy(state.dex.types, m[1]);
  return t ? t.name : null;
}

function makeMemberObj(sp, ab, it, tera, nature, moves) {
  return {
    species: sp.name,
    ability: ab ? ab.name : sp.defaultAbility,
    item: it ? it.name : '',
    teraType: tera || sp.types[0] || 'Normal',
    nature: nature ? nature.name : 'Serious',
    level: 100,
    evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
    ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    moves: moves.slice(0, 4).map(x => x.name)
  };
}

function parseTeamText(raw) {
  // Pokémon Showdown paste format only
  const parsed = [];
  const blocks = raw.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
  for (const block of blocks) {
    const bl = block.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (!bl.length) continue;
    const head = bl[0];
    if (!(head.includes('@') || bl.some(l => /^ability:/i.test(l) || l.startsWith('- ')))) continue;
    const [spPart, itemPart] = head.split('@').map(s => s.trim());
    const sp = findFuzzy(state.dex.species, spPart.replace(/\([MF]\)/gi, '').trim());
    if (!sp) continue;
    const it = itemPart ? findFuzzy(state.dex.items, itemPart) : null;
    let ab = null, tera = null, nature = null;
    const moves = [];
    for (const l of bl.slice(1)) {
      if (/^ability:/i.test(l)) ab = findFuzzy(state.dex.abilities, l.replace(/^ability:/i, '').trim());
      else if (/^tera type:/i.test(l)) { const t = findFuzzy(state.dex.types, l.replace(/^tera type:/i, '').trim()); tera = t ? t.name : null; }
      else if (/nature$/i.test(l)) nature = findFuzzy(state.dex.natures, l.replace(/nature$/i, '').trim());
      else if (l.startsWith('- ')) {
        const mv = findFuzzy(state.dex.moves, l.slice(2).trim());
        if (mv) moves.push(mv);
      }
    }
    parsed.push(makeMemberObj(sp, ab, it, tera, nature, moves));
  }
  return parsed;
}

function runImportParse() {
  const raw = $('import-textarea').value || '';
  const list = parseTeamText(raw);
  lastParsedTeam = list.slice(0, 6);
  const prev = $('import-preview');
  prev.innerHTML = '';
  if (!lastParsedTeam.length) {
    $('import-status').textContent = '포켓몬을 인식하지 못했습니다. 형식을 확인해 주세요.';
    $('import-apply-btn').disabled = true;
    return;
  }
  $('import-status').textContent = `총 ${lastParsedTeam.length}마리 인식 성공!`;
  $('import-apply-btn').disabled = false;
  for (const m of lastParsedTeam) {
    const sp = resolveSpecies(m.species);
    const ab = resolveAbility(m.ability);
    const it = resolveItem(m.item);
    const mvs = m.moves.map(mv => resolveMove(mv)?.ko || mv).join(', ');
    const card = document.createElement('div');
    card.className = 'pick-card';
    card.innerHTML = `
      <img class="pick-sprite" src="${spriteUrl(m.species)}" onerror="handleSpriteError(this,'${m.species}')" alt="" />
      <div class="pick-body">
        <div class="pick-name">${sp ? sp.ko : m.species} · ${ab ? ab.ko : m.ability}</div>
        <div class="pick-sub">${itemIconImg(m.item)}${it ? it.ko : '도구 없음'} · 테라 ${m.teraType}</div>
        <div class="pick-sub">${mvs || '기술 없음'}</div>
      </div>`;
    prev.appendChild(card);
  }
  playSfx('click');
}

// === RETRO PIXEL-ART POKÉMON STADIUM BACKGROUND ===
let arenaCloudOffset = 0;
function drawPixelArena() {
  const cv = $('arena-pixel-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const W = cv.width, H = cv.height;
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h)); };
  const frame = Math.floor(arenaCloudOffset);

  // 1) Dithered twilight stadium sky (lets floodlights & turf POP)
  const skyBands = [
    { y0: 0,  y1: 12, col: '#131d3b', nxt: '#1c2c57' },
    { y0: 12, y1: 24, col: '#1c2c57', nxt: '#283f73' },
    { y0: 24, y1: 36, col: '#283f73', nxt: '#3a5894' },
    { y0: 36, y1: 50, col: '#3a5894', nxt: '#5273b0' },
  ];
  for (const b of skyBands) {
    px(0, b.y0, W, b.y1 - b.y0, b.col);
    for (let x = 0; x < W; x++) {
      if ((x & 1) === 0) px(x, b.y1 - 3, 1, 1, b.nxt);
      px(x, b.y1 - 2, 1, 1, (x & 1) === 0 ? b.nxt : b.col);
      if ((x & 1) === 1) px(x, b.y1 - 1, 1, 1, b.nxt);
    }
  }
  // Tiny twinkling pixel stars
  const stars = [[18,6],[46,11],[74,5],[118,9],[152,4],[228,5],[268,10],[308,6],[344,12],[368,5],[96,17],[286,16]];
  stars.forEach(([sx, sy], i) => {
    px(sx, sy, 1, 1, ((frame + i) % 4 === 0) ? '#fff7b8' : '#b7d4ff');
  });

  // 2) Sweeping pixel floodlight cones (crisp retro stepped transparency)
  ctx.fillStyle = 'rgba(255, 248, 196, 0.09)';
  for (let i = 0; i < 64; i += 2) {
    px(28 + i * 0.4, 24 + i * 1.1, 24 + i * 1.3, 2, 'rgba(255, 248, 196, 0.075)');
    px(W - 52 - i * 1.7, 24 + i * 1.1, 24 + i * 1.3, 2, 'rgba(255, 248, 196, 0.075)');
  }

  // 3) Stadium Upper Roof Rim & Archway Truss
  px(0, 34, W, 6, '#1f263b');
  px(0, 34, W, 1, '#586991');
  px(0, 39, W, 1, '#0e1320');
  for (let x = 0; x < W; x += 24) {
    px(x, 35, 3, 4, '#36415f');
  }

  // 4) Center Pixel Scoreboard Screen (Pokéball Emblem + Animated LED dots)
  const sbX = 148, sbY = 18, sbW = 88, sbH = 26;
  px(sbX - 2, sbY - 2, sbW + 4, sbH + 4, '#0d111c');
  px(sbX, sbY, sbW, sbH, '#252e45');
  px(sbX + 2, sbY + 2, sbW - 4, sbH - 4, '#101829');
  // Red/gold pixel corner brackets
  px(sbX, sbY, 6, 2, '#ef4444'); px(sbX + sbW - 6, sbY, 6, 2, '#3b82f6');
  px(sbX, sbY + sbH - 2, 6, 2, '#facc15'); px(sbX + sbW - 6, sbY + sbH - 2, 6, 2, '#facc15');
  // Mini pixel Pokéball in center of scoreboard
  const pbx = sbX + 38, pby = sbY + 6;
  px(pbx + 2, pby, 8, 12, '#0b0f18');
  px(pbx, pby + 2, 12, 8, '#0b0f18');
  px(pbx + 2, pby + 1, 8, 5, '#ef4444');
  px(pbx + 1, pby + 2, 10, 4, '#ef4444');
  px(pbx + 2, pby + 6, 8, 5, '#f1f5f9');
  px(pbx + 1, pby + 6, 10, 4, '#f1f5f9');
  px(pbx + 1, pby + 5, 10, 2, '#111827');
  px(pbx + 4, pby + 4, 4, 4, '#111827');
  px(pbx + 5, pby + 5, 2, 2, '#f8fafc');
  // Side animated LED bars
  for (let i = 0; i < 6; i++) {
    const onL = ((frame + i) % 3 !== 0);
    const onR = ((frame + 5 - i) % 3 !== 0);
    px(sbX + 6 + i * 5, sbY + 10, 3, 4, onL ? '#fde047' : '#334155');
    px(sbX + sbW - 9 - i * 5, sbY + 10, 3, 4, onR ? '#38bdf8' : '#334155');
  }
  // Support pillars
  px(sbX + 12, sbY + sbH, 5, 10, '#1f263b');
  px(sbX + sbW - 17, sbY + sbH, 5, 10, '#1f263b');

  // 5) Twin Pixel Floodlight Towers
  const drawTower = (tx) => {
    px(tx + 5, 24, 6, 46, '#222b40');
    px(tx + 6, 24, 2, 46, '#465475');
    // Light bank head
    px(tx - 6, 14, 28, 12, '#0e1320');
    px(tx - 5, 15, 26, 10, '#2c3752');
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        px(tx - 3 + c * 6, 16 + r * 5, 4, 3, '#fff9cc');
      }
    }
    // Glow pixel halo
    px(tx - 7, 13, 30, 1, 'rgba(255,248,180,0.45)');
    px(tx - 7, 26, 30, 1, 'rgba(255,248,180,0.45)');
  };
  drawTower(22);
  drawTower(W - 38);

  // 6) Multi-Tier Stadium Grandstands with Pixel Spectator Crowd
  const standTop = 40;
  px(0, standTop, W, 28, '#1a2033');
  const crowdCols = ['#ef4444','#f59e0b','#38bdf8','#a78bfa','#4ade80','#f472b6','#f8fafc','#fb923c','#22d3ee'];
  for (let row = 0; row < 5; row++) {
    const ry = standTop + row * 5;
    px(0, ry + 3, W, 2, row % 2 === 0 ? '#2b344f' : '#232b42');
    px(0, ry + 4, W, 1, '#121726');
    for (let x = 2; x < W - 2; x += 4) {
      // deterministic pseudo-random crowd
      const h = (x * 31 + row * 17) % 13;
      if (h === 0) continue; // empty aisle seat
      const bob = ((frame + x + row) % 9 === 0) ? -1 : 0;
      const shirt = crowdCols[(x + row * 3) % crowdCols.length];
      px(x, ry + 1 + bob, 2, 2, shirt);
      px(x, ry + bob, 2, 1, '#f5d0a9'); // head pixel
    }
  }
  // Vertical concrete stair aisles
  for (let x = 60; x < W; x += 88) {
    px(x, standTop, 8, 28, '#283047');
    for (let ry = standTop; ry < standTop + 28; ry += 4) px(x, ry, 8, 1, '#3b4666');
  }

  // 7) Red/White Stadium Retaining Wall & Gold LED Ribbon
  const wallY = 66;
  px(0, wallY, W, 11, '#0e1320');
  for (let x = 0; x < W; x += 24) {
    px(x, wallY + 1, 12, 6, '#c93838');
    px(x + 12, wallY + 1, 12, 6, '#d9e2ec');
  }
  px(0, wallY + 7, W, 3, '#1e293b');
  for (let x = 0; x < W; x += 8) {
    px(x + ((frame * 2) % 8), wallY + 8, 3, 1, (x % 16 === 0) ? '#fde047' : '#38bdf8');
  }

  // 8) Crisp Mowed Stadium Turf Pitch
  const fieldY = 77;
  const stripeColors = ['#4ea346', '#43943c', '#4ea346', '#3d8837', '#489a40', '#397f34', '#42913b', '#33722f'];
  for (let y = fieldY; y < H; y++) {
    const t = Math.floor((y - fieldY) / 11);
    const col = stripeColors[Math.min(t, stripeColors.length - 1)];
    px(0, y, W, 1, col);
    // Crisp 1px dither seam between mowed stripes
    if ((y - fieldY) % 11 === 0 && t > 0) {
      for (let x = 0; x < W; x += 2) {
        if ((x + y) % 4 === 0) px(x, y, 2, 1, stripeColors[t - 1]);
      }
    }
  }
  // Subtle vertical grass mowing bands (stadium look)
  for (let x = 0; x < W; x += 32) {
    ctx.fillStyle = (x % 64 === 0) ? 'rgba(255,255,255,0.055)' : 'rgba(10,30,12,0.055)';
    ctx.fillRect(x, fieldY, 32, H - fieldY);
  }
  // Pitch border shadow & outer rim
  px(0, fieldY, W, 2, '#1d451b');
  px(0, fieldY + 2, W, 1, '#85d66d');
  px(0, H - 3, W, 3, '#1d451b');

  // 9) White Pixel Chalk Court Lines & Center Pokéball Emblem
  const cy = 115;
  // Perspective sideline borders
  for (let i = 0; i < H - fieldY; i++) {
    const lx = 26 - Math.floor(i * 0.3);
    const rx2 = W - 26 + Math.floor(i * 0.3);
    px(lx, fieldY + 3 + i, 2, 1, 'rgba(244, 252, 246, 0.78)');
    px(rx2, fieldY + 3 + i, 2, 1, 'rgba(244, 252, 246, 0.78)');
  }
  // Center horizontal chalk line
  px(0, cy, W, 2, 'rgba(244, 252, 246, 0.85)');
  px(0, cy + 2, W, 1, 'rgba(22, 54, 22, 0.25)');

  // Filled Pokéball center circle (pixel ellipse)
  const rx = 56, ry = 18;
  for (let y = -ry; y <= ry; y++) {
    const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    const sy = cy + y;
    if (y < -2) {
      px(W / 2 - hw, sy, hw * 2, 1, 'rgba(218, 56, 56, 0.52)');
    } else if (y > 2) {
      px(W / 2 - hw, sy, hw * 2, 1, 'rgba(241, 245, 249, 0.42)');
    } else {
      px(W / 2 - hw, sy, hw * 2, 1, 'rgba(248, 250, 252, 0.85)');
    }
  }
  // Outer white chalk ellipse outline
  for (let a = 0; a < 360; a += 1) {
    const rad = a * Math.PI / 180;
    px(Math.round(W / 2 + Math.cos(rad) * rx), Math.round(cy + Math.sin(rad) * ry), 2, 2, '#f8fafc');
  }
  // Inner white Pokéball button
  const irx = 14, iry = 5;
  for (let y = -iry; y <= iry; y++) {
    const hw = Math.round(irx * Math.sqrt(Math.max(0, 1 - (y * y) / (iry * iry))));
    px(W / 2 - hw, cy + y, hw * 2, 1, '#43943c');
  }
  for (let a = 0; a < 360; a += 3) {
    const rad = a * Math.PI / 180;
    px(Math.round(W / 2 + Math.cos(rad) * irx), Math.round(cy + Math.sin(rad) * iry), 2, 2, '#f8fafc');
  }
}

// === REAL-TIME PvP CLIENT ===
let pvpPollTimer = null;
let pvpLobbyTimer = null;

function myPvpDisplayName() {
  return state.activeProfile?.name || (($('sample-name')?.value || '').trim()) || '게스트';
}

function switchTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tabId));
}

function updateBattleModeBar() {
  const isPvp = Boolean(state.pvp);
  $('ai-topbar-left')?.classList.toggle('hidden', isPvp);
  $('ai-topbar-right')?.classList.toggle('hidden', isPvp);
  $('pvp-topbar-left')?.classList.toggle('hidden', !isPvp);
  if (isPvp && $('pvp-live-label')) {
    const opp = state.pvp.opponentName || '상대';
    $('pvp-live-label').textContent = `[유저 대전] 방 ${state.pvp.code} · vs ${opp}`;
  }
}

function stopPvpPolling() {
  if (pvpPollTimer) { clearInterval(pvpPollTimer); pvpPollTimer = null; }
}

function startPvpPolling() {
  stopPvpPolling();
  pvpPollTimer = setInterval(async () => {
    if (!state.pvp || state.animating) return;
    try {
      const res = await fetch(`/api/pvp/room/${state.pvp.code}?token=${encodeURIComponent(state.pvp.token)}&since=${state.pvp.seq}`);
      if (!res.ok) return;
      const snap = await res.json();
      await handlePvpSnapshot(snap);
    } catch {}
  }, 1100);
}

async function handlePvpSnapshot(snap) {
  if (!state.pvp) return;
  const oppName = state.pvp.side === 'p1' ? snap.p2Name : snap.p1Name;
  if (oppName) state.pvp.opponentName = oppName;

  if (snap.status === 'waiting') {
    $('pvp-my-code').textContent = state.pvp.code;
    $('pvp-waiting-box')?.classList.remove('hidden');
    return;
  }

  $('pvp-waiting-box')?.classList.add('hidden');
  updateBattleModeBar();

  const hasNewState = Boolean(snap.state && snap.seq > state.pvp.seq);
  if (hasNewState) {
    const isFirst = state.pvp.seq === 0;
    state.pvp.seq = snap.seq;
    state.battle = snap.state;
    if (isFirst) {
      $('battle-log').innerHTML = '';
      $('winner-banner').classList.add('hidden');
      switchTab('battle');
      renderBattle(snap.state, true);
    } else {
      state.animating = true;
      setControlsLocked(true);
      try {
        await playTurnBeats(snap.state);
      } finally {
        state.animating = false;
      }
      renderBattle(snap.state, false, true);
    }
  }

  if (snap.status === 'ended') {
    stopPvpPolling();
  } else if (snap.waitingForOpponent && !snap.needsMyChoice) {
    setControlsLocked(true);
    $('action-prompt').textContent = '상대의 선택을 기다리는 중...';
  } else if (snap.needsMyChoice && state.battle && !hasNewState) {
    renderBattle(state.battle, false, true);
  }
}

async function refreshPvpRooms() {
  const listEl = $('pvp-room-list');
  if (!listEl) return;
  try {
    const res = await fetch('/api/pvp/rooms');
    const data = await res.json();
    const rooms = Array.isArray(data.rooms) ? data.rooms : [];
    if (!rooms.length) {
      listEl.innerHTML = '<div class="empty-box">현재 대기 중인 방이 없습니다. 새 대전 방을 만들어 보세요!</div>';
      return;
    }
    listEl.innerHTML = '';
    for (const r of rooms) {
      const isMine = Boolean(state.pvp && state.pvp.code === r.code);
      const card = document.createElement('div');
      card.className = 'pick-card';
      card.innerHTML = `
        ${r.p1Avatar ? `<img class="pick-avatar" src="${r.p1Avatar}" onerror="this.style.visibility='hidden'" alt="" />` : ''}
        <div class="pick-body">
          <div class="pick-name">${r.p1Name} <span class="nat-badge">${r.code}</span></div>
          <div class="pick-sub">포켓몬 ${r.teamCount}마리 · ${isMine ? '내가 만든 방 (대기 중)' : '대기 중'}</div>
        </div>
        ${isMine
          ? '<button class="mc-btn xs" disabled>내 방</button>'
          : `<button class="mc-btn xs primary" data-join="${r.code}">참가</button>`}`;
      const joinBtn = card.querySelector('[data-join]');
      if (joinBtn) joinBtn.addEventListener('click', () => joinPvpRoom(r.code));
      listEl.appendChild(card);
    }
  } catch {}
}

async function createPvpRoom() {
  const team = state.team.filter(m => m && m.species);
  if (!team.length) { alert('샘플 메이커에서 최소 1마리의 포켓몬을 먼저 구성해 주세요.'); return; }
  const res = await fetch('/api/pvp/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      playerTeam: team,
      playerName: myPvpDisplayName(),
      playerAvatar: state.activeProfile?.avatarUrl || ''
    })
  });
  const data = await res.json();
  if (!res.ok) { alert(data.error || '방 생성 실패'); return; }
  state.pvp = { code: data.code, side: 'p1', token: data.token, seq: 0, opponentName: '' };
  $('pvp-my-code').textContent = data.code;
  $('pvp-waiting-box')?.classList.remove('hidden');
  startPvpPolling();
  refreshPvpRooms();
  showSaveToast(`대전 방 [${data.code}] 생성 완료!`);
  playSfx('click');
}

async function joinPvpRoom(codeRaw) {
  const code = String(codeRaw || '').trim().toUpperCase();
  if (!code) { alert('방 코드를 입력해 주세요.'); return; }
  if (state.pvp && state.pvp.code === code) {
    alert('본인이 만든 방에는 참가할 수 없습니다.');
    return;
  }
  const team = state.team.filter(m => m && m.species);
  if (!team.length) { alert('샘플 메이커에서 최소 1마리의 포켓몬을 먼저 구성해 주세요.'); return; }
  const res = await fetch('/api/pvp/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      hostToken: state.pvp?.token || '',
      playerTeam: team,
      playerName: myPvpDisplayName(),
      playerAvatar: state.activeProfile?.avatarUrl || ''
    })
  });
  const data = await res.json();
  if (!res.ok) { alert(data.error || '방 참가 실패'); return; }
  state.pvp = { code: data.code, side: 'p2', token: data.token, seq: 0, opponentName: data.p1Name || '' };
  await handlePvpSnapshot(data);
  startPvpPolling();
  playSfx('click');
}

async function leavePvpRoom() {
  if (!state.pvp) return;
  const cur = state.pvp;
  stopPvpPolling();
  try {
    await fetch('/api/pvp/forfeit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: cur.code, token: cur.token })
    });
  } catch {}
  state.pvp = null;
  updateBattleModeBar();
  $('pvp-waiting-box')?.classList.add('hidden');
  refreshPvpRooms();
  switchTab('pvp');
}

function bindPvpEvents() {
  $('btn-pvp-create')?.addEventListener('click', createPvpRoom);
  $('btn-pvp-join')?.addEventListener('click', () => joinPvpRoom($('pvp-join-code')?.value));
  $('btn-pvp-refresh')?.addEventListener('click', refreshPvpRooms);
  $('btn-pvp-cancel')?.addEventListener('click', leavePvpRoom);
  $('btn-pvp-forfeit')?.addEventListener('click', leavePvpRoom);
  $('btn-pvp-copy')?.addEventListener('click', () => {
    const code = $('pvp-my-code')?.textContent || '';
    if (code) navigator.clipboard?.writeText(code).catch(() => {});
    showSaveToast(`방 코드 [${code}] 복사됨!`);
  });
  document.querySelectorAll('.tab-btn[data-tab="pvp"]').forEach(btn => {
    btn.addEventListener('click', refreshPvpRooms);
  });
  if (!pvpLobbyTimer) {
    pvpLobbyTimer = setInterval(() => {
      if ($('tab-pvp')?.classList.contains('active')) refreshPvpRooms();
    }, 3000);
  }
}

/* ==================== SERVER-LINKED BATTLE TOWER UI ==================== */
const btState = {
  source: 'all',
  sort: 'level',
  shinyOnly: false,
  selectedBox: 0,
  search: '',
  levelMode: 'LEVEL_50',
  allowLegendaries: false,
  teamMode: 'NORMAL',
  party: [],
  boxes: [],
  serverStats: null,
  webProgress: { currentFloor: 1, streak: 0, bestWebFloor: 0, webBpEarned: 0, selectedRefs: [] },
  rewards: [],
  meta: null,
  selected: [],
};

function btIsLegendary(speciesName) {
  const id = String(speciesName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const list = btState.meta?.legendaryIds || [];
  return list.includes(id);
}

function btPreviewBp(floor, hasLeg) {
  if (hasLeg) return Number(btState.meta?.legendaryBPPerFloor ?? 1);
  const tiers = btState.meta?.bpTiers || [];
  for (const t of tiers) {
    if (floor >= Number(t.minFloor || 0) && floor <= Number(t.maxFloor || 999999)) {
      return Number(t.bpPerWin || 1);
    }
  }
  return 1;
}

function updateBtStartLabel() {
  const el = $('bt-start-label');
  const warn = $('bt-rule-warn');
  const forfeit = $('btn-bt-forfeit');
  const floor = Number(btState.webProgress?.currentFloor || 1);
  if (forfeit) forfeit.classList.toggle('hidden', floor <= 1);

  // Sync settings button active states
  $('bt-lvl-50')?.classList.toggle('active', btState.levelMode === 'LEVEL_50');
  $('bt-lvl-100')?.classList.toggle('active', btState.levelMode === 'LEVEL_100');
  $('bt-leg-off')?.classList.toggle('active', !btState.allowLegendaries);
  $('bt-leg-on')?.classList.toggle('active', btState.allowLegendaries);
  $('bt-mode-normal')?.classList.toggle('active', btState.teamMode === 'NORMAL');
  $('bt-mode-random')?.classList.toggle('active', btState.teamMode === 'RANDOM');

  // Check duplicate species / duplicate items / legendary rule in Normal mode
  const warnings = [];
  if (btState.teamMode === 'NORMAL') {
    const spSeen = new Set();
    const itSeen = new Set();
    const dupSp = [];
    const dupIt = [];
    let foundLeg = false;
    for (const m of btState.selected) {
      const spId = String(m.species || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (spSeen.has(spId)) dupSp.push(m.speciesKo || m.species);
      spSeen.add(spId);
      if (m.item) {
        const itId = String(m.item || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (itSeen.has(itId)) dupIt.push(m.itemKo || m.item);
        itSeen.add(itId);
      }
      if (btIsLegendary(m.species)) foundLeg = true;
    }
    if (dupSp.length) warnings.push(`중복 종 금지: ${dupSp.join(', ')}`);
    if (dupIt.length) warnings.push(`중복 도구 금지: ${dupIt.join(', ')}`);
    if (foundLeg && !btState.allowLegendaries) warnings.push('제한(전설) 포켓몬 포함됨 → 전설: 켜짐(BP: 1/승리)으로 변경하거나 제외하세요.');
  }
  if (warn) {
    warn.textContent = warnings.join(' · ');
    warn.classList.toggle('hidden', warnings.length === 0);
  }

  if (!el) return;
  const lvlText = btState.levelMode === 'LEVEL_50' ? 'Lv50' : 'Lv100';
  const modeText = btState.teamMode === 'RANDOM' ? '랜덤' : '일반';
  const hasLeg = btState.allowLegendaries || (btState.teamMode === 'NORMAL' && btState.selected.some(m => btIsLegendary(m.species)));
  const bp = btPreviewBp(floor, hasLeg);
  el.textContent = `배틀 타워 ${floor}층 도전! [${lvlText} · ${modeText} · ${hasLeg ? '전설 켜짐' : '전설 꺼짐'} · 승리 시 +${bp} BP]`;
}

function btItemIconUrl(itemName) {
  if (!itemName) return '';
  const slug = String(itemName).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!slug) return '';
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${slug}.png`;
}

function btMoveKo(moveName) {
  if (!moveName) return '';
  const id = String(moveName).toLowerCase().replace(/[^a-z0-9]/g, '');
  const list = state.dex?.moves || [];
  const found = list.find(x => x.id === id);
  return found ? (found.nameKo || found.name) : moveName;
}

function showBtDetail(m) {
  const bar = $('bt-detail-bar');
  if (!bar) return;
  if (!m) {
    bar.innerHTML = '포켓몬 카드에 마우스를 올리면 기술·성격·도구·개체 정보가 표시됩니다.';
    return;
  }
  const mvStr = (m.moves || []).filter(Boolean).map(btMoveKo).join(' / ') || '기술 없음';
  const iv = m.ivs || {};
  const ev = m.evs || {};
  const ivSum = ['hp','atk','def','spa','spd','spe'].reduce((a,k)=>a+Number(iv[k]??31),0);
  const evSum = ['hp','atk','def','spa','spd','spe'].reduce((a,k)=>a+Number(ev[k]||0),0);
  bar.innerHTML = `
    <strong>${m.shiny ? '★ ' : ''}${m.speciesKo || m.species}</strong>
    <span class="bt-detail-chip">Lv.${m.level}</span>
    <span class="bt-detail-chip">성격: ${m.nature}</span>
    <span class="bt-detail-chip">테라: ${m.teraType}</span>
    <span class="bt-detail-chip">특성: ${m.abilityKo || m.ability}</span>
    <span class="bt-detail-chip">도구: ${m.itemKo || m.item || '없음'}</span>
    <span class="bt-detail-chip">IV합 ${ivSum} · EV합 ${evSum}</span>
    <span style="color:#d6d0ea;">기술: ${mvStr}</span>
  `;
}

function btRefKey(r) {
  return r.source === 'party' ? `party:${r.slot}` : `pc:${r.box}:${r.slot}`;
}

function btSpriteUrl(speciesName, shiny = false) {
  const slug = String(speciesName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!slug) return '/assets/bt/poke_ball.png';
  return shiny
    ? `https://play.pokemonshowdown.com/sprites/gen5-shiny/${slug}.png`
    : `https://play.pokemonshowdown.com/sprites/gen5/${slug}.png`;
}

async function loadBtMeta() {
  try {
    const res = await fetch('/api/battle-tower/meta');
    if (!res.ok) return;
    btState.meta = await res.json();
    const cfg = btState.meta.config || {};
    const chips = $('bt-rule-chips');
    if (chips) {
      chips.innerHTML = [
        `<span class="bt-chip ${cfg.allowNpcMega ? 'on' : ''}">메가진화 ${cfg.allowNpcMega ? '허용' : '금지'}</span>`,
        `<span class="bt-chip ${cfg.allowNpcTera ? 'on' : ''}">테라스탈 ${cfg.allowNpcTera ? '허용' : '금지'}</span>`,
        `<span class="bt-chip ${cfg.allowNpcDynamax ? 'on' : ''}">다이맥스 ${cfg.allowNpcDynamax ? '허용' : '금지'}</span>`,
        `<span class="bt-chip">전설 제한: ${cfg.maxLegendaries === 0 ? '무제한' : cfg.maxLegendaries + '마리'}</span>`,
      ].join('');
    }
    const lb = $('bt-leaderboard');
    if (lb) {
      const rows = btState.meta.leaderboard || [];
      lb.innerHTML = rows.length
        ? rows.map((r, i) => `<div class="bt-row"><span><strong>#${i + 1}</strong> ${r.playerName}</span><span class="gold">${r.highestFloor}층 · ${r.bpBalance} BP</span></div>`).join('')
        : '<div class="empty-box">아직 랭킹 데이터가 없습니다.</div>';
    }
    const shop = $('bt-shop-list');
    if (shop) {
      const items = btState.meta.shopItems || [];
      shop.innerHTML = items.length
        ? items.map(it => `<div class="bt-row"><span>${it.display_name || it.id}</span><span class="gold">${it.bp_cost} BP</span></div>`).join('')
        : '<div class="empty-box">상점 정보 없음</div>';
    }
  } catch {}
}

async function loadBtProfileData() {
  const notice = $('bt-login-notice');
  const user = state.activeProfile;
  if (!user || !user.uuid) {
    if (notice) notice.classList.remove('hidden');
    btState.party = [];
    btState.boxes = [];
    btState.rewards = [];
    renderBtSelected();
    renderBtStorage();
    return;
  }
  if (notice) notice.classList.add('hidden');
  try {
    const res = await fetch(`/api/profile/${user.uuid}/pc-party`, { headers: profileHeaders() });
    if (!res.ok) return;
    const data = await res.json();
    btState.party = data.party || [];
    btState.boxes = data.boxes || [];
    btState.serverStats = data.serverStats || null;
    btState.webProgress = data.webProgress || btState.webProgress;
    btState.rewards = data.rewards || [];

    // Stats bar
    const ss = btState.serverStats || {};
    const wp = btState.webProgress || {};
    if ($('bt-stat-bp')) $('bt-stat-bp').textContent = ss.bpBalance != null ? `${ss.bpBalance}` : '0';
    if ($('bt-stat-floor')) $('bt-stat-floor').textContent = `${wp.currentFloor || 1}층`;
    if ($('bt-stat-streak')) $('bt-stat-streak').textContent = `${wp.streak || 0}`;
    if ($('bt-stat-high')) $('bt-stat-high').textContent = ss.highestFloor != null ? `${ss.highestFloor}층` : '-';
    updateBtStartLabel();

    // Box dropdown
    const sel = $('bt-box-select');
    if (sel) {
      sel.innerHTML = btState.boxes.map(b => `<option value="${b.index}">${b.name} (${b.mons.length})</option>`).join('');
      if (btState.boxes.length && !btState.boxes.some(b => b.index === btState.selectedBox)) {
        btState.selectedBox = btState.boxes[0].index;
      }
      sel.value = String(btState.selectedBox);
    }

    // Always refresh currently selected mons from latest synced party/PC data
    if (btState.selected.length) {
      btState.selected = btState.selected.map(s => findBtMonByRef(s)).filter(Boolean);
    }
    if (!btState.selected.length) {
      const refs = Array.isArray(wp.selectedRefs) && wp.selectedRefs.length ? wp.selectedRefs : null;
      if (refs) {
        refs.forEach(r => {
          const found = findBtMonByRef(r);
          if (found) btState.selected.push(found);
        });
      }
      if (!btState.selected.length && btState.party.length) {
        btState.selected = btState.party.slice(0, 6);
      }
    }

    // Rewards list
    const rwEl = $('bt-rewards-list');
    if (rwEl) {
      rwEl.innerHTML = btState.rewards.length
        ? btState.rewards.map(r => `<div class="bt-row"><span>${r.floor}층 (+${r.amount} BP)</span><span class="${r.acked ? 'bt-badge-ok' : 'bt-badge-wait'}">${r.acked ? '지급완료' : '대기중'}</span></div>`).join('')
        : '<div class="empty-box">아직 웹 BP 보상 내역이 없습니다.</div>';
    }

    renderBtSelected();
    renderBtStorage();
  } catch {}
}

function findBtMonByRef(ref) {
  if (!ref) return null;
  if (ref.source === 'party') return btState.party.find(m => m.slot === Number(ref.slot)) || null;
  if (ref.source === 'pc') {
    const b = btState.boxes.find(x => x.index === Number(ref.box));
    return b ? (b.mons.find(m => m.slot === Number(ref.slot)) || null) : null;
  }
  return null;
}

function renderBtSelected() {
  const wrap = $('bt-selected-slots');
  if ($('bt-selected-count')) $('bt-selected-count').textContent = String(btState.selected.length);
  updateBtStartLabel();
  if (!wrap) return;
  const html = [];
  for (let i = 0; i < 6; i++) {
    const m = btState.selected[i];
    if (m) {
      const isLead = i === 0;
      html.push(`<div class="bt-slot-card filled ${isLead ? 'lead' : ''}" data-slot="${i}">
        ${isLead ? '<span class="bt-slot-badge">선봉</span>' : ''}
        <button type="button" class="bt-slot-x" data-rm="${i}" title="파티에서 제외">×</button>
        <img class="bt-sp-img" src="${btSpriteUrl(m.species, m.shiny)}" onerror="this.src='/assets/bt/poke_ball.png'" alt="" />
        <div class="bt-mon-name">${m.shiny ? '★ ' : ''}${btIsLegendary(m.species) ? '<span style="color:#c084fc;">[전설]</span> ' : ''}${m.speciesKo || m.species}</div>
        <div class="bt-lv">Lv.${m.level}</div>
        ${!isLead ? `<div class="bt-slot-actions"><button type="button" class="bt-slot-mini" data-lead="${i}">선봉으로</button></div>` : ''}
      </div>`);
    } else {
      html.push(`<div class="bt-slot-card"><span class="muted">${i === 0 ? '선봉 빈 슬롯' : '빈 슬롯'}</span></div>`);
    }
  }
  wrap.innerHTML = html.join('');
  wrap.querySelectorAll('[data-rm]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      btState.selected.splice(Number(el.dataset.rm), 1);
      renderBtSelected();
      renderBtStorage();
    });
  });
  wrap.querySelectorAll('[data-lead]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(el.dataset.lead);
      const [picked] = btState.selected.splice(idx, 1);
      if (picked) btState.selected.unshift(picked);
      renderBtSelected();
      renderBtStorage();
    });
  });
  wrap.querySelectorAll('[data-slot]').forEach(el => {
    el.addEventListener('mouseenter', () => showBtDetail(btState.selected[Number(el.dataset.slot)]));
  });
}

function renderBtStorage() {
  const grid = $('bt-storage-grid');
  const cntEl = $('bt-result-count');
  if (!grid) return;
  const q = btState.search.trim().toLowerCase();
  let list = [];
  if (btState.source === 'all') {
    list = [...btState.party, ...btState.boxes.flatMap(b => b.mons)];
  } else if (btState.source === 'party') {
    list = btState.party.slice();
  } else {
    const box = btState.boxes.find(b => b.index === btState.selectedBox) || btState.boxes[0];
    list = q ? btState.boxes.flatMap(b => b.mons) : (box ? box.mons.slice() : []);
  }
  if (btState.shinyOnly) {
    list = list.filter(m => Boolean(m.shiny));
  }
  if (q) {
    list = list.filter(m => {
      const mvs = (m.moves || []).map(mv => `${mv} ${btMoveKo(mv)}`).join(' ');
      const hay = `${m.speciesKo || ''} ${m.species || ''} ${m.nickname || ''} ${m.abilityKo || ''} ${m.ability || ''} ${m.itemKo || ''} ${m.item || ''} ${mvs}`.toLowerCase();
      return hay.includes(q);
    });
  }
  if (btState.sort === 'level') {
    list.sort((a, b) => (b.level - a.level) || String(a.speciesKo || a.species).localeCompare(String(b.speciesKo || b.species), 'ko'));
  } else if (btState.sort === 'name') {
    list.sort((a, b) => String(a.speciesKo || a.species).localeCompare(String(b.speciesKo || b.species), 'ko'));
  }
  if (cntEl) cntEl.textContent = `표시 중: ${list.length}마리`;
  if (!list.length) {
    grid.innerHTML = '<div class="empty-box">조건에 맞는 포켓몬이 없습니다. (검색어/필터 확인 또는 서버 저장 후 [새로고침])</div>';
    return;
  }
  const selSet = new Set(btState.selected.map(btRefKey));
  grid.innerHTML = list.map((m, idx) => {
    const key = btRefKey(m);
    const isSel = selSet.has(key);
    const srcLabel = m.source === 'party' ? `파티 ${m.slot + 1}` : `Box ${m.box + 1}`;
    const itemIco = m.item ? `<img class="bt-item-ico" src="${btItemIconUrl(m.item)}" onerror="this.style.display='none'" alt="" />` : '';
    const mvPreview = (m.moves || []).filter(Boolean).map(btMoveKo).join(' · ') || '기술 없음';
    return `<div class="bt-mon-card ${isSel ? 'selected' : ''}" data-key="${key}" data-idx="${idx}">
      <img class="bt-card-sp" src="${btSpriteUrl(m.species, m.shiny)}" onerror="this.src='/assets/bt/poke_ball.png'" alt="" />
      <div class="bt-card-body">
        <div class="bt-card-top">
          <span class="bt-mon-name">${m.shiny ? '★ ' : ''}${btIsLegendary(m.species) ? '<span style="color:#c084fc;">[전설]</span> ' : ''}${m.speciesKo || m.species} <span class="bt-lv">Lv.${m.level}</span></span>
          <span class="bt-src-tag ${m.source === 'party' ? 'party' : ''}">${srcLabel}</span>
        </div>
        <div class="bt-card-sub">${m.abilityKo || m.ability} · ${itemIco}${m.itemKo || m.item || '도구 없음'}</div>
        <div class="bt-card-moves">${mvPreview}</div>
      </div>
    </div>`;
  }).join('');
  grid.querySelectorAll('.bt-mon-card').forEach(card => {
    const m = list[Number(card.dataset.idx)];
    card.addEventListener('mouseenter', () => showBtDetail(m));
    card.addEventListener('click', () => {
      if (!m) return;
      const key = btRefKey(m);
      const pos = btState.selected.findIndex(x => btRefKey(x) === key);
      if (pos >= 0) {
        btState.selected.splice(pos, 1);
      } else {
        if (btState.selected.length >= 6) {
          showSaveToast('출전 파티는 최대 6마리까지 선택할 수 있습니다!');
          return;
        }
        btState.selected.push(m);
      }
      renderBtSelected();
      renderBtStorage();
      showBtDetail(m);
    });
  });
}

async function loadBtAll() {
  await Promise.all([loadBtMeta(), loadBtProfileData()]);
}

async function startBtBattle() {
  const user = state.activeProfile;
  if (!user || !user.uuid) {
    alert('배틀 타워에 도전하려면 먼저 내 마인크래프트 프로필로 로그인해 주세요!');
    return;
  }
  const refs = btState.selected.map(m => m.source === 'party'
    ? { source: 'party', slot: m.slot }
    : { source: 'pc', box: m.box, slot: m.slot });
  if (btState.teamMode === 'NORMAL' && !refs.length) {
    alert('마크 파티/PC에서 최소 1마리를 선택해 주세요!');
    return;
  }
  try {
    const res = await fetch('/api/battle-tower/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...profileHeaders() },
      body: JSON.stringify({
        uuid: user.uuid,
        refs,
        levelMode: btState.levelMode,
        allowLegendaries: btState.allowLegendaries,
        teamMode: btState.teamMode
      })
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      alert(data.error || '배틀 타워 시작 실패');
      return;
    }
    switchTab('battle');
    $('battle-log').innerHTML = '';
    for (const l of (data.log || [])) appendLogLine(l);
    state.battle = data;
    renderBattle(data, false, true);
  } catch (e) {
    alert('배틀 타워 시작 오류: ' + e.message);
  }
}

function bindBtEvents() {
  document.querySelectorAll('.tab-btn[data-tab="bt"]').forEach(btn => {
    btn.addEventListener('click', loadBtAll);
  });
  $('btn-bt-refresh')?.addEventListener('click', loadBtAll);
  $('btn-bt-load-party')?.addEventListener('click', () => {
    btState.selected = btState.party.slice(0, 6);
    renderBtSelected();
    renderBtStorage();
  });
  $('btn-bt-clear-team')?.addEventListener('click', () => {
    btState.selected = [];
    renderBtSelected();
    renderBtStorage();
  });
  $('btn-bt-start')?.addEventListener('click', startBtBattle);
  const setSrc = (src) => {
    btState.source = src;
    $('bt-src-all')?.classList.toggle('active', src === 'all');
    $('bt-src-party')?.classList.toggle('active', src === 'party');
    $('bt-src-pc')?.classList.toggle('active', src === 'pc');
    $('bt-box-select')?.classList.toggle('hidden', src !== 'pc');
    renderBtStorage();
  };
  $('bt-src-all')?.addEventListener('click', () => setSrc('all'));
  $('bt-src-party')?.addEventListener('click', () => setSrc('party'));
  $('bt-src-pc')?.addEventListener('click', () => setSrc('pc'));
  $('bt-box-select')?.addEventListener('change', (e) => {
    btState.selectedBox = Number(e.target.value || 0);
    renderBtStorage();
  });
  $('bt-sort-select')?.addEventListener('change', (e) => {
    btState.sort = e.target.value || 'level';
    renderBtStorage();
  });
  $('bt-shiny-only')?.addEventListener('change', (e) => {
    btState.shinyOnly = Boolean(e.target.checked);
    renderBtStorage();
  });
  $('bt-pc-search')?.addEventListener('input', (e) => {
    btState.search = e.target.value || '';
    renderBtStorage();
  });
  $('bt-lvl-50')?.addEventListener('click', () => { btState.levelMode = 'LEVEL_50'; updateBtStartLabel(); });
  $('bt-lvl-100')?.addEventListener('click', () => { btState.levelMode = 'LEVEL_100'; updateBtStartLabel(); });
  $('bt-leg-off')?.addEventListener('click', () => { btState.allowLegendaries = false; updateBtStartLabel(); });
  $('bt-leg-on')?.addEventListener('click', () => { btState.allowLegendaries = true; updateBtStartLabel(); });
  $('bt-mode-normal')?.addEventListener('click', () => { btState.teamMode = 'NORMAL'; updateBtStartLabel(); });
  $('bt-mode-random')?.addEventListener('click', () => { btState.teamMode = 'RANDOM'; updateBtStartLabel(); });
  $('btn-bt-forfeit')?.addEventListener('click', async () => {
    const user = state.activeProfile;
    if (!user || !user.uuid) return;
    if (!confirm('현재 배틀 타워 도전을 포기하고 1층으로 리셋할까요?')) return;
    await fetch('/api/battle-tower/forfeit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...profileHeaders() },
      body: JSON.stringify({ uuid: user.uuid })
    });
    showSaveToast('배틀 타워 도전을 포기했습니다. (1층 리셋)');
    loadBtAll();
  });
  document.querySelectorAll('[data-bt-side]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.btSide;
      document.querySelectorAll('[data-bt-side]').forEach(b => b.classList.toggle('active', b === btn));
      ['rank', 'rewards', 'shop'].forEach(k => {
        $('bt-side-' + k)?.classList.toggle('hidden', k !== target);
      });
    });
  });
  $('btn-mobile-log')?.addEventListener('click', () => {
    $('battle-log-panel')?.classList.toggle('mobile-open');
  });
  $('btn-mobile-log-close')?.addEventListener('click', () => {
    $('battle-log-panel')?.classList.remove('mobile-open');
  });
}

drawPixelArena();
setInterval(() => {
  arenaCloudOffset += 1;
drawPixelArena();
}, 650);

bindBtEvents();
init();
