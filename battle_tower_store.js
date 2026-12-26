const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const BT_CFG_DIR = path.join(DATA_DIR, 'bt');
const PCS_PATH = path.join(DATA_DIR, 'server_pcs.json');
const BT_STATS_PATH = path.join(DATA_DIR, 'bt_stats.json');
const BT_PROGRESS_PATH = path.join(DATA_DIR, 'bt_progress.json');
const BT_REWARDS_PATH = path.join(DATA_DIR, 'bt_rewards_queue.json');

function readJson(p, fallback) {
  try {
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {}
  return fallback;
}

function writeJson(p, obj) {
  try {
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(obj, null, 2), 'utf8');
  } catch {}
}

let pcsCache = null;
let statsCache = null;
let progressCache = null;
let rewardsCache = null;

function loadPcs() {
  if (!pcsCache) pcsCache = readJson(PCS_PATH, {});
  return pcsCache;
}
function mergePcs(incoming) {
  const cur = { ...loadPcs(), ...incoming };
  pcsCache = cur;
  writeJson(PCS_PATH, cur);
  return Object.keys(cur).length;
}

function loadBtStats() {
  if (!statsCache) statsCache = readJson(BT_STATS_PATH, {});
  return statsCache;
}
function mergeBtStats(incoming) {
  const cur = { ...loadBtStats(), ...incoming };
  statsCache = cur;
  writeJson(BT_STATS_PATH, cur);
  return Object.keys(cur).length;
}

function loadBtProgress() {
  if (!progressCache) progressCache = readJson(BT_PROGRESS_PATH, {});
  return progressCache;
}
function getUserBtProgress(uuid) {
  const all = loadBtProgress();
  return all[uuid] || { currentFloor: 1, streak: 0, bestWebFloor: 0, bestWebStreak: 0, webWins: 0, webLosses: 0, webBpEarned: 0, selectedRefs: [] };
}
function saveUserBtProgress(uuid, prog) {
  const all = loadBtProgress();
  all[uuid] = { ...prog, updatedAt: Date.now() };
  progressCache = all;
  writeJson(BT_PROGRESS_PATH, all);
  return all[uuid];
}

function loadRewardsQueue() {
  if (!rewardsCache) rewardsCache = readJson(BT_REWARDS_PATH, []);
  return rewardsCache;
}
function queueBpReward({ uuid, playerName, amount, floor, reason }) {
  const amt = Math.max(1, Math.floor(Number(amount || 0)));
  const q = loadRewardsQueue();
  const entry = {
    id: crypto.randomUUID(),
    uuid,
    playerName: String(playerName || ''),
    amount: amt,
    floor: Number(floor || 1),
    reason: String(reason || 'web_bt_win'),
    acked: false,
    createdAt: Date.now(),
    ackedAt: null,
    result: ''
  };
  q.push(entry);
  rewardsCache = q;
  writeJson(BT_REWARDS_PATH, q);
  return entry;
}
function getPendingRewards() {
  return loadRewardsQueue().filter(r => !r.acked);
}
function getUserRewards(uuid) {
  return loadRewardsQueue().filter(r => r.uuid === uuid).slice(-20).reverse();
}
function ackReward(id, result = '') {
  const q = loadRewardsQueue();
  const item = q.find(r => r.id === id);
  if (!item) return false;
  item.acked = true;
  item.ackedAt = Date.now();
  item.result = String(result || '');
  rewardsCache = q;
  writeJson(BT_REWARDS_PATH, q);
  return true;
}

function getBtConfigs() {
  const config = readJson(path.join(BT_CFG_DIR, 'config.json'), {
    allowNpcMega: true, allowNpcTera: true, allowNpcDynamax: true, maxLegendaries: 0
  });
  const bpPerFloor = readJson(path.join(BT_CFG_DIR, 'bp_per_floor.json'), { bpTiers: [] });
  const shop = readJson(path.join(BT_CFG_DIR, 'bp_shop_items.json'), { items: [] });
  return { config, bpPerFloor, shop };
}

function getBpForFloor(floor, hasLegendary = false) {
  const { bpPerFloor } = getBtConfigs();
  if (hasLegendary) {
    return Math.max(1, Number(bpPerFloor.legendaryBPPerFloor ?? 1));
  }
  const tiers = Array.isArray(bpPerFloor.bpTiers) ? bpPerFloor.bpTiers : [];
  for (const t of tiers) {
    if (floor >= Number(t.minFloor || 0) && floor <= Number(t.maxFloor || 999999)) {
      return Math.max(1, Number(t.bpPerWin || 1));
    }
  }
  return Math.max(1, Math.min(10, Math.floor(floor / 5) + 1));
}

function getLeaderboard() {
  const stats = loadBtStats();
  const prog = loadBtProgress();
  const uuids = new Set([...Object.keys(stats), ...Object.keys(prog)]);
  const rows = [];
  for (const uuid of uuids) {
    const s = stats[uuid] || {};
    const p = prog[uuid] || {};
    const name = s.playerName || '';
    if (!name && !p.webWins) continue;
    rows.push({
      uuid,
      playerName: name || uuid.slice(0, 8),
      bpBalance: Number(s.bpBalance || 0),
      highestFloor: Number(s.highestFloor || 0),
      bestStreak: Number(s.bestStreak || 0),
      totalWins: Number(s.totalWins || 0),
      totalLosses: Number(s.totalLosses || 0),
      webBestFloor: Number(p.bestWebFloor || 0),
      webWins: Number(p.webWins || 0),
      webBpEarned: Number(p.webBpEarned || 0),
    });
  }
  rows.sort((a, b) => (b.highestFloor - a.highestFloor) || (b.bestStreak - a.bestStreak) || (b.bpBalance - a.bpBalance));
  return rows.slice(0, 30);
}

module.exports = {
  loadPcs, mergePcs,
  loadBtStats, mergeBtStats,
  getUserBtProgress, saveUserBtProgress,
  queueBpReward, getPendingRewards, getUserRewards, ackReward,
  getBtConfigs, getBpForFloor, getLeaderboard,
};
