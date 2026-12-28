from PIL import Image, ImageFilter
import base64, io

im = Image.open('assets/wolf-walk.gif')
box = (98, 4, 301, 371)
S = 1.5
w, h = box[2] - box[0], box[3] - box[1]
W, H = int(w * S), int(h * S)
frames = []
for i in range(1, 12):
    im.seek(i)
    f = im.convert('RGBA').crop(box)
    r, g, b, a = f.split()
    a = a.filter(ImageFilter.MinFilter(3))  # trim dark GIF fringe
    f = Image.merge('RGBA', (r, g, b, a)).resize((W, H), Image.LANCZOS)
    f.putalpha(f.split()[3].filter(ImageFilter.GaussianBlur(0.7)))
    frames.append(f)
cols, rows = 6, 2
sheet = Image.new('RGBA', (W * cols, H * rows), (0, 0, 0, 0))
for i, f in enumerate(frames):
    sheet.paste(f, ((i % cols) * W, (i // cols) * H))
buf = io.BytesIO()
sheet.save(buf, 'WEBP', lossless=True, quality=100, method=6)
d = buf.getvalue()
print(len(d), W, H, sheet.size)
js = 'window.WOLF_WALK={src:"data:image/webp;base64,%s",cols:%d,rows:%d,count:%d,fw:%d,fh:%d};' % (
    base64.b64encode(d).decode(), cols, rows, len(frames), W, H)
open('js/wolf-walk-sheet.js', 'w').write(js)
sheet.save('assets/wolf-walk-sheet.png')
