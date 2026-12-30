#!/usr/bin/env python3
"""Вырезает клипы героя пешком из m/ual.js (Quaternius UAL1) в m/anim3.js.
Повороты костей 30 кадров в секунду, int16; у таза ещё положение, int16 / 10000 м. Запуск: python3 tools/anim3-cut.py"""
import re,base64,json,struct,os
import numpy as np
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
CLIPS='Sprint_Loop Jump_Start Jump_Loop Jump_Land Pistol_Aim_Up Pistol_Aim_Neutral Pistol_Aim_Down Pistol_Shoot Pistol_Reload Crouch_Idle_Loop Crouch_Fwd_Loop Punch_Jab Punch_Cross Hit_Head Fixing_Kneeling'.split()
CLIPS2='Sword_Regular_A Sword_Regular_B Walk_Carry_Loop'.split() # бита и груз в руках: из второй библиотеки
SRC=open('m/ual.js').read()
def lib(k):
    global J,B,N,par,order
    b=base64.b64decode(re.search(r'"%s":"([A-Za-z0-9+/=]+)"'%k,SRC).group(1))
    n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:];N=J['nodes']
def acc(i):
    a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']];assert a['componentType']==5126
    return np.frombuffer(B,'<f4',a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
def prepare():
    global par,order
    par={c:i for i,q in enumerate(N) for c in q.get('children',[])};order=[]
    def walk(i):
        if 'leaf' in N[i]['name']:return
        order.append(i);[walk(c) for c in N[i].get('children',[])]
    walk(next(i for i,q in enumerate(N) if q['name']=='root'));return [N[i]['name'] for i in order]
out=bytearray();clips={};base=None
for LIB,LIST in (('UAL2_Standard',CLIPS2),('UAL1_Standard',CLIPS)):
  lib(LIB);names=prepare();assert base in (None,names);base=names
  for name in LIST:
      a=next(a for a in J['animations'] if a['name']==name);T={(c['target']['node'],c['target']['path']):a['samplers'][c['sampler']] for c in a['channels']}
      dur=max(acc(q['input'])[-1,0] for q in T.values());still=name.startswith('Pistol_Aim');k=1 if still else int(round(dur*30))+1;t=np.linspace(0,dur,k)
      clips[name]=[k,round(float(dur),4),len(out)]
      def tr(i,p,d):
          q=T.get((i,p))
          if q is None:return np.repeat([d],k,0)
          tt,v=acc(q['input'])[:,0],acc(q['output']);v=v.copy()
          if p=='rotation':
              for m in range(1,len(v)):
                  if v[m]@v[m-1]<0:v[m]*=-1
          return np.stack([np.interp(t,tt,v[:,c]) for c in range(v.shape[1])],1)
      for i in order:
          q=tr(i,'rotation',N[i].get('rotation',[0,0,0,1]));q/=np.linalg.norm(q,axis=1)[:,None];out+=np.round(q*32767).astype('<i2').tobytes()
      out+=np.round(tr(next(i for i in order if N[i]['name']=='pelvis'),'translation',[0,0,0])*10000).astype('<i2').tobytes()
rest={N[i]['name']:[round(float(x),4) for x in N[i].get('translation',[0,0,0])] for i in order}
js='/* Клипы героя пешком: Quaternius Universal Animation Library (CC0). Собирает tools/anim3-cut.py */\nwindow.ANIM3='+json.dumps({'fps':30,'bones':[N[i]['name'] for i in order],'rest':rest,'clips':clips,'b64':base64.b64encode(bytes(out)).decode()},separators=(',',':'))+';\n'
open('m/anim3.js','w').write(js);print(len(js)//1024,'КБ,',len(order),'костей',clips)
