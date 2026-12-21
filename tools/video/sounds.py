#!/usr/bin/env python3
"""Звуки для видео объекта (assets/video/*.aac): всё синтезировано здесь, чужих записей нет.
Файл = кадры AAC: BODY кадров целого звука, потом 6 «хвостов» по TAIL кадров с затуханием для ролика
из 3..8 фото. og-video.js склеивает начало и нужный хвост. Запуск: python3 tools/video/sounds.py [папка для wav|-] [имена] (numpy, ffmpeg)."""
import numpy as np, subprocess, os, sys, json
from concurrent.futures import ProcessPoolExecutor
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
# ---------- море ----------
def waves(rng,gap,amp,rise,fall,hiss=1.,base=.1):
    x=np.zeros((N,2)); low=[noise(rng,40,350,-.8) for _ in 'lr']; mid=[noise(rng,200,1800,-.7) for _ in 'lr']; hi=[noise(rng,1500,7000,-.6) for _ in 'lr']
    e1=np.full(N,base); e2=np.full(N,base*.3); c=1.2
    while c<t[-1]+4:
        a=rng.uniform(.7,1.05)*amp; e1+=a*bump(c,rise,fall)*.8; e2+=a*bump(c+rise*.5,rise*.55,fall*1.15)*.55*hiss; c+=rng.uniform(*gap)
    for k in 0,1:
        s=int(.18*k*R); x[:,k]=.55*low[k]*(.35+.65*np.roll(e1,s))+.5*mid[k]*np.roll(e1,s)+.34*hi[k]*np.roll(e2,s)
    return x
def lapping(rng,g,rate=2.2): # тихие всплески у берега или борта
    x=np.zeros((N,2)); at=.2
    while at<t[-1]:
        n=int(rng.uniform(.18,.5)*R); u=np.linspace(0,1,n); b=noise(rng,250,rng.uniform(900,1700),-.4,n)*np.sin(np.pi*u**.6)**2
        put(x,at,b,rng.uniform(.2,.8),g*rng.uniform(.4,1))
        for _ in range(rng.integers(1,4)):
            d=rng.uniform(.03,.08); v=np.arange(int(d*R))/R; f=rng.uniform(380,900)
            put(x,at+rng.uniform(0,.4),np.sin(2*np.pi*(f*v+f*3*v*v))*np.exp(-v/d*4)*np.minimum(1,v/.002),rng.uniform(.2,.8),g*rng.uniform(.2,.6))
        at+=rng.exponential(1/rate)+.1
    return x
def calm(): rng=np.random.default_rng(21); return waves(rng,(3.6,4.8),.45,1.1,1.3,.7,.07)+lapping(rng,.16)
def bigsea():
    rng=np.random.default_rng(22); x=waves(rng,(7,8.6),1.25,2.1,2.4,1.15,.2)
    rum=st(*[noise(rng,28,110,-.3) for _ in 'lr']); return x+rum*(.1+.1*np.sin(2*np.pi*t/7.7))[:,None]
def gull(rng,f0,d):
    n=int(d*R); u=np.linspace(0,1,n); f=f0*(.82+.42*np.sin(np.pi*np.minimum(1,u*1.5)**.8)-.18*u); ph=2*np.pi*np.cumsum(f)/R
    return sum(np.sin(k*ph)*a for k,a in((1,.55),(2,1),(3,.6),(4,.3),(5,.12)))*np.sin(np.pi*u)**.7*(1+.15*np.sin(2*np.pi*38*u*d))*.4
def gullset(rng,g,first=1.4,gap=(3.2,6.2)):
    x=np.zeros((N,2)); at=first
    while at<t[-1]:
        f=rng.uniform(720,980); pan=rng.uniform(.12,.88); q=at; far=rng.uniform(.35,1); k=rng.integers(2,7); d=rng.uniform(.2,.42)
        for i in range(k): put(x,q,gull(rng,f*(1-.025*i),d*(1.5 if i==0 else 1)),pan,g*far*(1-.08*i)); q+=d*(1.5 if i==0 else 1)+rng.uniform(.04,.12)
        at=q+rng.uniform(*gap)
    return echo(x,[(.09,.3),(.17,.22),(.31,.14),(.52,.08)])
