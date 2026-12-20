/* ИИ-фотограф и мебел от снимките — общ модул за Огледко Owner (/owner/app/) и Pro (/app/).
   Нужни: assets/equip.js, i18n.js (OG_T/OG_ADD), функция telegram (action photo_enhance, photo_check).
   cfg = { prop, fn(body)->Promise<json>, purl(path)->url, sb, save(patch)->Promise<bool>, done() }
   prop.photos — масив от пътища; prop.photos_ai — { подобрена: оригинал }; prop.equipment — ключове/текст. */
(function(){
const T=s=>window.OG_T?OG_T(s):s;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.OG_ADD&&OG_ADD({
 'Професионален фотограф':['Профессиональный фотограф','Professional photographer'],
 'ИИ изправя стените, прави снимката светла и равна, слага синьо небе в прозореца и маха дребните вещи. Оригиналите остават, вие избирате.':['ИИ выровняет стены, сделает фото светлым и ровным, поставит голубое небо в окне и уберёт мелкие вещи. Оригиналы остаются, вы выбираете вариант.','AI straightens the walls, makes the photo bright and even, puts a blue sky in the window and removes small clutter. Originals stay, you choose.'],
 'Подобри всички снимки':['Улучшить все фото','Enhance all photos'],'Подобри':['Улучшить','Enhance'],'Сравни':['Сравнить','Compare'],'Подобрена':['Улучшено','Enhanced'],
 'Обработвам…':['Обрабатываю…','Processing…'],'Обработвам снимка':['Обрабатываю фото','Processing photo'],'от':['из','of'],
 'Беше':['Было','Before'],'Стана':['Стало','After'],'Светлина и цветове':['Свет и цвет','Light and colour'],'По-светло, равна дневна светлина, прозорецът не е преосветен':['Светлее, ровный дневной свет, окно не пересвечено','Brighter, even daylight, window not blown out'],
 'Прави стени':['Ровные стены','Straight walls'],'Вертикали и хоризонт':['Вертикали и горизонт','Verticals and horizon'],'Синьо небе в прозореца':['Голубое небо в окне','Blue sky in the window'],
 'Махни дребните вещи':['Убрать мелкие вещи','Remove small clutter'],'Чаши, дистанционно, чехли, сушилник':['Кружки, пульт, тапки, сушилка','Cups, remote, slippers, drying rack'],
 'ИИ не маха пукнатини, петна и влага и не добавя мебели. На снимката в обявата стои знак „Подобрена“.':['ИИ не убирает трещины, пятна и сырость и не добавляет мебель. На фото в объявлении стоит метка «Улучшено».','AI does not hide cracks, stains or damp and does not add furniture. The photo in the listing is marked “Enhanced”.'],
 'Оригинал':['Оригинал','Original'],'Вариант':['Вариант','Version'],'Още веднъж':['Ещё раз','Try again'],'Остави оригинала':['Оставить оригинал','Keep original'],'Вземи подобрената':['Взять улучшенное','Use enhanced'],
 'Около 30–60 секунди':['Около 30–60 секунд','About 30–60 seconds'],'Затвори':['Закрыть','Close'],
 'ИИ-фотографът още не е включен.':['ИИ-фотограф ещё не подключён.','The AI photographer is not switched on yet.'],
 'Безплатно: 5 подобрени снимки на обява. С Owner Plus — 30 на месец.':['Бесплатно: 5 улучшенных фото на объявление. С Owner Plus — 30 в месяц.','Free: 5 enhanced photos per listing. 30 a month with Owner Plus.'],
 'Безплатен план: 5 подобрени снимки на обява. В «Старт» — 50 на месец, в «ИИ секретар» — без ограничение.':['Бесплатный план: 5 улучшенных фото на объявление. В «Старт» — 50 в месяц, в «ИИ секретарь» — без ограничений.','Free plan: 5 enhanced photos per listing. 50 a month on Start, unlimited on AI secretary.'],
 'Остават':['Осталось','Left'],'подобрения за тази обява':['улучшений для этого объявления','enhancements for this listing'],'подобрения за 30 дни':['улучшений на 30 дней','enhancements for 30 days'],
 'Подобрения без ограничение по вашия план':['Улучшения без ограничений по вашему тарифу','Unlimited enhancements on your plan'],
 'Всяко „Още веднъж“ също се брои.':['Каждое «Ещё раз» тоже считается.','Each “Try again” counts too.'],
 'Достигнахте месечния лимит за подобряване на снимки.':['Достигнут месячный лимит улучшения фото.','You reached the monthly photo enhancement limit.'],
 'ИИ-фотографът временно не работи. Вече го оправяме — опитайте по-късно днес. Снимката ви не е засегната.':['ИИ-фотограф временно не работает. Мы уже чиним — попробуйте позже сегодня. Ваше фото не пострадало.','The AI photographer is temporarily unavailable. We are fixing it — please try again later today. Your photo is not affected.'],
 'Услугата е заета. Опитайте след минута.':['Сервис занят. Попробуйте через минуту.','The service is busy. Try again in a minute.'],
 'Не се получи. Опитайте отново.':['Не получилось. Попробуйте ещё раз.','That did not work. Please try again.'],
 'ИИ отказа да обработи тази снимка.':['ИИ отказался обрабатывать это фото.','The AI declined to process this photo.'],
 'Снимката е подобрена':['Фото улучшено','Photo enhanced'],'Оригиналът е върнат':['Оригинал возвращён','Original restored'],'Всички снимки са подобрени':['Все фото улучшены','All photos enhanced'],
 'Мебел и техника':['Мебель и техника','Furniture and appliances'],'Рада намери на снимките мебел и техника':['Рада нашла на фото мебель и технику','Rada found furniture and appliances in the photos'],
 'Махнете излишното, добавете това, което не е в кадър. Влиза в обявата и в подбора на клиенти.':['Снимите лишнее, добавьте то, что не попало в кадр. Это попадёт в объявление и в подбор клиентов.','Untick what is wrong, add what is out of frame. It goes into the listing and client matching.'],
 'не съм сигурна':['не уверена','not sure'],'+ Добави':['+ Добавить','+ Add'],'Добави свое…':['Добавить своё…','Add your own…'],'Намери по снимките':['Найти по фото','Find in photos'],'Търся мебелта…':['Ищу мебель…','Looking for furniture…'],
 'Обзаведен':['Обставлена','Furnished'],'Частично обзаведен':['Частично обставлена','Partly furnished'],'Необзаведен':['Без мебели','Unfurnished'],
 'Обзавеждане: предлагам':['Обзавеждане: предлагаю','Furnishing: I suggest'],'Приложи':['Применить','Apply'],
 'Качете снимки, после натиснете „Намери по снимките“.':['Загрузите фото, затем нажмите «Найти по фото».','Upload photos, then press “Find in photos”.'],
 'Рада ще разгледа снимките и ще предложи списък.':['Рада посмотрит фото и предложит список.','Rada will look at the photos and suggest a list.'],
 'На снимките не намерих мебел.':['На фото мебель не нашлась.','No furniture found in the photos.'],
 'Снимка, подобрена от ИИ':['Фото, улучшенное ИИ','Photo enhanced by AI'],
 'Одобрена':['Утверждено','Approved'],'Провери':['Проверить','Review'],'Нова · провери':['Новое · проверьте','New · review'],
 'Одобри подобрената':['Утвердить улучшенное','Approve enhanced'],'Одобри всички':['Утвердить все','Approve all'],
 'Одобрени':['Утверждено','Approved'],'Снимката е одобрена':['Фото утверждено','Photo approved'],'Всички снимки са одобрени':['Все фото утверждены','All photos approved'],
 'Отворете всяка снимка, сравнете и натиснете „Одобри“. Или одобрете всички наведнъж.':['Откройте каждое фото, сравните и нажмите «Утвердить». Или утвердите все сразу.','Open each photo, compare and press “Approve”. Or approve them all at once.'],
 'Купувачът вижда':['Покупатель видит','Buyers see'],
 'Подобрените със знак „ИИ“':['Улучшенные с меткой «ИИ»','Enhanced, marked “AI”'],'Със знак и бутон „Оригинал“':['С меткой и кнопкой «Оригинал»','With a mark and an “Original” button'],
 'Само оригиналите':['Только оригиналы','Originals only'],'Подобрените остават само за вас':['Улучшенные видите только вы','Only you see the enhanced ones'],
 'Подобрените без знак':['Улучшенные без метки','Enhanced, unmarked'],'Купувачът не вижда, че е ИИ':['Покупатель не видит, что это ИИ','Buyers don’t see it is AI'],
 'Без знак купувачът може да се почувства подведен на огледа, а някои портали изискват обработените снимки да са отбелязани. Решението е ваше.':['Без метки покупатель может почувствовать себя обманутым на показе, а некоторые порталы требуют отмечать обработанные фото. Решение за вами.','Without a mark buyers may feel misled at the viewing, and some portals require edited photos to be labelled. Your call.'],
 'Запазено':['Сохранено','Saved'],
 'Всички снимки са проверени. Изборът е запазен.':['Все фото проверены. Выбор сохранён.','All photos reviewed. Your choice is saved.']
});
const css=`.phai-pro{display:flex;flex-wrap:wrap;gap:12px 14px;align-items:center;background:var(--surface-2,#fff);border:1.5px solid var(--brand-soft,#fbe7e6);border-radius:16px;padding:14px 16px;margin:12px 0}
.phai-pro .ic{width:42px;height:42px;flex:none;display:grid;place-items:center;background:var(--brand-soft,#fbe7e6);border-radius:12px;transform:rotate(45deg)}.phai-pro .ic svg{transform:rotate(-45deg)}
.phai-pro b{display:block;font-size:15px}.phai-pro .s{font-size:13px;color:var(--mute,#6b6458)}.phai-pro .tx{flex:1 1 240px;min-width:0}.phai-pro button{flex:1 0 auto;justify-content:center;max-width:100%}
@media (max-width:640px){.phai-pro{flex-wrap:wrap}.phai-pro button{width:100%;justify-content:center}}
.phai-tag{display:inline-flex;align-items:center;gap:4px;background:rgba(27,26,23,.78);color:#fff;font:700 10px var(--font-text,sans-serif);letter-spacing:.06em;text-transform:uppercase;border-radius:999px;padding:3px 8px;pointer-events:none}
.phai-tag.new{background:#b45309}.phai-tag.ok{background:var(--ok,#1f8a4c)}
.phai-prog{flex:1 1 100%;display:flex;flex-direction:column;gap:6px}.phai-prog .bar{height:6px;border-radius:99px;background:var(--linen-200,#efe6d6);overflow:hidden}.phai-prog .bar i{display:block;height:100%;background:var(--ok,#1f8a4c);border-radius:99px}
.phai-prog .row{display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:700}.phai-prog .row .g{color:var(--ok,#1f8a4c)}.phai-prog .s{font-size:12.5px;color:var(--mute,#6b6458)}
.phai-pro .bts{flex:1 1 100%;display:flex;gap:8px;flex-wrap:wrap}.phai-pro .bts button{flex:1 1 200px}
.phai-ok-btn{background:var(--ok,#1f8a4c)!important;border-color:var(--ok,#1f8a4c)!important;color:#fff!important}
.phai-show{flex:1 1 100%;display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--line,#e7dccb);padding-top:12px}
.phai-show>b{font-size:13px}.phai-seg{display:flex;flex-direction:column;gap:6px}
.phai-seg button{display:flex;gap:10px;align-items:flex-start;text-align:left;width:100%;min-height:0;background:var(--surface,#fffdf8)!important;color:var(--ink,#1b1a17)!important;border:1.5px solid var(--line-strong,#cfc0a6)!important;border-radius:12px!important;padding:9px 12px!important;font:600 13.5px var(--font-text,sans-serif);box-shadow:none!important;cursor:pointer}
.phai-seg button i{width:18px;height:18px;flex:none;border-radius:50%;border:1.5px solid var(--line-strong,#cfc0a6);margin-top:1px;position:relative}
.phai-seg button.on{border-color:var(--brand-fill,#c8102e)!important;background:var(--brand-soft,#fdf3f2)!important}.phai-seg button.on i{border-color:var(--brand-fill,#c8102e)}.phai-seg button.on i::after{content:"";position:absolute;inset:3px;border-radius:50%;background:var(--brand-fill,#c8102e)}
.phai-seg button span{display:block;font-weight:500;font-size:12px;color:var(--mute,#6b6458)}
.phai-busy{position:absolute;inset:0;display:grid;place-items:center;background:rgba(255,253,248,.6);font-weight:800;font-size:12.5px;color:#352d24;text-align:center;padding:6px}
.phai-ov{position:fixed;inset:0;z-index:9999;background:rgba(27,26,23,.62);display:grid;place-items:center;padding:16px}
.phai-md{width:min(1060px,100%);max-height:100%;overflow:auto;background:var(--surface,#fffdf8);color:var(--ink,#1b1a17);border-radius:18px;box-shadow:0 30px 60px -10px rgba(0,0,0,.5);display:grid;grid-template-columns:1fr 320px}
@media (max-width:820px){.phai-md{grid-template-columns:1fr}}
.phai-ba{position:relative;background:#1b1a17;min-height:240px;user-select:none;touch-action:none}
.phai-ba img{display:block;width:100%;height:100%;object-fit:contain;max-height:72vh}
.phai-ba .bf{position:absolute;inset:0}.phai-ba .bf img{width:100%;height:100%}
.phai-ba .ln{position:absolute;top:0;bottom:0;width:3px;margin-left:-1px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.2);pointer-events:none}
.phai-ba .kn{position:absolute;top:50%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:#fff;color:#1b1a17;display:grid;place-items:center;font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,.3);pointer-events:none}
.phai-ba .l{position:absolute;bottom:12px;background:rgba(27,26,23,.75);color:#fff;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700}
.phai-ba input[type=range]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
.phai-ba .wait{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:#fff;background:rgba(27,26,23,.45);font-weight:800}
.phai-ba .wait small{display:block;font-weight:600;opacity:.85;margin-top:4px}
.phai-sd{padding:20px;display:flex;flex-direction:column;gap:11px}
.phai-sd h3{margin:0;font:700 17px var(--font-display,sans-serif)}
.phai-opt{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;cursor:pointer}.phai-opt b{display:block;font-size:14px}.phai-opt span{color:var(--mute,#6b6458);font-size:12.5px}
.phai-opt input{position:absolute;opacity:0;pointer-events:none}
.phai-opt i{width:34px;height:20px;border-radius:999px;background:var(--line-strong,#cfc0a6);position:relative;flex:none;margin-top:2px;transition:.15s}
.phai-opt i::after{content:"";position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:.15s}
.phai-opt input:checked+i{background:var(--brand-fill,#c8102e)}.phai-opt input:checked+i::after{left:17px}
.phai-note{background:var(--warn-soft,#fff4e0);color:var(--ink,#2e2208);border-radius:12px;padding:10px 12px;font-size:12.5px}
.phai-vers{display:flex;gap:8px}.phai-vers button{flex:1;height:54px;border-radius:9px;background:var(--linen-200,#efe6d6) center/cover;border:2px solid transparent;position:relative;cursor:pointer;padding:0;font:800 12px var(--font-text,sans-serif);color:var(--mute,#6b6458)}
.phai-vers button.on{border-color:var(--brand-fill,#c8102e)}.phai-vers button span{position:absolute;bottom:3px;left:5px;font-size:10px;font-weight:800;color:#fff;text-shadow:0 1px 2px #000}
.phai-acts{display:flex;gap:8px;margin-top:auto}.phai-acts button{flex:1;justify-content:center;white-space:normal}
.phai-x{position:absolute;right:10px;top:10px;width:36px;height:36px;min-height:0!important;padding:0!important;border-radius:50%!important;border:0;background:rgba(27,26,23,.75)!important;color:#fff!important;font-size:20px;line-height:1;cursor:pointer;z-index:2}
.phai-err{color:var(--brand-strong,#a30c25);font-weight:700;font-size:13px}
.phai-eq .grp{font:700 11px var(--font-text,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:var(--faint,#8f877a);margin-top:12px}
.phai-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.phai-chip{display:inline-flex;align-items:center;gap:7px;border:1.5px solid var(--line-strong,#cfc0a6);background:var(--surface-2,#fff);color:var(--ink,#1b1a17);border-radius:999px;padding:6px 12px;font:700 13.5px var(--font-text,sans-serif);cursor:pointer}
.phai-chip.on{border-color:var(--brand-fill,#c8102e);background:var(--brand-soft,#fdf3f2);color:var(--brand-strong,#7a091c)}
.phai-chip .ck{width:16px;height:16px;border-radius:4px;border:1.5px solid currentColor;display:grid;place-items:center;font:800 11px/1 var(--font-text,sans-serif);font-style:normal;background:none;flex:none}
.phai-chip{min-height:0;box-shadow:none;width:auto;flex:none;margin:0;line-height:1.3}
.phai-chip .ck{height:16px;padding:0}
.phai-chip.on .ck{background:var(--brand-fill,#c8102e);border-color:var(--brand-fill,#c8102e);color:#fff}
.phai-chip small{font-weight:600;color:var(--faint,#8f877a);font-size:11.5px}
.phai-add{display:flex;gap:8px;margin-top:10px}.phai-add input{flex:1;min-width:0;margin:0}
.phai-sug{margin-top:10px;font-size:13px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}`;
const st=document.createElement('style');st.textContent=css;document.head.append(st);
const ICON='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" style="color:var(--brand,#c8102e)"><path d="M3.5 7.5h4L9 5h6l1.5 2.5h4V19h-17z"/><path d="M12 9.7l3.3 3.3-3.3 3.3-3.3-3.3z"/></svg>';
const ERR={not_configured:'ИИ-фотографът още не е включен.',busy:'Услугата е заета. Опитайте след минута.',refused:'ИИ отказа да обработи тази снимка.',paused:'ИИ-фотографът временно не работи. Вече го оправяме — опитайте по-късно днес. Снимката ви не е засегната.'};
const errText=e=>{const m=String(e&&e.message||e);if(m==='limit')return 'Безплатно: 5 подобрени снимки на обява. С Owner Plus — 30 на месец.';if(m==='limit_free')return 'Безплатен план: 5 подобрени снимки на обява. В «Старт» — 50 на месец, в «ИИ секретар» — без ограничение.';if(m==='limit_month')return 'Достигнахте месечния лимит за подобряване на снимки.';return ERR[m]||'Не се получи. Опитайте отново.'};

const P={busy:{},batch:null};
const qLine=q=>!q?'':q.open?T('Подобрения без ограничение по вашия план'):q.left==null?'':`${T('Остават')} ${q.left} ${T('от')} ${q.per||q.month} ${T(q.per?'подобрения за тази обява':'подобрения за 30 дни')}. ${T('Всяко „Още веднъж“ също се брои.')}`;
const isAi=(p,x)=>x!=='_ok'&&!!(p&&p.photos_ai&&p.photos_ai[x]);
// одобрените снимки (подобрени или оставен оригинал) — photos_ai._ok: [пътища]
const okList=p=>(p&&p.photos_ai&&Array.isArray(p.photos_ai._ok))?p.photos_ai._ok:[];
const isOk=(p,x)=>okList(p).includes(x);
const withOk=(p,map,photos,add)=>{const s=new Set(okList(p).filter(x=>photos.includes(x)));(add||[]).forEach(x=>s.add(x));const r={...map};if(s.size)r._ok=[...s];else delete r._ok;return r};
// снимката чака преглед: подобрена, но не одобрена
// какво вижда купувачът: ai (със знак) / orig / plain (без знак)
const showMode=p=>{const m=p&&p.photos_ai&&p.photos_ai._show;return m==='orig'||m==='plain'?m:'ai'};
const shown=p=>{const m=showMode(p),map=(p&&p.photos_ai)||{};return (p.photos||[]).map(x=>m==='orig'&&typeof map[x]==='string'?map[x]:x)};
async function setShow(cfg,m){const p=cfg.prop;const map={...(p.photos_ai||{})};if(m==='ai')delete map._show;else map._show=m;const ok=await cfg.save({photos_ai:map});if(ok!==false){p.photos_ai=map;cfg.toast&&cfg.toast(T('Запазено'))}cfg.done&&cfg.done()}
const pending=(p,x)=>isAi(p,x)&&!isOk(p,x);
async function approve(cfg,paths){const p=cfg.prop;const map=withOk(p,p.photos_ai||{},p.photos,paths);const ok=await cfg.save({photos_ai:map});if(ok!==false)p.photos_ai=map;return ok!==false}
async function approveAll(cfg){const p=cfg.prop;const todo=p.photos.filter(x=>pending(p,x));if(!todo.length)return;if(await approve(cfg,todo))cfg.toast&&cfg.toast(T('Всички снимки са одобрени'));cfg.done&&cfg.done()}
async function call(cfg,path,opts){
 // cfg.fn хвърля Error(j.error); лимитът идва с допълнителни полета — затова fetch-ът е в raw режим, ако има
 try{return await cfg.fn({action:'photo_enhance',property_id:cfg.prop.id,path,opts})}
 catch(e){if(String(e.message)==='limit'){e.plus=cfg.owner&&!cfg.plus}throw e}}
// замества path с newPath в снимките; оригиналът се помни в photos_ai
async function apply(cfg,path,newPath,orig,okNow){const p=cfg.prop;const photos=p.photos.map(x=>x===path?newPath:x);let map={...(p.photos_ai||{})};
 const old=isAi(p,path)?path:null;delete map[path];map[newPath]=orig;map=withOk(p,map,photos,okNow?[newPath]:[]);moveRoom(cfg,path,newPath);const ok=await cfg.save({photos,photos_ai:map});
 if(ok!==false){p.photos=photos;p.photos_ai=map;if(old&&old!==newPath)cfg.sb.storage.from('property-photos').remove([old])}else moveRoom(cfg,newPath,path);return ok!==false}
const moveRoom=(cfg,a,b)=>{const r=cfg.rooms;if(r&&r[a]){r[b]=r[a];delete r[a]}};
async function revert(cfg,path){const p=cfg.prop;const orig=(p.photos_ai||{})[path];if(!orig)return approve(cfg,[path]);const photos=p.photos.map(x=>x===path?orig:x);let map={...p.photos_ai};delete map[path];map=withOk(p,map,photos,[orig]);
 moveRoom(cfg,path,orig);const ok=await cfg.save({photos,photos_ai:map});if(ok!==false){p.photos=photos;p.photos_ai=map;cfg.sb.storage.from('property-photos').remove([path])}else moveRoom(cfg,orig,path);return ok!==false}

// ---------- сравнение «беше / стана» ----------
function open(cfg,path){const p=cfg.prop;const orig=(p.photos_ai||{})[path]||path;
 const M={path,orig,vars:isAi(p,path)?[path]:[],sel:isAi(p,path)?path:null,busy:false,err:'',opts:{light:true,lines:true,sky:true,tidy:true},pos:50,fresh:[]};
 const ov=document.createElement('div');ov.className='phai-ov';document.body.append(ov);document.documentElement.style.overflow='hidden';
 const close=async(keep)=>{const drop=M.fresh.filter(x=>x!==keep);if(drop.length)cfg.sb.storage.from('property-photos').remove(drop);ov.remove();document.documentElement.style.overflow='';cfg.done&&cfg.done()};
 const draw=()=>{const after=M.sel?cfg.purl(M.sel):null;
  ov.innerHTML=`<div class="phai-md" role="dialog" aria-modal="true" aria-label="${esc(T('Професионален фотограф'))}"><div class="phai-ba" style="position:relative"><button class="phai-x" data-x aria-label="${esc(T('Затвори'))}">×</button>
   ${after?`<img src="${esc(after)}" alt=""><div class="bf" style="clip-path:inset(0 ${100-M.pos}% 0 0)"><img src="${esc(cfg.purl(M.orig))}" alt=""></div><div class="ln" style="left:${M.pos}%"></div><div class="kn" style="left:${M.pos}%">⇆</div><span class="l" style="left:12px">${esc(T('Беше'))}</span><span class="l" style="right:12px">${esc(T('Стана'))}</span><input type="range" min="0" max="100" value="${M.pos}" aria-label="${esc(T('Сравни'))}">`
   :`<img src="${esc(cfg.purl(M.orig))}" alt="">`}
   ${M.busy?`<div class="wait"><div>${esc(T('Обработвам…'))}<small>${esc(T('Около 30–60 секунди'))}</small></div></div>`:''}</div>
   <div class="phai-sd"><h3>${esc(T('Професионален фотограф'))}</h3>
   ${[['light','Светлина и цветове','По-светло, равна дневна светлина, прозорецът не е преосветен'],['lines','Прави стени','Вертикали и хоризонт'],['sky','Синьо небе в прозореца',''],['tidy','Махни дребните вещи','Чаши, дистанционно, чехли, сушилник']].map(([k,a,b])=>`<label class="phai-opt"><input type="checkbox" data-o="${k}" ${M.opts[k]?'checked':''}><i></i><div><b>${esc(T(a))}</b>${b?`<span>${esc(T(b))}</span>`:''}</div></label>`).join('')}
   <div class="phai-note">${esc(T('ИИ не маха пукнатини, петна и влага и не добавя мебели. На снимката в обявата стои знак „Подобрена“.'))}</div>
   ${M.q&&qLine(M.q)?`<div class="phai-note phai-q">${esc(qLine(M.q))}</div>`:''}
   ${M.err?`<div class="phai-err">${esc(T(M.err))}</div>`:''}
   <div class="phai-vers"><button data-v="" class="${M.sel?'':'on'}" style="background-image:url('${esc(cfg.purl(M.orig))}')"><span>${esc(T('Оригинал'))}</span></button>${M.vars.map((v,i)=>`<button data-v="${esc(v)}" class="${M.sel===v?'on':''}" style="background-image:url('${esc(cfg.purl(v))}')"><span>${esc(T('Вариант'))} ${i+1}</span></button>`).join('')}${M.vars.length<3&&!M.busy?`<button data-again ${M.busy?'disabled':''}>${esc(T(M.vars.length?'Още веднъж':'Подобри'))}</button>`:''}</div>
   <div class="phai-acts"><button class="sec btn s" data-keep ${M.busy?'disabled':''}>${esc(T('Остави оригинала'))}</button><button class="pri btn p phai-ok-btn" data-use ${!M.sel||M.busy?'disabled':''}>✓ ${esc(T('Одобри подобрената'))}</button></div></div></div>`};
 const run=async()=>{M.busy=true;M.err='';draw();try{const j=await call(cfg,path,M.opts);if(M.q&&j.left!=null)M.q.left=j.left;M.vars.push(j.path);M.fresh.push(j.path);M.sel=j.path;M.pos=50}catch(e){M.err=errText(e)}M.busy=false;draw()};
 ov.addEventListener('input',e=>{if(e.target.type==='range'){M.pos=+e.target.value;const bf=ov.querySelector('.bf');if(bf)bf.style.clipPath=`inset(0 ${100-M.pos}% 0 0)`;ov.querySelectorAll('.ln,.kn').forEach(x=>x.style.left=M.pos+'%')}});
 ov.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.o;if(k)M.opts[k]=e.target.checked});
 ov.addEventListener('click',async e=>{const t=e.target;if(t===ov||t.closest('[data-x]')){if(!M.busy)close(isAi(p,path)?path:null);return}
  let b;if(b=t.closest('[data-v]')){M.sel=b.dataset.v||null;draw();return}
  if(t.closest('[data-again]')){if(!M.busy)run();return}
  if(t.closest('[data-keep]')){const was=isAi(p,path);await revert(cfg,path);cfg.toast&&cfg.toast(T(was?'Оригиналът е върнат':'Снимката е одобрена'));close(null);return}
  if(t.closest('[data-use]')&&M.sel){if(M.sel!==path){const ok=await apply(cfg,path,M.sel,M.orig,true);if(ok)cfg.toast&&cfg.toast(T('Снимката е одобрена'));close(ok?M.sel:null)}else{await approve(cfg,[path]);cfg.toast&&cfg.toast(T('Снимката е одобрена'));close(path)}return}});
 document.addEventListener('keydown',function k(e){if(e.key==='Escape'&&document.body.contains(ov)&&!M.busy){document.removeEventListener('keydown',k);close(isAi(p,path)?path:null)}});
 cfg.fn({action:'photo_quota',property_id:p.id}).then(j=>{if(j&&!j.error){M.q=j;if(document.body.contains(ov)&&!M.busy)draw()}}).catch(()=>{});
 draw();if(!M.vars.length)run()}

