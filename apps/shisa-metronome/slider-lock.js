(function(){
'use strict';const KEY='nakano-slider-lock-v1';let locked=true;
try{locked=localStorage.getItem(KEY)!=='off'}catch(_){}
function render(){
  document.querySelectorAll('input[type="range"]').forEach(input=>{input.disabled=locked;input.classList.toggle('slider-locked',locked)});
  document.querySelectorAll('[data-slider-lock]').forEach(button=>{const label=locked?'🔒 スライダー固定 ON':'🔓 スライダー固定 OFF';if(button.textContent!==label)button.textContent=label;button.setAttribute('aria-pressed',String(locked))})
}
document.addEventListener('click',event=>{if(!event.target.closest('[data-slider-lock]'))return;locked=!locked;try{localStorage.setItem(KEY,locked?'on':'off')}catch(_){}render()});
const stage=document.getElementById('stages');if(stage)new MutationObserver(render).observe(stage,{childList:true});
render();
})();
