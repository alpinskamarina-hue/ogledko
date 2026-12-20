/* Примерна план-схема на имота — общ модул за Огледко Pro (/app/), Owner (/owner/app/) и живата връзка (live.html).
   Схемата рисуваме сами (SVG): стаи и площи задава брокерът/собственикът, ИИ само подсказва по снимките
   (action plan_hints) или чете снимка на стар план (action plan_read). Картинка от ИИ не правим.
   OGFP.svg(plan, {lang, S, mini, sel}) → SVG низ · OGFP.defaults(prop) → план · OGFP.open(cfg) → редактор
   cfg = { prop, fn(body)->Promise<json>, save(patch)->Promise<bool>, done(), purl, rooms (Owner: rooms_by) }
   plan = { v:1, rooms:[{t,a,n?}], var:0..2, furn, area, dims, show, src, at, bw (баня с прозорец) } */
(function(){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const T=s=>window.OG_T?OG_T(s):s;
const LG=()=>['bg','ru','en'].includes(window.OG_LANG)?window.OG_LANG:'bg';
// Room types: name in BG/RU/EN, group (d dry with window, w wet core, c corridor, o outdoor)
const TY={
 livk:{g:'d',bg:'Хол с кухня',ru:'Гостиная с кухней',en:'Living + kitchen'},
 liv:{g:'d',bg:'Хол',ru:'Гостиная',en:'Living room'},
 kit:{g:'d',bg:'Кухня',ru:'Кухня',en:'Kitchen'},
 bed:{g:'d',bg:'Спалня',ru:'Спальня',en:'Bedroom'},
 kid:{g:'d',bg:'Детска',ru:'Детская',en:'Kids room'},
 off:{g:'d',bg:'Кабинет',ru:'Кабинет',en:'Study'},
 bath:{g:'w',bg:'Баня',ru:'Ванная',en:'Bathroom'},
 wc:{g:'w',bg:'Тоалетна',ru:'Туалет',en:'WC'},
 ward:{g:'w',bg:'Гардероб',ru:'Гардероб',en:'Wardrobe'},
 store:{g:'w',bg:'Килер',ru:'Кладовка',en:'Storage'},
 cor:{g:'c',bg:'Коридор',ru:'Коридор',en:'Hallway'},
 ter:{g:'o',bg:'Тераса',ru:'Терраса',en:'Terrace'},
 bal:{g:'o',bg:'Балкон',ru:'Балкон',en:'Balcony'}};
const TL={bg:{st:'Примерна схема · не е в мащаб',sub:'площите по данни на продавача',in:'Вход',m:'м',note:'Схемата е примерна, по описанието и снимките. Точните размери са в документите на имота.',t:'План-схема'},
 ru:{st:'Примерная схема · не в масштабе',sub:'площади со слов продавца',in:'Вход',m:'м',note:'Схема примерная, по описанию и фото. Точные размеры — в документах на квартиру, спросите у брокера.',t:'План-схема'},
 en:{st:'Approximate plan · not to scale',sub:'areas as stated by the seller',in:'Entry',m:'m',note:'This plan is approximate, drawn from the description and photos. Exact sizes are in the property documents.',t:'Floor plan'}};
const COL={livk:'#f6e7df',liv:'#f6e7df',kit:'#f3e3d6',bed:'#efe9dc',kid:'#eee6d8',off:'#ece7dc',bath:'#e4ecea',wc:'#e4ecea',ward:'#ede6d6',store:'#ede6d6',cor:'#f3eee4',ter:'#fbf8f1',bal:'#fbf8f1'};
const ORD={livk:0,liv:0,kit:1,off:2,bed:3,kid:4};
const WORD={bath:0,wc:1,store:2,ward:3};
const tl=lg=>TL[lg]||TL.en;
const rname=(r,lg)=>r.n||(TY[r.t]||TY.liv)[lg]||(TY[r.t]||TY.liv).en;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const r1=v=>Math.round(v*10)/10;

// A first plan from what we already know: rooms (BG count, living room included), area, photo labels, text.
function defaults(p){p=p||{};const n=cl(parseInt(p.rooms)||2,1,8),A=+p.area>0?+p.area:n*32;
 const labels=Object.values(p.rooms_by||{}).map(x=>String(x).toLowerCase()),txt=((p.extra||'')+' '+(p.desc_bg||'')+' '+(p.desc_ru||'')).toLowerCase();
 const out=labels.includes('тераса')||/терас|лодж|loggia|terrace/.test(txt)?'ter':/балкон|balcon/.test(txt)?'bal':'';
 const net=A*.84,rooms=[];const bath=n>=3?6:5,wc=n>=4?2:0,cor=Math.max(4,Math.round(net*.1));
 const dry=Math.max(12,net-bath-wc-cor),beds=n-1;const ls=beds?({1:.58,2:.42,3:.34}[beds]||.28):1;
 rooms.push({t:'livk',a:Math.round(dry*ls)});
 for(let i=0;i<beds;i++){const share=(dry*(1-ls))/beds;rooms.push({t:'bed',a:Math.round(beds>1&&i===0?share*1.15:beds>1?share*(1-.15/(beds-1)):share)})}
 rooms.push({t:'bath',a:bath});if(wc)rooms.push({t:'wc',a:wc});rooms.push({t:'cor',a:cor});
 if(out)rooms.push({t:out,a:out==='ter'?7:4});
 return {v:1,rooms,var:0,furn:1,area:1,dims:1,show:1,src:'auto',bw:0}}

// ── layout: meters, y down. Returns rooms with x,y,w,h + side of the window wall ──
function layout(pl){
 const R=(pl.rooms||[]).filter(r=>TY[r.t]).map((r,i)=>({...r,i,a:Math.max(+r.a||0,1)}));
 const dry=R.filter(r=>TY[r.t].g==='d'),wet=R.filter(r=>TY[r.t].g==='w'),cor=R.find(r=>r.t==='cor'),out=R.filter(r=>TY[r.t].g==='o');
 if(!dry.length)dry.push({t:'livk',a:20,i:-1});
 const sum=a=>a.reduce((s,r)=>s+r.a,0),sW=sum(wet);
 const placed=[];let W,Dt,Db=0,cy,cd,x0=0,dbl=dry.length>=4;
 const top=dbl?dry.filter(r=>['livk','liv','kit'].includes(r.t)):dry,bot=dbl?dry.filter(r=>!['livk','liv','kit'].includes(r.t)):[];
 if(dbl&&!top.length)top.push(bot.shift());
 if(dbl&&!bot.length)bot.push(top.pop());
 // balance the two rows: move bedrooms up while it makes them closer in area
 if(dbl){const sm=a=>a.reduce((q,r)=>q+r.a,0);let g=true;while(g&&bot.length>1){g=false;const c=bot[bot.length-1],d0=Math.abs(sm(top)+sW-sm(bot)),d1=Math.abs(sm(top)+sW+c.a-(sm(bot)-c.a));if(d1<d0){top.push(bot.pop());g=true}}}
 const sT=sum(top)+sW,sB=sum(bot);
 if(dbl){W=Math.max(sT/4.2,sB/4.2,6);Dt=cl(sT/W,3,5.8);Db=cl(sB/W,3,5.8)}
 else{Dt=cl(Math.sqrt(sT/2.4),3.2,5.6)}
 const ww=wet.length?Math.max(1.5,sW/Dt):0;
 const row=(list,y,D,side,wid)=>{let x=0;const tot=sum(list);list.forEach(r=>{const w=Math.max(2.2,wid*r.a/tot);placed.push({...r,x,y,w,h:D,side});x+=w});return x};
 if(dbl){const wt=row(top,0,Dt,'t',W-ww),wb=row(bot,Dt+0,Db,'b',W);W=Math.max(wt+ww,wb)}
 else{const wd=row(top,0,Dt,'t',sum(top)/Dt);W=wd+ww}
 // wet column at the right end of the top row, stacked from the corridor up
 if(wet.length){const ws=[...wet].sort((a,b)=>(WORD[a.t]??9)-(WORD[b.t]??9));let y=Dt;const k=Dt/ws.reduce((s,r)=>s+r.a/ww,0);
  ws.forEach(r=>{const h=r.a/ww*k;y-=h;placed.push({...r,x:W-ww,y,w:ww,h,side:'w'})})}
 // stretch the last room of a short row so both rows end at W
 const fit=s=>{const rr=placed.filter(r=>r.side===s);if(!rr.length)return;const end=s==='t'?W-ww:W,last=rr.reduce((m,r)=>r.x>m.x?r:m);last.w=Math.max(last.w,end-last.x)};fit('t');fit('b');
 const liv=placed.find(r=>r.side==='t'&&r.x===0)||placed[0];
 if(dbl){cd=cor?cl(cor.a/W,1.1,2):1.2;cy=Dt;placed.filter(r=>r.side==='b').forEach(r=>r.y=Dt+cd);x0=0;
  if(cor)placed.push({...cor,x:0,y:cy,w:W,h:cd,side:'c'})}
 else if(cor){x0=Math.max(0,Math.min(liv.x+liv.w-1.6,W-cor.a/1.2));cd=cl(cor.a/(W-x0),1.1,2.4);cy=Dt;placed.push({...cor,x:x0,y:cy,w:W-x0,h:cd,side:'c'})}
 const H=dbl?Dt+cd+Db:Dt+(cor?cd:0);
 // outdoor: first one under the living room (in the notch) or above it; next ones above/below bedrooms
 const outs=[];out.forEach((r,j)=>{let host,pos;
  if(j===0&&!dbl&&cor&&x0>=1.6){const d=cl(r.a/x0,1,2.2);outs.push({...r,x:0,y:Dt,w:x0,h:d,side:'o',host:liv,wall:'b'});return}
  if(j===0){host=liv;pos='t'}else{host=placed.filter(q=>q.side===(dbl?'b':'t')&&q!==liv)[j-1]||liv;pos=dbl&&host.side==='b'?'b':'t'}
  const w=Math.min(host.w-.4,Math.max(2,r.a/1.4)),d=cl(r.a/w,1,2);outs.push({...r,x:host.x+(host.w-w)/2,y:pos==='t'?-d:H,w,h:d,side:'o',host,wall:pos})});
 return {W,H,Dt,dbl,x0,cy,cd:cor?cd:0,cor:!!cor,rooms:placed,outs,ww}}

// ── geometry helpers ──
function wallSegs(rooms){// exterior wall pieces: room edges not shared with another room
 const segs=[];const E=(r)=>[[r.x,r.y,r.x+r.w,r.y],[r.x,r.y+r.h,r.x+r.w,r.y+r.h],[r.x,r.y,r.x,r.y+r.h],[r.x+r.w,r.y,r.x+r.w,r.y+r.h]];
 const eq=(a,b)=>Math.abs(a-b)<.02;
 rooms.forEach(r=>E(r).forEach(([x1,y1,x2,y2])=>{const hz=eq(y1,y2);let iv=[[hz?x1:y1,hz?x2:y2]];
  rooms.forEach(o=>{if(o===r)return;E(o).forEach(([a1,b1,a2,b2])=>{const oh=eq(b1,b2);if(oh!==hz)return;if(hz?!eq(b1,y1):!eq(a1,x1))return;
   const s=hz?a1:b1,e=hz?a2:b2;iv=iv.flatMap(([p,q])=>{if(e<=p+.01||s>=q-.01)return [[p,q]];const res=[];if(s>p+.01)res.push([p,s]);if(e<q-.01)res.push([e,q]);return res})})});
  iv.forEach(([p,q])=>segs.push(hz?[p,y1,q,y1]:[x1,p,x1,q]))}));
 return segs}
const inner=(a,b)=>{// shared wall between two rooms → [x1,y1,x2,y2] or null
 const e=.02;if(Math.abs(a.y+a.h-b.y)<e||Math.abs(b.y+b.h-a.y)<e){const y=Math.abs(a.y+a.h-b.y)<e?b.y:a.y,s=Math.max(a.x,b.x),q=Math.min(a.x+a.w,b.x+b.w);return q-s>.6?[s,y,q,y]:null}
 if(Math.abs(a.x+a.w-b.x)<e||Math.abs(b.x+b.w-a.x)<e){const x=Math.abs(a.x+a.w-b.x)<e?b.x:a.x,s=Math.max(a.y,b.y),q=Math.min(a.y+a.h,b.y+b.h);return q-s>.6?[x,s,x,q]:null}return null};

// ── SVG ──
function svg(pl,o){o=Object.assign({lang:LG(),S:44,mini:false,sel:-1,stamp:true},o||{});pl=pl||{};const lg=TL[o.lang]?o.lang:'en',L=tl(lg);
 const Lo=layout(pl),S=o.S,mini=o.mini,fx=pl.var===1,fy=pl.var===2,furn=pl.furn!==0&&!mini,area=pl.area!==0,dims=pl.dims!==0&&!mini;
 const top=Math.min(0,...Lo.outs.map(r=>r.y)),bot=Math.max(Lo.H,...Lo.outs.map(r=>r.y+r.h));const H=bot-top,W=Lo.W;
 const ml=mini?4:(dims?56:44),mt=mini?4:(dims?34:22),mr=mini?4:64,mb=mini?4:(o.stamp?(S<35?40:52):14);
 const X=x=>ml+(fx?W-x:x)*S,Y=y=>mt+(fy?bot-y:y-top)*S;
 const ink='#1b1a17',red='#c8102e',thin='#8a8174',paper='#fffdf8';
 let s='';const L_=(x1,y1,x2,y2,st)=>s+=`<line x1="${X(x1).toFixed(1)}" y1="${Y(y1).toFixed(1)}" x2="${X(x2).toFixed(1)}" y2="${Y(y2).toFixed(1)}" ${st}/>`;
 const RC=(x,y,w,h,st)=>{const a=X(x),b=X(x+w),c=Y(y),d=Y(y+h);s+=`<rect x="${Math.min(a,b).toFixed(1)}" y="${Math.min(c,d).toFixed(1)}" width="${Math.abs(b-a).toFixed(1)}" height="${Math.abs(d-c).toFixed(1)}" ${st}/>`};
 const CI=(x,y,r,st)=>s+=`<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="${(r*S).toFixed(1)}" ${st}/>`;
 const ow=.22*S,iw=.12*S;
 // floors
 Lo.outs.forEach(r=>{RC(r.x,r.y,r.w,r.h,`fill="#fbf8f1"`);if(!mini)for(let x=r.x+.3;x<r.x+r.w;x+=.3)L_(x,r.y,x,r.y+r.h,`stroke="#e6dccb" stroke-width="1"`)});
 Lo.rooms.forEach(r=>RC(r.x,r.y,r.w,r.h,`fill="${r.i===o.sel?'#fde3e6':COL[r.t]}" data-fpr="${r.i}"`));
 // local frame: u along the room, v away from the window wall
 const lf=r=>{const t=r.side!=='b';return (u,v)=>[r.x+u,t?r.y+v:r.y+r.h-v]};
 const fs=`fill="none" stroke="${thin}" stroke-width="1.2"`;
 const fR=(f,u,v,w,h)=>{const [a,b]=f(u,v),[c,d]=f(u+w,v+h);RC(Math.min(a,c),Math.min(b,d),Math.abs(c-a),Math.abs(d-b),fs)};
 const fC=(f,u,v,r)=>{const [a,b]=f(u,v);CI(a,b,r,fs)};
 if(furn){Lo.rooms.forEach(r=>{const f=lf(r),w=r.w,h=r.h;
  if(r.t==='livk'||r.t==='kit'){const kh=Math.min(3.2,h-.9);fR(f,.1,.3,.6,kh);fR(f,.2,.8,.4,.5);fC(f,.4,kh-.5,.12);fC(f,.4,kh-.15,.12);
   if(r.t==='kit'&&w>2.6)fR(f,.7,.1,Math.min(1.6,w-1.2),.6);
   if(w>3.6){const cx=Math.min(2.1,w*.32),cy=h*.52;fC(f,cx,cy,.5);[[0,-.85],[0,.85],[-.85,0],[.85,0]].forEach(([a,b])=>fR(f,cx+a-.2,cy+b-.2,.4,.4))}}
  if(r.t==='livk'&&w>4.4||r.t==='liv'){const sw=Math.min(2.4,w*.42),su=r.t==='liv'?(w-sw)/2:w-sw-.4;fR(f,su,h-1,sw,.85);fR(f,su,h-.4,sw,.25);fR(f,su+sw/2-.5,h-2,1,.55)}
  if(r.t==='bed'){if(w>=2.7){const u=(w-1.6)/2;fR(f,u,.35,1.6,2);fR(f,u+.15,.45,.6,.35);fR(f,u+.85,.45,.6,.35);fR(f,u-.55,.4,.42,.42);fR(f,u+1.73,.4,.42,.42)}else{fR(f,.15,.35,.95,2);fR(f,.25,.45,.75,.35)}}
  if(r.t==='kid'){fR(f,.15,.35,.95,2);fR(f,w-1.3,.15,1.15,.6)}
  if(r.t==='off'){fR(f,(w-1.4)/2,.2,1.4,.65);fC(f,w/2,1.25,.25)}
  if(r.t==='bath'){const tw=Math.min(1.5,w-.2);if(h>2.2&&tw>1.2)RC(r.x+.1,r.y+.1,tw,.7,fs);else RC(r.x+.1,r.y+.1,.8,.8,fs);s+=`<ellipse cx="${X(r.x+w-.35).toFixed(1)}" cy="${Y(r.y+h-.6).toFixed(1)}" rx="${(.2*S).toFixed(1)}" ry="${(.28*S).toFixed(1)}" ${fs}/>`;if(h>2)RC(r.x+.1,r.y+h-1.2,.5,.45,fs)}
  if(r.t==='wc'){s+=`<ellipse cx="${X(r.x+w/2).toFixed(1)}" cy="${Y(r.y+.45).toFixed(1)}" rx="${(.2*S).toFixed(1)}" ry="${(.28*S).toFixed(1)}" ${fs}/>`}
  if(r.t==='ward'||r.t==='store')RC(r.x+.1,r.y+.1,w-.2,.5,fs)});
  Lo.outs.forEach(r=>{if(r.w>3){const v=r.y+r.h/2;CI(r.x+.55,v,.24,fs);CI(r.x+1.2,v,.2,fs);CI(r.x+1.85,v,.24,fs)}})}
 // walls
 const segs=wallSegs(Lo.rooms);
 Lo.rooms.forEach(r=>RC(r.x,r.y,r.w,r.h,`fill="none" stroke="${ink}" stroke-width="${iw.toFixed(1)}"`));
 segs.forEach(([a,b,c,d])=>L_(a,b,c,d,`stroke="${ink}" stroke-width="${ow.toFixed(1)}" stroke-linecap="square"`));
 // terrace railing on its free sides
 Lo.outs.forEach(r=>{const pts=r.wall==='b'?[[r.x,r.y],[r.x,r.y+r.h],[r.x+r.w,r.y+r.h],[r.x+r.w,Math.max(r.y,Lo.H)]]:r.wall==='t'?[[r.x,r.y+r.h],[r.x,r.y],[r.x+r.w,r.y],[r.x+r.w,r.y+r.h]]:[[r.x,r.y],[r.x,r.y+r.h],[r.x+r.w,r.y+r.h],[r.x+r.w,r.y]];
  s+=`<polyline points="${pts.map(([x,y])=>X(x).toFixed(1)+','+Y(y).toFixed(1)).join(' ')}" fill="none" stroke="${ink}" stroke-width="${mini?1:1.6}" stroke-dasharray="${mini?'2 2':'5 3'}"/>`});
 // openings
 const gap=(x1,y1,x2,y2,w,c)=>L_(x1,y1,x2,y2,`stroke="${c||paper}" stroke-width="${(w+2).toFixed(1)}"`);
 const win=(x1,y1,x2,y2)=>{gap(x1,y1,x2,y2,ow);const hz=Math.abs(y1-y2)<.01,d=.22*.28;
  [[-d],[d]].forEach(([k])=>L_(hz?x1:x1+k,hz?y1+k:y1,hz?x2:x2+k,hz?y2+k:y2,`stroke="${ink}" stroke-width="1"`));L_(x1,y1,x2,y2,`stroke="${red}" stroke-width="${mini?1:1.6}"`);
  [[x1,y1],[x2,y2]].forEach(([x,y])=>L_(hz?x:x-.1,hz?y-.1:y,hz?x:x+.1,hz?y+.1:y,`stroke="${ink}" stroke-width="1.2"`))};
 const door=(wl,p,len,into,w)=>{// wl:[x1,y1,x2,y2] wall line, p: start along it, into: point inside the room it swings into
  const hz=Math.abs(wl[1]-wl[3])<.01,[hx,hy]=hz?[p,wl[1]]:[wl[0],p],[ex,ey]=hz?[p+len,hy]:[hx,p+len];gap(hx,hy,ex,ey,w);if(mini)return;
  const sg=hz?Math.sign(into[1]-hy)||1:Math.sign(into[0]-hx)||1,[lx,ly]=hz?[hx,hy+sg*len]:[hx+sg*len,hy];
  const a=[X(hx),Y(hy)],b=[X(lx),Y(ly)],c=[X(ex),Y(ey)];const cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  s+=`<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)} A${(len*S).toFixed(1)} ${(len*S).toFixed(1)} 0 0 ${cr>0?0:1} ${c[0].toFixed(1)} ${c[1].toFixed(1)}" fill="none" stroke="${red}" stroke-width="1.2"/>`};
 const cor=Lo.rooms.find(r=>r.side==='c'),liv=Lo.rooms.find(r=>r.side==='t'&&r.x===0);
 // windows on the outside wall of every dry room (not where a terrace hangs: there it is a glass door)
 Lo.rooms.filter(r=>r.side==='t'||r.side==='b').forEach(r=>{const wy=r.side==='t'?r.y:r.y+r.h;const busy=Lo.outs.filter(q=>q.host===r&&(q.wall==='t'?r.side==='t':q.wall==='b'&&r.side==='b'&&!(q.wall==='b'&&!Lo.dbl)));
  const n=(r.t==='livk'||r.t==='liv')&&r.w>4.6?2:1,ww=Math.min(1.5,r.w*.42);for(let k=0;k<n;k++){const cx=r.x+r.w*(k+1)/(n+1);win(cx-ww/2,wy,cx+ww/2,wy)}
  busy.forEach(q=>{const cx=q.x+q.w/2,w=Math.min(1.2,q.w*.5),gy=q.wall==='t'?q.y+q.h:q.y;win(cx-w/2,gy,cx+w/2,gy)})});
 Lo.outs.filter(q=>q.wall==='b'&&!Lo.dbl).forEach(q=>{const w=Math.min(1.3,q.w*.45),cx=q.x+q.w*.45;win(cx-w/2,q.y,cx+w/2,q.y)});
 // wet rooms: window on the outer wall if asked (bath) — the right wall of the wet column
 if(pl.bw){const b=Lo.rooms.find(r=>r.t==='bath');if(b&&b.h>1.2){const cy=b.y+b.h/2;win(W,cy-.45,W,cy+.45)}}
 // doors
 Lo.rooms.forEach(r=>{if(r.side==='c')return;
  if(cor){const sh=inner(r,cor);if(sh){const hz=Math.abs(sh[1]-sh[3])<.01,s0=hz?sh[0]:sh[1],s1=hz?sh[2]:sh[3];
    if(r.t==='livk'||r.t==='liv'){const len=Math.min(1.4,s1-s0-.2);gap(sh[0]+(hz?s1-s0-len-.1:0),sh[1]+(hz?0:s1-s0-len-.1),hz?sh[0]+s1-s0-.1:sh[0],hz?sh[1]:sh[1]+s1-s0-.1,iw);return}
    const len=r.side==='w'?Math.min(.75,s1-s0-.2):.8;door(sh,Math.max(s0+.1,s1-len-.25),len,[r.x+r.w/2,r.y+r.h/2],iw);return}}
  // no corridor wall: open into the neighbour toward the living room
  const nb=Lo.rooms.filter(q=>q!==r&&q.side!=='c'&&inner(r,q)).sort((a,b)=>(a.t==='livk'||a.t==='liv'?-1:0)-(b.t==='livk'||b.t==='liv'?-1:0)||(a.side==='w')-(b.side==='w'))[0];
  if(nb&&r!==liv){const sh=inner(r,nb),hz=Math.abs(sh[1]-sh[3])<.01,s0=hz?sh[0]:sh[1],s1=hz?sh[2]:sh[3];if(r.t==='kit'&&nb.t!=='bed'){gap(hz?s0+.2:sh[0],hz?sh[1]:s0+.2,hz?Math.min(s1-.2,s0+1.4):sh[0],hz?sh[1]:Math.min(s1-.2,s0+1.4),iw);return}
   door(sh,s0+.15,Math.min(.75,s1-s0-.3),[r.x+r.w/2,r.y+r.h/2],iw)}});
 // entry: the far end of the corridor (outside wall), else the living room's back wall
 let ent=null;if(cor){const ex=fx?cor.x:cor.x+cor.w;const right=segs.some(([a,b,c,d])=>Math.abs(a-(cor.x+cor.w))<.02&&Math.abs(a-c)<.02&&b<cor.y+cor.h-.3&&d>cor.y+.3);
  if(right){const y0=cor.y+(cor.h-.9)/2;door([cor.x+cor.w,cor.y,cor.x+cor.w,cor.y+cor.h],y0,.9,[cor.x+cor.w-1,y0],ow);ent=[cor.x+cor.w,y0+.45,'r']}
  else{const x1=cor.x+cor.w-1.3;door([cor.x,cor.y+cor.h,cor.x+cor.w,cor.y+cor.h],x1,.9,[x1,cor.y],ow);ent=[x1+.45,cor.y+cor.h,'b']}}
 else if(liv){const x1=liv.x+liv.w-1.3,y=liv.y+liv.h;door([liv.x,y,liv.x+liv.w,y],x1,.9,[x1,liv.y],ow);ent=[x1+.45,y,'b']}
 if(ent&&!mini){const [ex,ey,k]=ent;const px=X(ex),py=Y(ey);const dx=k==='r'?(fx?-1:1)*14:0,dy=k==='b'?(fy?-1:1)*14:0;const cx=px+dx,cy=py+dy;
  s+=`<path d="M${cx} ${cy-6} L${cx+6} ${cy} L${cx} ${cy+6} L${cx-6} ${cy} Z" fill="${red}"/>`;
  if(S>=30)s+=`<text x="${cx+(k==='r'?(fx?-10:10):0)}" y="${cy+(k==='b'?(fy?-10:18):4)}" text-anchor="${k==='r'?(fx?'end':'start'):'middle'}" font-family="Manrope,sans-serif" font-weight="800" font-size="11" fill="${red}">${esc(L.in)}</text>`}
 // labels
 if(!mini){[...Lo.rooms,...Lo.outs].forEach(r=>{const nm=rname(r,lg),big=r.w>=2.4&&r.h>=2.2,mid=r.w>=2.4&&r.h>=1.1;let fz=big?cl(S*.3,9.5,17):mid?cl(S*.25,8.5,14):cl(S*.21,7,12);
  const fit=(t,z)=>t.length*z*.62<=r.w*S-6;if(!fit(nm,fz))fz=Math.max(7,(r.w*S-6)/(nm.length*.62));const showN=fit(nm,fz);
  let u=r.w/2,v=r.h/2;if(r.t==='livk')u=r.w*.62,v=r.h*.36;if(r.t==='liv')v=r.h*.3;if(r.side==='o'&&r.w>3)u=r.w*.66;if(r.t==='bed'&&r.h>3.1)v=Math.min(r.h-.7,2.95);if(r.t==='kid'&&r.h>3)v=2.8;
  const [x,y]=r.side==='b'?[r.x+u,r.y+r.h-v]:[r.x+u,r.y+v];const px=X(x);let py=Y(y)+(area&&showN?-fz*.15:fz*.35);if(r.side==='b'&&(r.t==='bed'||r.t==='kid')&&r.h>3)py+=(fy?1:-1)*fz*1.2;
  if(showN)s+=`<text x="${px.toFixed(1)}" y="${py.toFixed(1)}" text-anchor="middle" font-family="Unbounded,Manrope,sans-serif" font-weight="600" font-size="${fz.toFixed(1)}" fill="${ink}" pointer-events="none">${esc(nm)}</text>`;
  if(area)s+=`<text x="${px.toFixed(1)}" y="${(showN?py+fz*1.3:py).toFixed(1)}" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="800" font-size="${Math.max(7.5,fz).toFixed(1)}" fill="${red}" pointer-events="none">${esc(String(r1(r.a)).replace('.',lg==='en'?'.':','))} м²</text>`})}
 // dimensions
 if(dims){const dy=mt-16,ln=(x1,y1,x2,y2)=>s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${thin}" stroke-width="1"/>`;
  const a=ml,b=ml+W*S;ln(a,dy,b,dy);ln(a,dy-5,a,dy+5);ln(b,dy-5,b,dy+5);const tw=`≈ ${String(Math.round(W*2)/2).replace('.',lg==='en'?'.':',')} ${L.m}`;
  s+=`<rect x="${(a+b)/2-28}" y="${dy-9}" width="56" height="18" fill="${paper}"/><text x="${(a+b)/2}" y="${dy+4}" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="700" font-size="11.5" fill="#6b6155">${tw}</text>`;
  const dx=ml-18,c=Y(fy?Lo.H:0),d=Y(fy?0:Lo.H);ln(dx,c,dx,d);ln(dx-5,c,dx+5,c);ln(dx-5,d,dx+5,d);
  s+=`<text transform="translate(${dx+4},${(c+d)/2}) rotate(-90)" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="700" font-size="11.5" fill="#6b6155" stroke="${paper}" stroke-width="6" style="paint-order:stroke">≈ ${String(Math.round(Lo.H*2)/2).replace('.',lg==='en'?'.':',')} ${L.m}</text>`}
 // stamp (always)
 if(!mini&&o.stamp){const sy=mt+H*S+14,sh=S<35?24:32,tf=S<35?9.5:11.5,ty=S<35?16:21,sw=W*S;
  s+=`<g transform="translate(${ml},${sy})"><rect width="${sw}" height="${sh}" rx="8" fill="#fff" stroke="#e4dccb"/>`;
  for(let i=0;i<5;i++)s+=`<path d="M${10+i*7} ${sh/2-2.5} l5 5 m0 -5 l-5 5" stroke="${red}" stroke-width="1.4"/>`;
  s+=`<text x="50" y="${ty}" font-family="Unbounded,Manrope,sans-serif" font-weight="600" font-size="${tf}" fill="${ink}">${esc(L.st)}</text>`;
  const mw=50+L.st.length*tf*.66,sub=sw>mw+(L.sub.length+15)*6.2+24?L.sub+' · ogledko.app':L.sub;if(sw>mw+sub.length*6.2+24)s+=`<text x="${sw-12}" y="${ty}" text-anchor="end" font-family="Manrope,sans-serif" font-weight="600" font-size="11" fill="#6b6155">${esc(sub)}</text>`;s+='</g>'}
 const w=ml+W*S+mr,h=mt+H*S+mb;
 return `<svg class="ogfp-svg" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" width="100%" style="display:block;max-width:${w.toFixed(0)}px;margin:auto" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(L.st)}"><rect width="100%" height="100%" fill="${paper}"/>${s}</svg>`}

// ── PNG (for WhatsApp/Viber) ──
async function png(pl,lang){const t=svg(pl,{lang,S:60});const img=new Image();const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(t);
 await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});const m=t.match(/viewBox="0 0 (\d+) (\d+)"/);const w=+m[1]*2,h=+m[2]*2;
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fffdf8';x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);
 return await new Promise(r=>c.toBlob(r,'image/png'))}