def gulls(): return surf()*.8+gullset(np.random.default_rng(23),1.2,1.4,(2,4))
def marina():
    rng=np.random.default_rng(24); x=lapping(rng,.2,2.6)+waves(rng,(4.5,6),.22,1.4,1.6,.4,.05)+breeze(rng,.02)
    for f0,pan,per in((2350,.25,1.15),(1870,.74,1.6)):
        at=rng.uniform(.4,1)
        while at<t[-1]:
            for j in range(rng.integers(1,4)):
                v=np.arange(int(.5*R))/R; s=sum(a*np.sin(2*np.pi*f0*r*v)*np.exp(-v*q) for r,a,q in((1,1,11),(1.52,.6,15),(2.31,.5,22),(3.7,.25,40)))*np.minimum(1,v/.0008)
                put(x,at+j*rng.uniform(.17,.24),s,pan,rng.uniform(.05,.15))
            at+=per*rng.uniform(.7,2.2)
    return echo(x+gullset(rng,.16,4,(6,9)),[(.05,.15),(.11,.1)])
# ---------- природа ----------
def leaves(rng,g):
    e=.45+.3*np.sin(2*np.pi*t/8.1+1)+.25*np.sin(2*np.pi*t/5.3+rng.uniform(0,6)); return st(*[(noise(rng,1200,5200,-.5)*.6+noise(rng,180,900,-.6)*.6)*np.clip(np.roll(e,int(.3*R*k)),.08,2)**1.4*g for k in(0,1)])
def songs(rng,g,gap,lo=2600,hi=4600):
    d=np.zeros((N,2)); at=.8
    while at<t[-1]:
        b=rng.uniform(lo,hi); pan=rng.uniform(.1,.9); q=at; far=rng.uniform(.4,1)
        for _ in range(rng.integers(3,8)):
            dur=rng.uniform(.06,.18); f=b*rng.uniform(.88,1.15); put(d,q,chirp(rng,f,f*rng.uniform(.75,1.25),dur,rng.choice([0,0,180]),28),pan,g*far*rng.uniform(.6,1)); q+=dur+rng.uniform(.03,.1)
        at=q+rng.uniform(*gap)
    return echo(d,[(.043,.3),(.091,.25),(.163,.2),(.29,.14)])
def forest():
    rng=np.random.default_rng(31); x=leaves(rng,.06)+songs(rng,.035,(.8,2.4)); d=np.zeros((N,2))
    for at in(3.2,4.75,6.3,16.4,17.95,19.5,21.05): # кукушка вдалеке
        for off,f in((0,690),(.45,548)):
            n=int(.24*R); u=np.linspace(0,1,n); put(d,at+off,(np.sin(2*np.pi*f*u*.24)+.12*np.sin(4*np.pi*f*u*.24))*np.sin(np.pi*u)**.8,.3,.022)
    return x+echo(d,[(.12,.45),(.26,.35),(.43,.22),(.7,.12)])
def garden():
    rng=np.random.default_rng(32); x=songs(rng,.04,(.5,1.6),2900,4900)+leaves(rng,.02)
    for c,f0,w in((4.5,205,1.6),(12,232,1.3),(19.5,214,1.8),(27,226,1.4)): # пчела пролетает мимо
        e=np.exp(-((t-c)/w)**2); f=f0*(1+.04*np.sin(2*np.pi*t*.9+c)-.05*np.tanh((t-c)/w)); ph=2*np.pi*np.cumsum(f)/R; s=sum(np.sin(k*ph)/k**1.1 for k in range(1,9))*e*(1+.2*np.sin(2*np.pi*23*t))*.007
        p=.5+.4*np.tanh((t-c)/w)*rng.choice([-1,1]); x+=np.stack([s*np.sqrt(1-p),s*np.sqrt(p)],1)
    return x
def drops(rng,rate,lo,hi,g,dlo=.015,dhi=.05,sweep=2):
    x=np.zeros((N,2))
    for _ in range(int(N/R*rate)):
        d=rng.uniform(dlo,dhi); f=rng.uniform(lo,hi); u=np.arange(int(d*R))/R
        put(x,rng.uniform(0,N/R),np.sin(2*np.pi*(f*u+f*rng.uniform(.3,1)*sweep*u*u))*np.exp(-u/d*4)*np.minimum(1,u/.001),rng.uniform(.08,.92),g*rng.random()**2+g*.12)
    return x