// ---------- всички снимки наведнъж (прилага се веднага, оригиналите остават) ----------
async function all(cfg,onTick){const p=cfg.prop;const todo=p.photos.filter(x=>!isAi(p,x)&&!isOk(p,x));P.batch={n:todo.length,i:0};let err=null;
 for(const x of todo){if(!p.photos.includes(x))continue;P.busy[x]=1;onTick&&onTick();
  try{const j=await call(cfg,x,{});await apply(cfg,x,j.path,x)}catch(e){err=e;delete P.busy[x];break}
  delete P.busy[x];P.batch.i++;onTick&&onTick()}
 P.batch=null;onTick&&onTick();if(err)cfg.toast&&cfg.toast(T(errText(err)));else if(todo.length)cfg.toast&&cfg.toast(T('Всички снимки са подобрени'))}

const proCard=(p,opts={})=>{const ph=p.photos||[];const n=ph.filter(x=>!isAi(p,x)&&!isOk(p,x)).length;const b=P.batch;
 const touched=ph.filter(x=>isAi(p,x)||isOk(p,x));const okN=ph.filter(x=>isOk(p,x)).length;const pend=ph.filter(x=>pending(p,x)).length;
 const prog=touched.length&&!b?`<div class="phai-prog"><div class="row"><span>${esc(T('Одобрени'))}: ${okN} ${esc(T('от'))} ${ph.length}</span>${!pend&&!n?`<span class="g">✓</span>`:''}</div><div class="bar"><i style="width:${Math.round(okN/ph.length*100)}%"></i></div><div class="s">${esc(T(pend?'Отворете всяка снимка, сравнете и натиснете „Одобри“. Или одобрете всички наведнъж.':'Всички снимки са проверени. Изборът е запазен.'))}</div></div>`:'';
 const main=b?`<button class="${opts.btn||'pri'}" disabled>${esc(T('Обработвам снимка'))} ${b.i+1} ${esc(T('от'))} ${b.n}</button>`:n?`<button type="button" class="${pend?(opts.btn2||'sec'):(opts.btn||'pri')}" data-phai-all>${esc(T('Подобри всички снимки'))} (${n})</button>`:'';
 const okb=!b&&pend?`<button type="button" class="${opts.btn||'pri'} phai-ok-btn" data-phai-ok>✓ ${esc(T('Одобри всички'))} (${pend})</button>`:'';
 return `<div class="phai-pro"><div class="ic">${ICON}</div><div class="tx"><b>${esc(T('Професионален фотограф'))}</b><div class="s">${esc(T('ИИ изправя стените, прави снимката светла и равна, слага синьо небе в прозореца и маха дребните вещи. Оригиналите остават, вие избирате.'))}</div></div>
 ${prog}${main||okb?`<div class="bts">${okb}${main}</div>`:''}${touched.some(x=>isAi(p,x))?showBox(p):''}</div>`};
