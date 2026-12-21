#!/usr/bin/env python3
"""Звуки для видео объекта (assets/video/*.aac): всё синтезировано здесь, чужих записей нет.
Файл = кадры AAC: BODY кадров целого звука, потом 6 «хвостов» по TAIL кадров с затуханием для ролика
из 3..8 фото. og-video.js склеивает начало и нужный хвост. Запуск: python3 tools/video/sounds.py (numpy, ffmpeg)."""
import numpy as np, subprocess, os, sys, json
from concurrent.futures import ThreadPoolExecutor
R=44100; FR=1024; SHOT=3.2; OUT=4.8; TAIL=110            # 110 кадров ≈ 2,55 с
frames=lambda n:int(np.ceil((n*SHOT+OUT)*R/FR)); BODY=frames(8); N=BODY*FR
here=os.path.dirname(os.path.abspath(__file__)); dst=os.path.join(here,'../../assets/video')
t=np.arange(N)/R
def noise(rng,lo,hi,slope=0,n=N):
    f=np.fft.rfftfreq(n,1/R); X=np.fft.rfft(rng.standard_normal(n)); g=np.zeros_like(f); m=f>5
    g[m]=(f[m]/500)**slope/np.sqrt(1+(lo/f[m])**4)/np.sqrt(1+(f[m]/hi)**4); y=np.fft.irfft(X*g,n); return y/y.std()
def bump(c,a,b): # подъём a секунд, спад b секунд вокруг c
    d=t-c; return np.where(d<0,np.exp(-(d/a)**2),np.exp(-(d/b)**2))
def st(l,r): return np.stack([l,r],1)
def put(x,at,s,pan,g=1):
    i=int(at*R)
    if i<0 or i>=N: return
    s=s[:N-i]; x[i:i+len(s),0]+=s*g*np.sqrt(1-pan); x[i:i+len(s),1]+=s*g*np.sqrt(pan)
def echo(x,taps):
    y=x.copy()
    for d,g in taps: k=int(d*R); y[k:]+=x[:-k,::-1]*g
    return y
def surf():
    rng=np.random.default_rng(4); x=np.zeros((N,2))
    low=[noise(rng,40,350,-.8) for _ in 'lr']; mid=[noise(rng,200,1800,-.7) for _ in 'lr']; hi=[noise(rng,1500,7000,-.6) for _ in 'lr']
    e1=np.full(N,.16); e2=np.full(N,.05); c=1.6
    while c<t[-1]+4:
        a=rng.uniform(.75,1.05); e1+=a*bump(c,1.5,1.7)*.8; e2+=a*bump(c+.75,.8,1.9)*.55; c+=rng.uniform(5.2,6.8)
    for k in 0,1:
        s=int((.18*k)*R); x[:,k]=.55*low[k]*(.35+.65*np.roll(e1,s))+.5*mid[k]*np.roll(e1,s)+.34*hi[k]*np.roll(e2,s)
    return x
def chirp(rng,f0,f1,d,vib=0,vr=0,h=.12):
    n=int(d*R); u=np.linspace(0,1,n); f=f0+(f1-f0)*u+vib*np.sin(2*np.pi*vr*u*d); ph=2*np.pi*np.cumsum(f)/R
    return (np.sin(ph)+h*np.sin(2*ph))*np.sin(np.pi*u)**1.3
def breeze(rng,g):
    e=.6+.4*np.sin(2*np.pi*t/9.3+rng.uniform(0,6)); return st(*[noise(rng,150,1100,-.7)*e*g for _ in 'lr'])
def birds():
    rng=np.random.default_rng(11); d=np.zeros((N,2)); at=.5
    kinds=[(3300,.24,.055),(4300,.78,.04),(2600,.55,.03),(3800,.38,.04)]
    while at<t[-1]:
        b,pan,g=kinds[rng.integers(4)]; q=at
        for _ in range(rng.integers(3,7)):
            dur=rng.uniform(.07,.2); f=b*rng.uniform(.88,1.15); put(d,q,chirp(rng,f,f*rng.uniform(.75,1.25),dur,rng.choice([0,0,180]),28),pan,g*rng.uniform(.6,1)); q+=dur+rng.uniform(.03,.12)
        at=q+rng.uniform(.25,1.1)
    return echo(d,[(.043,.25),(.071,.2),(.113,.15),(.187,.1)])+breeze(rng,.018)