// ── dictionary for the editor (BG source → RU, EN) ──
window.OG_ADD&&OG_ADD({
 'План-схема':['План-схема','Floor plan'],'Примерна план-схема':['Примерная план-схема','Approximate floor plan'],
 'Направете красив чертеж на имота за минута. Стаите и площите са ваши, Рада само подсказва по снимките.':['Сделайте красивый чертёж квартиры за минуту. Комнаты и площади ваши, Рада только подсказывает по фото.','Make a neat drawing of the home in a minute. Rooms and areas are yours, Rada only gives hints from the photos.'],
 'Направи план-схема':['Сделать план-схему','Make a floor plan'],'Промени схемата':['Изменить схему','Edit plan'],'Свали PNG':['Скачать PNG','Download PNG'],
 'Показва се в обявата':['Показывается в объявлении','Shown in the listing'],'Скрита от клиентите':['Скрыта от клиентов','Hidden from clients'],
 '1. Стаи':['1. Комнаты','1. Rooms'],'2. Подсказки по снимките':['2. Подсказки по фото','2. Hints from photos'],'3. Схема':['3. Схема','3. Plan'],
 'Попълнихме по имота. Поправете площите, ако знаете по-точно.':['Мы заполнили по объекту. Поправьте площади, если знаете точнее.','We filled this in from the listing. Correct the areas if you know them better.'],
 'Сума на стаите':['Сумма комнат','Rooms total'],'от':['из','of'],'по документи':['по документам','in the documents'],'останалото: стени и общи части':['остальное: стены и общие части','the rest: walls and common parts'],
 '+ Стая':['+ Комната','+ Room'],'Свое име':['Название','Name'],'Махни':['Убрать','Remove'],
 'Кухнята е отворена към хола':['Кухня открыта в гостиную','The kitchen is open to the living room'],'Отделна кухня':['Отдельная кухня','Separate kitchen'],
 'Банята има прозорец':['В ванной есть окно','The bathroom has a window'],'Има тераса':['Есть терраса','There is a terrace'],'Има балкон':['Есть балкон','There is a balcony'],
 'Отделна тоалетна':['Отдельный туалет','Separate WC'],'Има гардеробна или килер':['Есть гардероб или кладовка','There is a walk-in wardrobe or storage'],
 'Рада, погледни снимките':['Рада, посмотри фото','Rada, look at the photos'],'Гледам снимките…':['Смотрю фото…','Looking at the photos…'],
 'Рада погледна снимките. Проверете отметките.':['Рада посмотрела фото. Проверьте отметки.','Rada looked at the photos. Check the ticks.'],
 'по снимките':['по фото','from photos'],'Около 1 цент. Снимките не се публикуват никъде.':['Около 1 цента. Фото никуда не публикуются.','About 1 cent. The photos are not published anywhere.'],
 'Качете снимки на имота, за да получите подсказки.':['Загрузите фото объекта, чтобы получить подсказки.','Upload photos of the home to get hints.'],
 'Имате стар план от нотариалния акт или от строителя?':['Есть старый план из нотариального акта или от застройщика?','Have an old plan from the notary deed or the developer?'],
 'Снимайте го и ИИ ще го прочете: стаи и площи. После проверете.':['Сфотографируйте его — ИИ прочитает комнаты и площади. Потом проверьте.','Take a photo and AI will read the rooms and areas. Then check them.'],
 'Качи снимка на плана':['Загрузить фото плана','Upload a photo of the plan'],'Чета плана…':['Читаю план…','Reading the plan…'],
 'Разпознах стаите от плана. Проверете площите.':['Распознала комнаты с плана. Проверьте площади.','I read the rooms from the plan. Check the areas.'],
 'Това не прилича на план. Снимайте го отгоре, на светло.':['Это не похоже на план. Сфотографируйте сверху, при хорошем свете.','This does not look like a plan. Shoot it from above, in good light.'],
 'Разположение':['Расположение','Layout'],'Натиснете две стаи, за да ги размените.':['Нажмите две комнаты, чтобы поменять их местами.','Tap two rooms to swap them.'],
 'Мебели':['Мебель','Furniture'],'Площи на стаите':['Площади комнат','Room areas'],'Размери (≈)':['Размеры (≈)','Dimensions (≈)'],'Показвай в обявата':['Показывать в объявлении','Show in the listing'],
 'На схемата винаги стои „Примерна схема, не е в мащаб“. Тази бележка не може да се махне.':['На схеме всегда стоит «Примерная схема, не в масштабе». Убрать эту пометку нельзя.','The plan always says “Approximate plan, not to scale”. This note cannot be removed.'],
 'Запази':['Сохранить','Save'],'Затвори':['Закрыть','Close'],'Изтрий схемата':['Удалить схему','Delete plan'],'Схемата е запазена':['Схема сохранена','Plan saved'],'Схемата е изтрита':['Схема удалена','Plan deleted'],
 'Първо запазете имота.':['Сначала сохраните объект.','Save the listing first.'],'Не се получи. Опитайте отново.':['Не получилось. Попробуйте ещё раз.','That did not work. Please try again.'],
 'Вариант':['Вариант','Option'],'Размених стаите':['Поменяла комнаты местами','Rooms swapped'],'Изберете стая от същия вид: жилищна с жилищна, баня с баня.':['Выберите комнату того же вида: жилую с жилой, ванную с ванной.','Pick a room of the same kind: living with living, bathroom with bathroom.'],
 'Нова':['Новое','New']});