def fountain():
    rng=np.random.default_rng(33); e=1+.12*np.sin(2*np.pi*t/3.1)+.08*np.sin(2*np.pi*t/1.7)
    x=st(*[(noise(rng,700,6000,-.45)*.035+noise(rng,150,600,-.3)*.01)*e for _ in 'lr']); return echo(x+drops(rng,70,700,2600,.035),[(.023,.25),(.051,.18),(.093,.1)])
def rain():
    rng=np.random.default_rng(34); e=.85+.15*np.sin(2*np.pi*t/11); x=st(*[(noise(rng,900,9000,-.35)*.04+noise(rng,200,900,-.4)*.014)*e for _ in 'lr']); return x+drops(rng,160,1400,5200,.03,.004,.014)+drops(rng,9,600,1500,.035)
TUBE=((1,1,.9),(2.76,.45,1.8),(5.4,.18,4.5))
def chimes():
    rng=np.random.default_rng(35); x=np.zeros((N,2)); notes=[74,76,79,81,84,86,88]; at=.4
    while at<t[-1]:
        q=at
        for _ in range(rng.integers(2,7)):
            m=notes[rng.integers(7)]; f=440*2**((m-69)/12); v=np.arange(int(4*R))/R
            put(x,q,sum(a*np.sin(2*np.pi*f*r*v)*np.exp(-v*k) for r,a,k in TUBE)*np.minimum(1,v/.002),.2+.6*(m-74)/14,.07*rng.uniform(.3,1)); q+=rng.uniform(.09,.42)
        at=q+rng.uniform(.9,2.6)
    return echo(x,[(.11,.2),(.23,.12)])+leaves(rng,.02)+songs(rng,.008,(2,4))
# ---------- вечер и уют ----------
def fire():
    rng=np.random.default_rng(41); e=.8+.2*np.sin(2*np.pi*t/3.7)+.12*np.sin(2*np.pi*t*1.9); x=st(*[(noise(rng,45,260,-.5)*.05+noise(rng,400,2200,-.8)*.008)*e for _ in 'lr'])
    at=0
    while at<t[-1]: # треск идёт пачками
        for _ in range(rng.integers(1,9)):
            d=rng.uniform(.002,.012); n=int(d*6*R); u=np.arange(n)/R; s=rng.standard_normal(n); s=s-np.convolve(s,np.ones(9)/9,'same')*rng.uniform(0,1); put(x,at+rng.uniform(0,.35),s*np.exp(-u/d),rng.uniform(.25,.75),.02+.16*rng.random()**5)
        at+=rng.exponential(.22)
    for _ in range(9): n=int(.09*R); u=np.arange(n)/R; put(x,rng.uniform(.5,N/R),(np.sin(2*np.pi*rng.uniform(110,190)*u)+.4*rng.standard_normal(n)*np.exp(-u/.006))*np.exp(-u/.02),rng.uniform(.35,.65),.13)
    return echo(x,[(.017,.15),(.037,.1)])
def winrain():
    rng=np.random.default_rng(42); x=st(*[noise(rng,120,900,-.6)*.05+noise(rng,900,3000,-.9)*.012 for _ in 'lr'])
    return echo(x+drops(rng,26,500,1500,.06,.008,.025,.2)+drops(rng,5,260,520,.1,.02,.04,.1),[(.021,.25),(.049,.18),(.083,.1)])
def nightsea(): rng=np.random.default_rng(43); return waves(rng,(5.5,7),.6,1.6,1.8,.7,.1)+crickets()*4
def nightforest():
    rng=np.random.default_rng(44); x=crickets()*.55+leaves(rng,.022); d=np.zeros((N,2))
    for at,pan,g in((2,.25,.04),(9.5,.78,.022),(15.5,.25,.04),(23,.78,.022)): # сова
        for off,dur in((0,.55),(1.0,.18),(1.27,.2),(1.56,.75)):
            n=int(dur*R); u=np.linspace(0,1,n); f=372*(1+.03*np.sin(np.pi*u)); ph=2*np.pi*np.cumsum(f)/R; put(d,at+off,(np.sin(ph)+.1*np.sin(2*ph))*np.sin(np.pi*u)**.7*(1+.06*np.sin(2*np.pi*11*u*dur)),pan,g)
    return x+echo(d,[(.14,.4),(.29,.3),(.47,.2),(.8,.12)])
