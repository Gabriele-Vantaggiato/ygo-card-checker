"""Read-only public-source crosswalk. No raw texts/prompts/scripts are exported.
Sources: pinned MDPro4 Sacred Book and YGORD public data plus prior local
MDPro4/YGORD/All-in-One snapshot. Arena numeric rows are a separate ID-only
check, not independent name verification. Run with source directory argument.
"""

import json, pathlib, sqlite3, sys, re, unicodedata, hashlib
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = pathlib.Path(sys.argv[1])
OUT = (
    pathlib.Path(sys.argv[2])
    if len(sys.argv) > 2
    else ROOT / "src/assets/data/card-knowledge/native-metadata.json"
)
DATA = ROOT / "src/assets/data"


def read(p):
    return json.loads(p.read_text(encoding="utf-8"))


def normalized(s):
    return re.sub(
        "[^a-z0-9]",
        "",
        "".join(
            c
            for c in unicodedata.normalize(
                "NFKD", str(s).replace("Ω", "Omega").replace("β", "Beta")
            ).lower()
            if not unicodedata.combining(c)
        ),
    )


def match(cid, a, b):
    a, b = normalized(a), normalized(b)
    return a == b or (
        cid in (35537860, 61032879)
        and re.sub("synchronized|synchro", "synch", a)
        == re.sub("synchronized|synchro", "synch", b)
    )


def mask(s):
    return sum(
        1 << i for i, v in enumerate((s or [])[:16]) if isinstance(v, str) and v.strip()
    )


def codes(v):
    v = v & ((1 << 64) - 1)
    return sorted(
        [(v >> (16 * i)) & 65535 for i in range(4) if ((v >> (16 * i)) & 65535)]
    )


def numeric(
    alias,
    t,
    race,
    attr,
    level,
    atk,
    defense,
    setcodes,
    left=None,
    right=None,
    link=None,
):
    return [
        alias,
        t,
        int(race),
        attr,
        level,
        atk,
        None if t & 0x4000000 else defense,
        left if t & 0x1000000 else None,
        right if t & 0x1000000 else None,
        link if t & 0x4000000 else None,
        sorted(setcodes),
    ]


def mdrow(r):
    l = r["level"] & 0xFFFFFFFF
    t = r["type"]
    return numeric(
        r["alias"],
        t,
        r["race"],
        r["attribute"],
        l & 255,
        r["atk"],
        r["def"],
        codes(r["setcode"]),
        l >> 24 & 255,
        l >> 16 & 255,
        r["def"],
    )


def rdrow(r):
    t = r["type"]
    return numeric(
        r.get("alias", 0),
        t,
        r["race"],
        r["attribute"],
        r["level"],
        r["attack"],
        r["defense"],
        r.get("setcodes", []),
        r.get("lscale"),
        r.get("rscale"),
        r.get("link_marker"),
    )


def compact(r):
    # Confirmed against Thronior tools/export_mod_maker_data.py edopro_cards().
    l = r[6] & 0xFFFFFFFF
    t = r[3]
    return numeric(
        r[10],
        t,
        r[4],
        r[5],
        l & 255,
        r[7],
        r[8],
        r[9],
        l >> 24 & 255,
        l >> 16 & 255,
        r[8],
    )


def diff(a, b):
    return (
        sum(1 << i for i, (x, y) in enumerate(zip(a, b)) if x != y) if a and b else None
    )


def localrow(r):
    return [r[0], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], sorted(r[11])]


cat = read(DATA / "deck-builder/catalog.json")
native = read(DATA / "card-knowledge/native-metadata.json")
format_index = read(DATA / "card-knowledge/format-legality.json")
legality = format_index["playable"]
roster = read(DATA / "card-knowledge/roster.json")["roster"]
ban = read(DATA / "banlists/hat-2014-04.json")


def is_competitive_hat(card):
    k = str(card["id"])
    d = roster.get(k, {}).get("tcgDate")
    name = re.sub("[^a-z0-9]", "", card["name"].lower())
    return (
        "hat" in legality.get(k, [])
        and format_index["maxCopies"].get(k, {}).get("hat", 0) > 0
        and ban["cards"].get(k, ban["nameIndex"].get(name)) != "Forbidden"
        and (not d or "2002-03-08" <= d <= "2014-07-13")
        and not re.search("Pendulum|Link|Skill Card|Token", card["type"], re.I)
    )