// ── editor ──
const ST={cfg:null,pl:null,sel:-1,busy:'',hint:null,msg:''};
const TYPE_LIST=['livk','liv','kit','bed','kid','off','bath','wc','ward','store','cor','ter','bal'];
const ADD=['bed','bath','wc','store','off','bal'];
function css(){if(document.getElementById('ogfp-css'))return;const st=document.createElement('style');st.id='ogfp-css';st.textContent=`
.ogfp-ov{position:fixed;inset:0;z-index:2000;background:rgba(27,26,23,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px}
.ogfp{width:min(1120px,100%);background:var(--linen-50,#fbf8f1);color:var(--ink-900,#1b1a17);border-radius:18px;box-shadow:0 30px 60px -10px rgba(0,0,0,.5);font:15px/1.45 var(--font-text,Manrope,sans-serif)}
.ogfp-h{display:flex;align-items:center;gap:10px;padding:16px 20px;border-bottom:1px solid var(--linen-300,#e4dccb)}.ogfp-h b{font:700 19px var(--font-display,Unbounded,sans-serif);flex:1}
.ogfp-x{border:0;background:none;font-size:26px;line-height:1;cursor:pointer;color:var(--ink-500,#6b6155);padding:4px 8px}
.ogfp-b{display:grid;grid-template-columns:minmax(300px,420px) 1fr;gap:22px;padding:18px 20px 22px}
@media(max-width:820px){.ogfp-b{grid-template-columns:1fr}.ogfp-b>div:last-child{order:-1}.ogfp-ov{padding:0}.ogfp{border-radius:0;min-height:100%}}
.ogfp h4{font:700 15px var(--font-display,Unbounded,sans-serif);margin:16px 0 4px}.ogfp h4:first-child{margin-top:0}
.ogfp .mu{color:var(--ink-500,#6b6155);font-size:13px}
.ogfp-rm{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) 72px 26px;gap:6px;align-items:center;background:#fff;border:1px solid var(--linen-300,#e4dccb);border-radius:12px;padding:6px 8px;margin-top:6px}
.ogfp-rm.sel{border-color:var(--red-600,#c8102e);box-shadow:0 0 0 2px var(--red-100,#fde3e6)}
.ogfp-rm select,.ogfp-rm input{font:600 13.5px var(--font-text,Manrope);border:1px solid var(--linen-300,#e4dccb);border-radius:8px;padding:6px 6px;background:#fff;color:inherit;min-width:0;width:100%}
.ogfp-rm input[type=number]{text-align:right;font-weight:800}
.ogfp-rm button{border:0;background:none;font-size:20px;color:var(--ink-400,#8a8174);cursor:pointer}
@media(max-width:420px){.ogfp-rm{grid-template-columns:1fr 70px 26px}.ogfp-rm input[type=text]{display:none}}
.ogfp-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.ogfp-chip{border:1.5px dashed var(--linen-400,#cfc4b0);background:#fff;border-radius:999px;padding:5px 11px;font:700 13px var(--font-text,Manrope);color:var(--ink-700,#3a332b);cursor:pointer}
.ogfp-sum{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--ink-500,#6b6155);margin-top:8px}.ogfp-sum b{color:var(--ink-900,#1b1a17)}
.ogfp-q{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--linen-200,#ece5d8);font-weight:700;font-size:14px;cursor:pointer}
.ogfp-q small{font-weight:700;font-size:11px;color:var(--red-700,#a00d25);background:var(--red-50,#fdf1f2);border-radius:999px;padding:2px 8px}
.ogfp-tg{width:36px;height:21px;border-radius:999px;background:var(--linen-400,#cfc4b0);position:relative;flex:none;margin-left:auto}.ogfp-tg::after{content:"";position:absolute;top:3px;left:3px;width:15px;height:15px;border-radius:50%;background:#fff;transition:left .15s}
.ogfp-tg.on{background:var(--red-600,#c8102e)}.ogfp-tg.on::after{left:18px}
.ogfp-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:12px;padding:10px 16px;font:800 14px var(--font-text,Manrope);border:1.5px solid var(--linen-400,#cfc4b0);background:#fff;color:var(--ink-900,#1b1a17);cursor:pointer;min-height:42px}
.ogfp-btn.p{background:var(--red-600,#c8102e);border-color:var(--red-600,#c8102e);color:#fff}.ogfp-btn.g{border-color:transparent;background:none;color:var(--red-700,#a00d25)}.ogfp-btn[disabled]{opacity:.6;cursor:wait}
.ogfp-box{border:1.5px dashed var(--linen-400,#cfc4b0);border-radius:14px;padding:12px 14px;margin-top:14px;font-size:13px}.ogfp-box b{display:block;font-size:14px}
.ogfp-pv{background:#fff;border:1px solid var(--linen-300,#e4dccb);border-radius:16px;padding:12px}
.ogfp-pv svg [data-fpr]{cursor:pointer}
.ogfp-var{display:flex;gap:8px;margin-top:8px}.ogfp-var button{display:block;min-width:0;flex:1;border:2px solid var(--linen-300,#e4dccb);border-radius:12px;background:var(--linen-50,#fbf8f1);padding:4px;font:800 11.5px var(--font-text,Manrope);color:var(--ink-500,#6b6155);cursor:pointer}
.ogfp-var button svg{max-width:none!important}.ogfp-var button.on{border-color:var(--red-600,#c8102e);color:var(--red-700,#a00d25)}
.ogfp-note{background:var(--amber-50,#fdf6e3);color:var(--amber-900,#5c4300);border-radius:12px;padding:10px 12px;font-size:12.5px;margin-top:10px}
.ogfp-msg{background:var(--green-50,#eaf6ee);color:var(--green-900,#14432a);border-radius:12px;padding:9px 12px;font-size:13px;margin-top:10px}.ogfp-msg.w{background:var(--amber-50,#fdf6e3);color:var(--amber-900,#5c4300)}
.ogfp-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.ogfp-card{display:flex;gap:14px;align-items:center}.ogfp-card .pv{width:min(260px,46%);flex:none;border-radius:12px;overflow:hidden;border:1px solid var(--linen-300,#e4dccb);background:#fffdf8;cursor:pointer}
@media(max-width:520px){.ogfp-card{flex-direction:column;align-items:stretch}.ogfp-card .pv{width:100%}}
[data-theme=dark] .ogfp,[data-theme=dark] .ogfp-rm,[data-theme=dark] .ogfp-chip,[data-theme=dark] .ogfp-btn:not(.p){color-scheme:light}`;document.head.appendChild(st)}
const sumA=pl=>pl.rooms.filter(r=>TY[r.t]&&TY[r.t].g!=='o').reduce((s,r)=>s+(+r.a||0),0);
const has=(pl,t)=>pl.rooms.some(r=>r.t===t);
function Q(){const pl=ST.pl,h=ST.hint||{};const q=[];
 const dry=pl.rooms.some(r=>r.t==='livk'||r.t==='liv');
 if(dry)q.push(['open',T('Кухнята е отворена към хола'),has(pl,'livk'),h.open_kitchen&&h.open_kitchen!=='unknown']);
 q.push(['ter',T('Има тераса'),has(pl,'ter'),h.outdoor==='terrace']);
 q.push(['bal',T('Има балкон'),has(pl,'bal'),h.outdoor==='balcony']);
 q.push(['bw',T('Банята има прозорец'),!!pl.bw,h.bath_window&&h.bath_window!=='unknown']);
 q.push(['wc',T('Отделна тоалетна'),has(pl,'wc'),h.separate_wc&&h.separate_wc!=='unknown']);
 q.push(['ward',T('Има гардеробна или килер'),has(pl,'ward')||has(pl,'store'),h.wardrobe_room&&h.wardrobe_room!=='unknown']);
 return q}