def crickets():
    rng=np.random.default_rng(7); x=np.zeros((N,2))
    for f,pan,g,per in((4250,.3,.045,.62),(4620,.72,.035,.71),(3950,.5,.018,.55)):
        q=rng.uniform(0,.3)
        while q<t[-1]:
            for k in range(3):
                n=int(.026*R); u=np.arange(n)/R; put(x,q+k*.042,np.sin(2*np.pi*f*u)*np.sin(np.pi*np.arange(n)/n)**1.2,pan,g*rng.uniform(.8,1))
            q+=per*rng.uniform(.96,1.05)
    bed=st(*[noise(rng,5200,6800)*.004 for _ in 'lr']); return echo(x,[(.061,.18),(.13,.1)])+bed+breeze(rng,.014)
def stream():
    rng=np.random.default_rng(9); x=st(*[noise(rng,350,2600,-.5)*.035+noise(rng,90,350,-.3)*.012 for _ in 'lr'])
    for _ in range(int(N/R*34)):
        d=rng.uniform(.02,.075); f=rng.uniform(450,1700); n=int(d*R); u=np.arange(n)/R
        put(x,rng.uniform(0,N/R),np.sin(2*np.pi*(f*u+f*rng.uniform(1,5)*u*u))*np.exp(-u/d*4)*np.minimum(1,u/.002),rng.uniform(.15,.85),rng.uniform(.008,.045))
    return echo(x,[(.029,.2),(.067,.12)])
def melody():
    x=np.zeros((N,2)); f=lambda m:440*2**((m-69)/12)
    def key(m,d=3.2):
        u=np.arange(int(d*R))/R; w=2*np.pi*f(m)*u; return (np.sin(w)+.28*np.sin(2*w)*np.exp(-3*u)+.07*np.sin(3*w)*np.exp(-6*u))*np.exp(-1.7*u)*np.minimum(1,u/.012)
    def pad(m,d):
        u=np.arange(int(d*R))/R; e=np.minimum(1,u/1.1)*np.minimum(1,(d-u)/1.1); return sum(np.sin(2*np.pi*f(m)*k*u) for k in(.998,1,1.002))*e/3
    ch=[(48,[60,64,67,71]),(45,[60,64,67,72]),(41,[60,65,69,72]),(43,[59,62,67,74])]
    for b in range(10):
        T0=b*SHOT; bass,n=ch[b%4]
        for m in n[:3]: put(x,T0,pad(m,SHOT+1.1),.5,.09)
        put(x,T0,key(bass),.5,.26)
        for at,j in((0,2),(.8,1),(1.6,3),(2.4,2)): put(x,T0+at,key(n[j]+12),.35+.3*(j%2),.13)
    return echo(x,[(.31,.25),(.47,.16),(.79,.08)])
S={'surf':(surf,-21),'birds':(birds,-24),'crickets':(crickets,-26),'stream':(stream,-23),'melody':(melody,-20)}
def aac(x):
    p=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(R),'-ac','2','-i','-','-c:a','aac','-b:a','96k','-f','adts','-'],input=x.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True).stdout
    o=[];i=0
    while i<len(p): n=(p[i+3]&3)<<11|p[i+4]<<3|p[i+5]>>5; o.append(p[i:i+n]); i+=n
    return o
def make(k):
    fn,db=S[k]; x=fn(); x=x/np.sqrt((x**2).mean())*10**(db/20); x=np.tanh(x*1.05)/1.05
    i=int(.35*R); x[:i]*=np.linspace(0,1,i)[:,None]**2
    if len(sys.argv)>1:
        import wave; w=wave.open(f'{sys.argv[1]}/{k}.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
    out=aac(x)[:BODY]
    for n in range(3,9):
        e=frames(n)*FR; y=x[:e].copy(); m=int(2.2*R); y[-m:]*=(np.cos(np.linspace(0,np.pi,m))/2+.5)[:,None]; q=aac(y)[:frames(n)]; out+=q[-TAIL:]
    open(f'{dst}/{k}.aac','wb').write(b''.join(out)); return k,len(out),round(np.abs(x).max(),2)
if __name__=='__main__':
    os.makedirs(dst,exist_ok=True); print('BODY',BODY,'TAIL',TAIL,{n:frames(n) for n in range(3,9)})
    with ThreadPoolExecutor(4) as p:
        for r in p.map(make,S): print(*r)
