"""Rebuild the adventure portrait catalog (2.16.0).

- drops the portraits the owner marked "discard" on the review board (the whole old "genre" batch
  and 17 portraits), moving their files to dev/retired-art/ instead of deleting them
- re-exports the kept portraits at a larger size (the refined copy on the N drive when there is one)
- adds hand-picked, general-rated NAIA portraits from the N drive with their own scenery and idle loop

Run from the project root:  python dev/import-ndrive-cards.py [--only-new] [--no-motion]
The moving cards of dev/import-loop-cards.py (the ones with "loop") pass through untouched.
Large stills only:           python dev/import-ndrive-cards.py --hd [--force]
  Writes site/assets/custom-cards-hd/<id>.webp (same picture, same crop, 720 px wide) for the cards already in
  card-assets.js whose source is in the NAIA or the OLD folder, and marks them there with "hd". Nothing else changes.
  The refined copies (REFINED_COPY) are never read for this: those cards keep their small still only.
"""

import json
import re
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
OUT = SITE / "assets" / "custom-cards"
RETIRED = ROOT / "dev" / "retired-art" / "custom-cards"
STUDIO = Path(r"N:\AI\ComfyUI_windows_portable\ComfyUI\output\ImageStudio")
NAIA = STUDIO / "NAIA"
ANIM = STUDIO / "NAIA 애니메이션"
LAYERS = ANIM / "local_live2d_layers"
REFINED = STUDIO / "번호판_다듬기"
OLD = Path(r"D:\00_NAIA_생성\cute_variety_261227")
STATIC = (384, 528)
HD_OUT = SITE / "assets" / "custom-cards-hd"
LARGE = (720, 990)  # the crop of STATIC (8:11) for the big views; the sources are 832 x 1216
MOTION = (144, 198)  # battle faces are small: about 150 KB a loop
BACKDROP = {
    "fire": (154, 78, 49), "water": (38, 99, 120), "ice": (63, 99, 158),
    "lightning": (88, 67, 162), "wind": (46, 117, 114), "shadow": (111, 63, 139),
    "light": (123, 97, 67), "nature": (57, 104, 79),
}

# Portraits whose plain source the owner discarded on the review board (2026-12-30).
DROP_PORTRAITS = set("0001 0014 0017 0020 0026 0032 0033 0036 0039 0043 0046 0082 0083 0382 0394 0446 0458".split())
# Kept so far but awkward once seen large: a squat, and two sideways crops.
DROP_PORTRAITS |= {"0049", "0150", "0260"}
# Kept portraits with a refined copy on the N drive: NAIA sequence -> review number.
REFINED_COPY = {"0004": 1287, "0007": 1290, "0011": 1294, "0023": 1306, "0029": 1312, "0051": 1333, "0406": 2002}

