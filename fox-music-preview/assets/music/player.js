/* Local soundtrack selection only. Nothing from here enters a game state or room message. */
(() => {
  'use strict';
  const catalog=window.FoxMusicCatalog;
  const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const assetBase=new URL('.',document.currentScript.src||location.href);
  const defaultTrack='little-fox';
  function create({context,bus,unlock,get,put,enabled,setEnabled,volume}){
    const select=document.getElementById('fox-bgm-choice');
    const button=document.getElementById('fox-bgm-preview');
    const status=document.getElementById('fox-bgm-status');
    let choice=get('bgm-track-2026',defaultTrack);
    if(choice!=='legacy'&&!owns(catalog,choice))choice=defaultTrack;
    let scene='', preview=false, active=null, desired='', generation=0, pending=null, cache=null;
    let reported='';
    function opt(parent,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;parent.appendChild(o);}
    opt(select,'off','音楽なし');
    opt(select,'legacy','場面ごとの音楽（これまでの曲）');
    ['2','3'].forEach(grade=>{
      const group=document.createElement('optgroup');
      group.label=grade+'年生の曲';
      Object.keys(catalog).forEach(k=>{if(catalog[k][0].includes('（'+grade+'年生）'))opt(group,k,catalog[k][0]);});
      select.appendChild(group);
    });
    function refresh(){
      select.value=enabled()?choice:'off';
      button.disabled=!enabled()||choice==='legacy';
      button.textContent=preview?'止める':'試しに聞く';
      button.setAttribute('aria-pressed',String(preview));
    }
    function stop(){
      if(!active)return;
      const {source,gain,ctx}=active;active=null;
      try{
        const t=ctx.currentTime;
        if(ctx.state==='running'){gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(.00001,t,.017);source.stop(t+.09);}
        else source.stop();
      }catch{}
    }
    function stopPreview(){
      if(!preview)return;
      preview=false;status.textContent='';refresh();sync(scene);
    }
    function decode(ctx,data){
      return new Promise((resolve,reject)=>{
        try{
          const p=ctx.decodeAudioData(data,resolve,reject);
          if(p&&p.catch)p.catch(reject);
        }catch(e){reject(e);}
      });
    }
    function load(ctx,key){
      if(cache?.key===key&&cache.ctx===ctx)return Promise.resolve(cache.buffer);
      if(pending?.key===key&&pending.ctx===ctx)return pending.promise;
      const embedded=window.FoxEmbeddedTracks;
      const url=embedded&&owns(embedded,key)?embedded[key]:new URL(catalog[key][1],assetBase).href;
      const record={key,ctx,promise:null};
      record.promise=fetch(url).then(r=>{if(!r.ok)throw new Error('audio '+r.status);return r.arrayBuffer();}).then(data=>decode(ctx,data)).then(buffer=>{
        if(pending===record)cache={key,ctx,buffer};
        return buffer;
      }).finally(()=>{if(pending===record)pending=null;});
      pending=record;
      return record.promise;
    }
    function sync(next){
      const opening=!scene&&next;
      scene=next;
      if((opening||document.hidden)&&preview){preview=false;status.textContent='';refresh();}
      const ctx=context(), target=bus();
      const key=enabled()&&owns(catalog,choice)&&(scene||preview)&&!document.hidden&&ctx?.state==='running'&&target?choice:'';
      const mode=scene?'play':'preview';
      const tag=key?(mode+'/'+key):'';
      if(tag===desired)return;
      desired=tag;const version=++generation;
      stop();
      if(!key)return;
      if(mode==='preview')status.textContent='読み込み中…';
      load(ctx,key).then(buffer=>{
        if(version!==generation||document.hidden||ctx.state!=='running')return;
        const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime;
        source.buffer=buffer;
        source.loop=mode==='play';
        gain.gain.setValueAtTime(.00001,t);
        gain.gain.linearRampToValueAtTime(1,t+.10);
        source.connect(gain);gain.connect(target);
        active={source,gain,ctx};
        source.onended=()=>{
          try{source.disconnect();gain.disconnect();}catch{}
          if(active?.source===source){
            active=null;
            if(mode==='preview')stopPreview();
          }
        };
        source.start(t);
        status.textContent=mode==='preview'&&volume()===0?'BGMの音量が0です。ゲーム中の「音・演出」で変えられます。':'';
        reported='';
      }).catch(()=>{
        if(version!==generation)return;
        desired='';
        if(mode==='preview'){preview=false;refresh();}
        if(reported!==key||mode==='preview'){status.textContent='曲を再生できませんでした。音楽なしでも遊べます。';reported=key;}
      });
    }
    select.addEventListener('change',()=>{
      const value=select.value;
      status.textContent='';
      stopPreview();
      if(value==='off'){setEnabled(false);refresh();return;}
      if(value!=='legacy'&&!owns(catalog,value)){refresh();return;}
      choice=value;put('bgm-track-2026',choice);
      setEnabled(true);refresh();
    });
    button.addEventListener('click',()=>{
      status.textContent='';
      if(preview){stopPreview();return;}
      if(button.disabled||scene)return;
      preview=true;refresh();unlock();sync(scene);
      if(!context()) {preview=false;refresh();status.textContent='このブラウザーでは再生できません。';}
    });
    refresh();
    return {sync,refresh,stopPreview,choice:()=>choice,previewing:()=>preview};
  }
  window.FoxSoundtrack={create};
})();
