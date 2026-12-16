'use strict';
const modes=['solo','cpu','online'];
try{
  const prior=localStorage.getItem('nakanoTriangleGameMode');
  if(modes.includes(prior)){
    const label=document.getElementById('last-mode');
    label.hidden=false;
    label.textContent=prior==='solo'?'まえは「ひとりでプレイ」であそびました。':prior==='cpu'?'まえは コンピュータと あそびました。':'まえは オンラインで あそびました。';
    document.querySelector('[data-mode="'+prior+'"]').classList.add('prior-mode');
  }
}catch{}
for(const a of document.querySelectorAll('.game-mode'))a.addEventListener('click',()=>{try{localStorage.setItem('nakanoTriangleGameMode',a.dataset.mode);}catch{}});