# theme -> (title, tags). The 4th tag sets the role and the 5th the element in card-analysis.js.
THEMES = {
    "검투사": ("모래 검투사", ["검투사", "투기장", "gladiator", "blade", "fire"]),
    "격투가": ("질풍 권사", ["격투가", "무투", "fighter", "duel", "wind"]),
    "결계_수호대": ("결계 수호자", ["결계 수호대", "수호", "guardian", "shield", "light"]),
    "공주": ("은월 왕녀", ["공주", "왕실", "royal", "heal", "light"]),
    "기갑_파일럿": ("기갑 기수", ["기갑 파일럿", "기갑", "pilot", "rifle", "lightning"]),
    "기사단_선봉": ("선봉 기사", ["기사단 선봉", "갑주", "knight", "armor", "fire"]),
    "꿈의_연금술사": ("꿈의 연금사", ["꿈의 연금술사", "연금", "alchemist", "magic", "water"]),
    "댄스_아이돌": ("검무 무희", ["댄스 아이돌", "검무", "dancer", "blade", "wind"]),
    "록_밴드_보컬": ("뇌명 악사", ["록 밴드 보컬", "악단", "rocker", "duel", "lightning"]),
    "마녀": ("별문 마녀", ["마녀", "마법", "witch", "magic", "shadow"]),
    "무도회": ("월하 무도사", ["무도회", "무도회", "court", "support", "wind"]),
    "뮤직비디오_주연": ("은막 주연", ["뮤직비디오 주연", "무대", "actress", "star", "shadow"]),
    "버추얼_아이돌": ("전자 요정", ["버추얼 아이돌", "홀로그램", "idol", "magic", "light"]),
    "별자리_점성술사": ("별자리 술사", ["별자리 점성술사", "점성", "astrologer", "magic", "shadow"]),
    "사막_유물_탐험가": ("사막 탐험가", ["사막 유물 탐험가", "탐험", "explorer", "marksman", "fire"]),
    "숲의_엘프": ("숲의 엘프", ["숲의 엘프", "치유", "elf", "heal", "wind"]),
    "어쿠스틱_버스킹": ("거리 악사", ["어쿠스틱 버스킹", "가희", "bard", "support", "wind"]),
    "얼음_정령": ("얼음 정령", ["얼음 정령", "정령", "spirit", "magic", "ice"]),
    "용의_계약자": ("용의 계약자", ["용의 계약자", "용기사", "dragoon", "blade", "fire"]),
    "일상모에갭": ("숲마을 교역자", ["일상모에갭", "마을", "village", "support", "nature"]),
    "전투_마법사": ("전투 마도사", ["전투 마법사", "마법", "mage", "magic", "water"]),
    "정찰_궁수": ("정찰 궁수", ["정찰 궁수", "궁수", "archer", "bow", "wind"]),
    "콘서트_아이돌": ("무대 가희", ["콘서트 아이돌", "가희", "idol", "support", "light"]),
    "크리스마스": ("겨울 축제사", ["크리스마스", "축제", "festival", "support", "ice"]),
    "팬미팅_아이돌": ("꽃의 전령", ["팬미팅 아이돌", "꽃", "idol", "support", "wind"]),
    "학생회장": ("별빛 서약관", ["학생회장", "명령", "scholar", "support", "light"]),
    "할로윈": ("호박 축제사", ["할로윈", "밤축제", "festival", "support", "shadow"]),
    "함장": ("청해 제독", ["함장", "항해", "captain", "strike", "water"]),
}

