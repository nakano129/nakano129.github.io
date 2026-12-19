/* Shared player: caller owns scenes, audio never owns game state. */
(function(g){
  'use strict';
  function create(opts){
    const ctxType=g.AudioContext||g.webkitAudioContext, lib=opts.tracks||{}, effects=opts.effects||{};
    const prefs={bgm:opts.quiet?false:!!opts.bgm,se:!opts.quiet,bv:30,sv:45};
    const key='nakano.audio.v1.'+opts.id;
    function limit(n){return Math.min(100,Math.max(0,Number(n)||0));}
    try{const p=JSON.parse(localStorage.getItem(key));if(p){prefs.bgm=p.bgm===true;prefs.se=p.se===true;prefs.bv=limit(p.bv);prefs.sv=limit(p.sv);}}catch(e){}
    let ctx,bus,fxBus,scene='',music=null,epoch=0;const cache=new Map(),active=new Set();
    function levels(){
      if(!ctx)return;
      bus.gain.setTargetAtTime(.53*(prefs.bv/100)**1.3,ctx.currentTime,.035);
      fxBus.gain.setTargetAtTime(.52*(prefs.sv/100)**1.3,ctx.currentTime,.025);
    }
    function load(path){
      if(!cache.has(path)){
        cache.set(path,fetch(new URL(path,opts.base)).then(function(r){if(!r.ok)throw Error('audio');return r.arrayBuffer();}).then(function(bytes){return new Promise(function(resolve,reject){ctx.decodeAudioData(bytes,resolve,reject);});}).catch(function(){cache.delete(path);return null;}));
      }
      return cache.get(path);
    }
    function stopMusic(){
      if(!music)return;
      const m=music;music=null;
      m.g.gain.cancelScheduledValues(ctx.currentTime);
      m.g.gain.setTargetAtTime(0,ctx.currentTime,.045);
      try{m.s.stop(ctx.currentTime+.19);}catch(e){}
    }
    function refresh(){
      const n=++epoch, t=lib[scene];
      if(!ctx||ctx.state!=='running'||document.hidden||!t||!prefs.bgm){stopMusic();return;}
      if(music&&music.path===t.path)return;
      stopMusic();
      load(t.path).then(function(b){
        if(!b||n!==epoch||ctx.state!=='running'||document.hidden)return;
        const s=ctx.createBufferSource(), k=ctx.createGain();
        s.buffer=b;s.loop=true;
        if(t.loopStart>=0&&t.loopEnd>t.loopStart&&t.loopEnd<=b.duration){s.loopStart=t.loopStart;s.loopEnd=t.loopEnd;}
        s.connect(k);k.connect(bus);k.gain.value=0;
        k.gain.setTargetAtTime(1,ctx.currentTime,.055);
        s.onended=function(){s.disconnect();k.disconnect();};
        s.start();music={s:s,g:k,path:t.path};
      }).catch(function(){});
    }
    function unlock(){
      if(!ctxType||(!prefs.bgm&&!prefs.se))return;
      try{
        if(!ctx){ctx=new ctxType();bus=ctx.createGain();fxBus=ctx.createGain();bus.connect(ctx.destination);fxBus.connect(ctx.destination);levels();ctx.addEventListener('statechange',refresh);}
        if(ctx.state!=='running')ctx.resume().then(refresh).catch(function(){});
      }catch(e){}
    }
    function stop(){
      for(const s of active){try{s.stop();}catch(e){}}
      active.clear();
    }
    let seEpoch=0;
    function clear(){seEpoch++;stop();}
    function cue(name){
      if(!ctx||ctx.state!=='running'||document.hidden||!prefs.se||!effects[name])return;
      const n=seEpoch;
      load(effects[name]).then(function(b){
        if(!b||n!==seEpoch||!prefs.se||document.hidden||ctx.state!=='running'||active.size>=5)return;
        const s=ctx.createBufferSource();s.buffer=b;s.connect(fxBus);active.add(s);
        s.onended=function(){active.delete(s);s.disconnect();};
        s.start();
      }).catch(function(){});
    }
    document.addEventListener('visibilitychange',function(){if(document.hidden)clear();refresh();});
    return {unlock:unlock,scene:function(n){if(n!==scene){scene=n;refresh();}},cue:cue,stop:clear,meta:function(){return lib[scene]||null;},prefs:function(){return Object.assign({},prefs);},set:function(k,v){
      if(k==='bgm'||k==='se')prefs[k]=!!v;else if(k==='bv'||k==='sv')prefs[k]=limit(v);else return;
      try{localStorage.setItem(key,JSON.stringify(prefs));}catch(e){}
      if(k==='se'&&!prefs.se)clear();levels();if(k==='bgm')refresh();
    }};
  }
  g.NakanoAudio={create:create};
}(window));
