# The pngs of tools/webcore-deck.mjs in one picture: public/webcore/deck.webp. Usage: python tools/webcore-deck.py <folder>
import sys
from PIL import Image,ImageDraw
W,H=140,190;card=[Image.open(f'{sys.argv[1]}/{i:02}.png').convert('RGBA') for i in range(53)]
# the ace of spades: the pip out of the middle of the three
a,three=card[13],card[15];ImageDraw.Draw(a).rectangle([120,150,440,610],fill='white');box=(200,290,360,470);a.paste(three.crop(box),box[:2])
b=card[52];blue=Image.new('RGBA',b.size,'#1d3f9c');grey=b.convert('L').point(lambda v:255-v);inner=Image.new('L',b.size,0);inner.paste(grey.crop((14,14,546,746)),(14,14));b.paste(blue,(0,0),inner)
out=Image.new('RGBA',(13*W,5*H),(0,0,0,0))
for i,c in enumerate(card):out.paste(c.resize((W,H),Image.LANCZOS),(i%13*W,i//13*H))
out.save('public/webcore/deck.webp',quality=88,method=6)
