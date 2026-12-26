#!/usr/bin/env python3
"""
Watches the local Cobblemon playerpartystore directory and pushes changed
player parties to the live COBBLEVERSE Battle Lab Render server in real time.

Usage:
  SYNC_SECRET="your-secret" python3 sync_parties.py
"""
import gzip
import json
import os
import ssl
import struct
import time
import urllib.request

SERVER_DIR = os.environ.get(
    "MC_SERVER_DIR",
    "/Users/HAHAHA00/Library/ServerEngine/servers/server_657863749",
)
RENDER_URL = os.environ.get(
    "BATTLE_LAB_URL",
    "https://cobbleverse-battle-lab.onrender.com",
).rstrip("/")
SYNC_SECRET = os.environ.get("SYNC_SECRET", "")
INTERVAL_SEC = int(os.environ.get("SYNC_INTERVAL", "10"))

STAT_MAP = {
    "hp": "hp",
    "attack": "atk",
    "defence": "def",
    "special_attack": "spa",
    "special_defence": "spd",
    "speed": "spe",
}


def read_nbt(buf):
    pos = 0

    def u8():
        nonlocal pos
        v = buf[pos]
        pos += 1
        return v

    def i16():
        nonlocal pos
        v = struct.unpack_from(">h", buf, pos)[0]
        pos += 2
        return v

    def i32():
        nonlocal pos
        v = struct.unpack_from(">i", buf, pos)[0]
        pos += 4
        return v

    def i64():
        nonlocal pos
        v = struct.unpack_from(">q", buf, pos)[0]
        pos += 8
        return v

    def f32():
        nonlocal pos
        v = struct.unpack_from(">f", buf, pos)[0]
        pos += 4
        return v

    def f64():
        nonlocal pos
        v = struct.unpack_from(">d", buf, pos)[0]
        pos += 8
        return v

    def s():
        nonlocal pos
        n = struct.unpack_from(">H", buf, pos)[0]
        pos += 2
        v = buf[pos : pos + n].decode("utf-8", "replace")
        pos += n
        return v

    def payload(t):
        nonlocal pos
        if t == 1:
            v = u8()
            return v if v < 128 else v - 256
        if t == 2:
            return i16()
        if t == 3:
            return i32()
        if t == 4:
            return i64()
        if t == 5:
            return f32()
        if t == 6:
            return f64()
        if t == 7:
            n = i32()
            pos += n
            return None
        if t == 8:
            return s()
        if t == 9:
            et = u8()
            n = i32()
            return [payload(et) for _ in range(n)]
        if t == 10:
            d = {}
            while True:
                ct = u8()
                if ct == 0:
                    break
                cn = s()
                d[cn] = payload(ct)
            return d
        if t == 11:
            n = i32()
            pos += 4 * n
            return None
        if t == 12:
            n = i32()
            pos += 8 * n
            return None
        raise ValueError(t)

    t = u8()
    s()
    return payload(t)


def strip_ns(val):
    if not val:
        return ""
    return str(val).split(":")[-1]


def parse_mon_slot(slot):
    if not slot or not isinstance(slot, dict):
        return None
    sp = strip_ns(slot.get("Species", ""))
    if not sp:
        return None
    ab = strip_ns((slot.get("Ability") or {}).get("AbilityName", ""))
    it = strip_ns((slot.get("HeldItem") or {}).get("id", ""))
    if it in ("air", ""):
        it = ""
    tera = strip_ns(slot.get("TeraType", "normal"))
    nat = strip_ns(slot.get("Nature", "serious"))
    lv = int(slot.get("Level", 100))
    evs = {v: 0 for v in STAT_MAP.values()}
    for k, val in (slot.get("EVs") or {}).items():
        sk = STAT_MAP.get(strip_ns(k))
        if sk:
            evs[sk] = max(0, min(252, int(val)))
    ivs = {v: 31 for v in STAT_MAP.values()}
    iv_obj = slot.get("IVs") or {}
    for k, val in (iv_obj.get("Base") or {}).items():
        sk = STAT_MAP.get(strip_ns(k))
        if sk:
            ivs[sk] = max(0, min(31, int(val)))
    for k in (iv_obj.get("HyperTrained") or {}).keys():
        sk = STAT_MAP.get(strip_ns(k))
        if sk:
            ivs[sk] = 31
    moves = [
        strip_ns(mv["MoveName"])
        for mv in (slot.get("MoveSet") or [])
        if isinstance(mv, dict) and mv.get("MoveName")
    ]
    while len(moves) < 4:
        moves.append("")
    shiny = bool(slot.get("Shiny", 0))
    nickname = str(slot.get("Nickname") or "")
    return {
        "speciesId": sp,
        "abilityId": ab,
        "itemId": it,
        "teraId": tera,
        "natureId": nat,
        "level": max(1, min(100, lv)),
        "evs": evs,
        "ivs": ivs,
        "moveIds": moves[:4],
        "shiny": shiny,
        "nickname": nickname[:24] if nickname else "",
    }


