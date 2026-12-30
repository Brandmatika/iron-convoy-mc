# Снимает атлас веток tools/branch-bake.html в m/tex/branches_diff.webp. Запуск из корня репозитория, сервер на 8765.
import asyncio,base64,io
from playwright.async_api import async_playwright
from PIL import Image,ImageFilter
import numpy as np
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg=await b.new_page();pg.on('console',lambda m:print(m.text[:300]));pg.on('pageerror',lambda e:print('PE',e))
        await pg.goto('http://localhost:8765/tools/branch-bake.html');await pg.wait_for_function('window.INFO',timeout=60000);print(await pg.evaluate('INFO'))
        o=[]
        for n in (0,1):o.append(Image.open(io.BytesIO(base64.b64decode((await pg.evaluate('n=>BAKE(n)',n)).split(',')[1]))).convert('RGBA'))
        await b.close()
    for i,(im,nm) in enumerate(zip(o,('diff','nor'))):
        im=im.resize((1536,1024),Image.LANCZOS);a=np.asarray(im).astype(float);al=a[...,3:]/255
        # цвет под прозрачностью: растекание, чтобы не было тёмной каймы
        rgb=a[...,:3].copy();acc=rgb*al;w=al.copy()
        for s in (2,5,12,30):
            f=np.dstack([np.asarray(Image.fromarray(np.clip(acc[...,c],0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(s))).astype(float) for c in range(3)]);g=np.asarray(Image.fromarray((w[...,0]*255).astype('uint8')).filter(ImageFilter.GaussianBlur(s))).astype(float)[...,None]/255
            m=(w<.5)&(g>.02);rgb=np.where(m,f/np.maximum(g,.02),rgb);acc=np.where(m,rgb,acc);w=np.where(m,1,w)
        rgb=np.where(w<.5,rgb[al[...,0]>.5].mean(0),rgb)
        out=Image.fromarray(np.dstack([np.clip(rgb,0,255),al*255]).astype('uint8'),'RGBA') if i==0 else Image.fromarray(np.clip(rgb,0,255).astype('uint8'))
        out.save(f'm/tex/branches_{nm}.webp',quality=86,method=6,exact=True)
    bg=Image.new('RGBA',(1536,1024),(150,170,190,255));bg.alpha_composite(Image.open('m/tex/branches_diff.webp').convert('RGBA'));bg.convert('RGB').save('lab/br.jpg',quality=88)
asyncio.run(main())
