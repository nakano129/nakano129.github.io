/* Presentation only: never generates gameplay dice, changes moves or writes network state. */
(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const select=el('view-speed'), sound=el('fx-sound'), face=el('die-face');
  const valid=new Set(['0.25','0.5','0.75','1','1.5']);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let speed='1',audible=true,ctx=null,shown=null;
  const sources=new Set(), music=new Set();
  let fxBus,bgmBus,track='',timer=0,noteIndex=0,nextNote=0;
  const get=(key,def)=>{try{return localStorage.getItem('foxwest.'+key)??def;}catch{return def;}};
  const put=(key,v)=>{try{localStorage.setItem('foxwest.'+key,v);}catch{}};
  const clampLevel=n=>Math.max(1,Math.min(10,Math.round(n)));
  const legacyVolume=Number(get('bgm-volume',30));
  const savedLevel=get('bgm-level-v1','');
  let bgm=get('bgm','on')==='on',fv=Number(get('fx-volume',60));
  let bv=/^(?:[1-9]|10)$/.test(savedLevel)?Number(savedLevel):clampLevel(legacyVolume>0?legacyVolume/10:3);
  if(!savedLevel&&legacyVolume===0){
    bgm=false;put('bgm','off');put('bgm-level-v1',String(bv));
  }
  const songs={travel:[.25,[67,69,71,74,72,71,69,0,67,64,67,69,71,69,67,0],[43,48,45,43]],shop:[.31,[72,0,76,79,77,76,74,0,71,74,77,81,79,77,74,0],[48,53,55,55]],results:[.34,[72,76,79,84,83,0,79,0,77,81,84,86,84,0,81,0],[48,52,53,48]]};
  const shopDialog=el('shop');
  let gamePhase=null;
  const picker=window.FoxSceneMusic?.create({context:()=>ctx,bus:()=>bgmBus,enabled:()=>bgm,unlock,restore:sync,onChange:sync,get,put});
  const hz=n=>440*2**((n-69)/12);
  function levels(){if(ctx&&fxBus){fxBus.gain.setTargetAtTime((fv/100)**1.5,ctx.currentTime,.02);bgmBus.gain.setTargetAtTime(bv/10,ctx.currentTime,.02);}}
  function sync(){
    clearInterval(timer);timer=0;for(const o of music)try{o.stop();}catch{}music.clear();nextNote=0;
    const useOriginal=picker?picker.sync(track):true;
    if(!useOriginal||!track||!bgm||ctx?.state!=='running'||document.hidden)return;
    const [step,lead,bass]=songs[track];
    const tick=()=>{if(nextNote<ctx.currentTime)nextNote=ctx.currentTime+.035;while(nextNote<ctx.currentTime+.26){
      let n=lead[noteIndex%lead.length];if(n)tone(nextNote,hz(n),step*.84,.26,'triangle',true);
      if(noteIndex%2===0)tone(nextNote,hz(bass[(noteIndex>>2)%bass.length]+(noteIndex%4?12:0)),step*1.5,.195,'sine',true);
      noteIndex++;nextNote+=step;
    }};
    tick();timer=setInterval(tick,95);
  }
  function scene(n){if(track===n)return;track=n;noteIndex=0;sync();}
  function syncScene(){scene(!gamePhase?'':gamePhase==='end'?'results':gamePhase==='settle'&&shopDialog.open?'shop':'travel');}
  new MutationObserver(syncScene).observe(shopDialog,{attributes:true,attributeFilter:['open']});
  function jingle(notes){if(ctx?.state!=='running')return;notes.forEach((n,i)=>tone(ctx.currentTime+i*.067,hz(n),.15,.09));}
  const bg=el('bgm-sound');function bgLabel(){bg.textContent=bgm?'BGMあり':'BGMなし';bg.setAttribute('aria-pressed',String(bgm));}
  bgLabel();bg.addEventListener('click',()=>{bgm=!bgm;put('bgm',bgm?'on':'off');bgLabel();if(bgm)unlock();sync();});
  const fxControl=el('fx-volume');fxControl.value=fv;
  fxControl.addEventListener('input',()=>{fv=Number(fxControl.value);put('fx-volume',fxControl.value);levels();});
  const bgLevels=Array.from(document.querySelectorAll('[data-bgm-level]'));
  const bgValues=document.querySelectorAll('[data-bgm-value]');
  const bgSteps=document.querySelectorAll('[data-bgm-step]');
  function showLevel(){
    const label=bv+' / 10';
    for(const item of bgLevels){item.value=bv;item.setAttribute('aria-valuetext',label);}
    for(const output of bgValues)output.value=label;
    for(const button of bgSteps)button.disabled=Number(button.dataset.bgmStep)<0?bv===1:bv===10;
  }
  function setLevel(value){bv=clampLevel(value);put('bgm-level-v1',String(bv));showLevel();levels();}
  for(const item of bgLevels)item.addEventListener('input',()=>setLevel(Number(item.value)));
  for(const button of bgSteps)button.addEventListener('click',()=>setLevel(bv+Number(button.dataset.bgmStep)));
  showLevel();
  document.addEventListener('visibilitychange',sync);
  try{
    const saved=localStorage.getItem('nakatetsu.speed');if(valid.has(saved))speed=saved;
    audible=localStorage.getItem('nakatetsu.sound')!=='off';
  }catch{}
  select.value=speed;
  function soundLabel(){sound.textContent=audible?'効果音あり':'効果音なし';sound.setAttribute('aria-pressed',String(audible));}
  soundLabel();
  function unlock(previewOnly){
    if(!audible&&!bgm&&previewOnly!==true)return;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      if(!ctx){ctx=new Audio();fxBus=ctx.createGain();bgmBus=ctx.createGain();fxBus.connect(ctx.destination);bgmBus.connect(ctx.destination);levels();ctx.onstatechange=sync;}
      if(ctx.state!=='running')ctx.resume().then(sync).catch(()=>{});else if((track&&!timer)||picker?.previewing())sync();
    }catch{}
  }
  window.addEventListener('pointerdown',unlock,{passive:true});
  window.addEventListener('keydown',unlock,{passive:true});
  window.addEventListener('click',unlock,{capture:true,passive:true});
  function stopSounds(){
    for(const o of sources){try{o.stop();}catch{}}
    sources.clear();
  }
  sound.addEventListener('click',()=>{
    audible=!audible;soundLabel();if(!audible)stopSounds();else unlock();
    try{localStorage.setItem('nakatetsu.sound',audible?'on':'off');}catch{}
  });
  function tone(at,freq,length,volume,wave='triangle',isMusic=false){
    if(!(isMusic?bgm:audible)||!ctx||ctx.state!=='running')return;
    try{
      const osc=ctx.createOscillator(),g=ctx.createGain();
      osc.type=wave;osc.frequency.setValueAtTime(freq,at);
      g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.007);g.gain.exponentialRampToValueAtTime(.0001,at+length);
      const group=isMusic?music:sources;osc.connect(g);g.connect(isMusic?bgmBus:fxBus);group.add(osc);
      osc.onended=()=>{group.delete(osc);osc.disconnect();g.disconnect();};
      osc.start(at);osc.stop(at+length+.008);
    }catch{}
  }
  function playRoll(ms){
    if(!audible||!ctx||ctx.state!=='running')return;
    stopSounds();
    const at=ctx.currentTime,sec=ms/1000;
    for(let i=0;i<5;i++)tone(at+sec*(i/6),[230,275,245,315,267][i],.045,.052,'square');

  }
  function clearFace(keep){
    face.textContent=keep&&shown!==null?String(shown):'–';
  }
  select.addEventListener('change',()=>{
    speed=valid.has(select.value)?select.value:'1';
    try{localStorage.setItem('nakatetsu.speed',speed);}catch{}
    clearFace(true);stopSounds();
    document.dispatchEvent(new Event('nakatetsu-speed'));
  });
  function update(prev,next){
    const die=Number.isInteger(next.die)?next.die:null;
    el('travel-count').textContent=die===null?'– / –':String(next.step)+' / '+String(next.step+next.remaining);
    gamePhase=next.phase;syncScene();
    if(next===prev)return;
    if(prev&&next.serial>prev.serial){const x=next.last;if(x?.type==='arrive')jingle(x.prize>0?[72,76,79,84]:x.card?[69,76,81]:[60,67]);else if(x?.type==='buy')jingle([72,76,79,88]);else if(x?.type==='card')jingle([76,72,81]);else if(x?.type==='results')jingle([67,72,76,79,84]);}
    if(die===null){
      if(shown!==null){shown=null;clearFace(false);el('die-summary').textContent='';}
      return;
    }
    const news=prev&&next.serial>prev.serial&&next.last?.type==='roll'&&prev.die===null;
    if(!news&&die===shown)return;
    shown=die;clearFace(true);
    el('die-summary').textContent='サイコロの目は、'+die+'です。';
    if(news)playResult();
  }
  function playResult(){
    if(audible&&ctx?.state==='running'){
      stopSounds();const at=ctx.currentTime;
      tone(at,620,.106,.075);tone(at+.047,820,.142,.065);
    }
  }
  window.NakatetsuEffects=Object.freeze({
    update,playResult,unlock,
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
    rollDelay(){return 0;},
    beginRoll(){playRoll(300);},
    reset(){gamePhase=null;picker?.reset();scene('');shown=null;clearFace(false);stopSounds();el('travel-count').textContent='– / –';el('die-summary').textContent='';}
  });
})();