# theme, then "sequence:name" for each pick. Names come from myth, like the knights'.
PICKS = [
    ("기사단_선봉", "0092:펜테실레아 0126:안드로마케 0415:라비니아 0449:스카하크 0473:메이브 0598:시프"),
    ("검투사", "0224:히폴리테 0267:안티오페 0372:멜라니페 0552:오트레라"),
    ("격투가", "0173:니케 0292:팔라스 0313:에리스 0479:두르가 0517:마하"),
    ("결계_수호대", "0093:테미스 0189:디케 0304:에이레네 0430:흘린 0524:베스타"),
    ("용의_계약자", "0005:티아마트 0123:이슈타르 0252:이난나 0291:닌릴 0297:쿠시나다 0441:오토히메 0447:멜뤼진 0455:에키드나"),
    ("기갑_파일럿", "0040:미네르바 0043:네메시스 0184:알키오네 0223:켈라이노 0279:타이게테 0400:스테로페"),
    ("정찰_궁수", "0017:디아나 0036:칼리스토 0107:클리오나 0374:아이네"),
    ("사막_유물_탐험가", "0014:하토르 0086:바스테트 0339:네프티스 0376:세르케트 0521:테프누트"),
    ("전투_마법사", "0091:에오스 0179:솔 0193:락슈미 0262:파르바티 0270:강가 0495:시타"),
    ("마녀", "0181:모르가나 0293:니무에 0371:비비안 0579:모라나 0596:클로토"),
    ("별자리_점성술사", "0124:우르드 0296:스쿨드 0352:베르단디 0459:라케시스"),
    ("꿈의_연금술사", "0032:판도라 0074:케리드웬 0138:이시스 0238:세샤트 0302:닌순"),
    ("얼음_정령", "0021:베스나 0171:난나 0305:에이르 0389:게피온 0532:그나 0547:프리그"),
    ("숲의_엘프", "0121:에포나 0161:다누 0204:리안논 0240:에타인 0418:니아브"),
    ("공주", "0011:헬레네 0364:에우로페"),
    ("무도회", "0196:디오네 0209:오로라 0350:이졸데 0444:엘레인 0527:다나에 0564:레다"),
    ("함장", "0033:암피트리테 0035:레우코테아 0451:아리아드네 0592:에우리디케"),
    ("학생회장", "0045:메티스 0200:티케 0496:레아 0497:라다"),
    ("일상모에갭", "0102:포모나 0336:케레스 0360:헤베 0379:마이아 0397:유노"),
    ("크리스마스", "0248:이둔 0312:시긴 0324:레토 0341:니오베 0569:메로페"),
    ("할로윈", "0009:모코시 0094:안티고네 0137:카밀라 0242:세멜레 0365:디도 0513:이스메네 0529:크레우사 0578:알크메네"),
    ("콘서트_아이돌", "0049:카구야 0251:코노하나 0294:로렐라이 0370:나우시카 0559:페넬로페 0562:카산드라"),
    ("팬미팅_아이돌", "0003:클리메네 0056:에게리아 0201:유투르나 0219:포르투나 0469:브리지트"),
    ("댄스_아이돌", "0100:탈리아 0103:우샤스 0280:카리스 0485:아이글레"),
    ("버추얼_아이돌", "0133:실프 0163:운디네 0461:티타니아 0506:마브"),
    ("뮤직비디오_주연", "0197:에라토 0309:포이베 0533:데어드레 0554:귀네비어"),
    ("록_밴드_보컬", "0198:칼리오페 0225:멜포메네 0287:에코 0325:모리안 0478:릴리트"),
    ("어쿠스틱_버스킹", "0083:클리오 0119:폴림니아 0191:에우테르페 0269:시링크스 0286:사가 0300:벤텐"),
    ("게임판타지", "0012:빅토리아 0034:우즈메 0249:스루드 0323:메데이아 0401:에리우 0597:아스테리아"),
]
# One-off titles and tags where the picture calls for them.
SPECIAL = {
    "0012": ("강철 기수", ["게임판타지", "기갑", "pilot", "rifle", "lightning"]),
    "0034": ("붉은 신관", ["게임판타지", "신관", "miko", "heal", "fire"]),
    "0249": ("천익 근위", ["게임판타지", "근위", "valkyrie", "shield", "light"]),
    "0323": ("비약 연금사", ["게임판타지", "연금", "alchemist", "magic", "wind"]),
    "0401": ("황동 총사", ["게임판타지", "총사", "gunner", "rifle", "fire"]),
    "0597": ("성운 마도사", ["게임판타지", "마법", "mage", "magic", "shadow"]),
    "0094": ("밤축제 마녀", ["할로윈", "밤축제", "witch", "magic", "shadow"]),
    "0513": ("밤축제 마녀", ["할로윈", "밤축제", "witch", "magic", "shadow"]),
    "0529": ("밤축제 마녀", ["할로윈", "밤축제", "witch", "magic", "shadow"]),
    "0578": ("밤축제 마녀", ["할로윈", "밤축제", "witch", "magic", "shadow"]),
}
ELEMENT = {  # the 5th tag, where the picture is clearly another element than its theme
    "0093": "ice", "0524": "ice", "0092": "light", "0415": "light",
    "0005": "shadow", "0297": "shadow", "0441": "shadow", "0455": "ice",
    "0091": "shadow", "0179": "wind", "0193": "fire", "0074": "fire", "0138": "light",
}
# Clips that do not match their still (a white frame, a rescaled background): the card stays still.
STILL_ONLY = {"0107", "0034"}
KNIGHTS = set("브륀힐드 키르케 스카디 탈라사 다프네 플로라 프시케 네이트 누트 루나 아레투사 피라 헤스티아 이리스 아르고 라파엘 "
              "테티스 제피라 엘렉트라 헤르메스 에니오 나이아드 아탈란 우라니아 갈라테아 아테나 셀레네 벨로나 닉스 헤카테 "
              "아스트라이아 프레이야 칼립소 페르세포네".split())


