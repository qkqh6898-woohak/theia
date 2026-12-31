# Test pictures for the card workshop's standing figures. usage: python dev/forge-stand-pics.py <outDir>   (keep the output out of the repo)
import sys, pathlib, random
from PIL import Image, ImageDraw, ImageFilter
root = pathlib.Path(__file__).resolve().parent.parent / 'site' / 'assets'; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
random.seed(4)
def fig(name): return Image.open(root / 'stand' / (name + '.webp')).convert('RGBA')
def on(bg, f, k=1.0):  # the figure stands in the middle, with some air around it
    f = f.resize((int(f.width * k), int(f.height * k)), Image.LANCZOS); b = bg.convert('RGBA'); b.alpha_composite(f, ((b.width - f.width) // 2, (b.height - f.height) // 2)); return b
def gradient(w, h, a, b): m = Image.linear_gradient('L').resize((w, h)); return Image.composite(Image.new('RGB', (w, h), b), Image.new('RGB', (w, h), a), m)
A, B = fig('asset_naia_0003'), fig('asset_naia_0012')
S = (720, 960)
on(Image.new('RGBA', S, (0, 0, 0, 0)), A, 1.4).save(out / '1-alpha.png')
on(Image.new('RGB', S, 'white'), A, 1.4).convert('RGB').save(out / '2-white.jpg', quality=90)
on(gradient(*S, (150, 190, 230), (240, 215, 225)), B, 1.4).convert('RGB').save(out / '3-gradient.jpg', quality=92)
busy = Image.effect_noise(S, 90).convert('RGB').filter(ImageFilter.GaussianBlur(2)); d = ImageDraw.Draw(busy)
for _ in range(90): x, y, r = random.randrange(S[0]), random.randrange(S[1]), random.randrange(20, 110); d.ellipse((x - r, y - r, x + r, y + r), fill=tuple(random.randrange(30, 230) for _ in range(3)))
on(busy.filter(ImageFilter.GaussianBlur(3)), B, 1.4).convert('RGB').save(out / '4-busy.jpg', quality=90)
w = Image.new('RGB', S, 'white'); d = ImageDraw.Draw(w)  # white robe without an outline on white: head, hands, belt and boots are all that differs
d.ellipse((290, 120, 430, 280), fill=(236, 190, 160)); d.pieslice((270, 90, 450, 270), 180, 360, fill=(90, 60, 50))
d.polygon([(300, 280), (420, 280), (540, 800), (180, 800)], fill=(254, 254, 255)); d.line([(330, 330), (300, 780)], fill=(236, 238, 245), width=5); d.line([(400, 330), (430, 780)], fill=(236, 238, 245), width=5)
d.rectangle((285, 470, 435, 500), fill=(170, 120, 50)); d.ellipse((190, 500, 235, 550), fill=(236, 190, 160)); d.ellipse((485, 500, 530, 550), fill=(236, 190, 160)); d.rectangle((270, 800, 330, 860), fill=(80, 50, 40)); d.rectangle((390, 800, 450, 860), fill=(80, 50, 40))
w.save(out / '5-white-on-white.png')
on(Image.new('RGB', (3000, 4000), (250, 250, 250)), B, 6.2).convert('RGB').save(out / '6-huge.jpg', quality=92)
Image.open(root / 'custom-cards' / 'asset_naia_0003.webp').convert('RGB').save(out / '7-card-art.png')
fr = [on(Image.new('RGB', (360, 480), 'white'), A, .75).convert('RGB').rotate(a) for a in (0, 3, 0, -3)]; fr[0].save(out / '8-anim.gif', save_all=True, append_images=fr[1:], duration=150, loop=0)
f = Image.new('RGB', (1440, 1920), 'white'); d = ImageDraw.Draw(f); o = dict(outline=(40, 30, 40), width=12)  # flat cartoon: outlined white shirt and white eyes on white
d.ellipse((480, 200, 960, 700), fill=(250, 214, 190), **o); d.chord((470, 180, 970, 640), 180, 360, fill=(120, 60, 160), **o); d.ellipse((570, 440, 670, 560), fill='white', **o); d.ellipse((770, 440, 870, 560), fill='white', **o); d.ellipse((605, 470, 650, 530), fill=(40, 60, 160)); d.ellipse((805, 470, 850, 530), fill=(40, 60, 160))
d.polygon([(560, 700), (880, 700), (960, 1200), (480, 1200)], fill='white', **o); d.rectangle((520, 1200, 690, 1700), fill=(50, 70, 130), **o); d.rectangle((750, 1200, 920, 1700), fill=(50, 70, 130), **o); d.ellipse((470, 1660, 700, 1780), fill=(90, 50, 40), **o); d.ellipse((740, 1660, 970, 1780), fill=(90, 50, 40), **o)
f.resize(S, Image.LANCZOS).save(out / '9-flat.png')
c = Image.open(root / 'custom-cards' / 'asset_naia_0012.webp').convert('RGB'); q = min(c.size); c = c.crop((0, 0, q, q)); k = Image.new('L', (q, q), 0); ImageDraw.Draw(k).ellipse((0, 0, q - 1, q - 1), fill=255); c.putalpha(k); c.save(out / '10-badge.png')
g = Image.new('RGBA', (900, 1100), (0, 0, 0, 0)); g.paste(Image.open(out / '2-white.jpg'), (90, 70)); g.save(out / '11-margin.png')
print(*sorted(p.name for p in out.iterdir()))
