"""Turns the portrait into the data the dot field reads: R darkness, B mask.
Run only when assets/ruzain-portrait.png changes. Needs Pillow, numpy and scipy."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
W, H = 300, 402
im = Image.open('assets/ruzain-portrait.png').convert('RGBA').resize((W, H), Image.LANCZOS)
a = np.asarray(im).astype(float) / 255
rgb, mask = a[..., :3], a[..., 3]
lum = rgb @ [.2126, .7152, .0722]
lum = nd.median_filter(lum, 5)
# Even out the light a little so the features read at dot scale, then sharpen.
blur = nd.gaussian_filter(lum * mask, 26) / np.maximum(nd.gaussian_filter(mask, 26), .05)
lum = np.clip(lum + (lum - blur) * .25, 0, 1)
lum = np.clip(lum + (lum - nd.gaussian_filter(lum, 3)) * .8, 0, 1)
dark = np.clip(1 - (lum - .04) / .74, 0, 1) ** 1.05
dark = np.clip(.07 + dark * .93, 0, 1) * mask
h = np.full_like(dark, .5)
Image.fromarray((np.stack([dark, h, (mask > .5) * 1.], -1) * 255).astype('uint8')).save('assets/face.png', optimize=True)