const showBox=p=>{const m=showMode(p);const o=[['ai','Подобрените със знак „ИИ“','Със знак и бутон „Оригинал“'],['orig','Само оригиналите','Подобрените остават само за вас'],['plain','Подобрените без знак','Купувачът не вижда, че е ИИ']];
 return `<div class="phai-show"><b>${esc(T('Купувачът вижда'))}</b><div class="phai-seg">${o.map(([k,a,b])=>`<button type="button" data-phai-show="${k}" class="${m===k?'on':''}"><i></i><div>${esc(T(a))}<span>${esc(T(b))}</span></div></button>`).join('')}</div>
 ${m==='plain'?`<div class="phai-note">${esc(T('Без знак купувачът може да се почувства подведен на огледа, а някои портали изискват обработените снимки да са отбелязани. Решението е ваше.'))}</div>`:''}</div>`};
const tag=(p,x)=>P.busy[x]?`<span class="phai-busy">${esc(T('Обработвам…'))}</span>`:isOk(p,x)?`<span class="phai-tag ok">✓ ${esc(T(isAi(p,x)?'Одобрена':'Оригинал'))}</span>`:isAi(p,x)?`<span class="phai-tag new">✦ ${esc(T('Нова · провери'))}</span>`:'';
// надпис на бутона под снимката
const btnText=(p,x)=>T(pending(p,x)?'Провери':isAi(p,x)||isOk(p,x)?'Сравни':'Подобри');

