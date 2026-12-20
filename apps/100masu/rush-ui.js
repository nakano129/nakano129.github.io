(()=>{'use strict';
const messages=[
 ['あわてなくていいよ','式を見てから答えをえらぼう。'],
 ['注意：連打はやめよう','式を一つずつ読んでから押そう。'],
 ['ストップ！ 連打しない！','答えを考えてから押そう。']
];
window.MathRushUI=()=>{
 const nodes=messages.map((_,i)=>document.getElementById('rush-stage-'+(i+1)));
 let level=0,timer=0;
 nodes.forEach((n,i)=>{
  if(!n)return;
  const head=document.createElement('strong'),body=document.createElement('span');
  head.textContent=messages[i][0];body.textContent=messages[i][1];n.replaceChildren(head,body);
 });
 function clear(){
  clearTimeout(timer);timer=0;
  for(const n of nodes)if(n){n.hidden=true;n.parentElement?.removeAttribute('data-rush-visible');}
 }
 function show(){
  clear();level=Math.min(messages.length,level+1);const n=nodes[level-1];if(!n)return;
  n.hidden=false;if(n.classList.contains('rush-near'))n.parentElement?.setAttribute('data-rush-visible','');
  timer=setTimeout(clear,2800);
 }
 return {show,clear,reset(){clear();level=0}};
};
})();