def parse_party_file(dat_path):
    nbt = read_nbt(gzip.open(dat_path, "rb").read())
    return [parse_mon_slot(nbt.get(f"Slot{i}")) for i in range(6)]


def parse_pc_file(dat_path):
    nbt = read_nbt(gzip.open(dat_path, "rb").read())
    boxes = []
    box_keys = [k for k in nbt.keys() if k.startswith("Box") and k[3:].isdigit()]
    box_keys.sort(key=lambda x: int(x[3:]))
    for bk in box_keys:
        bidx = int(bk[3:])
        bobj = nbt.get(bk)
        if not isinstance(bobj, dict):
            continue
        mons = []
        for sidx in range(30):
            mon = parse_mon_slot(bobj.get(f"Slot{sidx}"))
            if mon:
                mon["box"] = bidx
                mon["slot"] = sidx
                mons.append(mon)
        if mons:
            boxes.append({
                "index": bidx,
                "name": str(bobj.get("BoxName") or f"Box {bidx + 1}")[:24],
                "mons": mons,
            })
    return boxes


def parse_bt_file(dat_path):
    d = read_nbt(gzip.open(dat_path, "rb").read())
    return {
        "playerName": str(d.get("playerName") or ""),
        "bpBalance": int(d.get("bpBalance") or 0),
        "totalWins": int(d.get("totalWins") or 0),
        "totalLosses": int(d.get("totalLosses") or 0),
        "highestFloor": int(d.get("highestFloor") or 0),
        "currentStreak": int(d.get("currentStreak") or 0),
        "bestStreak": int(d.get("bestStreak") or 0),
        "highestFloorByMode": d.get("highestFloorByMode") or {},
        "bestStreakByMode": d.get("bestStreakByMode") or {},
    }


def push_parties(changed_map):
    if not SYNC_SECRET:
        print("[ERROR] SYNC_SECRET 환경변수가 비어 있습니다.")
        return False
    url = f"{RENDER_URL}/api/admin/sync-parties"
    body = json.dumps({"parties": changed_map}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "x-sync-secret": SYNC_SECRET,
        },
    )
    ssl_ctx = None
    try:
        import certifi
        ssl_ctx = ssl.create_default_context(cafile=certifi.where())
    except Exception:
        if os.path.exists("/etc/ssl/cert.pem"):
            ssl_ctx = ssl.create_default_context(cafile="/etc/ssl/cert.pem")
    try:
        with urllib.request.urlopen(req, timeout=20, context=ssl_ctx) as resp:
            print(f"[SYNC] {len(changed_map)}명 파티 실시간 전송 완료 (HTTP {resp.status})")
            return True
    except Exception as e:
        print(f"[SYNC FAIL] {e}")
        return False


BACKUP_PATH = os.environ.get(
    "PROFILES_BACKUP_PATH",
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "profiles_backup.json"),
)


def make_ssl_ctx():
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        if os.path.exists("/etc/ssl/cert.pem"):
            return ssl.create_default_context(cafile="/etc/ssl/cert.pem")
    return None