graph = read(DATA / "effect-scripts/hat-effect-graph.json")["cards"]
public = {
    q: {"sha256": hashlib.sha256((SRC / q).read_bytes()).hexdigest()}
    for q in [
        "mdpro-public.cdb",
        "ygord-base.json",
        "ygord-era.json",
        "ygord-edopro.json",
    ]
}
md = sqlite3.connect(
    "file:" + str((SRC / "mdpro-public.cdb").resolve()) + "?mode=ro", uri=True
)
md.row_factory = sqlite3.Row
db = {
    r["id"]: r
    for r in md.execute(
        "SELECT datas.*,texts.name,"
        + ",".join("texts.str" + str(i) for i in range(1, 17))
        + " FROM datas JOIN texts ON datas.id=texts.id"
    )
}
base = {
    r["id"]: r for fn in ["ygord-base.json", "ygord-era.json"] for r in read(SRC / fn)
}
editor = {r[0]: r for r in read(SRC / "ygord-edopro.json")}
arena_path = SRC / "arena-engine-data.json"
arena = read(arena_path) if arena_path.exists() else {}
# Common Lua categories and operation calls describe evidence of a possible
# action, not the owning player, trigger validity, legal target or resolution.
# Editor categories and prompt strings remain separate from this evidence.
CATEGORIES = {
    "CATEGORY_DRAW": "draw",
    "CATEGORY_SEARCH": "search",
    "CATEGORY_TOHAND": "to-hand",
    "CATEGORY_TODECK": "to-deck",
    "CATEGORY_TOGRAVE": "to-grave",
    "CATEGORY_REMOVE": "banish",
    "CATEGORY_SPECIAL_SUMMON": "special-summon",
    "CATEGORY_NORMAL_SUMMON": "normal-summon",
    "CATEGORY_DESTROY": "destroy",
    "CATEGORY_DISABLE": "negate",
    "CATEGORY_NEGATE": "negate",
    "CATEGORY_ATKCHANGE": "atk-def",
    "CATEGORY_DEFCHANGE": "atk-def",
    "CATEGORY_CONTROL": "control",
    "CATEGORY_POSITION": "position",
    "CATEGORY_DAMAGE": "damage",
    "CATEGORY_RECOVER": "recover-lp",
    "CATEGORY_HANDES": "hand-disruption",
    "CATEGORY_DECKDES": "deck-disruption",
    "CATEGORY_TOKEN": "token",
    "CATEGORY_EQUIP": "equip",
    "CATEGORY_RELEASE": "tribute",
    "CATEGORY_DISCARD": "discard",
    "CATEGORY_GRAVE_ACTION": "grave-action",
    "CATEGORY_GRAVE_SPSUMMON": "grave-special-summon",
    "CATEGORY_FUSION_SUMMON": "fusion",
    "CATEGORY_SYNCHRO_SUMMON": "synchro",
    "CATEGORY_XYZ_SUMMON": "xyz",
    "CATEGORY_RITUAL_SUMMON": "ritual",
    "CATEGORY_LINK_SUMMON": "link",
    "CATEGORY_PENDULUM_SUMMON": "pendulum",
    "CATEGORY_DICE": "random",
    "CATEGORY_COIN": "random",
    "CATEGORY_COUNTER": "counter",
}
CALLS = {
    "Draw": "draw",
    "SendtoHand": "to-hand",
    "SendtoDeck": "to-deck",
    "SendtoGrave": "to-grave",
    "Remove": "banish",
    "SpecialSummon": "special-summon",
    "SpecialSummonStep": "special-summon",
    "Summon": "normal-summon",
    "Destroy": "destroy",
    "NegateActivation": "negate",
    "NegateEffect": "negate",
    "ChangePosition": "position",
    "GetControl": "control",
    "SwapControl": "control",
    "Damage": "damage",
    "Recover": "recover-lp",
    "CreateToken": "token",
    "Equip": "equip",
    "Release": "tribute",
    "DiscardHand": "discard",
    "DiscardDeck": "deck-disruption",
    "Overlay": "attach-material",
    "RemoveOverlayCard": "detach-material",
    "FusionSummon": "fusion",
    "SynchroSummon": "synchro",
    "XyzSummon": "xyz",
    "RitualSummon": "ritual",
    "LinkSummon": "link",
    "TossCoin": "random",
    "TossDice": "random",
    "AddCounter": "counter",
    "RemoveCounter": "counter",
    "ChainAttack": "extra-attack",
}
TAG_NAMES = sorted(
    set(CATEGORIES.values())
    | set(CALLS.values())
    | {
        "quick-effect",
        "ignition",
        "trigger",
        "continuous",
        "once-limit",
        "grave-trigger",
        "banished-trigger",
        "summoned-trigger",
        "hand-activation",
        "grave-activation",
        "banished-activation",
        "field-activation",
        "discard-cost",
        "discard-effect",
        "detach-cost",
        "revive-limit",
        "target-card",
        "attack-modifier",
        "draw-phase",
        "standby-phase",
        "end-phase",
        "battle-phase",
    }
)
TAG_IDS = {t: i for i, t in enumerate(TAG_NAMES)}


