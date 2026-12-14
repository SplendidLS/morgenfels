# Texturen fuer die MakeHuman-Kinderfigur aufbereiten (Webgroessen, einfaerbbare Graustufen).
import os, glob, json, numpy as np, cv2
from PIL import Image
D = '/home/claude/mhdl/data'
OUT = '/home/claude/morgenfels/assets/figuren/mhkind'
os.makedirs(OUT, exist_ok=True)
info = {}

def jpg(im, name, size, q=86):
    im.convert('RGB').resize((size, size), Image.LANCZOS).save(f'{OUT}/{name}.jpg', quality=q)

# ---------------------------------------------------------------- Haut: drei Grundtoene, je mit Sommersprossen
hell = np.asarray(Image.open(f'{D}/skins/young_caucasian_female/young_lightskinned_female_diffuse.png').convert('RGB')).astype(np.float32)
sp = np.asarray(Image.open(f'{D}/skins/toigo_light_skin_female_freckles/young_lightskinned_female_diffuse_freckles.png').convert('RGB')).astype(np.float32)
# Sommersprossen als Multiplikator nur im Gesicht (rechter Bereich der Textur) und nur dunkler
fak = np.clip(sp / np.maximum(hell, 1), 0.55, 1.0)
fak = cv2.GaussianBlur(fak, (0, 0), 0.8)
maske = np.zeros(hell.shape[:2], np.float32); maske[:, int(0.62 * hell.shape[1]):] = 1
maske = cv2.GaussianBlur(maske, (0, 0), 20)[..., None]
fak = 1 - (1 - fak) * maske
haut = {
    'hell': hell,
    'mittel': np.asarray(Image.open(f'{D}/skins/callharvey3d_midtoned_female/harvey_midtoned_female_diffuse.png').convert('RGB')).astype(np.float32),
    'dunkel': np.asarray(Image.open(f'{D}/skins/young_african_female/young_darkskinned_female_diffuse.png').convert('RGB')).astype(np.float32),
}
# mittlere Hautfarbe (Rumpfbereich) fuer die Farbanpassung zur Laufzeit
mittel = {}
for k, a in haut.items():
    h, w = a.shape[:2]
    feld = a[int(0.2 * h):int(0.45 * h), int(0.2 * w):int(0.45 * w)].reshape(-1, 3)
    mittel[k] = (np.median(feld, 0) / 255).tolist()
    jpg(Image.fromarray(a.clip(0, 255).astype(np.uint8)), f'haut_{k}', 1024)
    staerke = {'hell': 1.0, 'mittel': 0.8, 'dunkel': 0.55}[k]
    f2 = 1 - (1 - fak) * staerke
    jpg(Image.fromarray((a * f2).clip(0, 255).astype(np.uint8)), f'haut_{k}_sp', 1024)
info['hautMittel'] = mittel

# ---------------------------------------------------------------- Augen
augen = {}
for f in sorted(glob.glob(f'{D}/eyes/materials/*_eye.png')):
    n = os.path.basename(f)[:-8]
    im = Image.open(f).convert('RGB')
    a = np.asarray(im).astype(np.float32)
    jpg(im, f'auge_{n}', 512, 88)
    # Irisfarbe: mittlerer Ring
    h, w = a.shape[:2]; yy, xx = np.mgrid[:h, :w]
    augen[n] = 1
info['augen'] = sorted(augen)

# ---------------------------------------------------------------- Brauen, Wimpern: weisse Farbe + Alpha (Einfaerben per Materialfarbe)
def alpha_weiss(src, name, size, hell=0.9):
    im = Image.open(src).convert('RGBA')
    a = np.asarray(im).astype(np.float32)
    lum = (a[..., :3] @ [0.3, 0.59, 0.11])
    op = a[..., 3] > 30
    ref = np.percentile(lum[op], 85) if op.any() else 255
    g = np.clip(lum / max(ref, 1) * 255 * hell, 0, 255)
    out = np.dstack([g, g, g, a[..., 3]]).astype(np.uint8)
    Image.fromarray(out, 'RGBA').resize((size, size), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=85)
alpha_weiss(f'{D}/eyebrows/eyebrow001/eyebrow001.png', 'brauen', 256, 0.85)
# Wimpern: Textur ist fast schwarz -> nur Alpha nutzen
im = Image.open(f'{D}/eyelashes/eyelashes01/eyelashes01.png').convert('RGBA')
a = np.asarray(im).copy(); a[..., :3] = 60
Image.fromarray(a, 'RGBA').resize((256, 256), Image.LANCZOS).save(f'{OUT}/wimpern.webp', quality=85)

