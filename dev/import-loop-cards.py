"""Add the moving adventure cards (2.20.0): cards whose large views play a short loop of the picture.

Each pick has a still (PNG) and a loop (MP4) of the same picture in the owner's picture folder:
  <folder>/<date>/<number>_*.png  and  <folder>/애니메이션/<number>_*.mp4

Written for every pick, all from the same 8:11 window of the picture:
  site/assets/custom-cards/<id>.webp        the 384 px still (the crop rule of import-ndrive-cards.py)
  site/assets/custom-cards/<id>-idle.webp   the 144 px loop for the small battle faces
  site/assets/custom-cards-hd/<id>.webp     the large still: poster of the loop, and what reduced motion shows
  site/assets/custom-cards-loop/<id>.mp4    the loop for the big views: H.264, 480 px wide, no sound, about 300 KB
A landscape picture loses half of itself in that window, so it also gets the whole picture for the full-screen view:
  site/assets/custom-cards-hd/<id>-wide.webp  and  site/assets/custom-cards-loop/<id>-wide.mp4
The cards go to the end of site/card-assets.js (a card already there under the same id is replaced), so the
numbers of the older cards stay as they are.

Run from the project root:  python dev/import-loop-cards.py <folder> [--no-video]
Needs ffmpeg on PATH. Rarity, role and numbers come from card-analysis.js like every other card.
"""

import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
OUT = SITE / "assets" / "custom-cards"
HD_OUT = SITE / "assets" / "custom-cards-hd"
LOOP_OUT = SITE / "assets" / "custom-cards-loop"
STATIC = (384, 528)
LARGE = (720, 990)
MOTION = (144, 198)
LOOP = (480, 660)
WIDE = (990, 720)  # the whole landscape picture fits in this, and its loop in WIDE_LOOP
WIDE_LOOP = (720, 524)
LOOP_KB = 300  # aimed size of one loop

# date folder, number, name, tags (the 4th sets the role and the 5th the element in card-analysis.js), one line about
# the card, the window (zoom, x, y: zoom 1 is the widest 8:11 window, x and y from 0 to 1 place it), and where the wide
# views look (0 top to 100 bottom; 0 leaves each view its own habit, which suits a face near the top).
PICKS = [
    ("2027-01-01", "0001", "하늘고래 기수 갈레네", ["하늘기수", "하늘고래", "rider", "shield", "wind"],
     "벚꽃 마을 하늘길을 아기 하늘고래와 함께 누비는 기수.", (1.22, .667, .8), 25),
    ("2027-01-01", "0005", "별빛 검사 조랴", ["별의 검사", "용족", "swordswoman", "blade", "light"],
     "새벽별이 뜨면 꽃정원 분수 앞에서 검을 뽑는 용족 검사.", (1, .5, .28), 0),
    ("2027-01-01", "0009", "노을 정령사 헤스페라", ["정령술사", "노을", "spirit", "magic", "fire"],
     "노을 진 구름바다에서 수정을 깨워 길을 밝히는 정령술사.", (1, .5, .28), 0),
    ("2027-01-01", "0011", "구름 항해사 에우도라", ["항해사", "구름섬", "navigator", "marksman", "water"],
     "떠 있는 섬 사이 항로를 새끼 용과 함께 그려 가는 항해사.", (1, .5, .28), 8),
    ("2027-01-01", "0013", "꽃밭 기계공 클로리스", ["기계공", "별의 아이", "mechanic", "heal", "light"],
     "꽃밭 공방에서 고장 난 것은 무엇이든 고쳐 내는 기계공.", (1, .5, .28), 0),
    ("2027-01-01", "0016", "바람 마법사 네펠레", ["마법사", "풍차 마을", "witch", "magic", "wind"],
     "절벽 풍차 마을 부두에서 바닷바람을 지팡이에 감는 마법사.", (1, .49, .5), 30),
]


def card_id(date, number):
    return f"asset_sky_{date[5:7]}{date[8:10]}_{number}"


def window(width, height, view):
    """The 8:11 window of a picture as (left, top, width, height). At zoom 1 it is what ImageOps.fit takes."""
    zoom, x, y = view
    ratio = STATIC[0] / STATIC[1]
    w, h = (height * ratio, height) if width / height >= ratio else (width, width / ratio)
    w, h = w / zoom, h / zoom
    return (width - w) * x, (height - h) * y, w, h


def frame(image, size, view):
    left, top, w, h = window(*image.size, view)
    return image.resize(size, Image.Resampling.LANCZOS, box=(left, top, left + w, top + h))


def crop_filter(width, height, view):
    """The same window as an ffmpeg crop (whole, even numbers)."""
    left, top, w, h = window(width, height, view)
    w, h = min(2 * round(w / 2), width - width % 2), min(2 * round(h / 2), height - height % 2)
    return f"crop={w}:{h}:{min(round(left), width - w)}:{min(round(top), height - h)}"


def inside(width, height, box):
    """The largest size of that shape inside box, never larger than the source, with even sides."""
    scale = min(1, box[0] / width, box[1] / height)
    return tuple(2 * round(side * scale / 2) for side in (width, height))


def probe(clip):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries",
                          "stream=width,height,r_frame_rate,nb_read_frames", "-of", "json", str(clip)],
                         check=True, capture_output=True, text=True).stdout
    stream = json.loads(out)["streams"][0]
    rate, base = stream["r_frame_rate"].split("/")
    return stream["width"], stream["height"], int(rate) / int(base), int(stream["nb_read_frames"])