def sync_profiles_backup():
    if not SYNC_SECRET:
        return
    ctx = make_ssl_ctx()
    local = {}
    if os.path.exists(BACKUP_PATH):
        try:
            local = json.load(open(BACKUP_PATH, encoding="utf-8"))
        except Exception:
            local = {}
    try:
        req = urllib.request.Request(
            f"{RENDER_URL}/api/admin/profiles-backup",
            method="GET",
            headers={"x-sync-secret": SYNC_SECRET},
        )
        with urllib.request.urlopen(req, timeout=20, context=ctx) as resp:
            remote_data = json.loads(resp.read().decode("utf-8"))
            remote = remote_data.get("profiles") or {}
    except Exception as e:
        return

    merged = dict(local)
    to_restore = {}
    changed_local = False

    all_uuids = set(local.keys()) | set(remote.keys())
    for uuid in all_uuids:
        l_obj = local.get(uuid)
        r_obj = remote.get(uuid)
        l_ts = int((l_obj or {}).get("updatedAt") or 0)
        r_ts = int((r_obj or {}).get("updatedAt") or 0)
        l_pw = bool((l_obj or {}).get("passwordHash"))
        r_pw = bool((r_obj or {}).get("passwordHash"))
        r_removed = int((r_obj or {}).get("passwordRemovedAt") or 0)

        # CRITICAL: Never let a remote profile WITHOUT passwordHash overwrite a local profile WITH passwordHash
        # unless the user explicitly removed it (passwordRemovedAt > l_ts).
        l_samples = (l_obj or {}).get("samples") or []
        r_samples = (r_obj or {}).get("samples") or []
        l_enemies = (l_obj or {}).get("customEnemies") or []
        r_enemies = (r_obj or {}).get("customEnemies") or []
        r_allow_empty = bool((r_obj or {}).get("allowEmpty"))

        def protect_fields(target):
            changed = False
            if l_pw and not target.get("passwordHash") and not (r_removed > l_ts):
                target["passwordHash"] = l_obj["passwordHash"]
                target["passwordSalt"] = l_obj.get("passwordSalt")
                changed = True
                print(f"[PW PROTECT] {uuid[:8]} 원격 비밀번호 누락 감지 → 로컬 해시 보존 & 복원")
            if l_samples and not r_samples and not r_allow_empty:
                target["samples"] = l_samples
                changed = True
                print(f"[SAMPLE PROTECT] {uuid[:8]} 원격 샘플 비어있음 감지 → 로컬 {len(l_samples)}개 보존 & 복원")
            if l_enemies and not r_enemies and not r_allow_empty:
                target["customEnemies"] = l_enemies
                changed = True
                print(f"[ENEMY PROTECT] {uuid[:8]} 원격 커스텀 상대 비어있음 감지 → 로컬 {len(l_enemies)}개 보존 & 복원")
            return changed

        if r_obj and r_ts > l_ts:
            keep = dict(r_obj)
            protected = protect_fields(keep)
            merged[uuid] = keep
            changed_local = True
            if protected:
                to_restore[uuid] = keep
        elif l_obj and (not r_obj or l_ts > r_ts):
            to_restore[uuid] = l_obj
        elif l_obj and r_obj:
            keep = dict(r_obj)
            if protect_fields(keep):
                merged[uuid] = keep
                to_restore[uuid] = keep
                changed_local = True

    if changed_local:
        if os.path.exists(BACKUP_PATH):
            try:
                prev_path = BACKUP_PATH + ".prev"
                with open(BACKUP_PATH, "rb") as src, open(prev_path, "wb") as dst:
                    dst.write(src.read())
            except Exception:
                pass
        # Rolling hourly archive (keeps last 48 snapshots so data can always be recovered!)
        try:
            arch_dir = os.path.join(os.path.dirname(BACKUP_PATH), "profiles_backup_archive")
            os.makedirs(arch_dir, exist_ok=True)
            stamp = time.strftime("%Y%m%d_%H")
            arch_path = os.path.join(arch_dir, f"profiles_{stamp}.json")
            if not os.path.exists(arch_path) and os.path.exists(BACKUP_PATH):
                with open(BACKUP_PATH, "rb") as src, open(arch_path, "wb") as dst:
                    dst.write(src.read())
                files = sorted(os.listdir(arch_dir))
                for old in files[:-48]:
                    try:
                        os.remove(os.path.join(arch_dir, old))
                    except Exception:
                        pass
        except Exception:
            pass
        tmp = BACKUP_PATH + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(merged, f, ensure_ascii=False, indent=2)
        os.replace(tmp, BACKUP_PATH)
        print(f"[PROFILE BACKUP] 로컬 백업 갱신 ({len(merged)}명)")

    if to_restore:
        try:
            body = json.dumps({"profiles": to_restore}).encode("utf-8")
            req2 = urllib.request.Request(
                f"{RENDER_URL}/api/admin/profiles-restore",
                data=body,
                method="POST",
                headers={"Content-Type": "application/json", "x-sync-secret": SYNC_SECRET},
            )
            with urllib.request.urlopen(req2, timeout=20, context=ctx) as resp2:
                print(f"[PROFILE RESTORE] Render로 {len(to_restore)}명 비밀번호·샘플 복원 완료 (HTTP {resp2.status})")
        except Exception as e:
            print(f"[PROFILE RESTORE FAIL] {e}")


