/* Слайдер «беше/стана» и поява на чиповете с мебел — лендинги Pro и Owner. Без текст: текстовете са в HTML и речниците. */
(function(){
function init(){
 document.querySelectorAll('.aiph-ba').forEach(function(b){var r=b.querySelector('input'),bf=b.querySelector('.bf'),ln=b.querySelector('.ln'),kn=b.querySelector('.kn');
  function set(v){bf.style.clipPath='inset(0 '+(100-v)+'% 0 0)';ln.style.left=kn.style.left=v+'%'}
  r.addEventListener('input',function(){set(+r.value)});
  // подсказка: слайдерът се движи веднъж, когато блокът се появи
  var done=false,io=new IntersectionObserver(function(es){if(done||!es[0].isIntersecting)return;done=true;io.disconnect();
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var t0=performance.now();
   (function step(t){var k=Math.min(1,(t-t0)/1800),v=50+28*Math.sin(k*Math.PI*2);set(v);r.value=v;if(k<1)requestAnimationFrame(step);else{set(50);r.value=50}})(t0)},{threshold:.5});io.observe(b)});
 document.querySelectorAll('.aiph-eq').forEach(function(e){var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){e.classList.add('on');io.disconnect()}},{threshold:.4});io.observe(e)});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