def frame(image, size, center=(.5, .28)):
    oriented = ImageOps.exif_transpose(image)
    mode = "RGBA" if "A" in oriented.getbands() else "RGB"
    return ImageOps.fit(oriented.convert(mode), size, Image.Resampling.LANCZOS, centering=center)


def stage(size, tags):
    width, height = size
    color = next((BACKDROP[tag] for tag in tags if tag in BACKDROP), (77, 75, 113))
    y, x = np.ogrid[:height, :width]
    radial = np.exp(-4 * ((x / width - .48)**2 + (y / height - .41)**2))
    return Image.fromarray(np.rint((.29 + .71 * radial)[..., None] * color).astype(np.uint8)).convert("RGBA")


def studio_backdrop(image, tags):
    """Give a flat white studio portrait a dark stage in its element's colour."""
    rgba = image.convert("RGBA")
    pixels = np.asarray(rgba)
    if np.mean(pixels[..., 3] < 224) < .12:
        white = np.min(pixels[..., :3], axis=2) >= 246
        border = np.zeros_like(white)
        border[0] = border[-1] = True
        border[:, 0] = border[:, -1] = True
        if np.mean(white[border]) < .70 or np.mean(white) < .21:
            return image.convert("RGB")
        background = ndimage.binary_propagation(border & white, mask=white)
        if np.mean(background) < .20:
            return image.convert("RGB")
        feather = ndimage.gaussian_filter((~background).astype(np.float32), .55)
        rgba.putalpha(Image.fromarray(np.rint(255 * feather).astype(np.uint8)))
    return Image.alpha_composite(stage(image.size, tags), rgba).convert("RGB")


def sheet(image):
    """The white sheet around a studio portrait: white reached from the picture's edge."""
    low = np.min(np.asarray(image.convert("RGB")), axis=2)
    white = low >= 242
    seeds = ndimage.binary_erosion(white, iterations=2, border_value=1)  # a gap in a line must not let the fill inside
    border = np.zeros_like(white)
    border[0] = border[-1] = True
    border[:, 0] = border[:, -1] = True
    core = ndimage.binary_propagation(border & seeds, mask=seeds)
    background = ndimage.binary_dilation(core, iterations=3) & white
    return background | (ndimage.binary_dilation(background, iterations=2) & (low >= 205))  # and its pale rim


def cutout(image, background):
    rgba = image.convert("RGBA")
    alpha = ndimage.gaussian_filter((~background).astype(np.float32), .9)
    rgba.putalpha(Image.fromarray(np.rint(255 * alpha).astype(np.uint8)))
    return rgba


def trim(image):
    """Drop a white frame some generated backgrounds carry."""
    low = np.min(np.asarray(image.convert("RGB")), axis=2) >= 238
    rows, cols = low.mean(axis=1) > .9, low.mean(axis=0) > .9
    top = int(np.argmin(rows)); bottom = len(rows) - int(np.argmin(rows[::-1]))
    left = int(np.argmin(cols)); right = len(cols) - int(np.argmin(cols[::-1]))
    if (top or left or bottom < len(rows) or right < len(cols)) and bottom - top > len(rows) // 2 and right - left > len(cols) // 2:
        return image.crop((left, top, right, bottom)).resize(image.size, Image.Resampling.LANCZOS)
    return image


def blank(image):
    """True when a generated background is (mostly) the empty white sheet."""
    pixels = np.asarray(image.convert("RGB").resize((104, 152)))
    return float(np.mean(np.min(pixels, axis=2) >= 238)) > .30


def one(folder, pattern, skip="_nobg"):
    found = sorted(p for p in folder.glob(pattern) if skip not in p.name)
    return found[0] if found else None


def write_motion(clip, target):
    with Image.open(clip) as image:
        if not getattr(image, "is_animated", False):
            return False
        frames = []
        for index in range(0, image.n_frames, 2):
            image.seek(index)
            frames.append(frame(image.convert("RGB"), MOTION))
    frames[0].save(target, format="WEBP", save_all=True, append_images=frames[1:],
                   duration=84, loop=0, quality=48, method=4)
    return True


