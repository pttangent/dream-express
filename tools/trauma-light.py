"""clean.npy -> the two lightmaps the browser reads. Run from the project root."""
import numpy as np
from PIL import Image
a=np.load('.work/bake6/clean.npy');b=np.uint8(np.clip(a/4,0,1)**.25*255+.5)[::-1]
i=Image.fromarray(b);i.save('public/trauma/light.webp',quality=92,method=5);i.resize((min(2048,i.width),)*2,Image.LANCZOS).save('public/trauma/light-2k.webp',quality=90,method=5)
i.resize((1400,1400)).save('.work/bake6/light.jpg')