function setQ(k,on){const pl=ST.pl,R=pl.rooms;const del=t=>{const i=R.findIndex(r=>r.t===t);if(i>=0)R.splice(i,1)};
 if(k==='open'){const lv=R.find(r=>r.t==='livk'||r.t==='liv');if(!lv)return;if(on&&lv.t==='liv'){const kt=R.findIndex(r=>r.t==='kit');if(kt>=0){lv.a=(+lv.a||0)+(+R[kt].a||0);R.splice(kt,1)}lv.t='livk'}
  else if(!on&&lv.t==='livk'){const ka=Math.max(7,Math.round((+lv.a||20)*.3));lv.t='liv';lv.a=Math.max(10,(+lv.a||20)-ka);R.splice(R.indexOf(lv)+1,0,{t:'kit',a:ka})}}
 else if(k==='bw')pl.bw=on?1:0;
 else if(k==='ward'){if(on){if(!has(pl,'ward')&&!has(pl,'store'))R.push({t:'ward',a:3})}else{del('ward');del('store')}}
 else{if(on){if(!has(pl,k))R.push({t:k,a:{ter:7,bal:4,wc:2}[k]||3})}else del(k)}}
function applyHints(h){if(!h||h.error)return;ST.hint=h;
 if(h.open_kitchen==='yes')setQ('open',true);if(h.open_kitchen==='no')setQ('open',false);
 if(h.outdoor==='terrace'){setQ('ter',true)}if(h.outdoor==='balcony'){setQ('bal',true)}
 if(h.bath_window==='yes')setQ('bw',true);if(h.separate_wc==='yes')setQ('wc',true);if(h.wardrobe_room==='yes')setQ('ward',true);
 ST.pl.src=ST.pl.src==='plan'?'plan':'photos'}