def write_loop(clip, target, picture, seconds):
    """Two passes to a set size. No sound, no metadata, the index at the front so that it starts while loading."""
    rate = int(LOOP_KB * 8 * 1024 * .97 / seconds)
    with tempfile.TemporaryDirectory() as work:
        common = ["ffmpeg", "-v", "error", "-y", "-i", str(clip), "-an", "-map_metadata", "-1", "-map_chapters", "-1",
                  "-vf", f"{picture},format=yuv420p",
                  "-c:v", "libx264", "-preset", "veryslow", "-profile:v", "high", "-level", "3.1", "-tune", "animation",
                  "-b:v", str(rate), "-passlogfile", str(Path(work) / "pass"), "-fflags", "+bitexact", "-flags:v", "+bitexact"]
        subprocess.run(common + ["-pass", "1", "-f", "null", "-"], check=True)
        subprocess.run(common + ["-pass", "2", "-movflags", "+faststart", str(target)], check=True)


def write_motion(clip, target, crop, rate, count):
    """Every second frame at thumbnail size, like the idle loops of the other cards."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(clip), "-vf", f"{crop},scale={MOTION[0]}:{MOTION[1]}:flags=lanczos",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], check=True, capture_output=True).stdout
    size = MOTION[0] * MOTION[1] * 3
    frames = [Image.frombytes("RGB", MOTION, raw[i * size:(i + 1) * size]) for i in range(len(raw) // size)]
    assert len(frames) == count, (len(frames), count)
    step = round(1000 / rate)
    picked = frames[::2]
    spans = [2 * step] * len(picked)
    if count % 2:
        spans[-1] = step  # the last picked frame is followed by the first one a single step later
    picked[0].save(target, format="WEBP", save_all=True, append_images=picked[1:], duration=spans, loop=0, quality=48, method=4)


def build(folder, video=True):
    cards = []
    for date, number, name, tags, line, view, focus in PICKS:
        identifier = card_id(date, number)
        source = sorted((folder / date).glob(f"{number}_*.png"))
        clip = sorted((folder / "애니메이션").glob(f"{number}_*.mp4"))
        if not source or not clip:
            print("missing", date, number, "still" if not source else "loop")
            continue
        art, idle = OUT / f"{identifier}.webp", OUT / f"{identifier}-idle.webp"
        large, loop = HD_OUT / f"{identifier}.webp", LOOP_OUT / f"{identifier}.mp4"
        whole, whole_loop = HD_OUT / f"{identifier}-wide.webp", LOOP_OUT / f"{identifier}-wide.mp4"
        width, height, rate, count = probe(clip[0])
        crop = crop_filter(width, height, view)
        with Image.open(source[0]) as opened:
            original = ImageOps.exif_transpose(opened).convert("RGB")
        frame(original, STATIC, view).save(art, format="WEBP", quality=84, method=6)
        seen = window(*original.size, view)[2:]
        scale = min(1, seen[0] / LARGE[0], seen[1] / LARGE[1])  # never larger than the source
        still = frame(original, tuple(round(side * scale) for side in LARGE), view)
        still.save(large, format="WEBP", quality=82, method=6)
        wide = original.width > original.height
        if wide:
            original.resize(inside(*original.size, WIDE), Image.Resampling.LANCZOS).save(whole, format="WEBP", quality=82, method=6)
        if video:
            write_loop(clip[0], loop, f"{crop},scale={LOOP[0]}:{LOOP[1]}:flags=lanczos", count / rate)
            write_motion(clip[0], idle, crop, rate, count)
            if wide:
                w, h = inside(width, height, WIDE_LOOP)
                write_loop(clip[0], whole_loop, f"scale={w}:{h}:flags=lanczos", count / rate)
        card = {"id": identifier, "name": name, "art": art.relative_to(SITE).as_posix(), "tags": tags,
                "motion": idle.relative_to(SITE).as_posix(), "hd": large.relative_to(SITE).as_posix(),
                "loop": loop.relative_to(SITE).as_posix()}
        if wide:
            card["wide"] = whole.relative_to(SITE).as_posix()
            card["wideLoop"] = whole_loop.relative_to(SITE).as_posix()
        if focus:
            card["focus"] = focus
        card["line"] = line
        files = [key for key in ("art", "motion", "hd", "loop", "wide", "wideLoop") if key in card]
        for key in files:
            assert (SITE / card[key]).is_file(), card[key]
        cards.append(card)
        print(identifier, name, crop, still.size, " ".join(f"{key} {(SITE / card[key]).stat().st_size // 1024} KB" for key in files))
    return cards


def main():
    arguments = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(arguments) != 1 or not Path(arguments[0]).is_dir():
        sys.exit(__doc__)
    for path in (OUT, HD_OUT, LOOP_OUT):
        path.mkdir(parents=True, exist_ok=True)
    fresh = build(Path(arguments[0]), video="--no-video" not in sys.argv)
    manifest = SITE / "card-assets.js"
    text = manifest.read_text(encoding="utf-8")
    current = json.loads(text[text.index("["):text.rindex("]") + 1])
    ids = {card["id"] for card in fresh}
    cards = [card for card in current if card["id"] not in ids] + fresh
    assert len({c["id"] for c in cards}) == len(cards) and len({c["name"] for c in cards}) == len(cards)
    manifest.write_text(text[:text.index("[")] + json.dumps(cards, ensure_ascii=False, indent=2) + ";\n",
                        encoding="utf-8", newline="\n")
    added = sum((SITE / card[key]).stat().st_size for card in fresh for key in card
                if key in ("art", "motion", "hd", "loop", "wide", "wideLoop"))
    print(f"cards {len(cards)} (moving {len(fresh)}), their files {added / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