// ---------- мебел и техника ----------
const E={};// pid → {found:[{k,sure}], furnished}
const FURN={full:'Обзаведен',partly:'Частично обзаведен',none:'Необзаведен'};
function setFound(pid,j){if(!j||!Array.isArray(j.equipment))return;E[pid]={found:j.equipment,furnished:j.furnished}}
function eqCard(p,opts={}){const EQ=window.OGEQ;if(!EQ)return'';const lg=window.OG_LANG||'bg';const cur=new Set(p.equipment||[]);const f=E[p.id];
 const keys=new Set([...(f?f.found.map(x=>x.k):[]),...cur]);const unsure=new Set(f?f.found.filter(x=>!x.sure).map(x=>x.k):[]);
 const chip=k=>`<button type="button" class="phai-chip ${cur.has(k)?'on':''}" data-eq="${esc(k)}" data-noi18n><span class="ck">${cur.has(k)?'✓':''}</span>${esc(EQ.label(k,lg))}${unsure.has(k)&&!cur.has(k)?` <small>${esc(T('не съм сигурна'))}</small>`:''}</button>`;
 const groups=EQ.groups.map(g=>({g,ks:g.keys.filter(k=>keys.has(k))})).filter(x=>x.ks.length);const custom=[...keys].filter(k=>!EQ.isKey(k));
 const sug=f&&FURN[f.furnished];
 return `<div class="phai-eq ${opts.cls||'card'}"><div style="display:flex;gap:10px;align-items:center">${opts.av||''}<div style="flex:1;min-width:0"><b>${esc(T(f?'Рада намери на снимките мебел и техника':'Мебел и техника'))}</b><div class="s" style="font-size:13px;color:var(--mute)">${esc(T(keys.size?'Махнете излишното, добавете това, което не е в кадър. Влиза в обявата и в подбора на клиенти.':(f?'На снимките не намерих мебел.':(p.photos||[]).length?'Рада ще разгледа снимките и ще предложи списък.':'Качете снимки, после натиснете „Намери по снимките“.')))}</div></div>
 <button type="button" class="${opts.btn||'sec'}" data-eqfind ${(p.photos||[]).length?'':'disabled'} style="flex:none">${esc(T(E.wait===p.id?'Търся мебелта…':'Намери по снимките'))}</button></div>
 ${groups.map(x=>`<div class="grp" data-noi18n>${esc(EQ.groupName(x.g.g,lg))}</div><div class="phai-chips">${x.ks.map(chip).join('')}</div>`).join('')}
 ${custom.length?`<div class="phai-chips">${custom.map(chip).join('')}</div>`:''}
 ${sug&&sug!==p.furniture?`<div class="phai-sug"><span>${esc(T('Обзавеждане: предлагам'))} <b>${esc(T(sug))}</b></span><button type="button" class="${opts.link||'link'}" data-eqfurn="${esc(sug)}">${esc(T('Приложи'))}</button></div>`:''}
 <div class="phai-add"><input list="phai-dl" data-eqin placeholder="${esc(T('Добави свое…'))}" maxlength="40"><button type="button" class="${opts.btn||'sec'}" data-eqadd>${esc(T('+ Добави'))}</button></div>
 <datalist id="phai-dl">${EQ.keys.filter(k=>!cur.has(k)).map(k=>`<option value="${esc(EQ.label(k,lg))}">`).join('')}</datalist></div>`}