function sortRooms(R){// keep the user's order inside a group, but group order matters for layout
 return R}
function body(){const pl=ST.pl,p=ST.cfg.prop||{},lg=LG(),ph=(p.photos||[]).length;
 const rows=pl.rooms.map((r,i)=>`<div class="ogfp-rm${ST.sel===i?' sel':''}"><select data-fpt="${i}">${TYPE_LIST.map(t=>`<option value="${t}"${r.t===t?' selected':''}>${esc(TY[t][lg])}</option>`).join('')}</select><input type="text" data-fpn="${i}" value="${esc(r.n||'')}" placeholder="${esc(T('Свое име'))}" maxlength="24"><input type="number" data-fpa="${i}" value="${esc(r.a)}" min="1" max="500" step="0.1" inputmode="decimal" aria-label="м²"><button type="button" data-fprm="${i}" aria-label="${esc(T('Махни'))}">×</button></div>`).join('');
 const sA=r1(sumA(pl));
 const qs=Q().map(([k,l,on,ai])=>`<div class="ogfp-q" data-fpq="${k}"><span>${esc(l)}</span>${ai?`<small>${esc(T('по снимките'))}</small>`:''}<i class="ogfp-tg${on?' on':''}"></i></div>`).join('');
 const opt=(k,l)=>`<div class="ogfp-q" data-fpo="${k}"><span>${esc(l)}</span><i class="ogfp-tg${pl[k]!==0?' on':''}"></i></div>`;
 return `<div class="ogfp-h"><b>${esc(T('План-схема'))}</b><button class="ogfp-x" type="button" data-fpclose aria-label="${esc(T('Затвори'))}">×</button></div>
 <div class="ogfp-b"><div>
  <h4>${esc(T('1. Стаи'))}</h4><div class="mu">${esc(T('Попълнихме по имота. Поправете площите, ако знаете по-точно.'))}</div>
  ${rows}
  <div class="ogfp-chips">${ADD.map(t=>`<button type="button" class="ogfp-chip" data-fpadd="${t}">+ ${esc(TY[t][lg])}</button>`).join('')}</div>
  <div class="ogfp-sum"><span>${esc(T('Сума на стаите'))} <b>${sA} м²</b>${+p.area>0?` ${esc(T('от'))} ${esc(p.area)} м² ${esc(T('по документи'))}`:''}</span>${+p.area>sA?`<span>${esc(T('останалото: стени и общи части'))}</span>`:''}</div>
  <h4>${esc(T('2. Подсказки по снимките'))}</h4>
  ${qs}
  ${ph?`<div class="ogfp-acts" style="margin-top:10px"><button type="button" class="ogfp-btn" data-fphint ${ST.busy?'disabled':''}>${esc(ST.busy==='hint'?T('Гледам снимките…'):T('Рада, погледни снимките'))}</button></div><div class="mu" style="margin-top:4px">${esc(T('Около 1 цент. Снимките не се публикуват никъде.'))}</div>`:`<div class="mu" style="margin-top:8px">${esc(T('Качете снимки на имота, за да получите подсказки.'))}</div>`}
  <div class="ogfp-box"><b>${esc(T('Имате стар план от нотариалния акт или от строителя?'))}</b><span class="mu">${esc(T('Снимайте го и ИИ ще го прочете: стаи и площи. После проверете.'))}</span><div class="ogfp-acts" style="margin-top:8px"><label class="ogfp-btn" ${ST.busy?'disabled':''}>${esc(ST.busy==='read'?T('Чета плана…'):T('Качи снимка на плана'))}<input type="file" accept="image/*" data-fpfile style="display:none" ${ST.busy?'disabled':''}></label></div></div>
  ${ST.msg?`<div class="ogfp-msg${ST.msg[0]==='!'?' w':''}">${esc(ST.msg.replace(/^!/,''))}</div>`:''}
 </div><div>
  <h4>${esc(T('3. Схема'))}</h4>
  <div class="ogfp-pv" data-fppv>${svg(pl,{lang:lg,S:50,sel:ST.sel})}</div>
  <div class="mu" style="margin-top:8px"><b>${esc(T('Разположение'))}.</b> ${esc(T('Натиснете две стаи, за да ги размените.'))}</div>
  <div class="ogfp-var">${[0,1,2].map(v=>`<button type="button" class="${(pl.var||0)===v?'on':''}" data-fpvar="${v}">${svg({...pl,var:v},{lang:lg,mini:true,S:8})}${esc(T('Вариант'))} ${v+1}</button>`).join('')}</div>
  <div style="margin-top:8px">${opt('furn',T('Мебели'))}${opt('area',T('Площи на стаите'))}${opt('dims',T('Размери (≈)'))}${opt('show',T('Показвай в обявата'))}</div>
  <div class="ogfp-note">${esc(T('На схемата винаги стои „Примерна схема, не е в мащаб“. Тази бележка не може да се махне.'))}</div>
  <div class="ogfp-acts"><button type="button" class="ogfp-btn p" data-fpsave ${ST.busy?'disabled':''}>${esc(T('Запази'))}</button><button type="button" class="ogfp-btn" data-fppng>${esc(T('Свали PNG'))}</button>${(p.floor_plan&&p.floor_plan.rooms)?`<button type="button" class="ogfp-btn g" data-fpdel>${esc(T('Изтрий схемата'))}</button>`:''}</div>
 </div></div>`}
