# public/webcore/card.webp: a queen, and turned round a jack's clothes with nobody in them.
# From two cards of the traditional English pattern by Dmitry Fomin, given to the public domain (CC0):
# commons.wikimedia.org/wiki/File:English_pattern_queen_of_hearts.svg and .../File:English_pattern_jack_of_hearts.svg
# Usage: python tools/webcore-card.py <folder with queen.png and jack.png, each rendered 1440 by 2160>
import sys
from PIL import Image,ImageDraw
B,Y,R='#5555aa','#ffff55','#ff5555';K='#000000'
def load(n):a=Image.open(f'{sys.argv[1]}/{n}.png').convert('RGBA');w=Image.new('RGBA',a.size,'white');w.alpha_composite(a);return w.convert('RGB'),a.getchannel('A')
q,A=load('queen');j,_=load('jack');S=4;o=lambda p:[((x+60),(y+80)) for x,y in p]
src=j.copy();d=ImageDraw.Draw(j);W='#ffffff'
# head and hair, from under the cap down to the collar
d.polygon(o([(470,190),(486,187),(545,174),(600,166),(660,161),(720,162),(800,171),(860,182),(925,196),(940,300),(965,370),(1000,392),(1046,398),(1088,436),(1090,497),(1092,521),(1010,520),(905,470),(660,452),(560,484),(500,487),(486,478),(440,330)]),fill=W)
# what of the coat the curl and the chin had covered
d.polygon(o([(893,453),(1093,520),(1064,560),(1010,527),(940,503),(922,487),(893,487)]),fill=K)
d.polygon(o([(488,494),(528,474),(660,453),(900,453),(925,487),(905,470),(655,470),(600,470),(560,489)]),fill=K)
# the edge of the cap again
d.line(o([(491,184),(545,172),(600,164),(660,160),(712,160),(765,165),(820,174),(870,184),(917,195)]),fill=B,width=8,joint='curve')
# the inside of an empty collar: dark, and the lining at the back of it
el=o([(590,424),(906,496)]);d.ellipse([*el[0],*el[1]],fill=B);el=o([(599,432),(897,488)]);d.ellipse([*el[0],*el[1]],fill=K)
for x in range(628,880,22):h_=22*(1-((x-748)/150)**2)**.5;d.line(o([(x,460-h_),(x+(748-x)*.06,460-h_*.35)]),fill=B,width=4)
bx=o([(528,466),(935,640)]);patch=src.crop((*map(int,bx[0]),*map(int,bx[1])));m=Image.new('L',patch.size,0);ImageDraw.Draw(m).polygon([(x-528,y-466) for x,y in [(600,470),(930,470),(935,640),(528,640),(528,500),(560,489)]],fill=255);j.paste(patch,tuple(map(int,bx[0])),m)
d.line(o([(500,489),(530,473),(600,466),(745,474),(893,462),(1093,520)]),fill=K,width=9,joint='curve')
d.line(o([(600,470),(660,478),(748,481),(840,477),(900,470)]),fill=Y,width=9,joint='curve')
# the hand that held the leaf
d.polygon(o([(60,590),(84,552),(122,545),(146,566),(156,586),(200,575),(226,600),(236,648),(228,651),(180,691),(124,737),(112,752),(70,762)]),fill=W)
d.line(o([(90,742),(112,670),(158,578)]),fill=B,width=24);d.line(o([(91,737),(113,668),(162,570)]),fill=Y,width=10)
d.line(o([(60,520),(60,812)]),fill=B,width=8)
# half and half
H=1080;c=q.copy();low=j.crop((0,0,1440,H)).rotate(180);c.paste(low,(0,H));d=ImageDraw.Draw(c)
d.rectangle([118,H-7,1321,H+7],fill=B)
c.resize((480,720),Image.LANCZOS).save('public/webcore/card.webp',quality=92,method=6)
