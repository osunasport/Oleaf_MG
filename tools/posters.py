import os
from PIL import Image
d = 'src/img/'
for name, height in (('bottle', 1000), ('olive', 900), ('bottle-dark', 1000), ('groves', None)):
    if not os.path.exists(f'{d}{name}.png'): continue
    im = Image.open(f'{d}{name}.png').convert('RGBA')
    if height:
        im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox())
    im.save(f'{d}{name}.webp', quality=82, method=6); print(name, im.size, os.path.getsize(f'{d}{name}.webp')); os.remove(f'{d}{name}.png')
og = Image.open(f'{d}og.png')
if og.mode != 'P': og.convert('RGB').quantize(200).save(f'{d}og.png', optimize=True); print('og', os.path.getsize(f'{d}og.png'))
