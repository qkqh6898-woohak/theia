# One square master picture -> every icon the web app and the Android app need.
# usage: python dev/make-icons.py <master.png>   (run from anywhere; writes web/src/icons and android/res)
import sys, pathlib
from PIL import Image, ImageDraw
root = pathlib.Path(__file__).resolve().parent.parent
src = Image.open(sys.argv[1]).convert('RGB'); assert src.width == src.height >= 1024, src.size
def sq(n): return src.resize((n, n), Image.LANCZOS)
web = root / 'web' / 'src' / 'icons'; web.mkdir(parents=True, exist_ok=True)
sq(192).save(web / 'icon-192.png', optimize=True); sq(512).save(web / 'icon-512.png', optimize=True)
sq(512).save(web / 'icon-maskable-512.png', optimize=True)   # full bleed; the face sits inside the 80% safe circle
sq(180).save(web / 'apple-touch-icon.png', optimize=True)
res = root / 'android' / 'res'
for name, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    d = res / ('mipmap-' + name); d.mkdir(parents=True, exist_ok=True)
    sq(round(108 * k)).save(d / 'ic_launcher_fg.png', optimize=True)          # adaptive icon layer: the launcher shows its central 2/3
    n = round(48 * k); big = sq(n * 4); m = Image.new('L', big.size, 0)       # Android 7: a plain rounded square
    ImageDraw.Draw(m).rounded_rectangle((0, 0, big.width - 1, big.height - 1), radius=round(big.width * .2), fill=255)
    big.putalpha(m); big.resize((n, n), Image.LANCZOS).save(d / 'ic_launcher.png', optimize=True)
v26 = res / 'mipmap-anydpi-v26'; v26.mkdir(exist_ok=True)
(v26 / 'ic_launcher.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/icon_bg"/>\n    <foreground android:drawable="@mipmap/ic_launcher_fg"/>\n</adaptive-icon>\n', 'utf-8')
print('icons written:', sorted(p.name for p in web.iterdir()))
