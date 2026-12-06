"""Draws the app icon (a small family tree on lapis) at every size Android and the web need."""
from PIL import Image, ImageDraw
import os
LAPIS=(31,78,156); GOLD=(227,184,74); WHITE=(255,255,255); OLIVE=(147,163,92)
def glyph(d,S,cx,cy,scale):
    # node positions in a 100-unit box, root at the bottom
    P=lambda x,y:(cx+(x-50)*scale*S/100, cy+(y-50)*scale*S/100)
    root=(50,82); mid=[(30,56),(70,56)]; top=[(18,26),(42,26),(58,26),(82,26)]
    w=max(2,int(4.2*scale*S/100))
    for m in mid: d.line([P(*root),P(*m)],fill=WHITE,width=w)
    for i,t in enumerate(top): d.line([P(*mid[i//2]),P(*t)],fill=WHITE,width=w)
    def dot(p,r,c):
        x,y=P(*p); rr=r*scale*S/100; d.ellipse([x-rr,y-rr,x+rr,y+rr],fill=c)
    dot(root,8,WHITE)
    for m in mid: dot(m,7,WHITE)
    for t in top: dot(t,7,GOLD)
def icon(S,round_=False,pad=1.0,bg=True):
    im=Image.new('RGBA',(S*4,S*4),(0,0,0,0)); d=ImageDraw.Draw(im); B=S*4
    if bg:
        if round_: d.ellipse([0,0,B-1,B-1],fill=LAPIS)
        else: d.rounded_rectangle([0,0,B-1,B-1],radius=int(B*0.18),fill=LAPIS)
    glyph(d,B,B/2,B/2,0.78*pad)
    return im.resize((S,S),Image.LANCZOS)
os.makedirs('assets/icons',exist_ok=True)
icon(192).save('assets/icons/icon-192.png'); icon(512).save('assets/icons/icon-512.png')
m=Image.new('RGBA',(512,512),LAPIS); m.alpha_composite(icon(512,pad=0.72,bg=False)); m.save('assets/icons/icon-maskable-512.png')
res='android/app/src/main/res'
if os.path.isdir(res):
    for q,s in {'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}.items():
        icon(s).save(f'{res}/mipmap-{q}/ic_launcher.png'); icon(s,round_=True).save(f'{res}/mipmap-{q}/ic_launcher_round.png')
        f=int(s*108/48); icon(f,pad=0.6,bg=False).save(f'{res}/mipmap-{q}/ic_launcher_foreground.png')
    for root,_,files in os.walk(res):
        for fn in files:
            if fn=='splash.png':
                p=os.path.join(root,fn); w,h=Image.open(p).size
                sp=Image.new('RGBA',(w,h),LAPIS); g=icon(min(w,h)//3,bg=False); sp.alpha_composite(g,((w-g.width)//2,(h-g.height)//2)); sp.convert('RGB').save(p)
    open(f'{res}/values/ic_launcher_background.xml','w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1F4E9C</color>\n</resources>\n')
print('icons done')
