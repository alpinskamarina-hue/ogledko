(async()=>{const R='https://raw.githubusercontent.com/alpinskamarina-hue/ogledko/79d99da/';
const [h,i18,dm]=await Promise.all([fetch(R+'app/index.html').then(r=>r.text()),fetch(R+'assets/i18n.js').then(r=>r.text()),fetch(R+'assets/demo.js').then(r=>r.text())]);
const P={id:'ChIJdbO1z7kipEARMnPYqSqQCiY',name:'Имоти Бяла и Обзор - Realty Invest BG Ltd',addr:'Khan Omurtag 24, 9101 Byala, Bulgaria',rating:4.9,n:72};
const inj="(()=>{const of=window.fetch;window.fetch=async(u,o)=>{try{const b=o&&o.body&&JSON.parse(o.body);if(b&&b.action==='gplace_find'){await new Promise(r=>setTimeout(r,700));return new Response(JSON.stringify({place:"+JSON.stringify(P)+",others:[],url:'https://maps.google.com/?cid=2741161836120929074'}),{headers:{'content-type':'application/json'}})}}catch(_){}return of(u,o)}})()";
let x=h.replace('<head>','<head><script>'+inj+'<\/script>').replace(/<script src="\/assets\/demo\.js\?v=\d+"><\/script>/,()=>'<script>'+dm.replace(/<\/script/g,'<\\/script')+'<\/script>').replace(/<script src="\/assets\/i18n\.js\?v=\d+"><\/script>/,()=>'<script>'+i18.replace(/<\/script/g,'<\\/script')+'<\/script>');
document.open();document.write(x);document.close()})()