def compose(sequence, tags):
    """The full-size picture of a NAIA card: (scene, kind, source file)."""
    source = one(NAIA, f"{sequence}_G_*.png")
    layer = next(iter(sorted(LAYERS.glob(f"{sequence}_G_*"))), None)
    scene = kind = None
    if layer and (layer / "01_bg.png").is_file() and (layer / "02_char_open.png").is_file():
        with Image.open(layer / "01_bg.png") as back, Image.open(layer / "02_char_open.png") as figure:
            kind = "scene"
            figure = figure.convert("RGBA")
            if source is not None:
                with Image.open(source) as original:
                    if original.size == figure.size:
                        background = sheet(original)
                        left = float(np.mean(background & (np.asarray(figure)[..., 3] >= 224)))
                        if left > .025:  # the layer tool left sheet behind the figure: cut it here
                            figure, kind = cutout(original, background), f"recut{round(left * 100)}"
            floor = stage(figure.size, tags) if blank(back) else trim(back).convert("RGBA")
            if blank(back):
                kind = "stage"
            scene = Image.alpha_composite(floor, figure).convert("RGB")
    if scene is None and source is not None:
        with Image.open(source) as original:
            scene = studio_backdrop(original, tags)
        kind = "studio"
    return scene, kind, source


def new_cards(motion=True):
    cards, sources, names = [], {}, set()
    for theme, picks in PICKS:
        for pick in picks.split():
            sequence, name = pick.split(":")
            assert name not in names and name not in KNIGHTS, name
            names.add(name)
            title, tags = SPECIAL.get(sequence, THEMES.get(theme, (None, None)))
            tags = list(tags)
            if sequence in ELEMENT:
                tags[4] = ELEMENT[sequence]
            identifier = f"asset_naia_{sequence}"
            scene, kind, source = compose(sequence, tags)
            if scene is None:
                print("missing", sequence)
                continue
            art = OUT / f"{identifier}.webp"
            frame(scene, STATIC).save(art, format="WEBP", quality=84, method=6)
            card = {"id": identifier, "name": f"{title} {name}", "art": art.relative_to(SITE).as_posix(), "tags": tags}
            clip = one(ANIM, f"*_{sequence}_G_*.webp") if kind == "scene" and sequence not in STILL_ONLY else None  # only a clean cut has a clean clip
            if clip is not None and motion:
                idle = OUT / f"{identifier}-idle.webp"
                if write_motion(clip, idle):
                    card["motion"] = idle.relative_to(SITE).as_posix()
            elif clip is not None and (OUT / f"{identifier}-idle.webp").is_file():
                card["motion"] = (OUT / f"{identifier}-idle.webp").relative_to(SITE).as_posix()
            cards.append(card)
            sources[identifier] = {"kind": kind, "source": source.name if source else None, "clip": clip.name if clip else None}
            print(identifier, kind, card["name"], "motion" if "motion" in card else "")
    return cards, sources


def kept_cards(current, refresh=True):
    cards = []
    for card in current:
        match = re.fullmatch(r"asset_portrait_(\d+)", card["id"])
        if not match or match[1] in DROP_PORTRAITS:
            continue
        sequence = match[1]
        if refresh:
            number = REFINED_COPY.get(sequence)
            source = one(REFINED / str(number), "*.png") if number else None
            source = source or one(OLD, f"{sequence}_G_*.png")
            if source is None:
                print("kept as it was (no source):", card["id"])
            else:
                with Image.open(source) as original:
                    studio_backdrop(frame(original, STATIC), card["tags"]).save(
                        SITE / card["art"], format="WEBP", quality=84, method=6)
        cards.append(card)
    return cards