function draw(){const el=document.querySelector('.ogfp');if(el){const y=el.parentNode.scrollTop;el.innerHTML=body();el.parentNode.scrollTop=y}}
function preview(){const pv=document.querySelector('[data-fppv]');if(pv)pv.innerHTML=svg(ST.pl,{lang:LG(),S:50,sel:ST.sel})}
function open(cfg){css();ST.cfg=cfg;const p=cfg.prop||{};ST.pl=JSON.parse(JSON.stringify(p.floor_plan&&p.floor_plan.rooms&&p.floor_plan.rooms.length?p.floor_plan:defaults({...p,rooms_by:cfg.rooms||p.rooms_by})));ST.sel=-1;ST.hint=null;ST.msg='';ST.busy='';
 close();const ov=document.createElement('div');ov.className='ogfp-ov';ov.innerHTML=`<div class="ogfp" role="dialog" aria-modal="true" data-noi18n></div>`;document.body.appendChild(ov);draw();
 ov.addEventListener('click',onClick);ov.addEventListener('input',onInput);ov.addEventListener('change',onChange);document.addEventListener('keydown',onKey)}
function close(){const o=document.querySelector('.ogfp-ov');if(o)o.remove();document.removeEventListener('keydown',onKey)}
function onKey(e){if(e.key==='Escape')close()}
const toast=m=>{if(ST.cfg&&ST.cfg.toast)ST.cfg.toast(m)};
async function onClick(e){const t=e.target,pl=ST.pl;let b;
 if(t.classList&&t.classList.contains('ogfp-ov')||t.closest('[data-fpclose]')){close();return}
 if(b=t.closest('[data-fprm]')){pl.rooms.splice(+b.dataset.fprm,1);ST.sel=-1;draw();return}
 if(b=t.closest('[data-fpadd]')){const k=b.dataset.fpadd;pl.rooms.push({t:k,a:{bed:12,bath:4,wc:2,store:2,off:9,bal:4}[k]||5});draw();return}
 if(b=t.closest('[data-fpq]')){const k=b.dataset.fpq,cur=Q().find(x=>x[0]===k);setQ(k,!(cur&&cur[2]));draw();return}
 if(b=t.closest('[data-fpo]')){const k=b.dataset.fpo;pl[k]=pl[k]===0?1:0;draw();return}
 if(b=t.closest('[data-fpvar]')){pl.var=+b.dataset.fpvar;draw();return}
 if(b=t.closest('[data-fpr]')){const i=+b.dataset.fpr;if(i<0)return;if(ST.sel<0||ST.sel===i){ST.sel=ST.sel===i?-1:i;draw();return}
  const a=pl.rooms[ST.sel],c=pl.rooms[i],ga=TY[a.t].g,gc=TY[c.t].g;if(ga!==gc){toast(T('Изберете стая от същия вид: жилищна с жилищна, баня с баня.'));ST.sel=i;draw();return}
  pl.rooms[ST.sel]=c;pl.rooms[i]=a;ST.sel=-1;draw();return}
 if(t.closest('[data-fphint]')){if(ST.busy)return;const p=ST.cfg.prop||{};ST.busy='hint';ST.msg='';draw();
  try{const rb=ST.cfg.rooms||p.rooms_by||{};const j=await ST.cfg.fn({action:'plan_hints',rooms:p.rooms,area:p.area,photos:(p.photos||[]).slice(0,8).map(x=>({path:x,room:rb[x]||''}))});
   if(j&&!j.error){applyHints(j);ST.msg=T('Рада погледна снимките. Проверете отметките.')}else ST.msg='!'+T('Не се получи. Опитайте отново.')}catch(_){ST.msg='!'+T('Не се получи. Опитайте отново.')}
  ST.busy='';draw();return}
 if(t.closest('[data-fppng]')){try{const bl=await png(pl,LG());const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download='plan-'+((ST.cfg.prop||{}).code||'ogledko')+'.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}catch(_){toast(T('Не се получи. Опитайте отново.'))}return}
 if(t.closest('[data-fpsave]')){if(ST.busy)return;const p=ST.cfg.prop||{};if(!p.id&&!ST.cfg.allowNew){toast(T('Първо запазете имота.'));return}
  pl.rooms=pl.rooms.filter(r=>TY[r.t]).map(r=>({t:r.t,a:r1(Math.max(1,Math.min(500,+r.a||1))),...(r.n?{n:String(r.n).slice(0,24)}:{})}));pl.v=1;pl.at=new Date().toISOString();
  ST.busy='save';draw();let ok=false;try{ok=await ST.cfg.save({floor_plan:pl})}catch(_){}ST.busy='';
  if(ok){p.floor_plan=pl;toast(T('Схемата е запазена'));close();ST.cfg.done&&ST.cfg.done()}else{toast(T('Не се получи. Опитайте отново.'));draw()}return}
 if(t.closest('[data-fpdel]')){const p=ST.cfg.prop||{};let ok=false;try{ok=await ST.cfg.save({floor_plan:null})}catch(_){}if(ok){p.floor_plan=null;toast(T('Схемата е изтрита'));close();ST.cfg.done&&ST.cfg.done()}return}}
function onInput(e){const t=e.target;let i;
 if(t.dataset.fpa!=null){i=+t.dataset.fpa;ST.pl.rooms[i].a=+String(t.value).replace(',','.')||0;preview();const s=document.querySelector('.ogfp-sum b');if(s)s.textContent=r1(sumA(ST.pl))+' м²';return}
 if(t.dataset.fpn!=null){i=+t.dataset.fpn;ST.pl.rooms[i].n=t.value.slice(0,24);preview()}}
async function onChange(e){const t=e.target;
 if(t.dataset.fpt!=null){ST.pl.rooms[+t.dataset.fpt].t=t.value;draw();return}
 if(t.dataset.fpfile!=null&&t.files&&t.files[0]){ST.busy='read';ST.msg='';draw();
  try{const {b64,mt}=await shrink(t.files[0]);const j=await ST.cfg.fn({action:'plan_read',image:b64,mt});
   if(j&&!j.error&&j.is_plan&&(j.rooms||[]).length){ST.pl.rooms=j.rooms.map(r=>({t:r.t,a:r.area>0?r.area:5,...(r.name&&r.name.toLowerCase()!==TY[r.t].bg.toLowerCase()?{n:r.name}:{})}));
    if(j.bath_window==='yes')ST.pl.bw=1;ST.pl.src='plan';ST.msg=T('Разпознах стаите от плана. Проверете площите.')}
   else ST.msg='!'+(j&&j.is_plan===false?T('Това не прилича на план. Снимайте го отгоре, на светло.'):T('Не се получи. Опитайте отново.'))}catch(_){ST.msg='!'+T('Не се получи. Опитайте отново.')}
  ST.busy='';draw()}}
async function shrink(f){const url=URL.createObjectURL(f);const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});
 const k=Math.min(1,1600/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
 const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
 return {b64:c.toDataURL('image/jpeg',.85).split(',')[1],mt:'image/jpeg'}}

// Card for the listing page in Pro/Owner: preview + buttons (or the invitation to make one)
function card(p,o){css();o=o||{};const pl=p&&p.floor_plan,lg=LG(),b1=o.btn||'ogfp-btn p',b2=o.btn2||'ogfp-btn';
 if(pl&&pl.rooms&&pl.rooms.length)return `<div class="ogfp-card" data-noi18n><div class="pv" data-fp-open>${svg(pl,{lang:lg,S:30,stamp:false})}</div><div style="flex:1;min-width:0"><div style="font-weight:800">${esc(T('Примерна план-схема'))}</div><div class="mu" style="color:var(--ink-500,#6b6155);font-size:13px;margin:2px 0 10px">${esc(pl.show!==0?T('Показва се в обявата'):T('Скрита от клиентите'))}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="${b1}" data-fp-open>${esc(T('Промени схемата'))}</button><button type="button" class="${b2}" data-fp-png>${esc(T('Свали PNG'))}</button></div></div></div>`;
 return `<div class="ogfp-card" data-noi18n><div style="flex:1;min-width:0"><div class="mu" style="color:var(--ink-500,#6b6155);font-size:13.5px;margin-bottom:10px">${esc(T('Направете красив чертеж на имота за минута. Стаите и площите са ваши, Рада само подсказва по снимките.'))}</div><button type="button" class="${b1}" data-fp-open>${esc(T('Направи план-схема'))}</button></div></div>`}
async function dl(p){try{const bl=await png(p.floor_plan,LG());const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download='plan-'+(p.code||'ogledko')+'.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}catch(_){}}

// Full-size view for phones: tap the plan → it opens big, scroll sideways
function zoom(pl,lang){css();const ov=document.createElement('div');ov.className='ogfp-ov';ov.style.alignItems='center';
 ov.innerHTML=`<div style="position:relative;background:#fffdf8;border-radius:14px;max-width:calc(100vw - 16px);max-height:calc(100vh - 32px);overflow:auto;padding:10px"><button type="button" class="ogfp-x" style="position:sticky;top:0;left:100%;display:block;margin-left:auto" aria-label="×">×</button><div style="width:max-content">${svg(pl,{lang,S:56}).replace('width="100%"','')}</div></div>`;
 ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('.ogfp-x'))ov.remove()});document.body.appendChild(ov)}
window.OGFP={zoom,svg,defaults,layout,open,close,card,png,dl,TY,TL,name:rname};
})();