def tags_for(cid, loc):
    t = set()
    for idx in loc[5] or [] if loc else []:
        raw = native["dictionary"][idx]
        if raw.startswith("SetCategory:"):
            v = CATEGORIES.get(raw.split(":", 1)[1])
            if v:
                t.add(v)
        mapping = {
            "SetType:EFFECT_TYPE_QUICK_O": "quick-effect",
            "SetType:EFFECT_TYPE_QUICK_F": "quick-effect",
            "SetType:EFFECT_TYPE_IGNITION": "ignition",
            "SetType:EFFECT_TYPE_TRIGGER_O": "trigger",
            "SetType:EFFECT_TYPE_TRIGGER_F": "trigger",
            "SetType:EFFECT_TYPE_CONTINUOUS": "continuous",
            "RestrictionEvidence:SetCountLimit": "once-limit",
            "RestrictionEvidence:EnableReviveLimit": "revive-limit",
            "SetCode:EVENT_TO_GRAVE": "grave-trigger",
            "SetCode:EVENT_REMOVE": "banished-trigger",
            "SetCode:EVENT_SUMMON_SUCCESS": "summoned-trigger",
            "SetCode:EVENT_SPSUMMON_SUCCESS": "summoned-trigger",
            "SetRange:LOCATION_HAND": "hand-activation",
            "SetRange:LOCATION_GRAVE": "grave-activation",
            "SetRange:LOCATION_REMOVED": "banished-activation",
            "SetRange:LOCATION_MZONE": "field-activation",
            "SetRange:LOCATION_SZONE": "field-activation",
            "SetProperty:EFFECT_FLAG_CARD_TARGET": "target-card",
            "SetCode:EFFECT_UPDATE_ATTACK": "attack-modifier",
            "SetCode:EFFECT_SET_ATTACK": "attack-modifier",
            "SetCode:EFFECT_SET_ATTACK_FINAL": "attack-modifier",
        }
        if raw in mapping:
            t.add(mapping[raw])
    for e in graph.get(str(cid), {}).get("effects", []):
        for key in e.get("categories", []):
            if key in CATEGORIES:
                t.add(CATEGORIES[key])
        # Operation and cost are distinguished, so a cost is never advertised as a payoff.
        for call in (e.get("operation") or {}).get("calls", []):
            # Some scripts use DiscardHand internally without REASON_DISCARD
            # (Bujin Yamato); do not infer a discard trigger from that API name.
            if (
                call == "DiscardHand"
                and (e.get("operation") or {}).get("discard") != "effect"
            ):
                continue
            if call in CALLS:
                t.add(CALLS[call])
        cost = e.get("cost") or {}
        if "RemoveOverlayCard" in cost.get("calls", []):
            t.add("detach-cost")
        if cost.get("discard") == "cost":
            t.add("discard-cost")
        op = e.get("operation") or {}
        if op.get("discard") and "REASON_EFFECT" in op.get("reasons", []):
            t.add("discard-effect")
        for phase, tag in [
            ("PHASE_DRAW", "draw-phase"),
            ("PHASE_STANDBY", "standby-phase"),
            ("PHASE_END", "end-phase"),
            ("PHASE_BATTLE", "battle-phase"),
        ]:
            if phase in e.get("event", []):
                t.add(tag)
    return sorted(TAG_IDS[x] for x in t)


fields = [
    "alias",
    "type",
    "race",
    "attribute",
    "level/rank",
    "ATK",
    "DEF",
    "left-scale",
    "right-scale",
    "link-markers",
    "setcodes",
]
counts = Counter()
hatcounts = Counter()
tagcounts = Counter()
hattags = Counter()
rows = {}
conflicts = Counter()
hatconflicts = Counter()


def prompt_tags(strings):
    # Labels describe UI actions, not the full game effect. Keep them separate.
    patterns = {
        "draw": r"\bdraw\b",
        "to-hand": r"add.*(?:to|into).*hand|return.*hand",
        "special-summon": r"special summon",
        "normal-summon": r"normal summon",
        "destroy": r"\bdestroy\b",
        "banish": r"\bbanish\b|remove from play",
        "negate": r"\bnegate\b",
        "to-grave": r"send.*(?:graveyard|\bgy\b)",
        "to-deck": r"(?:return|shuffle).*deck",
        "discard": r"\bdiscard\b",
        "tribute": r"\btribute\b",
        "attach-material": r"attach.*material",
        "detach-material": r"detach.*material",
        "control": r"take control",
        "extra-attack": r"another attack|attack again",
        "recover-lp": r"gain.*(?:lp|life points)",
        "damage": r"inflict.*damage",
    }
    return sorted(
        {
            TAG_IDS[t]
            for text in (strings or [])[:16]
            if isinstance(text, str)
            for t, pat in patterns.items()
            if re.search(pat, text, re.I)
        }
    )