def post_json(endpoint, payload, label):
    if not SYNC_SECRET:
        return False
    url = f"{RENDER_URL}{endpoint}"
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "x-sync-secret": SYNC_SECRET,
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=25, context=make_ssl_ctx()) as resp:
            print(f"[{label}] 전송 완료 (HTTP {resp.status})")
            return True
    except Exception as e:
        print(f"[{label} FAIL] {e}")
        return False


PENDING_REWARDS_PATH = os.environ.get(
    "BT_PENDING_REWARDS_PATH",
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "bt_pending_rewards.json"),
)


def read_rcon_config():
    props_path = os.path.join(SERVER_DIR, "server.properties")
    if not os.path.exists(props_path):
        return None
    cfg = {}
    with open(props_path, "r", encoding="utf-8", errors="ignore") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            cfg[k.strip()] = v.strip()
    if cfg.get("enable-rcon", "").lower() != "true":
        return None
    pw = cfg.get("rcon.password", "")
    if not pw:
        return None
    return ("127.0.0.1", int(cfg.get("rcon.port") or 25575), pw)


def rcon_exec(host, port, password, command):
    import socket
    def send_pkt(sock, req_id, ptype, text):
        data = text.encode("utf-8") + b"\x00\x00"
        pkt = struct.pack("<iii", len(data) + 8, req_id, ptype) + data
        sock.sendall(pkt)
    def recv_pkt(sock):
        hdr = sock.recv(4)
        if len(hdr) < 4:
            return None, None, ""
        (length,) = struct.unpack("<i", hdr)
        buf = b""
        while len(buf) < length:
            chunk = sock.recv(length - len(buf))
            if not chunk:
                break
            buf += chunk
        req_id, ptype = struct.unpack("<ii", buf[:8])
        body = buf[8:-2].decode("utf-8", "replace")
        return req_id, ptype, body
    with socket.create_connection((host, port), timeout=5) as s:
        send_pkt(s, 1, 3, password)
        rid, _, _ = recv_pkt(s)
        if rid == -1:
            raise RuntimeError("RCON auth failed")
        send_pkt(s, 2, 2, command)
        _, _, out = recv_pkt(s)
        return out


def process_pending_rewards():
    if not SYNC_SECRET:
        return
    try:
        req = urllib.request.Request(
            f"{RENDER_URL}/api/admin/bt-pending-rewards",
            method="GET",
            headers={"x-sync-secret": SYNC_SECRET},
        )
        with urllib.request.urlopen(req, timeout=20, context=make_ssl_ctx()) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            rewards = data.get("rewards") or []
    except Exception:
        return

    if not rewards:
        return

    # Save locally as backup ledger
    try:
        with open(PENDING_REWARDS_PATH, "w", encoding="utf-8") as f:
            json.dump(rewards, f, ensure_ascii=False, indent=2)
    except Exception:
        pass

    rcon = read_rcon_config()
    if not rcon:
        return  # Keep safely queued until RCON is enabled

    host, port, pw = rcon
    # Check online players first because Battle Tower's /bp command requires a non-null Entity source
    # (execute as <player> run bp <amount> <player> only executes when <player> is online).
    online_raw = ""
    try:
        online_raw = rcon_exec(host, port, pw, "list") or ""
    except Exception as e:
        print(f"[BT REWARD LIST FAIL] {e}")
        return
    online_low = online_raw.lower()

    for rw in rewards:
        rid = rw.get("id")
        pname = str(rw.get("playerName") or "").strip()
        amt = int(rw.get("amount") or 0)
        if not rid or not pname or amt <= 0:
            continue
        if not all(c.isalnum() or c == "_" for c in pname):
            continue
        if pname.lower() not in online_low:
            # Keep safely queued until player logs in!
            continue
        try:
            cmd = f"execute as {pname} run bp {amt} {pname}"
            out = rcon_exec(host, port, pw, cmd)
            clean_out = (out or "").strip()
            print(f"[BT REWARD] {cmd} -> {clean_out or 'OK'}")
            low = clean_out.lower()
            is_err = any(w in low for w in ("expected", "unknown", "error", "invalid", "failed", "syntax", "incorrect", "only"))
            if is_err:
                print(f"[BT REWARD SKIP ACK] 명령 오류 응답으로 재시도 대기: {clean_out}")
            else:
                post_json("/api/admin/bt-ack-reward", {"id": rid, "result": (clean_out or "OK")[:200]}, "BT ACK")
        except Exception as e:
            print(f"[BT REWARD FAIL] {rid}: {e}")