# ---------------------------------------------------------------- Haare: Graustufen mit Alpha, auf hell normiert
HAARE = {'short02': 'short02/short02_diffuse.png', 'short04': 'short04/short04_diffuse.png', 'short01': 'short01/short01_diffuse.png',
         'afro01': 'afro01/afro_diffuse.png', 'bob01': 'bob01/bob01_diffuse.png', 'bob02': 'bob02/bob02_diffuse.png',
         'long01': 'long01/long01_diffuse.png', 'braid01': 'braid01/braid01_diffuse.png', 'ponytail01': 'ponytail01/ponytail01_diffuse.png'}
for n, rel in HAARE.items():
    a = np.asarray(Image.open(f'{D}/hair/{rel}').convert('RGBA')).astype(np.float32)
    lum = a[..., :3] @ [0.3, 0.59, 0.11]
    op = a[..., 3] > 60
    lo, hi = np.percentile(lum[op], 3), np.percentile(lum[op], 97)
    # Kontrast erhalten, Helligkeit auf 0.35..1.0 legen
    g = 0.35 + 0.65 * np.clip((lum - lo) / max(hi - lo, 1), 0, 1)
    g = (g * 255).astype(np.uint8)
    out = np.dstack([g, g, g, a[..., 3].astype(np.uint8)])
    Image.fromarray(out, 'RGBA').resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/haar_{n}.webp', quality=82)

# ---------------------------------------------------------------- Kleidung: Pullover grau ohne Logo/Streifen, Hose grau, Schuhe
a = cv2.imread(f'{D}/clothes/male_casualsuit02/male_casualsuit02_diffuse.png')  # BGR
h, w = a.shape[:2]
hsv = cv2.cvtColor(a, cv2.COLOR_BGR2HSV)
# Stoffblau: Farbton um 105-120 (OpenCV-Skala). Alles andere im Oberteilbereich ist Logo/Streifen.
ober = np.zeros((h, w), np.uint8); ober[:int(0.40 * h), :int(0.715 * w)] = 1; ober[:, int(0.715 * w):] = 1
blau = (hsv[..., 0] > 95) & (hsv[..., 0] < 125) & (hsv[..., 1] > 60)
stoerung = ((~blau) & (ober > 0)).astype(np.uint8) * 255
stoerung = cv2.dilate(stoerung, np.ones((9, 9), np.uint8))
# Bereich ausserhalb der UV-Inseln ist ebenfalls blau, Logo liegt innen -> inpaint
klein = cv2.resize(a, (1024, 1024), interpolation=cv2.INTER_AREA)
mk = cv2.resize(stoerung, (1024, 1024), interpolation=cv2.INTER_NEAREST)
klein = cv2.inpaint(klein, mk, 7, cv2.INPAINT_TELEA)
grau = cv2.cvtColor(klein, cv2.COLOR_BGR2GRAY).astype(np.float32)
ob = cv2.resize(ober, (1024, 1024), interpolation=cv2.INTER_NEAREST) > 0
for sel, ziel in ((ob, 205.0), (~ob, 170.0)):
    m = np.median(grau[sel]); grau[sel] = grau[sel] * (ziel / m)
# feine Strickstruktur fuer den Pullover
yy, xx = np.mgrid[:1024, :1024]
strick = (np.sin(xx * 1.9) * np.sin(yy * 0.95)) * 6
grau[ob] += strick[ob]
cv2.imwrite(f'{OUT}/kleidung.jpg', np.clip(grau, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 86])
n = cv2.imread(f'{D}/clothes/male_casualsuit02/male_casualsuit02_normal.png')
cv2.imwrite(f'{OUT}/kleidung_n.jpg', cv2.resize(n, (1024, 1024), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 88])
s = cv2.imread(f'{D}/clothes/shoes04/shoes04_diffuse.png')
cv2.imwrite(f'{OUT}/schuhe.jpg', cv2.resize(s, (512, 512), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 86])
info_alt = json.load(open(f'{OUT}/info.json'))
info_alt.update(info)
json.dump(info_alt, open(f'{OUT}/info.json', 'w'))
print(json.dumps(info)[:400])
print(sorted(os.listdir(OUT)))