# ---------- музыка: свои пьесы, такт = кадр ролика ----------
hz=lambda m:440*2**((m-69)/12)
def pluck(m,d,harm=16,beta=.21,dec=1.1,damp=.16,ino=2e-5,att=.002):
    u=np.arange(int(d*R))/R; f=hz(m); s=0
    for k in range(1,harm+1):
        fk=f*k*np.sqrt(1+ino*k*k)
        if fk>12000: break
        s=s+np.sin(2*np.pi*fk*u)*np.sin(np.pi*k*beta)/k*np.exp(-u*(dec*(f/220)**.5+damp*k*k**.6))
    return s*np.minimum(1,u/att)*np.minimum(1,(d-u)/.03)
def bar(m,d,part,att=.002):
    u=np.arange(int(d*R))/R; return sum(a*np.sin(2*np.pi*hz(m)*r*u)*np.exp(-u*k) for r,a,k in part)*np.minimum(1,u/att)*np.minimum(1,(d-u)/.03)
def padn(m,d,harm=5,att=1.,vib=.0025):
    u=np.arange(int(d*R))/R; e=np.minimum(1,u/att)*np.minimum(1,(d-u)/att); s=0
    for j,det in enumerate((.9965,1,1.0035)):
        ph=2*np.pi*hz(m)*det*(u+vib*np.sin(2*np.pi*(4.6+.4*j)*u+j)/30); s=s+sum(np.sin(k*ph)/k**1.5 for k in range(1,harm+1))
    return s*np.sin(e*np.pi/2)**2/3
ROOM_E=[(.037,.2),(.061,.17),(.097,.14),(.151,.11),(.229,.08),(.347,.05)]
def piece(ch,f): # ch: [(бас,[ноты])], f(x,T0,bass,notes,такт,rng)
    x=np.zeros((N,2)); rng=np.random.default_rng(5)
    for b in range(10): f(x,b*SHOT,*ch[b%len(ch)],b,rng)
    return echo(x,ROOM_E)
def guitar():
    def f(x,T,b,n,i,rng):
        q=SHOT/8
        for j,m in enumerate([b,n[0],n[1],n[2],n[3],n[2],n[1],n[2]]): put(x,T+j*q+rng.uniform(0,.012),pluck(m,2.6),.42+.03*j,(.34 if j==0 else .2)*rng.uniform(.85,1.05))
        for at,m in([(1,n[3]+7),(5,n[2]+12)] if i%2 else [(2,n[3]+4)]): put(x,T+at*q,pluck(m,2.2),.62,.13)
    return piece([(43,[55,59,62,67]),(40,[55,59,64,67]),(48,[55,60,64,67]),(50,[57,62,66,69])],f)
def harp():
    def f(x,T,b,n,i,rng):
        up=[b,b+12]+n+[m+12 for m in n]; seq=up+up[-2:2:-1] if i%2==0 else up; q=SHOT*.9/max(len(seq),1)
        for j,m in enumerate(seq): put(x,T+j*q,pluck(m,3.2,10,.45,.7,.35,0,.004),np.clip(.2+(m-40)/70,.1,.9),.17*(1+.25*(j==0)))
    return piece([(41,[60,64,65,69]),(46,[58,62,65,69]),(43,[58,62,65,70]),(48,[58,60,64,67])],f)
def musicbox():
    P=((1,1,2.2),(2.01,.12,4),(4.07,.3,6),(6.3,.1,12)); mel=[[7,4,2,4],[5,2,0,2],[4,0,-1,0],[2,-1,2,5]]
    def f(x,T,b,n,i,rng):
        for j in range(8): put(x,T+j*SHOT/8+rng.uniform(0,.01),bar(n[[0,2,1,2,0,2,3,2][j]]+12,2,P),.35,.07)
        for j,s in enumerate(mel[i%4]): put(x,T+j*SHOT/4,bar(84+s,2.6,P),.6,.15)
    return piece([(48,[60,64,67,72]),(41,[60,65,69,72]),(45,[60,64,69,72]),(43,[59,62,67,71])],f)
