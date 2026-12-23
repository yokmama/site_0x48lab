# Ken Burns film from the three real photos (Shibuya office street → school sakura → Kobe), seamless loop.
import sys, subprocess
from PIL import Image
street, sakura, kobe, outdir = sys.argv[1:5]
FPS, CLIP, FADE = 24, 5.0, 1.0
SHOTS = [  # (file, landscape 16:9 rect, portrait 3:4 rect, zoom focus as fraction of rect)
    (street, (0, 180, 1536, 1044), (330, 0, 1200, 1160), (0.6, 0.45)),
    (sakura, (0, 180, 1536, 1044), (0, 0, 1380, 1840), (0.45, 0.4)),
    (kobe,   (0, 330, 2048, 1482), (640, 0, 1792, 1536), (0.55, 0.6)),
]
imgs = [Image.open(f).convert('RGB') for f, *_ in SHOTS]
def frame(i, t, size, portrait):
    _, land, port, (fx, fy) = SHOTS[i]
    x0, y0, x1, y1 = port if portrait else land
    k = 1 - 0.08 * (t / CLIP)            # zoom in 8 % over the clip
    w, h = (x1 - x0) * k, (y1 - y0) * k
    cx, cy = x0 + (x1 - x0) * fx, y0 + (y1 - y0) * fy
    nx0 = cx - (cx - x0) * k; ny0 = cy - (cy - y0) * k
    return imgs[i].transform(size, Image.EXTENT, (nx0, ny0, nx0 + w, ny0 + h), Image.BICUBIC)
def render(name, size, portrait, crf):
    total = int(round((len(SHOTS) * (CLIP - FADE)) * FPS))   # last crossfade lands on shot 0 at t=0 → loop
    p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{size[0]}x{size[1]}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', f'{outdir}/{name}.mp4'], stdin=subprocess.PIPE)
    step = CLIP - FADE
    for n in range(total):
        T = n / FPS
        i = int(T // step) % len(SHOTS); t = T - i * step
        img = frame(i, t, size, portrait)
        if t < FADE and not (n == 0):     # fade in from the previous shot
            j = (i - 1) % len(SHOTS)
            img = Image.blend(frame(j, t + step, size, portrait), img, t / FADE)
        elif n == 0:
            pass
        if n == 0:
            img.save(f'{outdir}/{name}-poster.webp', quality=80)
        p.stdin.write(img.tobytes())
    p.stdin.close(); p.wait()
render('mv-photo-1080', (1920, 1080), False, 23)
render('mv-photo-720', (1280, 720), False, 24)
render('mv-photo-portrait', (810, 1080), True, 24)