def check_remote_needs_full_resync(last_boot_id):
    if not SYNC_SECRET:
        return last_boot_id, False
    try:
        req = urllib.request.Request(
            f"{RENDER_URL}/api/admin/sync-status",
            method="GET",
            headers={"x-sync-secret": SYNC_SECRET},
        )
        with urllib.request.urlopen(req, timeout=15, context=make_ssl_ctx()) as resp:
            st = json.loads(resp.read().decode("utf-8"))
            boot_id = st.get("bootId") or ""
            empty = (st.get("partiesCount", 0) == 0) or (st.get("pcsCount", 0) == 0) or (st.get("btStatsCount", 0) == 0)
            if (boot_id and boot_id != last_boot_id) or empty:
                return boot_id, True
            return boot_id, False
    except Exception:
        # Fallback if /api/admin/sync-status isn't deployed yet: check leaderboard count
        try:
            with urllib.request.urlopen(f"{RENDER_URL}/api/battle-tower/meta", timeout=15, context=make_ssl_ctx()) as resp:
                meta = json.loads(resp.read().decode("utf-8"))
                if not (meta.get("leaderboard") or []):
                    return last_boot_id, True
        except Exception:
            pass
    return last_boot_id, False


def main():
    store = os.path.join(SERVER_DIR, "world", "pokemon", "playerpartystore")
    pc_store = os.path.join(SERVER_DIR, "world", "pokemon", "pcstore")
    bt_store = os.path.join(SERVER_DIR, "world", "data", "battle_tower")
    wl_path = os.path.join(SERVER_DIR, "whitelist.json")
    seen_mtime = {}
    seen_pc_mtime = {}
    seen_bt_mtime = {}
    last_boot_id = ""
    print(f"실시간 파티·PC·배틀타워·프로필 동기화 시작: {SERVER_DIR} -> {RENDER_URL} ({INTERVAL_SEC}초 주기)")
    while True:
        try:
            new_boot_id, needs_full = check_remote_needs_full_resync(last_boot_id)
            if needs_full:
                if last_boot_id:
                    print("[AUTO-RESYNC] Render 재배포/초기화 감지 → 전체 파티·PC·배틀타워 즉시 재전송!")
                seen_mtime.clear()
                seen_pc_mtime.clear()
                seen_bt_mtime.clear()
            last_boot_id = new_boot_id
            wl = json.load(open(wl_path, encoding="utf-8"))
            changed = {}
            changed_pc = {}
            changed_bt = {}
            for u in wl:
                uuid = u["uuid"].lower()
                dat = os.path.join(store, uuid[:2], f"{uuid}.dat")
                if os.path.exists(dat):
                    mt = os.path.getmtime(dat)
                    if seen_mtime.get(uuid) != mt:
                        changed[uuid] = parse_party_file(dat)
                        seen_mtime[uuid] = mt
                pcdat = os.path.join(pc_store, uuid[:2], f"{uuid}.dat")
                if os.path.exists(pcdat):
                    pmt = os.path.getmtime(pcdat)
                    if seen_pc_mtime.get(uuid) != pmt:
                        changed_pc[uuid] = parse_pc_file(pcdat)
                        seen_pc_mtime[uuid] = pmt
                btdat = os.path.join(bt_store, f"{uuid}.dat")
                if os.path.exists(btdat):
                    bmt = os.path.getmtime(btdat)
                    if seen_bt_mtime.get(uuid) != bmt:
                        changed_bt[uuid] = parse_bt_file(btdat)
                        seen_bt_mtime[uuid] = bmt
            if changed:
                if not push_parties(changed):
                    for k in changed:
                        seen_mtime.pop(k, None)
            if changed_pc:
                if not post_json("/api/admin/sync-pc", {"pcs": changed_pc}, "PC SYNC"):
                    for k in changed_pc:
                        seen_pc_mtime.pop(k, None)
            if changed_bt:
                if not post_json("/api/admin/sync-battle-tower", {"stats": changed_bt}, "BT SYNC"):
                    for k in changed_bt:
                        seen_bt_mtime.pop(k, None)
            sync_profiles_backup()
            process_pending_rewards()
        except Exception as e:
            print(f"[LOOP ERR] {e}")
        time.sleep(INTERVAL_SEC)


if __name__ == "__main__":
    main()