def kalimba():
    P=((1,1,3.2),(2.0,.1,6),(5.9,.22,22),(9.1,.06,40)); pat=[(0,0,1),(1.5,2,.7),(2,1,.6),(3,3,.9),(4.5,2,.6),(5,1,.7),(6,3,.8),(7,2,.5)]
    def f(x,T,b,n,i,rng):
        put(x,T,bar(b+12,2.4,P),.5,.26)
        for at,j,g in pat: put(x,T+at*SHOT/8+rng.uniform(0,.012),bar(n[(j+i//2)%4]+12*(i%4==3 and j==3),2,P),.3+.13*j,.19*g)
    return piece([(50,[62,66,69,74]),(47,[62,66,71,74]),(43,[62,67,71,74]),(45,[61,64,69,76])],f)
def strings():
    lead=[76,72,72,71,72,77,76,74,76,72]
    def f(x,T,b,n,i,rng):
        put(x,T,padn(b,SHOT+1.4,6),.5,.17)
        for j,m in enumerate(n): put(x,T,padn(m,SHOT+1.4),.2+.2*j,.085)
        put(x,T+.1,padn(lead[i],SHOT+.9,4,.8,.006),.6,.1)
    return piece([(45,[57,60,64,69]),(41,[57,60,65,69]),(48,[55,60,64,67]),(43,[55,59,62,67])],f)
def lounge():
    def ep(m,d,g): u=np.arange(int(d*R))/R; w=2*np.pi*hz(m)*u; return np.sin(w+1.3*g*np.exp(-2.4*u)*np.sin(w)+.25*np.exp(-14*u)*np.sin(14*w))*np.exp(-1.0*u)*np.minimum(1,u/.004)*np.minimum(1,(d-u)/.05)*(1+.12*np.sin(2*np.pi*4.3*u))
    def f(x,T,b,n,i,rng):
        q=SHOT/8
        for at,m,g in((0,b,.3),(3,b+7,.17),(4,b,.22),(7,b+(2 if i%2 else -1),.14)): put(x,T+at*q,pluck(m,1.1,5,.4,1.6,.8,0,.008),.5,g*1.6)
        for at,g in((0,1),(3.33,.7),(5.33,.5)):
            for j,m in enumerate(n): put(x,T+at*q+.006*j,ep(m,2.4,g),.25+.16*j,.075*g)
        for at,m in([(1.33,n[3]+5),(2,n[3]+2),(6,n[3])] if i%2 else [(6,n[3]+5)]): put(x,T+at*q,ep(m,1.8,.8),.65,.07)
        for j in range(8): k=int(.09*R); s=rng.standard_normal(k); s=np.diff(s,prepend=0)*np.sin(np.pi*np.linspace(0,1,k))**2; put(x,T+(j+(.33 if j%2 else 0))*q,s,.6,.006+.006*(j%4==2)) # щётка, едва слышно
    return piece([(38,[60,64,65,69]),(43,[59,64,65,69]),(36,[59,62,64,67]),(45,[61,64,67,71])],f)
def handpan():
    P=((1,1,1.5),(2,.55,2.2),(3,.3,3),(4.02,.08,8)); sc=[57,58,60,62,64,65,69]; pat=[(0,-1,1),(1,2,.6),(1.5,4,.7),(2.5,5,.6),(3,3,.75),(4,-1,.7),(4.5,6,.8),(5.5,4,.6),(6,2,.7),(7,3,.6)]
    def f(x,T,b,n,i,rng):
        for at,j,g in pat:
            m=b if j<0 else sc[(j+[0,1,-1,2][i%4])%7]; put(x,T+at*SHOT/8+rng.uniform(0,.01),bar(m,2.8,P,.004),.5 if j<0 else .2+.1*j,(.26 if j<0 else .17)*g)
    return piece([(50,[]),(50,[]),(46,[]),(48,[])],f)
def ukulele():
    def f(x,T,b,n,i,rng):
        q=SHOT/8
        for at,up,g in((0,0,1),(2,0,.8),(3,1,.6),(5,1,.7),(6,0,.8),(7,1,.6)):
            for j,m in enumerate(n[::-1] if up else n): put(x,T+at*q+j*.014,pluck(m,.95 if at in(0,6) else .6,9,.3,2.6,.5),.35+.1*j,.12*g)
        for at,m in(((0,n[3]+12),(1,n[1]+12),(2.0,n[2]+12),(4,n[3]+12)) if i%2==0 else ((0,n[2]+12),(3,n[1]+12),(4,n[0]+12))): put(x,T+at*q,bar(m,.8,((1,1,5),(4,.18,14))),.7,.07)
    return piece([(48,[67,60,64,72]),(43,[67,62,67,71]),(45,[69,60,64,72]),(41,[69,60,65,69])],f)
mix=lambda a,ga,b,gb:(lambda:(lambda x,y:x/np.sqrt((x**2).mean())*ga+y/np.sqrt((y**2).mean())*gb)(a(),b()))
S={'surf':(surf,-21),'birds':(birds,-24),'crickets':(crickets,-26),'stream':(stream,-23),'melody':(melody,-20),
 'calm':(calm,-24),'gulls':(gulls,-21),'bigsea':(bigsea,-20),'marina':(marina,-24),
 'forest':(forest,-25),'garden':(garden,-25),'fountain':(fountain,-24),'rain':(rain,-24),'chimes':(chimes,-23),
 'fire':(fire,-24),'winrain':(winrain,-24),'nightsea':(nightsea,-23),'nightforest':(nightforest,-26),
 'guitar':(guitar,-20),'harp':(harp,-20),'musicbox':(musicbox,-22),'kalimba':(kalimba,-20),'strings':(strings,-20),'lounge':(lounge,-20),'handpan':(handpan,-20),'ukulele':(ukulele,-21),
 'pianosea':(mix(melody,1,surf,.45),-20),'guitarfire':(mix(guitar,1,fire,.5),-20),'harpstream':(mix(harp,1,stream,.4),-20),'kalimbabirds':(mix(kalimba,1,birds,.4),-20),'stringsrain':(mix(strings,1,winrain,.5),-20),'ukesea':(mix(ukulele,1,gulls,.4),-20)}
def aac(x):
    p=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(R),'-ac','2','-i','-','-c:a','aac','-b:a','96k','-f','adts','-'],input=x.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True).stdout
    o=[];i=0
    while i<len(p): n=(p[i+3]&3)<<11|p[i+4]<<3|p[i+5]>>5; o.append(p[i:i+n]); i+=n
    return o
THIN=('calm','bigsea','marina','fire','nightsea','lounge') # динамик телефона не играет низ: убираем его, чтобы слышно было остальное
def shelf(x):
    X=np.fft.rfft(x,axis=0); f=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(X*(.25+.75/(1+(170/np.maximum(f,1))**3))[:,None],len(x),axis=0)
def make(k):
    fn,db=S[k]; x=fn(); x=shelf(x) if k in THIN else x; x=x/np.sqrt((x**2).mean())*10**(db/20); x=np.tanh(x*1.05)/1.05
    i=int(.35*R); x[:i]*=np.linspace(0,1,i)[:,None]**2
    if len(sys.argv)>1 and sys.argv[1]!='-':
        import wave; w=wave.open(f'{sys.argv[1]}/{k}.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
    out=aac(x)[:BODY]
    for n in range(3,9):
        e=frames(n)*FR; y=x[:e].copy(); m=int(2.2*R); y[-m:]*=(np.cos(np.linspace(0,np.pi,m))/2+.5)[:,None]; q=aac(y)[:frames(n)]; out+=q[-TAIL:]
    open(f'{dst}/{k}.aac','wb').write(b''.join(out)); return k,len(out),round(np.abs(x).max(),2)
if __name__=='__main__':
    os.makedirs(dst,exist_ok=True); print('BODY',BODY,'TAIL',TAIL,{n:frames(n) for n in range(3,9)})
    with ProcessPoolExecutor(4) as p:
        for r in p.map(make,sys.argv[2:] or list(S)): print(*r)
