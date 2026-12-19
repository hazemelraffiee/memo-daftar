"""Rebuild Memo Daftar assets with Pillow. Expo handles platform densities."""
from hashlib import sha256
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

source = Path(__file__).with_name('original.png')
digest = '6c1a82bbe09c12b172847e80fa88cb42b3665d623b358caedfa511774b8ebddc'
if sha256(source.read_bytes()).hexdigest() != digest:
    raise ValueError('Expected the approved original')

out = source.parents[2] / 'assets/images'
original = Image.open(source).convert('RGB')
green, cream, gold = '#0D5640', '#FBF3E4', '#F6BB41'


def save(image, size, name):
    image.resize((size, size), Image.Resampling.LANCZOS).save(out / (name + '.png'))


def badge(image):
    circle = Image.new('L', image.size)
    ImageDraw.Draw(circle).ellipse((0, 0, image.width - 1, image.height - 1), fill=255)
    result = image.copy()
    result.putalpha(circle)
    return result


save(original, 1024, 'icon')
save(badge(original), 512, 'splash-icon')


# Optical variant for small icons. Draw in a 100-unit square at 20x.
def curve(a, b, c, d):
    """Sample a cubic Bezier for the page contours."""
    for step in range(65):
        t = step / 64
        u = 1 - t
        yield tuple(u**3*p + 3*u*u*t*q + 3*u*t*t*r + t**3*s
                    for p, q, r, s in zip(a, b, c, d))


def compact():
    image = Image.new('RGBA', (2000, 2000))
    draw = ImageDraw.Draw(image)

    def shape(points, color, mirror=False):
        coords = [(round(x*20), round(y*20)) for x, y in points]
        draw.polygon(coords, color)
        if mirror:
            draw.polygon([(1999-x, y) for x, y in coords], color)

    # Two broad pages, separated by a gap that holds at launcher sizes.
    shape([*curve((13, 36), (25, 34), (38, 37), (47, 44)),
           *curve((47, 81), (37, 74), (25, 71), (13, 73))], cream, True)
    shape([(50, 9), (55, 20), (67, 25), (55, 30),
           (50, 41), (45, 30), (33, 25), (45, 20)], gold)
    return image


# The launcher shows the central 72 of 108 dp. Leave the outer area clear.
mark = compact()
save(ImageOps.expand(mark, 500), 1024, 'adaptive-icon')
mono = Image.new('RGBA', mark.size, 'white')
mono.putalpha(mark.getchannel('A'))
save(ImageOps.expand(mono, 500), 1024, 'monochrome-icon')
tile = Image.new('RGB', mark.size, green)
tile.paste(mark, mask=mark)
save(tile, 1024, 'android-icon')
save(badge(tile), 160, 'onboarding-icon')
