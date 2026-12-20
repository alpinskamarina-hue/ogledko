/* Огледко — full-screen photo viewer for buyers (live link /imot/…, portal, agency page).
   OGGV.open({photos:[url], orig:[url|null], rooms:[label|null], roomName(l), room:'Кухня'|null, grid:bool, start:0, title, sub, plan:'<svg…>'|'', planFor(room)→svg, onPlan(room), side, foot, t:{close,orig,enh,ai,plan,all,allS,other}})
   Swipe or arrows/keys, double-tap/double-click zooms, thumbnails, AI original toggle per photo.
   Phone: back button closes it. Clicks on [data-book]/[data-chat] inside close the viewer and fall through to the page. */
(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let el=null,O=null,cur=0,hist=false,prevOv='';
function css(){if(document.getElementById('oggv-css'))return;const s=document.createElement('style');s.id='oggv-css';s.textContent=`
.oggv{position:fixed;inset:0;z-index:60;background:#0f0d0b;color:#fff;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto;font:500 15px/1.4 var(--font-text,Manrope,system-ui,sans-serif);-webkit-user-select:none;user-select:none}
.oggv .gh{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 12px 8px}
.oggv .gh .gtt{flex:1;min-width:0;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.oggv .gh .gn{font-weight:700;font-variant-numeric:tabular-nums;opacity:.85}
.oggv button{font:inherit;color:inherit;cursor:pointer}.oggv .gx,.oggv .gnv,.oggv .gth button,.oggv .gcp button{min-height:0}
.oggv .gx{border:0;background:rgba(255,255,255,.12);width:40px;height:40px;border-radius:50%;font-size:24px;line-height:1;display:grid;place-items:center;flex:none}
.oggv .gx:hover{background:rgba(255,255,255,.22)}
.oggv .gmn{position:relative;min-height:0}
.oggv .gst{display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior:contain}
.oggv .gst::-webkit-scrollbar{display:none}
.oggv .gst.glock{overflow:hidden}
.oggv .gsl{flex:none;width:100%;height:100%;scroll-snap-align:center;display:grid;place-items:center;overflow:hidden;cursor:zoom-in}
.oggv .gsl{position:relative}.oggv .gsl img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block;-webkit-user-drag:none}
.oggv .gsl.gz{overflow:auto;cursor:zoom-out;display:block}
.oggv .gsl.gz img{position:static;max-width:none;max-height:none;width:220%;height:auto}
.oggv .gnv{position:absolute;top:50%;transform:translateY(-50%);width:46px;height:46px;border-radius:50%;border:0;background:rgba(255,255,255,.14);font-size:28px;line-height:1;display:none;place-items:center}
.oggv .gnv[hidden]{display:none!important}.oggv .gnv:hover{background:rgba(255,255,255,.26)}.oggv .gnv.gp{left:14px}.oggv .gnv.gq{right:14px}
.oggv .gcp{display:flex;gap:8px;align-items:center;justify-content:center;min-height:36px;padding:6px 12px 0;font-size:13px}
.oggv .gcp[hidden]{display:none}
.oggv .gcp span{background:rgba(255,255,255,.12);border-radius:999px;padding:5px 11px;font-weight:700}
.oggv .gcp button{border:1.5px solid rgba(255,255,255,.35);background:none;border-radius:999px;padding:4px 11px;font-weight:700}
.oggv .gth{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:10px 12px calc(12px + env(safe-area-inset-bottom))}
.oggv .gth::-webkit-scrollbar{display:none}
.oggv .gth button{flex:none;border:0;padding:0;background:none;border-radius:8px;opacity:.5;outline:2.5px solid transparent;outline-offset:1px}
.oggv .gth button.gon{opacity:1;outline-color:#fff}
.oggv .gth img{width:72px;height:50px;object-fit:cover;border-radius:8px;display:block}
.oggv .gsd{display:none}
.oggv{grid-template-rows:auto auto minmax(0,1fr) auto auto}
.oggv.noch{grid-template-rows:auto minmax(0,1fr) auto auto}
.oggv .gch{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 12px 10px}
.oggv .gch::-webkit-scrollbar{display:none}
.oggv .gch button{flex:none;min-height:0;border:1.5px solid rgba(255,255,255,.28);background:none;border-radius:999px;padding:6px 12px;font-weight:700;font-size:13.5px;white-space:nowrap}
.oggv .gch button small{font-weight:600;opacity:.6;margin-left:5px}
.oggv .gch button.gon{background:#fff;color:#1c1813;border-color:#fff}
.oggv .gcp .grm{background:#fff;color:#1c1813}
.oggv .ggr{position:absolute;inset:0;overflow:auto;background:#0f0d0b;padding:4px 12px 20px;z-index:2}
.oggv .ggr[hidden]{display:none}
.oggv.grd .gcp,.oggv.grd .gth,.oggv.grd .gph,.oggv.grd .gft{display:none}
.oggv .grt{font:700 12px var(--font-text,Manrope);letter-spacing:.06em;text-transform:uppercase;opacity:.7;margin:14px 0 8px}
.oggv .ggl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}
.oggv .ggl button{border:0;padding:0;min-height:0;background:#222;border-radius:10px;overflow:hidden;aspect-ratio:4/3}
.oggv .ggl img{width:100%;height:100%;object-fit:cover;display:block}
.oggv .gph{display:flex;gap:10px;align-items:center;margin:0 12px 10px;background:var(--surface-2,#faf7f2);color:var(--ink,#1c1813);border-radius:14px;padding:8px 10px}
.oggv .gph .gpv{width:96px;flex:none;cursor:zoom-in}.oggv .gph .gpv svg{width:100%;height:auto;display:block}
.oggv .gph .glb{font:700 11px var(--font-text,Manrope);letter-spacing:.06em;text-transform:uppercase;color:var(--brand,#c8102e)}
.oggv .gph .gmu{font-size:12.5px;color:var(--mute,#8a8076)}
.oggv .gft{padding:0 12px calc(12px + env(safe-area-inset-bottom));display:flex;gap:8px}
.oggv .gft .btn{flex:1}
@media(min-width:980px){
 .oggv{grid-template-columns:minmax(0,1fr) 360px}
 .oggv .gch{grid-column:1;padding:2px 18px 10px}.oggv .ggl{grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}
 .oggv .gh{grid-column:1;padding:14px 18px 8px}.oggv .gmn{grid-column:1;padding:0 76px}.oggv .gcp{grid-column:1}.oggv .gth{grid-column:1;padding:12px 18px 16px}.oggv .gth button:first-child{margin-left:auto}.oggv .gth button:last-child{margin-right:auto}
 .oggv .gth img{width:92px;height:62px}
 .oggv .gnv{display:grid}
 .oggv .gph,.oggv .gft{display:none}
 .oggv .gsd{display:block;grid-column:2;grid-row:1/-1;background:var(--bg,#faf7f2);color:var(--ink,#1c1813);padding:22px 22px 24px;overflow:auto}
 .oggv .gsd .glb{font:700 11px var(--font-text,Manrope);letter-spacing:.08em;text-transform:uppercase;color:var(--brand,#c8102e);margin:0 0 8px}
 .oggv .gsd .gpv{cursor:zoom-in;margin-bottom:6px}.oggv .gsd .gpv svg{width:100%;height:auto;display:block}
 .oggv .gsd .gmu{font-size:12.5px;color:var(--mute,#8a8076);margin-bottom:16px}
}
@media(prefers-reduced-motion:reduce){.oggv .gst{scroll-behavior:auto}}
`;document.head.appendChild(s)}
const T=k=>(O.t&&O.t[k])||k;
let V=[],F=null; // V: indices of the photos shown now (a room filter), F: the room
const RN=r=>r?(O.roomName?O.roomName(r):r):T('other');
function groups(){const R=O.rooms||[],g=new Map();O.photos.forEach((_,i)=>{const r=R[i]||'';if(!g.has(r))g.set(r,[]);g.get(r).push(i)});const out=[...g].filter(([r])=>r);const rest=g.get('');if(rest&&out.length)out.push(['',rest]);return out}
function idx(){const st=el.querySelector('.gst');return Math.max(0,Math.min(V.length-1,Math.round(st.scrollLeft/st.clientWidth)))}
function go(i,smooth){const n=V.length;i=(i+n)%n;const st=el.querySelector('.gst');unzoom();st.scrollTo({left:i*st.clientWidth,behavior:smooth?'smooth':'auto'});sync(i)}
function unzoom(){el.querySelectorAll('.gsl.gz').forEach(s=>s.classList.remove('gz'));el.querySelector('.gst').classList.remove('glock')}
let lastRoom=null;
function sync(i){if(i===cur&&el.dataset.s)return;cur=i;el.dataset.s=1;const g=V[i];
 el.querySelector('.gn').textContent=(F!=null?RN(F)+' · ':'')+(i+1)+' / '+V.length;
 el.querySelectorAll('.gth button').forEach((b,j)=>{b.classList.toggle('gon',j===i);if(j===i)b.scrollIntoView({block:'nearest',inline:'center'})});
 const cp=el.querySelector('.gcp'),o=(O.orig||[])[g],r=(O.rooms||[])[g];cp.hidden=!o&&!r;
 const im=el.querySelectorAll('.gsl img')[i],sh=im&&im.dataset.o;
 cp.innerHTML=`${r&&F==null?`<span class="grm">${esc(RN(r))}</span>`:''}${o?`<span>${esc(sh?T('orig'):'✦ '+T('ai'))}</span><button type="button" data-gvo>${esc(sh?T('enh'):T('orig'))}</button>`:''}`;
 if(O.planFor&&r!==lastRoom){lastRoom=r;const svg=O.planFor(r||null);if(svg)el.querySelectorAll('[data-gvp]').forEach(x=>x.innerHTML=svg)}}
function build(start){const ph=O.photos,st=el.querySelector('.gst'),th=el.querySelector('.gth');
 st.innerHTML=V.map((g,i)=>`<div class="gsl"><img src="${esc(ph[g])}" alt="" ${Math.abs(i-start)>1?'loading="lazy"':''} draggable="false"></div>`).join('');
 if(th)th.innerHTML=V.length>1?V.map((g,i)=>`<button type="button" data-gvt="${i}" aria-label="${i+1}"><img src="${esc(ph[g])}" alt="" loading="lazy"></button>`).join(''):'';
 el.querySelectorAll('.gnv').forEach(b=>b.hidden=V.length<2);
 el.querySelectorAll('[data-gvr]').forEach(b=>b.classList.toggle('gon',(b.dataset.gvr==='*'&&F==null)||b.dataset.gvr===F));
 cur=-1;el.dataset.s='';requestAnimationFrame(()=>go(start,false))}
function filter(r,startG){F=r;const gr=groups();V=r==null?O.photos.map((_,i)=>i):((gr.find(x=>x[0]===r)||[0,[]])[1]);if(!V.length){F=null;V=O.photos.map((_,i)=>i)}
 const p=startG!=null?Math.max(0,V.indexOf(startG)):0;build(p)}
function grid(on){const g=el.querySelector('.ggr');if(!g)return;g.hidden=!on;el.classList.toggle('grd',!!on);if(on){g.innerHTML=groups().length?groups().map(([r,L])=>`<div class="grt">${esc(RN(r))} · ${L.length}</div><div class="ggl">${L.map(i=>`<button type="button" data-gvg="${i}"><img src="${esc(O.photos[i])}" alt="" loading="lazy"></button>`).join('')}</div>`).join(''):`<div class="ggl">${O.photos.map((u,i)=>`<button type="button" data-gvg="${i}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('')}</div>`;g.scrollTop=0}}
function close(fromPop){if(!el)return;document.removeEventListener('keydown',key);el.remove();el=null;document.documentElement.style.overflow=prevOv;
 if(hist&&!fromPop){hist=false;try{history.back()}catch(_){}}hist=false}
function key(e){if(!el)return;const g=el.querySelector('.ggr');if(e.key==='Escape'){e.stopPropagation();if(g&&!g.hidden)grid(false);else close()}else if(e.key==='ArrowRight')go(cur+(document.dir==='rtl'?-1:1),true);else if(e.key==='ArrowLeft')go(cur+(document.dir==='rtl'?1:-1),true)}
window.addEventListener('popstate',()=>{if(el&&hist){hist=false;close(true)}});
const GRID='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>';
function open(o){if(!o||!(o.photos||[]).length)return;css();if(el)close(true);O=o;cur=-1;lastRoom=undefined;
 el=document.createElement('div');el.className='oggv';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',o.title||'');
 const ph=o.photos,plan=o.plan||'',gr=groups(),chips=gr.length>1;
 el.innerHTML=`<div class="gh"><button type="button" class="gx" data-gvx aria-label="${esc(T('close'))}">×</button><div class="gtt">${esc(o.title||'')}</div><div class="gn"></div>${ph.length>3?`<button type="button" class="gx" data-gvgrid aria-label="${esc(T('all'))}" title="${esc(T('all'))}">${GRID}</button>`:''}</div>
 ${chips?`<div class="gch"><button type="button" data-gvr="*">${esc(T('allS'))}<small>${ph.length}</small></button>${gr.map(([r,L])=>`<button type="button" data-gvr="${esc(r)}">${esc(RN(r))}<small>${L.length}</small></button>`).join('')}</div>`:''}
 <div class="gmn"><div class="gst"></div><button type="button" class="gnv gp" data-gvn="-1" aria-label="‹">‹</button><button type="button" class="gnv gq" data-gvn="1" aria-label="›">›</button><div class="ggr" hidden></div></div>
 <div class="gcp" hidden></div>
 ${ph.length>1?`<div class="gth"></div>`:'<div></div>'}
 ${plan?`<div class="gph"><div class="gpv" data-gvp>${plan}</div><div class="glb">${esc(T('plan'))}</div></div>`:''}
 ${o.foot?`<div class="gft">${o.foot}</div>`:''}
 <aside class="gsd">${plan?`<div class="glb">${esc(T('plan'))}</div><div class="gpv" data-gvp>${plan}</div><div class="gmu">${esc(o.sub||'')}</div>`:''}${o.side||''}</aside>`;
 if(!chips)el.classList.add('noch');
 document.body.appendChild(el);prevOv=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';
 try{history.pushState({oggv:1},'');hist=true}catch(_){}
 const st=el.querySelector('.gst');let raf=0;st.addEventListener('scroll',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>sync(idx()))},{passive:true});
 // double tap / double click → zoom on that spot
 let lt=0;const zoom=(sl,cx,cy)=>{if(sl.classList.contains('gz')){unzoom();return}const r=sl.getBoundingClientRect(),fx=(cx-r.left)/r.width,fy=(cy-r.top)/r.height;sl.classList.add('gz');st.classList.add('glock');requestAnimationFrame(()=>{sl.scrollLeft=fx*sl.scrollWidth-r.width/2;sl.scrollTop=fy*sl.scrollHeight-r.height/2})};
 st.addEventListener('dblclick',e=>{const sl=e.target.closest('.gsl');if(sl)zoom(sl,e.clientX,e.clientY)});
 st.addEventListener('touchend',e=>{if(e.touches.length||e.changedTouches.length!==1)return;const now=Date.now(),sl=e.target.closest('.gsl');if(sl&&now-lt<300){e.preventDefault();const p=e.changedTouches[0];zoom(sl,p.clientX,p.clientY);lt=0}else lt=now},{passive:false});
 el.addEventListener('click',e=>{
  if(e.target.closest('[data-gvx]')){close();return}
  if(e.target.closest('[data-gvgrid]')){const g=el.querySelector('.ggr');grid(g.hidden);return}
  const gg=e.target.closest('[data-gvg]');if(gg){grid(false);filter(null,+gg.dataset.gvg);return}
  const rr=e.target.closest('[data-gvr]');if(rr){grid(false);filter(rr.dataset.gvr==='*'?null:rr.dataset.gvr);return}
  const n=e.target.closest('[data-gvn]');if(n){go(cur+(+n.dataset.gvn)*(document.dir==='rtl'?-1:1),true);return}
  const t=e.target.closest('[data-gvt]');if(t){go(+t.dataset.gvt,true);return}
  if(e.target.closest('[data-gvp]')){if(o.onPlan)o.onPlan((o.rooms||[])[V[cur]]||null);return}
  if(e.target.closest('[data-gvo]')){const i=cur,g=V[i],im=el.querySelectorAll('.gsl img')[i],or=(o.orig||[])[g];if(im&&or){if(im.dataset.o){im.src=ph[g];delete im.dataset.o}else{im.src=or;im.dataset.o='1'}el.dataset.s='';cur=-1;sync(i)}return}
  if(e.target.closest('[data-book],[data-chat]'))close(); // the page's own handler opens the form
 });
 document.addEventListener('keydown',key);
 filter(o.room!=null&&o.room!==''?o.room:null,o.room?null:(o.start||0));
 if(o.grid)grid(true);
 requestAnimationFrame(()=>el&&el.querySelector('.gx').focus({preventScroll:true}));
}
window.OGGV={open,close};
})();
