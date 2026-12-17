// «Как ще го види клиентът»: the listing page (live.html) with the form's unsaved data, in a full-screen overlay.
// OGPV.open(D,{save,saveLabel}) — D has the same shape as the ?p= answer of the telegram function.
// live.html?draft=1 reads window.parent.OG_DRAFT (same origin), shows sample slots and keeps the buttons inert.
(function(){
const TX={bg:{t:'Така ще го види клиентът',s:'Предварителен преглед. Нищо не е запазено и никой не го вижда.',ph:'Телефон',pc:'Компютър',back:'Назад към редакцията',bs:'Назад',save:'Запази'},
 ru:{t:'Так увидит клиент',s:'Предпросмотр. Ничего не сохранено, никто это не видит.',ph:'Телефон',pc:'Компьютер',back:'Назад к редактированию',bs:'Назад',save:'Сохранить'},
 en:{t:'How the client will see it',s:'Preview. Nothing is saved and nobody else sees it.',ph:'Phone',pc:'Computer',back:'Back to editing',bs:'Back',save:'Save'}};
const L=()=>TX[window.OG_LANG]||TX.bg;
let css=false;
function style(){if(css)return;css=true;const s=document.createElement('style');s.textContent=`
.ogpv{position:fixed;inset:0;z-index:2147483000;background:rgba(20,16,16,.72);display:flex;flex-direction:column;font-family:Manrope,system-ui,sans-serif}
.ogpv-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;background:var(--surface,#fff);color:var(--ink,#1a1414);border-bottom:3px solid var(--brand,#c8102e)}
.ogpv-h .tt{flex:1;min-width:180px}.ogpv-h b{display:block;font:700 15px Unbounded,Manrope,sans-serif}.ogpv-h small{color:var(--mute,#6b6b6b);font-size:12px}
.ogpv-sg{display:inline-flex;border:1px solid var(--line,#ddd);border-radius:999px;padding:2px}
.ogpv-sg button{border:0;background:none;padding:6px 12px;border-radius:999px;font:600 13px Manrope,sans-serif;color:inherit;cursor:pointer}
.ogpv-sg button.on{background:var(--brand,#c8102e);color:#fff}
.ogpv-h .bt{border:1px solid var(--line,#ddd);background:none;color:inherit;border-radius:10px;padding:8px 14px;font:700 14px Manrope,sans-serif;cursor:pointer}
.ogpv-h .bt .sm{display:none}.ogpv-h .bt.p{background:var(--brand,#c8102e);border-color:var(--brand,#c8102e);color:#fff}
.ogpv-b{flex:1;min-height:0;display:flex;justify-content:center;align-items:stretch;padding:14px;overflow:auto}
.ogpv-f{border:0;background:#fff;border-radius:12px;width:100%;height:100%;box-shadow:0 10px 40px rgba(0,0,0,.35)}
.ogpv.ph .ogpv-f{width:390px;max-width:100%;height:min(844px,100%);border-radius:28px;border:8px solid #1a1414}
@media(max-width:640px){.ogpv-h{padding:8px 10px;gap:6px}.ogpv-b{padding:0}.ogpv-f,.ogpv.ph .ogpv-f{border-radius:0;border:0;width:100%;height:100%}.ogpv-sg{display:none}.ogpv-h .tt{flex-basis:100%}.ogpv-h .tt small{display:none}.ogpv-h .tt b{font-size:14px}.ogpv-h .bt{flex:1;padding:8px 10px;font-size:13px}.ogpv-h .bt .lg{display:none}.ogpv-h .bt .sm{display:inline}}
`;document.head.appendChild(s)}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let box=null,onKey=null;
function close(){if(!box)return;box.remove();box=null;document.documentElement.style.overflow='';removeEventListener('keydown',onKey);try{delete window.OG_DRAFT}catch(_){window.OG_DRAFT=null}}
function open(D,o){o=o||{};style();close();window.OG_DRAFT=D;const t=L();
 const lg=['bg','ru','en'].includes(window.OG_LANG)?window.OG_LANG:'bg';
 box=document.createElement('div');box.className='ogpv'+(innerWidth>900?'':' ph');box.setAttribute('role','dialog');box.setAttribute('aria-label',t.t);box.setAttribute('data-noi18n','');
 box.innerHTML=`<div class="ogpv-h"><div class="tt"><b>${esc(t.t)}</b><small>${esc(t.s)}</small></div>
  <div class="ogpv-sg"><button data-ogpvd="ph">${esc(t.ph)}</button><button data-ogpvd="pc">${esc(t.pc)}</button></div>
  <button class="bt" data-ogpvx><span class="lg">${esc(t.back)}</span><span class="sm">← ${esc(t.bs)}</span></button>${o.save?`<button class="bt p" data-ogpvs>${esc(o.saveLabel||t.save)}</button>`:''}</div>
  <div class="ogpv-b"><iframe class="ogpv-f" title="${esc(t.t)}" src="/live?draft=1&l=${lg}"></iframe></div>`;
 const seg=()=>box.querySelectorAll('[data-ogpvd]').forEach(b=>b.classList.toggle('on',(b.dataset.ogpvd==='ph')===box.classList.contains('ph')));seg();
 box.addEventListener('click',e=>{const d=e.target.closest('[data-ogpvd]');if(d){box.classList.toggle('ph',d.dataset.ogpvd==='ph');seg();return}
  if(e.target.closest('[data-ogpvx]')){close();return}
  if(e.target.closest('[data-ogpvs]')){const f=o.save;close();f();return}});
 onKey=e=>{if(e.key==='Escape')close()};addEventListener('keydown',onKey);
 document.documentElement.style.overflow='hidden';document.body.appendChild(box)}
// Photos in the order shown to buyers, the same rule as shownPhotos() in the telegram function.
function photos(paths,ai,url){const m=ai&&['orig','plain'].includes(ai._show)?ai._show:'ai',map=ai||{};
 return {photos:paths.map(x=>{const r=typeof x==='string'?x:x.path,o=typeof map[r]==='string'?map[r]:null;return x.url||url(m==='orig'&&o?o:r)}),
  orig:paths.map(x=>{const r=typeof x==='string'?x:x.path,o=typeof map[r]==='string'?map[r]:null;return !x.url&&m==='ai'&&o?url(o):null})}}
// The broker card from the profile, as brokerPub() in the telegram function builds it.
function broker(pr,sb,owner){const st=x=>x?sb+'/storage/v1/object/public/brokers/'+x:'';pr=pr||{};
 if(owner)return {owner:true,name:String(pr.full_name||'').split(' ')[0],city:pr.city||'',langs:pr.langs||[],wh:pr.work_hours||null};
 const tr=pr.about_tr&&pr.about_tr.src===pr.about?{bg:pr.about_tr.bg||'',ru:pr.about_tr.ru||'',en:pr.about_tr.en||''}:null;
 return {name:pr.full_name||'',agency:pr.agency||'',phone:pr.phone||'',city:pr.city||'',photo:st(pr.photo_path),logo:st(pr.logo_path),wa:pr.wa||'',viber:pr.viber||'',tgu:pr.tg||'',email:pr.email_pub||'',
  langs:pr.langs||[],about:pr.about||'',about_tr:tr,wh:pr.work_hours||null,handle:pr.handle||'',founder:pr.founder_no||null,ag:pr.agency?{name:pr.agency,slug:''}:null}}
// Everything a buyer sees, from a properties row (saved or from the form).
function data(p,o){const sb=o.sb,ph=photos(o.photos||p.photos||[],p.photos_ai,o.url||(x=>sb+'/storage/v1/object/public/property-photos/'+x));
 const rent=p.deal==='Наем';const nb=p.nearby&&p.lat!=null&&p.nearby.lat===p.lat&&p.nearby.lng===p.lng&&Array.isArray(p.nearby.items)?p.nearby.items.slice(0,8):[];
 return {draft:true,active:true,code:p.code||null,deal:p.deal,type:p.type,rooms:p.rooms,area:p.area,floor:p.floor,district:p.district,city:p.city,price:p.price,extra:p.extra,construction:p.construction||null,furniture:p.furniture||null,
  desc:{bg:p.desc_bg,ru:p.desc_ru,en:p.desc_en},photos:ph.photos,orig:ph.orig,equipment:(p.equipment||[]).slice(0,60),features:(p.features||[]).slice(0,40),
  loc:p.lat!=null&&p.lng!=null?{lat:Math.round(p.lat*1e3)/1e3,lng:Math.round(p.lng*1e3)/1e3}:null,nearby:nb,
  broker:broker(o.prof,sb,o.owner),by_owner:!!o.owner,rent:rent?{deposit:p.deposit??null,term:p.lease_term??null,pets:p.pets??null,from:p.avail_from??null}:null,slots:[]}}
window.OGPV={open,close,data};
})();
