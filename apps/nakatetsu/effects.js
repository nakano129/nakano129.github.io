/* Presentation only: never generates gameplay dice, changes moves or writes network state. */
(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const select=el('view-speed'), sound=el('fx-sound'), face=el('die-face');
  const valid=new Set(['0.25','0.5','0.75','1','1.5']);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let speed='1',audible=true,ctx=null,frame=0,shown=null;
  const sources=new Set();
  try{
    const saved=localStorage.getItem('nakatetsu.speed');if(valid.has(saved))speed=saved;
    audible=localStorage.getItem('nakatetsu.sound')!=='off';
  }catch{}
  select.value=speed;
  function soundLabel(){sound.textContent=audible?'音あり':'消音';sound.setAttribute('aria-pressed',String(audible));}
  soundLabel();
  function unlock(){
    if(!audible)return;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      ctx??=new Audio();
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{}
  }
  window.addEventListener('pointerdown',unlock,{passive:true});
  window.addEventListener('keydown',unlock,{passive:true});
  function stopSounds(){
    for(const o of sources){try{o.stop();}catch{}}
    sources.clear();
  }
  sound.addEventListener('click',()=>{
    audible=!audible;soundLabel();if(!audible)stopSounds();else unlock();
    try{localStorage.setItem('nakatetsu.sound',audible?'on':'off');}catch{}
  });
  function tone(at,freq,length,volume,wave='triangle'){
    if(!audible||!ctx||ctx.state!=='running')return;
    try{
      const osc=ctx.createOscillator(),g=ctx.createGain();
      osc.type=wave;osc.frequency.setValueAtTime(freq,at);
      g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.007);g.gain.exponentialRampToValueAtTime(.0001,at+length);
      osc.connect(g);g.connect(ctx.destination);sources.add(osc);
      osc.onended=()=>{sources.delete(osc);osc.disconnect();g.disconnect();};
      osc.start(at);osc.stop(at+length+.008);
    }catch{}
  }
  function playRoll(ms){
    if(!audible||!ctx||ctx.state!=='running')return;
    stopSounds();
    const at=ctx.currentTime,sec=ms/1000;
    for(let i=0;i<5;i++)tone(at+sec*(i/6),[230,275,245,315,267][i],.045,.052,'square');
    tone(at+sec,620,.106,.075);tone(at+sec+.047,820,.142,.065);
  }
  function clearFace(keep){
    cancelAnimationFrame(frame);frame=0;face.classList.remove('rolling');face.style.removeProperty('--roll-time');
    face.textContent=keep&&shown!==null?String(shown):'–';
  }
  select.addEventListener('change',()=>{
    speed=valid.has(select.value)?select.value:'1';
    try{localStorage.setItem('nakatetsu.speed',speed);}catch{}
    clearFace(true);stopSounds();
    document.dispatchEvent(new Event('nakatetsu-speed'));
  });
  const duration=()=>reduced.matches?0:Math.min(2300,550/Number(speed));
  function update(prev,next){
    const die=Number.isInteger(next.die)?next.die:null;
    el('travel-count').textContent=die===null?'– / –':String(next.step)+' / '+String(next.step+next.remaining);
    if(next===prev)return;
    if(die===null){
      if(shown!==null){shown=null;clearFace(false);stopSounds();el('die-summary').textContent='';}
      return;
    }
    const news=prev&&next.serial>prev.serial&&next.last?.type==='roll'&&prev.die===null;
    if(!news&&die===shown)return;
    shown=die;clearFace(true);
    el('die-summary').textContent='サイコロの目は、'+die+'です。';
    if(!news)return;
    const ms=duration();playRoll(ms);
    if(ms===0)return;
    const seq=[4,11,2,9,6,12,8,3,10,5,7,1],start=performance.now();
    face.style.setProperty('--roll-time',ms+'ms');face.classList.add('rolling');
    face.textContent=String(seq[0]);
    function spin(now){
      const fraction=(now-start)/ms;
      if(fraction>=1){clearFace(true);return;}
      face.textContent=String(seq[Math.min(seq.length-1,Math.floor(fraction*seq.length))]);
      frame=requestAnimationFrame(spin);
    }
    frame=requestAnimationFrame(spin);
  }
  window.NakatetsuEffects=Object.freeze({
    update,
    animateMascot(inner,body,feet,dx,dy){
      if(reduced.matches||!inner?.animate||(!dx&&!dy))return;
      const duration=Math.min(920,195/Number(speed));
      inner.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0px,0px)'}],
        {duration,easing:'linear'});
      const k=offsets=>offsets.map(([x,y])=>({transform:'translate('+x+'px,'+y+'px)'}));
      body.animate(k([[0,0],[0,-2.7],[0,-.5],[0,-2.7],[0,0]]),{duration});
      feet[0].animate(k([[0,0],[-2,-3],[1,0],[2,-.5],[0,0]]),{duration});
      feet[1].animate(k([[0,0],[2,-.5],[-1,0],[-2,-3],[0,0]]),{duration});
    },
    delay(ms){return Math.max(65,ms/Number(speed));},
    rollDelay(){return duration();},
    reset(){shown=null;clearFace(false);stopSounds();el('travel-count').textContent='– / –';el('die-summary').textContent='';}
  });
})();
