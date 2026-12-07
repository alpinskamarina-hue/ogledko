/* Мебел и техника в имота: общи ключове за Owner, Pro, живата връзка и портала.
   ИИ (photo_check) връща само тези ключове; собствени добавки се пазят като текст.
   Ключовете са копирани и във функцията telegram (EQUIP_KEYS) — сменяйте ги заедно. */
(function(){
const G=[
 ['live',{bg:'Хол',ru:'Гостиная',en:'Living room'},[
  ['sofa','Диван','Диван','Sofa'],['corner_sofa','Ъглов диван','Угловой диван','Corner sofa'],['sofa_bed','Разтегателен диван','Диван-кровать','Sofa bed'],
  ['armchair','Фотьойл','Кресло','Armchair'],['coffee_table','Холна масичка','Журнальный столик','Coffee table'],['tv','Телевизор','Телевизор','TV'],
  ['tv_stand','ТВ шкаф','Тумба под ТВ','TV stand'],['bookcase','Етажерка','Книжный шкаф','Bookcase'],['dining_table','Маса за хранене','Обеденный стол','Dining table'],
  ['chairs','Столове','Стулья','Chairs'],['rug','Килим','Ковёр','Rug'],['curtains','Пердета','Шторы','Curtains']]],
 ['kitchen',{bg:'Кухня',ru:'Кухня',en:'Kitchen'},[
  ['kitchen_units','Кухненски шкафове','Кухонный гарнитур','Kitchen units'],['fridge','Хладилник','Холодильник','Fridge'],['stove','Готварска печка','Плита с духовкой','Cooker with oven'],
  ['hob','Котлон','Варочная панель','Hob'],['oven','Фурна','Духовой шкаф','Oven'],['hood','Абсорбатор','Вытяжка','Cooker hood'],['dishwasher','Съдомиялна','Посудомоечная машина','Dishwasher'],
  ['microwave','Микровълнова','Микроволновка','Microwave'],['coffee_machine','Кафемашина','Кофемашина','Coffee machine']]],
 ['bed',{bg:'Спалня',ru:'Спальня',en:'Bedroom'},[
  ['bed_double','Спалня (двойно легло)','Двуспальная кровать','Double bed'],['bed_single','Единично легло','Односпальная кровать','Single bed'],['bunk_bed','Двуетажно легло','Двухъярусная кровать','Bunk bed'],
  ['wardrobe','Гардероб','Шкаф для одежды','Wardrobe'],['dresser','Скрин','Комод','Chest of drawers'],['nightstand','Нощни шкафчета','Прикроватные тумбы','Bedside tables'],
  ['desk','Бюро','Письменный стол','Desk'],['office_chair','Офис стол','Офисное кресло','Office chair'],['mirror','Огледало','Зеркало','Mirror']]],
 ['bath',{bg:'Баня',ru:'Ванная',en:'Bathroom'},[
  ['washer','Пералня','Стиральная машина','Washing machine'],['dryer','Сушилня','Сушильная машина','Tumble dryer'],['boiler','Бойлер','Бойлер','Water heater'],
  ['shower','Душ кабина','Душевая кабина','Shower cabin'],['bathtub','Вана','Ванна','Bathtub']]],
 ['climate',{bg:'Климат и др.',ru:'Климат и др.',en:'Climate & more'},[
  ['ac','Климатик','Кондиционер','Air conditioner'],['radiator','Радиатори','Радиаторы','Radiators'],['fireplace','Камина','Камин','Fireplace'],
  ['balcony_furniture','Мебели на терасата','Мебель на балконе','Balcony furniture'],['blinds','Щори','Жалюзи','Blinds']]]];
const L={},GR={};for(const [g,,items] of G)for(const [k,bg,ru,en] of items){L[k]={bg,ru,en};GR[k]=g}
const lang=()=>{const l=(window.OG_LANG||document.documentElement.lang||'bg').slice(0,2);return ['bg','ru','en'].includes(l)?l:'bg'};
window.OGEQ={
 groups:G.map(([g,n,items])=>({g,name:n,keys:items.map(x=>x[0])})),
 keys:Object.keys(L),
 // ключ → надпис на езика; собствен текст се връща както е
 label:(k,l)=>L[k]?L[k][l||lang()]:String(k),
 group:k=>GR[k]||'',
 groupName:(g,l)=>{const x=G.find(y=>y[0]===g);return x?x[1][l||lang()]:{bg:'Друго',ru:'Другое',en:'Other'}[l||lang()]},
 isKey:k=>!!L[k]
};
})();
