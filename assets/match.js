// Ogledko matching: how well a property fits a client's search criteria.
// Same rules as matchScore() in supabase/functions/telegram/index.ts: keep the two in sync.
(function(){
const MUST=['Паркинг','Асансьор','Морска гледка','Ново строителство','Обзаведен'];
const low=s=>String(s||'').trim().toLowerCase();
// "5/8", "5 от 8", "партер/6", "5" -> {f:5,t:8}
function parseFloor(s){s=low(s);if(!s)return null;const n=s.match(/\d+/g)||[];
 let f=/партер|parter|parterre/.test(s)?0:(n.length?+n[0]:null);const t=n.length>1?+n[n.length-1]:null;
 if(/партер/.test(s)&&n.length===1)return{f:0,t:+n[0]};return f==null?null:{f,t}}
const hasCriteria=c=>!!(c&&(c.want_deal||(c.want_types||[]).length||c.budget_max||c.budget_min||(c.want_districts||[]).length||c.rooms_min!=null||c.rooms_max!=null));
const featOf=p=>{const f=new Set(p.features||[]);if(p.furniture==='Обзаведен'||p.furniture==='Частично обзаведен')f.add('Обзаведен');return f};
// Returns null when the property is out (wrong deal, type, city, status or >10% over budget),
// otherwise {score:0-100, why:[short Bulgarian reasons for what does not fit]}.
function matchScore(c,p){
 if(!hasCriteria(c)||!p||p.status!=='Активен')return null;
 if(c.want_deal&&p.deal!==c.want_deal)return null;
 if((c.want_types||[]).length&&!c.want_types.includes(p.type))return null;
 if(c.want_city&&p.city&&low(c.want_city)!==low(p.city))return null;
 let s=100;const why=[];
 if(c.budget_max&&p.price!=null){if(p.price>c.budget_max*1.1)return null;
  if(p.price>c.budget_max){s-=20;why.push('€'+Math.round(p.price-c.budget_max).toLocaleString('bg-BG').replace(/\s/g,' ')+' над бюджета')}}
 if(c.budget_min&&p.price!=null&&p.price<c.budget_min*0.7){s-=10;why.push('под бюджета')}
 const ds=(c.want_districts||[]).map(low).filter(Boolean);
 if(ds.length&&!ds.includes(low(p.district))){s-=15;why.push(p.district?'кв. '+p.district:'без квартал')}
 if(p.rooms!=null){if(c.rooms_min!=null&&p.rooms<c.rooms_min||c.rooms_max!=null&&p.rooms>c.rooms_max){s-=15;why.push(p.rooms+(p.rooms===1?' стая':' стаи'))}}
 const fl=parseFloor(p.floor);
 if(fl){if(c.floor_not_first&&fl.f<=1){s-=10;why.push(fl.f===0?'партер':'първи етаж')}
  if(c.floor_not_last&&fl.t&&fl.f>=fl.t){s-=10;why.push('последен етаж')}}
 if((c.want_constr||[]).length&&p.construction&&!c.want_constr.includes(p.construction)){s-=10;why.push(p.construction)}
 const f=featOf(p);for(const m of c.must||[])if(!f.has(m)){s-=15;why.push('няма '+m.toLowerCase())}
 return{score:Math.max(0,s),why}}
// Properties already offered to this client: in a selection, a showing, a one-by-one send, or the client's own property.
function offeredTo(c,sels,shows,offers){const o=new Set();if(c.property_id)o.add(c.property_id);
 for(const s of sels||[])if(s.client_id===c.id)for(const id of s.property_ids||[])o.add(id);
 for(const v of shows||[])if(v.client_id===c.id&&v.property_id)o.add(v.property_id);
 for(const x of offers||[])if(x.client_id===c.id)o.add(x.property_id);return o}
window.OGM={MUST,matchScore,hasCriteria,offeredTo,parseFloor,MIN:60};
})();