for card in cat:
    cid = card["id"]
    key = str(cid)
    is_hat = is_competitive_hat(card)
    loc = native["entries"].get(key)
    a = db.get(cid)
    b = base.get(cid)
    c = editor.get(cid)
    ma = mdrow(a) if a and match(cid, a["name"], card["name"]) else None
    rb = (
        rdrow(b["data"])
        if b and b.get("data") and match(cid, b["name"], card["name"])
        else None
    )
    rc = compact(c) if c and match(cid, c[1], card["name"]) else None
    # Public RD base is actual game; compact is EDOPro Maker import library, not installed mod.
    r = rb or rc
    ar = arena.get(key)
    an = rdrow(ar) if ar else None
    source = (
        (1 if ma else 0)
        | (2 if rb else 0)
        | (4 if rc else 0)
        | (8 if an else 0)
        | ((loc[0] if loc else 0) << 4)
    )
    mdcat = (a["category"] & 0xFFFFFFFF) if ma else None
    rdcat = (c[12] & 0xFFFFFFFF) if rc else None
    mdslots = mask([a["str" + str(i)] for i in range(1, 17)]) if ma else None
    rdslots = mask(b.get("strings", [])) if rb else mask(c[13]) if rc else None
    comp = diff(ma, r)
    localdiff = diff(ma, localrow(loc[2])) if loc and loc[2] and loc[1] == 1 else None
    # Local MD vs current arena numeric check lacks independent name identity for arena.
    arena_diff = diff(ma or (localrow(loc[2]) if loc and loc[2] else None), an)
    tags = tags_for(cid, loc)
    md_prompts = prompt_tags([a["str" + str(i)] for i in range(1, 17)]) if ma else []
    rd_prompts = (
        prompt_tags(b.get("strings", [])) if rb else prompt_tags(c[13]) if rc else []
    )
    rows[key] = [
        source,
        comp,
        localdiff,
        arena_diff,
        mdcat,
        rdcat,
        mdslots,
        rdslots,
        tags,
        md_prompts,
        rd_prompts,
    ]
    local_bits = loc[0] if loc else 0
    md_named = bool(ma or local_bits & 1)
    rd_named = bool(r or local_bits & 6)

    k = {
        "cards": 1,
        "mdNamedAny": md_named,
        "rdNamedAny": rd_named,
        "bothNamedAny": md_named and rd_named,
        "scriptOrPromptTags": bool(tags or md_prompts or rd_prompts),
        "publicMd": bool(ma),
        "publicRogueBase": bool(rb),
        "publicRogueImport": bool(rc),
        "publicRogueNamed": bool(r),
        "publicBothNamed": bool(ma and r),
        "arenaId": bool(an),
        "anyNamed": bool(ma or r or (loc and loc[0])),
        "noNamed": not bool(ma or r or (loc and loc[0])),
        "publicMdCategory": mdcat is not None,
        "publicMdLabels": bool(mdslots),
        "publicRogueLabels": bool(rdslots),
        "categoryComparable": mdcat is not None and rdcat is not None,
        "categoryDisagreement": mdcat is not None
        and rdcat is not None
        and mdcat != rdcat,
        "publicNumericConflict": bool(comp),
        "publicMdVsLocalConflict": bool(localdiff),
        "arenaNumericConflict": bool(arena_diff),
        "scriptGameplayTags": bool(tags),
    }
    for x, v in k.items():
        counts[x] += int(v)
        if is_hat:
            hatcounts[x] += int(v)
    for i in tags:
        tagcounts[TAG_NAMES[i]] += 1
        if is_hat:
            hattags[TAG_NAMES[i]] += 1
    for i, f in enumerate(fields):
        if comp is not None and comp & (1 << i):
            conflicts[f] += 1
            if is_hat:
                hatconflicts[f] += 1
md.close()
summary = {
    "all": dict(counts),
    "hat": dict(hatcounts),
    "publicFieldConflicts": dict(conflicts),
    "hatFieldConflicts": dict(hatconflicts),
    "gameplayTags": dict(tagcounts),
    "hatGameplayTags": dict(hattags),
}
native["publicComparison"] = {
    "version": 1,
    "sourceRevisions": {
        "mdpro": "ElderLich/MDPro4_Sacred_Book@32f013ef0317a715cf7298bb06a117cbbec868b3",
        "ygord": "Thronior/ygo-rogue-duelist@cf95353a9343d907803b8cf9b323aec8bd912e04",
    },
    "files": public,
    "fields": fields,
    "tagDictionary": TAG_NAMES,
    "coverage": summary,
    "cards": rows,
}
OUT.write_text(
    json.dumps(native, separators=(",", ":"), ensure_ascii=False), encoding="utf8"
)
print(json.dumps(summary, indent=2))
