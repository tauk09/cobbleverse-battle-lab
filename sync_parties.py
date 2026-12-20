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


def parse_party_file(dat_path):
    nbt = read_nbt(gzip.open(dat_path, "rb").read())
    party = []
    for i in range(6):
        slot = nbt.get(f"Slot{i}")
        if not slot:
            party.append(None)
            continue
        sp = strip_ns(slot.get("Species", ""))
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
        party.append(
            {
                "speciesId": sp,
                "abilityId": ab,
                "itemId": it,
                "teraId": tera,
                "natureId": nat,
                "level": max(1, min(100, lv)),
                "evs": evs,
                "ivs": ivs,
                "moveIds": moves[:4],
            }
        )
    return party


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
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            print(f"[SYNC] {len(changed_map)}명 파티 실시간 전송 완료 (HTTP {resp.status})")
            return True
    except Exception as e:
        print(f"[SYNC FAIL] {e}")
        return False


def main():
    store = os.path.join(SERVER_DIR, "world", "pokemon", "playerpartystore")
    wl_path = os.path.join(SERVER_DIR, "whitelist.json")
    seen_mtime = {}
    print(f"실시간 파티 동기화 시작: {store} -> {RENDER_URL} ({INTERVAL_SEC}초 주기)")
    while True:
        try:
            wl = json.load(open(wl_path, encoding="utf-8"))
            changed = {}
            for u in wl:
                uuid = u["uuid"].lower()
                dat = os.path.join(store, uuid[:2], f"{uuid}.dat")
                if not os.path.exists(dat):
                    continue
                mt = os.path.getmtime(dat)
                if seen_mtime.get(uuid) == mt:
                    continue
                changed[uuid] = parse_party_file(dat)
                seen_mtime[uuid] = mt
            if changed:
                if not push_parties(changed):
                    # retry on next loop
                    for k in changed:
                        seen_mtime.pop(k, None)
        except Exception as e:
            print(f"[LOOP ERR] {e}")
        time.sleep(INTERVAL_SEC)


if __name__ == "__main__":
    main()