// клик по чип / добавяне → връща новия масив (извикващият го запазва)
function eqToggle(p,k){const s=new Set(p.equipment||[]);s.has(k)?s.delete(k):s.add(k);return [...s]}
function eqAdd(p,text){const t=String(text||'').trim().slice(0,40);if(!t)return null;const EQ=window.OGEQ;const lg=window.OG_LANG||'bg';
 const k=EQ.keys.find(x=>['bg','ru','en'].some(l=>EQ.label(x,l).toLowerCase()===t.toLowerCase()))||t;const s=new Set(p.equipment||[]);s.add(k);return [...s]}
async function eqFind(p,fn,rooms){if(!(p.photos||[]).length)return null;E.wait=p.id;
 try{const j=await fn({action:'photo_check',mode:'eq',photos:p.photos.slice(0,8).map(x=>({path:x,room:(rooms&&rooms[x])||''}))});setFound(p.id,j);
  // сигурните находки се отбелязват сами
  const s=new Set(p.equipment||[]);for(const x of j.equipment||[])if(x.sure)s.add(x.k);return {equipment:[...s],j}}
 finally{E.wait=null}}

window.PHAI={setShow,showMode,shown,open,all,approveAll,btnText,isOk,pending,proCard,tag,isAi,apply,revert,eqCard,eqToggle,eqAdd,eqFind,setFound,state:P,ICON};
})();