def large_still(card):
    """The card's picture at LARGE, or at the source's own size when that is smaller: (still, kind)."""
    def size(image):
        scale = min(1, image.width / LARGE[0], image.height / LARGE[1])  # never larger than the source
        return tuple(round(side * scale) for side in LARGE)

    group, sequence = re.fullmatch(r"asset_(naia|portrait)_(\d+)", card["id"]).groups()
    if group == "naia":
        scene, kind, _ = compose(sequence, card["tags"])
        return (frame(scene, size(scene)), kind) if scene is not None else (None, "no source")
    if sequence in REFINED_COPY:
        return None, "refined copy, not read"
    source = one(OLD, f"{sequence}_G_*.png")
    if source is None:
        return None, "no source"
    with Image.open(source) as original:  # the same steps as kept_cards
        return studio_backdrop(frame(original, size(original)), card["tags"]), "portrait"


def hd_cards(cards, force=False):
    """Large stills for the detail stage, the zoom, the skill cut-in and the result screen."""
    HD_OUT.mkdir(parents=True, exist_ok=True)
    made = 0
    for card in cards:
        if "loop" in card:  # a moving card: its stills come from import-loop-cards.py
            continue
        target = HD_OUT / f"{card['id']}.webp"
        if target.is_file() and not force:
            continue
        still, kind = large_still(card)
        if still is None:
            print(f"no large still ({kind}):", card["id"])
            continue
        still.info.clear()  # no metadata
        with Image.open(SITE / card["art"]) as small:  # the same picture and crop as the still it replaces?
            a = np.asarray(small.convert("RGB"), dtype=float)
            b = np.asarray(still.resize(small.size, Image.Resampling.LANCZOS), dtype=float)
        gap = float(np.mean(np.abs(a - b)))
        if gap > 6:
            print(f"no large still (differs from the small one by {gap:.1f}):", card["id"])
            target.unlink(missing_ok=True)
            continue
        still.save(target, format="WEBP", quality=82, method=6)
        made += 1
        print(card["id"], kind, still.size, f"gap {gap:.2f}", f"{target.stat().st_size // 1024} KB")
    return made


def write_manifest(manifest, cards):
    """Every card whose large still exists carries its path; without it the game shows the small still."""
    for card in cards:
        card.pop("hd", None)
        large = HD_OUT / f"{card['id']}.webp"
        if large.is_file():
            card["hd"] = large.relative_to(SITE).as_posix()
    manifest.write_text("// User-owned NAIA portraits and their idle loops.\nwindow.TheiaCardAssets = "
                        + json.dumps(cards, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8", newline="\n")


def main():
    only_new = "--only-new" in sys.argv
    manifest = SITE / "card-assets.js"
    text = manifest.read_text(encoding="utf-8")
    current = json.loads(text[text.index("["):text.rindex("]") + 1])
    if "--hd" in sys.argv:
        made = hd_cards(current, force="--force" in sys.argv)
        write_manifest(manifest, current)
        files = list(HD_OUT.glob("*.webp"))
        print(f"large stills {len(files)} (written {made}) for {len(current)} cards, {sum(f.stat().st_size for f in files) / 1e6:.1f} MB")
        return
    OUT.mkdir(parents=True, exist_ok=True)
    fresh, sources = new_cards(motion="--no-motion" not in sys.argv)
    kept = kept_cards([c for c in current if not c["id"].startswith("asset_naia_")], refresh=not only_new)
    moving = [c for c in current if "loop" in c]  # made by import-loop-cards.py: kept as they are, at the end
    cards = fresh + kept + moving
    assert len({c["id"] for c in cards}) == len(cards) and len({c["name"] for c in cards}) == len(cards)
    write_manifest(manifest, cards)
    (ROOT / "dev" / "ndrive-cards.json").write_text(json.dumps(sources, ensure_ascii=False, indent=1), encoding="utf-8")
    used = {Path(c[k]).name for c in cards for k in ("art", "motion") if k in c}
    RETIRED.mkdir(parents=True, exist_ok=True)
    moved = 0
    for path in sorted(OUT.glob("*.webp")):
        if path.name not in used:
            shutil.move(str(path), str(RETIRED / path.name))
            moved += 1
    print(f"cards {len(cards)} (new {len(fresh)}, kept {len(kept)}, moving {len(moving)}), retired files {moved}")


if __name__ == "__main__":
    main()
