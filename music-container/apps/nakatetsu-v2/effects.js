/* Presentation only: never generates gameplay dice, changes moves or writes network state. */
(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const select=el('view-speed'), sound=el('fx-sound'), face=el('die-face');
  const valid=new Set(['0.25','0.5','0.75','1','1.5']);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let speed='1',shown=null;
  const bg=el('bgm-sound'), bgvol=el('bgm-volume'), svol=el('fx-volume');
  const tracks={
    title:{path:'bgm/mozart-k525-8voice.flac',title:'アイネ・クライネ・ナハトムジーク 第1楽章',author:'モーツァルト',era:'1787年・古典派',description:'弦楽器のためのセレナード。元気な出だしが聞きどころです。'},
    travel:{path:'bgm/vivaldi-rv269-8voice.flac',title:'四季「春」第1楽章',author:'ヴィヴァルディ',era:'18世紀前半・バロック',description:'春の風景をえがいたヴァイオリン協奏曲です。'},
    results:{path:'bgm/beethoven-ode-8voice.flac',title:'歓喜の歌（交響曲第9番 第4楽章）',author:'ベートーヴェン',era:'1824年初演・古典派からロマン派へ',description:'歌声も加わる交響曲の最後の楽章に登場する旋律です。'}
  };
  const audio=window.NakanoAudio.create({id:'fox-west-pilot',base:new URL('../../assets/audio/',document.baseURI),bgm:false,tracks,
    effects:{roll:'se/dice-roll.wav',result:'se/dice-result.wav',arrival:'se/arrival.wav',plus:'se/plus.wav',purchase:'fanfare/purchase.wav',get:'se/card-get.wav',card:'se/card-use.wav',results:'se/finish.wav'}
  });
  function labels(){
    const p=audio.prefs();
    bg.textContent=p.bgm?'BGMあり':'BGMなし';bg.setAttribute('aria-pressed',String(p.bgm));
    sound.textContent=p.se?'効果音あり':'効果音なし';sound.setAttribute('aria-pressed',String(p.se));
    bgvol.value=p.bv;svol.value=p.sv;
  }
  labels();
  function scene(n){
    audio.scene(n);const m=audio.meta();
    el('now-playing').textContent=m?m.title+' ／ '+m.author+'（'+m.era+'）。'+m.description:'この場面ではBGMを流しません。';
  }
  scene('title');
  function unlock(){audio.unlock();}
  bg.addEventListener('click',()=>{audio.set('bgm',!audio.prefs().bgm);labels();unlock();});
  sound.addEventListener('click',()=>{audio.set('se',!audio.prefs().se);labels();unlock();});
  bgvol.addEventListener('input',()=>audio.set('bv',Number(bgvol.value)));
  svol.addEventListener('input',()=>audio.set('sv',Number(svol.value)));
  window.addEventListener('pointerdown',unlock,{passive:true});
  window.addEventListener('keydown',unlock,{passive:true});
  window.addEventListener('click',unlock,{capture:true,passive:true});
  function stopSounds(){audio.stop();}
  function playRoll(){stopSounds();audio.cue('roll');}
  try{const saved=localStorage.getItem('nakatetsu.audio-preview.speed');if(valid.has(saved))speed=saved;}catch{}
  select.value=speed;
  function clearFace(keep){
    face.textContent=keep&&shown!==null?String(shown):'–';
  }
  select.addEventListener('change',()=>{
    speed=valid.has(select.value)?select.value:'1';
    try{localStorage.setItem('nakatetsu.audio-preview.speed',speed);}catch{}
    clearFace(true);stopSounds();
    document.dispatchEvent(new Event('nakatetsu.audio-preview.speed'));
  });
  function update(prev,next){
    const die=Number.isInteger(next.die)?next.die:null;
    el('travel-count').textContent=die===null?'– / –':String(next.step)+' / '+String(next.step+next.remaining);
    const shop=next.phase==='settle'&&window.NakatetsuMap?.nodes.some(n=>n.id===next.players[next.turn].node&&n.type==='property');
    scene(next.phase==='end'?'results':shop?'shop':'travel');
    if(next===prev)return;
    if(prev&&next.serial>prev.serial){const x=next.last;if(x?.type==='arrive')audio.cue(x.prize>0?'plus':x.card?'get':'arrival');else if(x?.type==='buy')audio.cue('purchase');else if(x?.type==='card')audio.cue('card');else if(x?.type==='results')audio.cue('results');}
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
  function playResult(){stopSounds();audio.cue('result');}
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
    reset(){scene('title');shown=null;clearFace(false);stopSounds();el('travel-count').textContent='– / –';el('die-summary').textContent='';}
  });
})();
