"use strict";
(function(){
 const v=document.getElementById('video'),stage=v.closest('.stage'),out=document.getElementById('zoomValue'),plus=document.getElementById('zoomIn'),minus=document.getElementById('zoomOut'),reset=document.getElementById('zoomReset');
 let scale=1,x=0,y=0,ready=false;
 const pointers=new Map();
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 function dimensions(){
  const w=stage.clientWidth,h=stage.clientHeight,iw=v.videoWidth||w,ih=v.videoHeight||h,ratio=Math.min(w/iw,h/ih);
  return {w,h,dw:iw*ratio,dh:ih*ratio};
 }
 function apply(){
  if(!ready){scale=1;x=0;y=0}
  const {w,h,dw,dh}=dimensions();
  const maxX=Math.max(0,(dw*scale-w)/2),maxY=Math.max(0,(dh*scale-h)/2);
  x=clamp(x,-maxX,maxX);y=clamp(y,-maxY,maxY);
  v.style.transform=scale===1?'none':`translate(${x}px, ${y}px) scale(${scale})`;
  const label=scale.toFixed(1)+'倍';
  // Avoid replacing an already translated label during every pan movement.
  if(out.dataset.scale!==label){out.dataset.scale=label;out.textContent=label}
  plus.disabled=!ready||scale>=5;minus.disabled=!ready||scale<=1;reset.disabled=!ready||scale===1&&x===0&&y===0;
  stage.classList.toggle('zoom-ready',ready);stage.classList.toggle('zoomed',scale>1);
 }
 function setScale(next,oldAnchor={x:0,y:0},newAnchor=oldAnchor){
  if(!ready)return;
  const z=clamp(next,1,5),ratio=z/scale;
  x=newAnchor.x-(oldAnchor.x-x)*ratio;y=newAnchor.y-(oldAnchor.y-y)*ratio;
  scale=z;if(z===1)x=y=0;apply();
 }
 function clear(){scale=1;x=y=0;pointers.clear();stage.classList.remove('dragging');apply()}
 function loaded(){ready=!!v.getAttribute('src')&&!v.srcObject&&v.readyState>=1;clear()}
 plus.addEventListener('click',()=>setScale(Math.min(5,Math.round((scale+0.5)*10)/10)));
 minus.addEventListener('click',()=>setScale(Math.max(1,Math.round((scale-0.5)*10)/10)));
 reset.addEventListener('click',clear);
 v.addEventListener('loadedmetadata',loaded);
 v.addEventListener('emptied',()=>{ready=false;clear()});
 v.addEventListener('loadstart',()=>{ready=false;clear()});
 window.addEventListener('resize',apply);
 if(window.ResizeObserver)new ResizeObserver(apply).observe(stage);
 function p(e){const r=stage.getBoundingClientRect();return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}}
 function geometry(){
  const pts=[...pointers.values()];if(pts.length<2)return null;
  return {mid:{x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2},d:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)};
 }
 stage.addEventListener('pointerdown',e=>{
  if(!ready||e.pointerType==='mouse'&&e.button!==0||pointers.size>=2)return;
  pointers.set(e.pointerId,p(e));try{stage.setPointerCapture(e.pointerId)}catch{}
  if(scale>1||pointers.size===2)stage.classList.add('dragging');
  e.preventDefault();
 });
 stage.addEventListener('pointermove',e=>{
  if(!ready||!pointers.has(e.pointerId))return;
  const old=pointers.get(e.pointerId),before=geometry(),next=p(e);pointers.set(e.pointerId,next);
  if(before){const after=geometry();if(before.d>2&&after.d>2)setScale(scale*after.d/before.d,before.mid,after.mid)}
  else if(scale>1){x+=next.x-old.x;y+=next.y-old.y;apply()}
 });
 function end(e){pointers.delete(e.pointerId);if(!pointers.size)stage.classList.remove('dragging')}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,end);
 // Avoid turning the surrounding page into a zoom target; Ctrl-wheel over
 // the video is handled locally, normal scrolling remains available.
 stage.addEventListener('wheel',e=>{if(ready&&e.ctrlKey){e.preventDefault();const anchor=p(e);setScale(scale*Math.exp(-e.deltaY*0.007),anchor,anchor)}},{passive:false});
 loaded();
})();
