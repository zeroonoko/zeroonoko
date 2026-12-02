from PIL import Image, ImageDraw, ImageFont
import os
root = r"C:\Users\86261\Documents\deepseek-harness\default-workspace\beiwei-xiaoxiong\desktop\Resources"
os.makedirs(root, exist_ok=True)
size = 512
img = Image.new('RGBA', (size, size), (10, 14, 11, 255))
d = ImageDraw.Draw(img)
# subtle radial glow
for r in range(250, 0, -8):
    alpha = int(18 * (1 - r/250))
    d.ellipse((256-r, 256-r, 256+r, 256+r), fill=(116, 91, 50, alpha))
# red inner border
d.rounded_rectangle((42,42,470,470), radius=38, outline=(138, 54, 38, 255), width=8)
d.rounded_rectangle((62,62,450,450), radius=28, outline=(188, 142, 78, 160), width=3)
font_paths = [r"C:\Windows\Fonts\simkai.ttf", r"C:\Windows\Fonts\STKAITI.TTF", r"C:\Windows\Fonts\msyh.ttc"]
font = None
for p in font_paths:
    if os.path.exists(p):
        try:
            font = ImageFont.truetype(p, 300)
            break
        except Exception:
            pass
if font is None:
    font = ImageFont.load_default()
text = "\u9b4f"
bbox = d.textbbox((0,0), text, font=font)
tw, th = bbox[2]-bbox[0], bbox[3]-bbox[1]
x = (size - tw)//2 - bbox[0]
y = (size - th)//2 - bbox[1] - 8
d.text((x, y), text, font=font, fill=(226, 203, 154, 255))
# top/bottom accent
d.rectangle((190, 28, 322, 31), fill=(193, 153, 86, 150))
d.rectangle((190, 481, 322, 484), fill=(193, 153, 86, 150))
img.save(os.path.join(root, 'app.ico'), sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
img.save(os.path.join(root, 'app-icon.png'))
print('icon ok')
